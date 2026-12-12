import { drawBackdrop } from './background.js';
import { GlassRenderer, glassDefaults, smokedGlass } from './renderer.js';
import { FluidMotion, motionDefaults } from './motion.js';
import { morphProfile } from './shapes.js';

const $ = id => document.getElementById(id);
const canvas = $('glass');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const backdrop = document.createElement('canvas');
const clearGlass = {
  ...glassDefaults, opacity: .95, refraction: 1.04, range: 22,
  thickness: 22, edge: .76, fresnel: 1.08, specular: .76,
};
const params = {...smokedGlass};
const options = {...motionDefaults};
const modes = {
  static: {name:'静态玻璃', hint:'观察细线穿过玻璃时的位移和边缘厚度。'},
  dynamic: {name:'动态折射', hint:'移动指针，比较高光与边缘折射方向。'},
  morph: {name:'玻璃形变', hint:'播放圆形 → 胶囊 → 圆角矩形，再回到圆形。', play:true},
  fusion: {name:'液态融合', hint:'拖动任意玻璃体靠近或远离另一个。', play:true, drag:true, pair:true},
  fluid: {name:'流体运动', hint:'快速拖拽并松手。试着让玻璃撞到画布边界。', drag:true},
  all: {name:'综合效果', hint:'拖动玻璃，观察拉伸、融合、分离与回弹。', play:true, drag:true, pair:true},
};
const controls = [
  ['opacity', '透明度', .05, 1, .01, 'percent'],
  ['refraction', '折射强度', 0, 2.5, .01, 'decimal'],
  ['range', '折射范围', 2, 68, 1, 'px'],
  ['thickness', '玻璃厚度', 2, 64, 1, 'px'],
  ['edge', '边缘高光', 0, 1.6, .01, 'decimal'],
  ['fresnel', '菲涅尔', 0, 2, .01, 'decimal'],
  ['specular', '镜面反射', 0, 2, .01, 'decimal'],
  ['viscosity', '黏滞感', 0, 1, .01, 'percent'],
  ['stiffness', '弹簧刚度', 60, 340, 1, 'integer'],
  ['damping', '阻尼', 7, 44, 1, 'integer'],
  ['speed', '形变速度', .25, 2.6, .01, 'decimal'],
  ['fusion', '融合阈值', 0, 130, 1, 'px'],
];
const format = (value, unit) => ({
  percent: () => Math.round(value * 100) + '%',
  px: () => value + ' px',
  decimal: () => value.toFixed(2),
  integer: () => String(value),
}[unit]());

let renderer;
let mode = 'all';
let actors = [];
let bodies = [];
let radius = 84;
let frame = 0;
let lastTime = 0;
let animation = null;
let drag = null;
let pointer = {x: 0, y: 0};
let renders = 0;
let morphPhase = 0;

