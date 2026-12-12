// The reference lighting is recreated with abstract, local color fields.
function paintLightField(ctx, width, height) {
  ctx.fillStyle = '#080a0b';
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width, height);
  const light = (x, y, radiusX, radiusY, angle, colors) => {
    ctx.save();
    ctx.translate(width * x, height * y);
    ctx.rotate(angle);
    ctx.scale(scale * radiusX, scale * radiusY);
    const gradient = ctx.createRadialGradient(0, 0, .02, 0, 0, 1);
    for (const [stop, color] of colors) gradient.addColorStop(stop, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  };
  light(.32,.48,.36,.72,-.29,[[0,'#1a7258'],[.39,'#184638'],[.72,'#0d2720'],[1,'#0d272000']]);
  light(.41,.62,.14,.63,-.42,[[0,'#49a786'],[.25,'#2a8365'],[.62,'#144d38ab'],[1,'#144d3800']]);
  light(.65,.43,.31,.79,.22,[[0,'#ef4c41'],[.34,'#cb312c'],[.57,'#981f20'],[.79,'#5b171acc'],[1,'#5b171a00']]);
  light(.64,.43,.082,.66,.22,[[0,'#ff795fcb'],[.44,'#fb493b94'],[1,'#a90e1700']]);
  light(.81,.59,.16,.51,.26,[[0,'#030506ec'],[.48,'#09090ac0'],[1,'#09090a00']]);
  ctx.fillStyle = '#f0fbf027';
  const step = Math.max(20, Math.round(width / 48));
  ctx.beginPath();
  for (let x = step / 2; x < width; x += step) {
    for (let y = step / 2; y < height; y += step) {
      ctx.moveTo(x + .74, y);
      ctx.arc(x, y, .74, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}
// High-contrast print and thin lines make optical offsets easy to see.
export function drawBackdrop(canvas, width, height, variant = 'spectrum') {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (variant === 'light-field') {
    paintLightField(ctx, width, height);
    return canvas;
  }
  const light = variant === 'grid';
  const dark = variant === 'dark';
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, light ? '#e7edf4' : '#0c1326');
  base.addColorStop(1, light ? '#f6f5f2' : '#1b273b');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  if (!light) {
    const glow = ctx.createRadialGradient(width * .45, height * .48, 0, width * .45, height * .48, width * .52);
    glow.addColorStop(0, dark ? '#37445a' : '#27365f');
    glow.addColorStop(1, '#0d142100');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
  const step = Math.max(14, Math.round(width / 52));
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step / 2; x < width; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = step / 2; y < height; y += step) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.strokeStyle = light ? '#152b541e' : '#b3cafe15';
  ctx.stroke();

  if (!dark) {
    ctx.save();
    ctx.translate(width * .49, height * .49);
    ctx.rotate(-.30);
    const span = Math.max(width, height) * .83;
    const band = Math.min(width, height) * .17;
    const strip = ctx.createLinearGradient(-span, 0, span, 0);
    strip.addColorStop(0, light ? '#7e85bb' : '#624db3');
    strip.addColorStop(.44, light ? '#8a9ed8' : '#515bd7');
    strip.addColorStop(.57, light ? '#4c91b8' : '#25a8ce');
    strip.addColorStop(.76, light ? '#539c9f' : '#2fc7ad');
    strip.addColorStop(1, light ? '#83c5a5' : '#62986e');
    ctx.fillStyle = strip;
    ctx.fillRect(-span, -band * .44, span * 2, band);
    ctx.fillStyle = light ? '#db7e62' : '#f3a170';
    ctx.fillRect(-span, band * .73, span * 2, Math.max(2, band * .035));
    ctx.lineWidth = Math.max(1, width / 1250);
    ctx.strokeStyle = '#eff5ff86';
    for (let i = 0; i < 6; i++) {
      const y = -band * .8 + i * band * .26;
      ctx.beginPath();
      ctx.moveTo(-span, y);
      ctx.bezierCurveTo(-span * .22, y - band * .35, span * .18, y + band * .52, span, y - band * .18);
      ctx.stroke();
    }
    ctx.restore();
  }

  const size = Math.max(14, Math.round(width * .023));
  ctx.font = `600 ${size}px ui-monospace, monospace`;
  ctx.fillStyle = light ? '#25355773' : '#e7edff8c';
  ctx.fillText('OPTICAL FIELD', width * .09, height * .27);
  ctx.font = `${Math.max(10, Math.round(size * .49))}px ui-monospace, monospace`;
  ctx.fillText('01   02   03   04   05   06   07   08   09', width * .09, height * .27 + size * 1.1);
  ctx.strokeStyle = light ? '#4560826b' : '#dbe8ff53';
  ctx.beginPath();
  ctx.moveTo(width * .09, height * .72);
  ctx.lineTo(width * .91, height * .72);
  for (let i = 0; i <= 40; i++) {
    const x = width * (.09 + i * .0205);
    ctx.moveTo(x, height * .72);
    ctx.lineTo(x, height * .72 + (i % 5 === 0 ? 11 : 5));
  }
  ctx.stroke();
  return canvas;
}
