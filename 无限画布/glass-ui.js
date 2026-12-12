import { GlassRenderer, smokedGlass } from '/optics/renderer.js';

const uiGlass = {
  ...smokedGlass, opacity: .97, refraction: 1.01, range: 17,
  thickness: 21, edge: .81, fresnel: .96, specular: .78, scatter: 8,
};
const panelGlass = {
  ...smokedGlass, opacity: .99, range: 38, thickness: 32, scatter: 17, edge: .75,
};
const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const world = document.getElementById('world');
const stage = document.getElementById('viewport');
const surfaceSource = window.canvasSurface;
const output = document.createElement('canvas');
const backdrop = document.createElement('canvas');
const backdropContext = backdrop.getContext('2d', {alpha:false,willReadFrequently:true});
const layers = new Map();
let engine;
let pending = 0;
let dirtyScene = true;
let lastFrame = 0;
let pointer = {x:innerWidth * .25, y:innerHeight * .3};
let paints = 0;

function paintText(context, node) {
  const note = node.type === 'note';
  const fontSize = note ? 18 : 27, padding = note ? 24 : 8;
  context.font = `${fontSize}px -apple-system, sans-serif`;
  context.fillStyle = note ? '#292a30' : surfaceSource.textColor(node);
  context.textBaseline = 'top';
  const width = node.w - padding * 2;
  let y = padding, line = '';
  for (const character of (node.text || '') + '\n') {
    if (character !== '\n' && context.measureText(line + character).width <= width) {
      line += character;
      continue;
    }
    if (y + fontSize > node.h) break;
    context.fillText(line, padding, y);
    y += fontSize * (note ? 1.7 : 1.5);
    line = character === '\n' ? '' : character;
  }
}
function paintNode(context, node, mediaElement) {
  context.save();
  context.translate(node.x, node.y);
  if (node.type === 'note' || node.type === 'shape') {
    context.fillStyle = node.color;
    context.beginPath();
    context.roundRect(0, 0, node.w, node.h, node.type === 'note' ? 3 : 24);
    context.fill();
  }
  if (node.type === 'note' || node.type === 'text') paintText(context, node);
  if (node.type === 'stroke') {
    context.scale(node.w / (node.originalW || node.w), node.h / (node.originalH || node.h));
    context.strokeStyle = node.color;
    context.lineWidth = 3;
    context.lineCap = context.lineJoin = 'round';
    context.beginPath();
    node.points.forEach(([x,y], index) => index ? context.lineTo(x,y) : context.moveTo(x,y));
    context.stroke();
  }
  if (node.type === 'media' && mediaElement) {
    const width = mediaElement.naturalWidth || mediaElement.videoWidth;
    const height = mediaElement.naturalHeight || mediaElement.videoHeight;
    if (width && height && (mediaElement.tagName !== 'VIDEO' || mediaElement.readyState >= 2)) {
      const scale = Math.min(node.w / width, node.h / height);
      context.beginPath();
      context.roundRect(0, 0, node.w, node.h, 12);
      context.clip();
      context.fillStyle = '#fff';
      context.fillRect(0,0,node.w,node.h);
      context.drawImage(mediaElement, (node.w-width*scale)/2, (node.h-height*scale)/2, width*scale,height*scale);
    }
  }
  context.restore();
}
function captureBoard() {
  const {nodes,view} = surfaceSource.read();
  const width = innerWidth, height = innerHeight;
  if (backdrop.width !== output.width || backdrop.height !== output.height) {
    backdrop.width = output.width;
    backdrop.height = output.height;
  }
  const ctx = backdropContext;
  ctx.setTransform(backdrop.width / width,0,0,backdrop.height / height,0,0);
  const tint = ctx.createLinearGradient(0,0,width,height);
  tint.addColorStop(0,'#151719');
  tint.addColorStop(1,'#0c1010');
  ctx.fillStyle = tint;
  ctx.fillRect(0,0,width,height);
  const light = (x,y,rx,ry,color) => {
    ctx.save();
    ctx.translate(width*x,height*y);
    ctx.scale(width*rx,height*ry);
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color+'8c');
    glow.addColorStop(1,color+'00');
    ctx.fillStyle=glow;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  };
  light(.69,.84,.34,.55,'#77282f');
  light(.17,.99,.42,.61,'#316854');
  light(.92,.16,.36,.58,'#962a2a');
  const rect = stage.getBoundingClientRect();
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.left,rect.top,rect.width,rect.height);
  ctx.clip();
  const spacing = 24 * view.z;
  const mod = (value, modulus) => ((value % modulus) + modulus) % modulus;
  ctx.fillStyle = '#b5c6c048';
  // At very low zoom the visible grid is already subpixel. The optical layer
  // omits those dots to avoid thousands of tiny circles on every pan.
  if (spacing >= 7) {
    const startX = mod(view.x + spacing / 2, spacing);
    const startY = mod(view.y + spacing / 2, spacing);
    ctx.beginPath();
    for (let x = startX; x < rect.width; x += spacing) {
      for (let y = startY; y < rect.height; y += spacing) {
        ctx.moveTo(x + .8,y);
        ctx.arc(x,y,.8,0,Math.PI*2);
      }
    }
    ctx.fill();
  }
  const media = new Map([...world.querySelectorAll('.node.media')].map(element=>[
    element.dataset.id,element.querySelector('img,video'),
  ]));
  ctx.translate(view.x,view.y);
  ctx.scale(view.z,view.z);
  for (const node of nodes) {
    const left = node.x * view.z + view.x, top = node.y * view.z + view.y;
    if (left > rect.width || top > rect.height || left + node.w*view.z < 0 || top + node.h*view.z < 0) continue;
    paintNode(ctx,node,media.get(node.id));
  }
  ctx.restore();
  engine.setBackdrop(backdrop);
  dirtyScene = false;
}
function visibleSurfaces() {
  const result = [];
  for (const element of document.querySelectorAll('[data-optic]')) {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (!rect.width || !rect.height || style.visibility === 'hidden') continue;
    const radius = Number.parseFloat(style.borderTopLeftRadius) || 0;
    result.push({element,rect,radius});
  }
  return result;
}
function layerFor(element) {
  if (!layers.has(element)) {
    const canvas = document.createElement('canvas');
    canvas.className = 'glass-optics';
    canvas.setAttribute('aria-hidden','true');
    element.append(canvas);
    element.classList.add('optic-ready');
    layers.set(element,canvas);
  }
  return layers.get(element);
}
function composite(surfaces) {
  const scaleX = output.width / innerWidth, scaleY = output.height / innerHeight;
  for (const {element,rect} of surfaces) {
    const layer = layerFor(element);
    const width = Math.max(1,Math.round(rect.width * scaleX));
    const height = Math.max(1,Math.round(rect.height * scaleY));
    if (layer.width !== width || layer.height !== height) {
      layer.width=width;
      layer.height=height;
    }
    const context = layer.getContext('2d');
    context.clearRect(0,0,width,height);
    context.drawImage(output,rect.left*scaleX,rect.top*scaleY,rect.width*scaleX,rect.height*scaleY,0,0,width,height);
    // Keep text legible over busy imported images while preserving the rim.
    const readingSurface = element.matches('#generation, #composer, #layersPanel, .parameter-sheet, dialog');
    const sampleY = Math.min(backdrop.height - 1,Math.max(0,Math.round((rect.top+rect.height/2)*scaleY)));
    const brightness = [.18,.5,.82].map(fraction=>{
      const sampleX=Math.min(backdrop.width - 1,Math.max(0,Math.round((rect.left+rect.width*fraction)*scaleX)));
      const [r,g,b]=backdropContext.getImageData(sampleX,sampleY,1,1).data;
      return (.2126*r+.7152*g+.0722*b)/255;
    });
    const adaptiveShade=Math.max(0,(Math.max(...brightness)-.48)*.74);
    const veil=Math.min(.58,(readingSurface ? .14 : .035)+adaptiveShade);
    if (veil > .04) {
      context.fillStyle = `rgba(9,12,11,${veil})`;
      const edge = Math.min(7,height * .13);
      context.beginPath();
      context.roundRect(edge,edge,Math.max(0,width-2*edge),Math.max(0,height-2*edge),Math.min(16,height/3));
      context.fill();
    }
  }
}
function paint(time) {
  pending = 0;
  if (reducedTransparency.matches || document.hidden || !engine) return;
  if (time - lastFrame < 28) {
    pending = requestAnimationFrame(paint);
    return;
  }
  lastFrame = time;
  const ratio = Math.min(devicePixelRatio,1.3,1440 / Math.max(innerWidth,innerHeight));
  if (engine.width !== innerWidth || engine.height !== innerHeight) {
    engine.resize(innerWidth,innerHeight,ratio);
    dirtyScene=true;
  }
  const surfaces = visibleSurfaces();
  if (!surfaces.length) return;
  if (dirtyScene) captureBoard();
  const drawSurfaces = (group, params) => {
    if (!group.length) return;
    engine.draw({
      bodies:group.map(({rect,radius})=>({
        x:rect.x+rect.width/2,y:rect.y+rect.height/2,w:rect.width/2,h:rect.height/2,r:radius,
      })),
      regions:group.map(({rect})=>rect),
      pointer,params,overlay:true,
    });
    composite(group);
  };
  // The backing pane and its smaller controls need their own bevels.
  // Rasterize the outer slab first, then the detached controls.
  drawSurfaces(surfaces.filter(({element})=>element.id==='generation'),panelGlass);
  drawSurfaces(surfaces.filter(({element})=>element.id!=='generation'),uiGlass);
  paints++;
}
function invalidate(scene = false) {
  dirtyScene ||= scene;
  if (!pending && engine && !document.hidden && !reducedTransparency.matches) {
    pending=requestAnimationFrame(paint);
  }
}
function removeLayers() {
  for (const [element,canvas] of layers) {
    canvas.remove();
    element.classList.remove('optic-ready');
  }
  layers.clear();
}
async function initialize() {
  if (reducedTransparency.matches || engine) return;
  try {
    engine=await GlassRenderer.create(output);
    document.body.dataset.optics='webgl2';
    invalidate(true);
  } catch (error) {
    document.body.dataset.optics='unavailable';
    console.info('玻璃光学层未启用',error.message);
  }
}
surfaceSource.listen(invalidate);
new ResizeObserver(()=>invalidate(true)).observe(stage);
for (const surface of document.querySelectorAll('[data-optic]')) {
  new ResizeObserver(()=>invalidate(false)).observe(surface);
}
document.addEventListener('pointermove',event=>{
  if (reducedMotion.matches) return;
  pointer={x:event.clientX,y:event.clientY};
  invalidate();
},{passive:true});
world.addEventListener('load',()=>invalidate(true),true);
world.addEventListener('timeupdate',()=>invalidate(true),true);
document.addEventListener('visibilitychange',()=>invalidate(true));
addEventListener('resize',()=>invalidate(true));
reducedTransparency.addEventListener('change',()=>{
  if (reducedTransparency.matches) removeLayers();
  else if (engine) invalidate(true);
  else initialize();
});
output.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  removeLayers();
  engine=null;
  document.body.dataset.optics='paused';
});
output.addEventListener('webglcontextrestored',initialize);
window.glassSurfaceStats = () => ({surfaces:layers.size,paints});
initialize();