function rangeControls() {
  for (const [key, label, min, max, step, unit] of controls) {
    const values = key in params ? params : options;
    const row = document.createElement('div');
    row.className = 'range-control';
    const caption = document.createElement('label');
    caption.textContent = label;
    caption.htmlFor = 'control-' + key;
    const input = document.createElement('input');
    Object.assign(input, {id:caption.htmlFor, type:'range', min, max, step, value:values[key]});
    const output = document.createElement('output');
    output.id = 'value-' + key;
    output.htmlFor = input.id;
    output.textContent = format(values[key], unit);
    input.oninput = () => {
      values[key] = Number(input.value);
      output.textContent = format(values[key], unit);
      if (['stiffness', 'damping', 'viscosity', 'speed'].includes(key)) {
        actors.forEach(actor => actor.motion.configure());
      }
      schedule();
    };
    row.append(caption, input, output);
    $(key in params ? 'opticsControls' : 'motionControls').append(row);
  }
}
function syncControls() {
  for (const [key, , , , , unit] of controls) {
    const value = params[key] ?? options[key];
    $('control-' + key).value = value;
    $('value-' + key).textContent = format(value, unit);
  }
}
function chooseMaterial() {
  const smoke = $('material').value === 'smoke';
  Object.assign(params, smoke ? smokedGlass : clearGlass);
  $('stage').dataset.material = smoke ? 'smoke' : 'clear';
  $('backdrop').value = smoke ? 'light-field' : 'grid';
  syncControls();
  paintBackdrop();
}
function reset() {
  Object.assign(options, motionDefaults);
  $('material').value = 'smoke';
  chooseMaterial();
  resetBodies();
}
function paintBackdrop() {
  const scale = Math.min(1, 1536 / Math.max(renderer.width, renderer.height));
  const width = Math.max(1, Math.round(renderer.width * scale));
  const height = Math.max(1, Math.round(renderer.height * scale));
  renderer.setBackdrop(drawBackdrop(backdrop, width, height, $('backdrop').value));
  schedule();
}
function makeActor(x, y, profile) {
  const motion = new FluidMotion(options);
  motion.configure();
  motion.reset(x, y);
  return {motion, profile};
}
function resetBodies() {
  animation = drag = null;
  morphPhase = 0;
  canvas.dataset.dragging = 'false';
  const {width, height} = renderer;
  radius = Math.min(mode === 'all' ? 132 : 95, width / (modes[mode].pair ? 5.4 : 4.8), height / 4.4);
  const sphere = {w:radius, h:radius, r:radius};
  let profile = sphere;
  if (['static','dynamic'].includes(mode)) profile = {w:radius * 1.91, h:radius * .86, r:radius * .49};
  if (mode === 'all') profile = {w:radius * .98, h:radius * 1.14, r:radius * .40};
  if (modes[mode].pair) {
    const companion = mode === 'all' ? {...profile} : {w:radius * .82, h:radius * .82, r:radius * .82};
    const distance = (profile.w + companion.w) / 2 + Math.min(18, width * .030);
    actors = [
      makeActor(width / 2 - distance, height * .50, profile),
      makeActor(width / 2 + distance, height * (mode === 'all' ? .50 : .55), companion),
    ];
  } else {
    actors = [makeActor(width * .51, height * .50, profile)];
  }
  pointer = {x:width * .37, y:height * .29};
  schedule();
}
function selectMode(name) {
  mode = name;
  for (const button of $('modes').children) button.setAttribute('aria-pressed', button.dataset.mode === name);
  $('experimentTitle').textContent = modes[name].name;
  $('instruction').textContent = modes[name].hint;
  $('play').hidden = !modes[name].play;
  canvas.dataset.interactive = String(!!modes[name].drag);
  resetBodies();
}
function resize() {
  const {width, height} = canvas.getBoundingClientRect();
  if (width < 1 || height < 1) return;
  renderer.resize(width, height, Math.min(devicePixelRatio, 1.45, 1600 / Math.max(width, height)));
  paintBackdrop();
  resetBodies();
}
function limits(profile) {
  const maxWidth = Math.min(profile.w * 1.08 + 13, renderer.width / 2 - 1);
  const maxHeight = Math.min(profile.h * 1.1 + 16, renderer.height / 2 - 1);
  return {left:maxWidth, right:renderer.width - maxWidth, top:maxHeight, bottom:renderer.height - maxHeight};
}
function animateDemo(dt) {
  if (!animation) return;
  const phase = animation.phase = Math.min(1, animation.phase + dt * options.speed / 3400);
  if (mode === 'morph' || mode === 'all') {
    morphPhase = phase * 3;
    const size = mode === 'all' ? radius * .81 : radius;
    actors[0].profile = morphProfile(morphPhase, size);
  }
  if (modes[mode].pair) {
    const near = Math.sin(phase * Math.PI) ** 2;
    for (let i = 0; i < actors.length; i++) {
      const {motion} = actors[i];
      const shift = renderer.width * .052 * near * (i === 0 ? 1 : -1);
      motion.x.setEndValue(animation.x[i] + shift);
    }
  }
  if (phase === 1) animation = null;
}
function render(time = performance.now()) {
  frame = 0;
  const dt = lastTime ? Math.min(32, time - lastTime) : 16;
  lastTime = time;
  animateDemo(dt);
  bodies = actors.map(actor => actor.motion.step(dt, limits(actor.profile), actor.profile, !reduceMotion.matches));
  renderer.draw({bodies, pointer, params, fusion: modes[mode].pair ? options.fusion : 0});
  renders++;
  if (animation || actors.some(actor => actor.motion.moving)) schedule();
}
function schedule() {
  if (renderer && !frame && !document.hidden) frame = requestAnimationFrame(render);
}
function play() {
  if (reduceMotion.matches) {
    if (mode === 'morph' || mode === 'all') {
      morphPhase = (morphPhase + 1) % 3;
      actors[0].profile = morphProfile(morphPhase, radius);
    } else {
      const closer = Math.abs(bodies[0].x - bodies[1].x) > radius * 1.8;
      actors.forEach((actor, index) => actor.motion.reset(
        renderer.width / 2 + (index === 0 ? -1 : 1) * radius * (closer ? .72 : 1.15),
        renderer.height / 2,
      ));
    }
  } else {
    animation = {phase:0, x:actors.map(actor => actor.motion.x.getCurrentValue())};
  }
  schedule();
}
function canvasPointer(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:event.clientX - rect.left, y:event.clientY - rect.top};
}
function hitBody(point, body) {
  const dx = point.x - body.x, dy = point.y - body.y;
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const x = Math.abs(dx * c + dy * s) - body.w + body.r;
  const y = Math.abs(-dx * s + dy * c) - body.h + body.r;
  return Math.min(Math.max(x, y), 0) + Math.hypot(Math.max(0, x), Math.max(0, y)) <= body.r + 12;
}
canvas.addEventListener('pointerdown', event => {
  if (!modes[mode].drag || drag || event.button !== 0) return;
  pointer = canvasPointer(event);
  const index = bodies.findLastIndex(body => hitBody(pointer, body));
  if (index < 0) return;
  animation = null;
  const actor = actors[index];
  actor.motion.begin(pointer.x, pointer.y, performance.now());
  drag = {actor, id:event.pointerId};
  canvas.setPointerCapture(event.pointerId);
  canvas.dataset.dragging = 'true';
  schedule();
});
canvas.addEventListener('pointermove', event => {
  if (mode === 'static') return;
  pointer = canvasPointer(event);
  if (drag?.id === event.pointerId) {
    const {actor} = drag;
    const now = performance.now();
    if (reduceMotion.matches) {
      const b = limits(actor.profile);
      actor.motion.x.setCurrentValue(Math.max(b.left, Math.min(b.right, pointer.x + actor.motion.offsetX)));
      actor.motion.y.setCurrentValue(Math.max(b.top, Math.min(b.bottom, pointer.y + actor.motion.offsetY)));
    } else {
      actor.motion.move(pointer.x, pointer.y, now, limits(actor.profile));
    }
  }
  schedule();
});
function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const {actor} = drag;
  actor.motion.release(performance.now(), limits(actor.profile), !reduceMotion.matches);
  drag = null;
  canvas.dataset.dragging = 'false';
  schedule();
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, endDrag);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  } else if (!document.hidden) {
    schedule();
  }
});

try {
  renderer = await GlassRenderer.create(canvas);
  for (const [name, details] of Object.entries(modes)) {
    const button = document.createElement('button');
    button.dataset.mode = name;
    button.textContent = details.name;
    button.onclick = () => selectMode(name);
    $('modes').append(button);
  }
  rangeControls();
  $('play').onclick = play;
  $('reset').onclick = reset;
  $('backdrop').onchange = paintBackdrop;
  $('material').onchange = chooseMaterial;
  $('stage').dataset.material = 'smoke';
  $('engine').textContent = 'WebGL2';
  new ResizeObserver(resize).observe(canvas);
  resize();
  selectMode(mode);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    $('engine').textContent = '图形上下文暂停';
  });
  canvas.addEventListener('webglcontextrestored', async () => {
    renderer = await GlassRenderer.create(canvas);
    resize();
    $('engine').textContent = 'WebGL2';
  });
  window.lab = {
    params, options, renderer, selectMode, render, play,
    get mode() {return mode;}, get bodies() {return bodies;}, get renders() {return renders;},
  };
  document.body.dataset.ready = 'lab';
} catch (error) {
  $('engine').textContent = '启动失败';
  $('startupError').textContent = error.message;
  $('startupError').hidden = false;
}
