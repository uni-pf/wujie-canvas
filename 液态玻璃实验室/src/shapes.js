const morphProfiles = [
  { w: 1, h: 1, r: 1 },
  { w: 1.84, h: .75, r: .75 },
  { w: 2.02, h: .92, r: .33 },
  { w: 1, h: 1, r: 1 },
];

export function morphProfile(phase, radius) {
  const segment = Math.min(2, Math.floor(Math.max(0, phase)));
  const fraction = Math.min(1, Math.max(0, phase - segment));
  const ease = fraction * fraction * (3 - 2 * fraction);
  const from = morphProfiles[segment];
  const to = morphProfiles[segment + 1];
  return {
    w: radius * (from.w + (to.w - from.w) * ease),
    h: radius * (from.h + (to.h - from.h) * ease),
    r: radius * (from.r + (to.r - from.r) * ease),
  };
}
