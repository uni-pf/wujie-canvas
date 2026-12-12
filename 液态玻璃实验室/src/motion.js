// Rebound supplies the damped spring integrator. This module maps a drag
// gesture and wall contact to spring targets and a volume-preserving stretch.
export const motionDefaults = { viscosity: .42, stiffness: 178, damping: 20, speed: 1, fusion: 62 };
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export class FluidMotion {
  constructor(options = motionDefaults) {
    this.options = options;
    this.looper = new rebound.SteppingSimulationLooper();
    this.system = new rebound.SpringSystem(this.looper);
    this.x = this.spring();
    this.y = this.spring();
    this.stretch = this.spring(236, 24);
    this.squash = this.spring(245, 22);
    this.angle = 0;
    this.dragging = false;
    this.vx = 0;
    this.vy = 0;
  }

  spring(tension = this.options.stiffness, friction = this.options.damping) {
    const spring = this.system.createSpringWithConfig(new rebound.SpringConfig(tension, friction));
    spring.setRestDisplacementThreshold(.015);
    spring.setRestSpeedThreshold(.035);
    return spring;
  }

  reset(x, y) {
    for (const [spring, value] of [[this.x, x], [this.y, y], [this.stretch, 0], [this.squash, 0]]) {
      spring.setCurrentValue(value);
    }
    this.angle = 0;
    this.dragging = false;
  }

  configure() {
    const { stiffness, damping, viscosity, speed } = this.options;
    for (const spring of [this.x, this.y]) {
      spring.setSpringConfig(new rebound.SpringConfig(stiffness, damping * (.82 + viscosity * .55)));
    }
    const shapeTempo = Math.sqrt(speed);
    this.stretch.setSpringConfig(new rebound.SpringConfig(236 * speed, 24 * shapeTempo));
    this.squash.setSpringConfig(new rebound.SpringConfig(245 * speed, 22 * shapeTempo));
  }

  begin(x, y, time) {
    this.dragging = true;
    this.offsetX = this.x.getCurrentValue() - x;
    this.offsetY = this.y.getCurrentValue() - y;
    this.lastX = x;
    this.lastY = y;
    this.lastTime = time;
    this.vx = this.vy = 0;
  }

  move(x, y, time, bounds) {
    if (!this.dragging) return;
    const dt = Math.max(8, time - this.lastTime);
    this.vx = this.vx * .5 + clamp((x - this.lastX) * 1000 / dt, -2000, 2000) * .5;
    this.vy = this.vy * .5 + clamp((y - this.lastY) * 1000 / dt, -2000, 2000) * .5;
    this.lastX = x;
    this.lastY = y;
    this.lastTime = time;
    const tx = x + this.offsetX, ty = y + this.offsetY;
    const bx = clamp(tx, bounds.left, bounds.right), by = clamp(ty, bounds.top, bounds.bottom);
    this.x.setEndValue(bx);
    this.y.setEndValue(by);
    this.squash.setEndValue(Math.min(.16, Math.hypot(tx - bx, ty - by) * .006));
  }

  release(time, bounds, inertia = true) {
    if (!this.dragging) return;
    this.dragging = false;
    const momentum = inertia ? (1 - this.options.viscosity * .65) * Math.exp(-(time - this.lastTime) / 95) : 0;
    this.x.setVelocity(this.x.getVelocity() * .3 + this.vx * momentum * .54);
    this.y.setVelocity(this.y.getVelocity() * .3 + this.vy * momentum * .54);
    this.x.setEndValue(clamp(this.x.getEndValue() + this.vx * momentum * .095, bounds.left, bounds.right));
    this.y.setEndValue(clamp(this.y.getEndValue() + this.vy * momentum * .095, bounds.top, bounds.bottom));
    this.squash.setEndValue(0);
  }

  collide(spring, low, high, axis) {
    const position = spring.getCurrentValue();
    const clamped = clamp(position, low, high);
    if (clamped === position) return;
    const velocity = spring.getVelocity();
    const target = spring.getEndValue();
    spring.setCurrentValue(clamped)
      .setEndValue(clamp(target, low, high))
      .setVelocity(-velocity * .34);
    if (!this.dragging && Math.abs(velocity) > 65) {
      this.angle = axis;
      this.squash.setCurrentValue(Math.min(.17, Math.abs(velocity) * .00035)).setEndValue(0);
    }
  }

  step(milliseconds, bounds, profile, animateShape = true) {
    const vx = this.x.getVelocity(), vy = this.y.getVelocity();
    const speed = Math.hypot(vx, vy);
    if (animateShape) {
      const strain = Math.min(.16, speed * .00021 * (1 - this.options.viscosity * .45));
      this.stretch.setEndValue(strain);
      if (speed > 38 && this.squash.getCurrentValue() < .04) {
        const heading = Math.atan2(vy, vx);
        const difference = heading - this.angle;
        this.angle += Math.atan2(Math.sin(2 * difference), Math.cos(2 * difference)) * .22;
      } else if (speed < 5 && this.squash.getCurrentValue() < .012) {
        this.angle *= .82;
        if (Math.abs(this.angle) < .002) this.angle = 0;
      }
    }
    this.looper.step(Math.min(milliseconds, 32));
    this.collide(this.x, bounds.left, bounds.right, 0);
    this.collide(this.y, bounds.top, bounds.bottom, Math.PI / 2);
    const strain = animateShape ? this.stretch.getCurrentValue() : 0;
    const compression = animateShape ? this.squash.getCurrentValue() : 0;
    const w = profile.w * (1 + strain - compression);
    const h = profile.h * (1 - strain * .67 + compression * .67);
    return {
      x: this.x.getCurrentValue(), y: this.y.getCurrentValue(), w, h,
      r: Math.min(w, h, profile.r * (1 - strain * .45 + compression * .35)),
      angle: animateShape ? this.angle : 0,
    };
  }

  get moving() {
    return this.dragging || !this.system.getIsIdle();
  }
}
