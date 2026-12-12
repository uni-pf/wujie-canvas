'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
// All glyphs share a 24-unit grid and inherit the control's color.
const icons = {
  panel: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M14.5 5v14"/>',
  sliders: '<path d="M4 7h6m4 0h6M4 12h2m4 0h10M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>',
  send: '<path d="M12 19V5m-5 5 5-5 5 5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  canvas: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 13V8h5m3 3v5h-5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  reference: '<path d="M8 4H6a2 2 0 0 0-2 2v2m12-4h2a2 2 0 0 1 2 2v2M4 16v2a2 2 0 0 0 2 2h2m12-4v2a2 2 0 0 1-2 2h-2m-8-8h8m-4-4v8"/>',
  undo: '<path d="m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3"/>',
  export: '<path d="M8 10H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2M12 14V3m-3.5 3.5L12 3l3.5 3.5"/>',
  download: '<path d="M12 3.5v11m-4-4 4 4 4-4M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  settings: '<path d="m10 3-.6 2.4-2 .9-2.2-.9L3 9.2l1.8 1.6v2.4L3 14.8l2.2 3.8 2.2-.9 2 .9.6 2.4h4l.6-2.4 2-.9 2.2.9 2.2-3.8-1.8-1.6v-2.4L21 9.2l-2.2-3.8-2.2.9-2-.9L14 3z"/><circle cx="12" cy="12" r="3"/>',
  cursor: '<path class="glyph-tint" d="M5 3.5v16l4.4-4.5 3.1 5.2 2.9-1.7-3-5.1 6.1-.6z"/>',
  hand: '<path d="M8 13.5v-7a1.5 1.5 0 0 1 3 0V4.8a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v5.5a6.5 6.5 0 0 1-6.5 6.5h-1.2a6.1 6.1 0 0 1-4.9-2.5l-3.2-4.2a1.7 1.7 0 0 1 2.6-2.1zM11 6.5v4.4M14 6v4.9m3-1.9v2.6"/>',
  pen: '<path d="m5 15-1 5 5-1L19.7 8.3a2.8 2.8 0 0 0-4-4L5 15Zm8.8-8.8 4 4M5 15l4 4"/>',
  note: '<path d="M18 3.8H6a2 2 0 0 0-2 2v12.4a2 2 0 0 0 2 2h7l7-7V5.8a2 2 0 0 0-2-2Z"/><path class="glyph-tint" d="M13 20.2v-5a2 2 0 0 1 2-2h5"/><path d="M8 8h8m-8 4h3"/>',
  text: '<path d="M5 7V4.5h14V7M12 4.5v15m-3 0h6"/>',
  shape: '<path d="M13.5 10.8a5.4 5.4 0 1 1-3.7 6.7"/><rect class="glyph-tint" x="3.5" y="3.5" width="10" height="10" rx="2"/>',
  photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m4 16 4.4-4.5 4.1 4 2.6-2.5 5 5"/><circle cx="15.8" cy="8.8" r="1" fill="currentColor" stroke="none"/>',
  importMedia: '<path d="M12.5 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5m-15.5 4 4.4-4.5 4.4 4.5 2.4-2.2L20 17M18 3v7m-3.5-3.5h7"/>',
  sparkles: '<path class="glyph-tint" d="M10 4.5a8.4 8.4 0 0 0 6.5 7A8.4 8.4 0 0 0 10 19a8.4 8.4 0 0 0-6.5-7.5A8.4 8.4 0 0 0 10 4.5Z"/><path d="M18.5 3v6m-3-3h6m-2 9v5m-2.5-2.5h5"/>',
  close: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  video: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path class="glyph-tint" d="m10 8.5 5 3.5-5 3.5z"/>',
  plus: '<path d="M12 5.5v13m-6.5-6.5h13"/>',
  minus: '<path d="M5.5 12h13"/>',
  fit: '<path d="M4 9V6a2 2 0 0 1 2-2h3m6 0h3a2 2 0 0 1 2 2v3m0 6v3a2 2 0 0 1-2 2h-3m-6 0H6a2 2 0 0 1-2-2v-3"/><rect class="glyph-tint" x="8.5" y="8.5" width="7" height="7" rx="1"/>',
  copy: '<path d="M15.5 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2"/><rect class="glyph-tint" x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/>',
  layers: '<path class="glyph-tint" d="m12 3.8 8.6 4.6-8.6 4.7-8.6-4.7z"/><path d="m3.4 12.5 8.6 4.6 8.6-4.6m-17.2 4L12 21l8.6-4.5"/>',
  front: '<path d="M9 8.5H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1.5"/><rect class="glyph-tint" x="9" y="4" width="11" height="12" rx="2"/><path d="M14.5 12.5v-5m-2 2 2-2 2 2"/>',
  trash: '<path d="M4 6.5h16M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5m-9 0 .7 12a2 2 0 0 0 2 1.9h6.6a2 2 0 0 0 2-1.9l.7-12M10 10v6m4-6v6"/>',
  folder: '<path class="glyph-tint" d="M4.5 9V6a1.5 1.5 0 0 1 1.5-1.5h4l2 2h6a1.5 1.5 0 0 1 1.5 1.5v1.5"/><path d="M4.4 10h14.9a1 1 0 0 1 1 1.2l-1.5 6.5a2 2 0 0 1-2 1.5H6.1a2 2 0 0 1-2-1.6l-.8-6.5A1 1 0 0 1 4.4 10Z"/>',
  clock: '<path d="M4 10a8.1 8.1 0 1 1 1.1 7.2M4 5.8V10h4.2M12 7.8v4.5l3 1.8"/>',
  boardFile: '<path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9zm0 0V9H19"/><rect class="glyph-tint" x="8.5" y="12" width="7" height="5" rx="1"/>',
};
function svg(name) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
}
for (const element of $$('[data-icon]')) {
  element.insertAdjacentHTML('afterbegin', svg(element.dataset.icon));
}
const uid=()=>crypto.randomUUID();
let board={name:'我的灵感画布',nodes:[],view:{x:0,y:0,z:1}},selected=null,tool='select',space=false,gesture=null,history=[],future=[],savingTimer,saveChain=Promise.resolve(),kind='image',modelList=[],submitting=false;
const viewport = $('#viewport');
const world = $('#world');
const compactCanvas = matchMedia('(max-width: 720px)');
const referenceLimit = 4, referenceFileLimit = 20 * 1024 * 1024;
const referenceType = /^image\/(png|jpeg|webp)$/i;
let references = [], nextReference = 1, picking = false, pickOnCanvas = false, uploadingReferences = false;
let opticalInvalidation = () => {};
window.canvasSurface = {
  read: () => board,
  textColor: canvasTextColor,
  listen: callback => { opticalInvalidation = callback; },
};
async function api(path,body){const r=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error||'请求失败');return d}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function snapshot(){return JSON.stringify(board)}
function checkpoint(){history.push(snapshot());if(history.length>60)history.shift();future=[];updateUndo()}
function updateUndo(){$('#undo').disabled=!history.length;$('#redo').disabled=!future.length}
function save(){clearTimeout(savingTimer);$('#saveState').textContent='正在保存…';savingTimer=setTimeout(()=>{const copy=JSON.parse(snapshot());saveChain=saveChain.catch(()=>{}).then(()=>api('/api/board',copy)).then(()=>$('#saveState').textContent='已保存到本机').catch(()=>{$('#saveState').textContent='保存失败';toast('无法保存，请检查本地服务')})},350)}
function transform(){const v=board.view;world.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.z})`;viewport.style.backgroundSize=`${24*v.z}px ${24*v.z}px`;viewport.style.backgroundPosition=`${v.x}px ${v.y}px`;$('#zoomValue').textContent=Math.round(v.z*100)+'%';opticalInvalidation(true)}
function point(x,y){const v=board.view;return{x:(x-v.x)/v.z,y:(y-v.y)/v.z}}
function canvasArea() {
  const rect = viewport.getBoundingClientRect();
  const margin = compactCanvas.matches ? 14 : 27;
  const left = rect.left + margin;
  const top = $('.topbar').getBoundingClientRect().bottom + 46;
  const bottom = $('.view-controls').getBoundingClientRect().top - 18;
  return {
    left, top,
    width: Math.max(1, rect.width - margin * 2),
    height: Math.max(1, bottom - top),
  };
}
function canvasCenter() {
  const {left, top, width, height} = canvasArea();
  return {x: left + width / 2, y: top + height / 2};
}
function center() {
  const {x, y} = canvasCenter();
  return point(x, y);
}
function setTool(value) {
  tool = value;
  viewport.className = value;
  for (const button of $$('[data-tool]')) {
    const active = button.dataset.tool === value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
  }
}
function select(id) {
  selected = id;
  for (const element of $$('.node')) element.classList.toggle('selected', element.dataset.id === id);
  for (const handle of $$('.resize')) handle.remove();
  const node = board.nodes.find(item => item.id === id);
  $('#selectionBar').classList.toggle('hidden', !node);
  $('#useReference').classList.toggle('hidden', !isReferenceImage(node));
  if (node) {
    const element = $(`[data-id="${id}"]`);
    if (element) {
      const handle = document.createElement('div');
      handle.className = 'resize';
      element.append(handle);
    }
    $('#selectedKind').textContent = node.type === 'media'
      ? (node.mediaKind === 'video' ? '视频' : '图片')
      : {note:'便笺', text:'文字', shape:'形状', stroke:'笔迹'}[node.type];
    $('#editSelected').classList.toggle('hidden', !['note','text'].includes(node.type));
    $('#nodeColor').value = node.color || '#fff2aa';
    $('#nodeColor').hidden = node.type === 'media';
    $('#download').classList.toggle('hidden', node.type !== 'media');
  }
  renderLayers();
  opticalInvalidation(false);
}
function beginTextEdit(text) {
  if (!text || text.isContentEditable) return;
  checkpoint();
  text.contentEditable = 'true';
  text.focus();
  const range = document.createRange();
  range.selectNodeContents(text);
  const selection = getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
$('#editSelected').onclick = () => beginTextEdit($(`[data-id="${selected}"] .editable`));
// The historic default ink remains dark in exported files.
function canvasTextColor(node) {
  return node.color === '#333c4c' ? '#edf2ef' : node.color;
}
function render(){world.replaceChildren();for(const n of board.nodes){const el=document.createElement('div');el.className='node '+n.type;el.dataset.id=n.id;Object.assign(el.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'});
if(n.type==='note'||n.type==='shape')el.style.background=n.color;
if(n.type==='text')el.style.color=canvasTextColor(n);
if(n.type==='note'||n.type==='text'){const text=document.createElement('div');text.className='editable';text.textContent=n.text;el.append(text);text.ondblclick=e=>{e.stopPropagation();beginTextEdit(text);};text.onblur=()=>{text.contentEditable='false';n.text=text.textContent;renderLayers();save()};text.oninput=()=>{n.text=text.textContent;opticalInvalidation(true);save()}}
if(n.type==='media'){const media=document.createElement(n.mediaKind==='video'?'video':'img');media.src=n.url;media.draggable=false;if(n.mediaKind==='video'){media.controls=true;media.preload='metadata'}else media.alt=n.name||'画布图片';el.append(media)}
if(n.type==='stroke'){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox',`0 0 ${n.originalW||n.w} ${n.originalH||n.h}`);const p=document.createElementNS(s.namespaceURI,'polyline');p.setAttribute('points',n.points.map(p=>p.join(',')).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke',n.color);p.setAttribute('stroke-width','3');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');s.append(p);el.append(s)}world.append(el)}transform();$('#welcome').classList.toggle('hidden',!!board.nodes.length);$('#boardName').value=board.name;select(selected);updateUndo()}
function renderLayers() {
  const list = $('#layerList');
  list.replaceChildren();
  $('#nodeCount').textContent = board.nodes.length;
  if (!board.nodes.length) {
    const empty = document.createElement('p');
    empty.className = 'muted layer-empty';
    empty.textContent = '添加的素材、文字和便笺会显示在这里。';
    list.append(empty);
  }
  for (const node of [...board.nodes].reverse()) {
    const button = document.createElement('button');
    const icon = {text: 'text', note: 'note', shape: 'shape', stroke: 'pen'};
    button.className = 'layer';
    button.classList.toggle('active', selected === node.id);
    button.setAttribute('aria-pressed', selected === node.id);
    button.innerHTML = svg(node.type === 'media' ? (node.mediaKind === 'video' ? 'video' : 'photo') : icon[node.type]);
    const label = document.createElement('span');
    label.textContent = node.text || node.name || ({shape: '形状', stroke: '画笔笔触'}[node.type]) || '素材';
    button.append(label);
    button.onclick = () => {
      select(node.id);
      if (compactCanvas.matches) setLayersOpen(false);
      const {x, y} = canvasCenter();
      const view = board.view;
      view.x = x - (node.x + node.w / 2) * view.z;
      view.y = y - (node.y + node.h / 2) * view.z;
      transform();
      save();
    };
    list.append(button);
  }
}
function nextPlacement(w, h) {
  const centerPoint = center();
  const x = centerPoint.x - w / 2, y = centerPoint.y - h / 2;
  const visible = canvasArea();
  const min = point(visible.left, visible.top);
  const max = point(visible.left + visible.width, visible.top + visible.height);
  const gap = 16 / board.view.z;
  const candidates = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  for (const [column,row] of candidates) {
    const px = x + column * (w + gap), py = y + row * (h + gap);
    if (px < min.x || px + w > max.x || py < min.y || py + h > max.y) continue;
    if (board.nodes.every(n => px + w + gap <= n.x || n.x + n.w + gap <= px || py + h + gap <= n.y || n.y + n.h + gap <= py)) {
      return {x:px,y:py};
    }
  }
  const offset = board.nodes.length % 6 * 18 / board.view.z;
  return {x:x + offset, y:y + offset};
}
function add(type, props = {}) {
  checkpoint();
  const {w = 240, h = 200} = props;
  const position = props.x === undefined || props.y === undefined ? nextPlacement(w,h) : {x:props.x,y:props.y};
  const node = {
    id:uid(), type, ...position, w, h,
    color:{text:'#333c4c', shape:'#dceaff'}[type] || '#fff2aa',
    text:{note:'双击写下你的想法', text:'双击编辑文字'}[type] || '',
    ...props,
  };
  board.nodes.push(node);
  selected = node.id;
  setTool('select');
  render();
  save();
  return node;
}

function setLayersOpen(open) {
  $('#layersPanel').classList.toggle('hidden', !open);
  $('#layersToggle').setAttribute('aria-expanded', open);
  if (open && compactCanvas.matches) setStudioOpen(false);
  opticalInvalidation(false);
}
function setStudioOpen(open) {
  $('#generation').classList.toggle('hidden', !open);
  document.body.classList.toggle('studio-open', open);
  $('#generateToggle').setAttribute('aria-expanded', open);
  if (open && compactCanvas.matches) setLayersOpen(false);
  opticalInvalidation(true);
}
$('#note').onclick = $('#firstNote').onclick = () => add('note');
$('#text').onclick = () => add('text', {w: 340, h: 90});
$('#shape').onclick = () => add('shape', {w: 220, h: 160});
$('#firstUpload').onclick = () => $('#fileInput').click();
for (const button of $$('[data-tool]')) button.onclick = () => setTool(button.dataset.tool);
$('#layersToggle').onclick = () => setLayersOpen($('#layersPanel').classList.contains('hidden'));
$('#closeLayers').onclick = () => {
  setLayersOpen(false);
  $('#layersToggle').focus();
};
$('#generateToggle').onclick = () => {
  setPicking(false);
  setStudioOpen($('#generation').classList.contains('hidden'));
};
$('#closeGeneration').onclick = () => {
  setPicking(false);
  setStudioOpen(false);
  $('#generateToggle').focus();
};
setStudioOpen(!compactCanvas.matches);
$('#boardName').onchange=e=>{checkpoint();board.name=e.target.value||'未命名画布';save()};
$('#undo').onclick=()=>{if(!history.length)return;future.push(snapshot());board=JSON.parse(history.pop());selected=null;render();save()};$('#redo').onclick=()=>{if(!future.length)return;history.push(snapshot());board=JSON.parse(future.pop());selected=null;render();save()};
function remove(){if(!selected)return;checkpoint();board.nodes=board.nodes.filter(n=>n.id!==selected);selected=null;render();save()}
$('#delete').onclick=remove;$('#duplicate').onclick=()=>{const n=board.nodes.find(n=>n.id===selected);if(n)add(n.type,{...structuredClone(n),id:uid(),x:n.x+30,y:n.y+30})};$('#front').onclick=()=>{checkpoint();const i=board.nodes.findIndex(n=>n.id===selected);if(i<0)return;board.nodes.push(board.nodes.splice(i,1)[0]);render();save()};$('#nodeColor').onchange=e=>{checkpoint();const n=board.nodes.find(n=>n.id===selected);if(n)n.color=e.target.value;render();save()};
viewport.addEventListener('pointerdown', event => {
  if (gesture || event.button > 1 || event.target.closest('[contenteditable="true"]')) return;
  const element = event.target.closest('.node');
  const p = point(event.clientX, event.clientY);
  if (event.button === 1 || space || tool === 'hand') {
    gesture = {kind:'pan', x:event.clientX, y:event.clientY, view:{...board.view}};
  } else if (tool === 'pen') {
    gesture = {kind:'draw', points:[[p.x,p.y]]};
    select(null);
  } else if (element) {
    select(element.dataset.id);
    if (event.target.closest('video')) return;
    const node = board.nodes.find(item => item.id === selected);
    gesture = {kind:event.target.classList.contains('resize') ? 'resize' : 'move', x:p.x, y:p.y, node, start:{...node}};
  } else {
    select(null);
  }
  if (gesture) {
    gesture.pointerId = event.pointerId;
    if (gesture.kind === 'pan' || gesture.kind === 'draw') viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
});
viewport.addEventListener('pointermove', event => {
  const g = gesture;
  if (!g || g.pointerId !== event.pointerId) return;
  const p = point(event.clientX,event.clientY);
  if (g.kind === 'pan') {
    board.view.x = g.view.x + event.clientX - g.x;
    board.view.y = g.view.y + event.clientY - g.y;
    transform();
  } else if (g.kind === 'draw') {
    if (!g.changed) { checkpoint(); g.changed = true; }
    g.points.push([p.x,p.y]);
    let preview = $('#liveStroke');
    if (!preview) {
      preview = document.createElementNS('http://www.w3.org/2000/svg','svg');
      preview.id = 'liveStroke';
      preview.style.cssText = 'position:absolute;width:1px;height:1px;overflow:visible';
      preview.innerHTML = '<polyline fill="none" stroke="#4779ac" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      world.append(preview);
    }
    preview.firstChild.setAttribute('points',g.points.map(pair => pair.join(',')).join(' '));
  } else {
    const dx = p.x - g.x, dy = p.y - g.y;
    if (!g.changed) {
      if (Math.hypot(dx,dy) * board.view.z < 3) return;
      checkpoint();
      viewport.setPointerCapture(event.pointerId);
      g.changed = true;
    }
    const node = g.node;
    if (g.kind === 'move') {
      node.x = g.start.x + dx;
      node.y = g.start.y + dy;
    } else {
      node.w = Math.max(40,g.start.w + dx);
      node.h = Math.max(40,g.start.h + dy);
    }
    const element = $(`[data-id="${node.id}"]`);
    Object.assign(element.style,{left:node.x+'px',top:node.y+'px',width:node.w+'px',height:node.h+'px'});
    opticalInvalidation(true);
  }
});
function endGesture(){if(!gesture)return;const g=gesture;gesture=null;if(g.kind==='draw'){if(g.points.length>1){const xs=g.points.map(p=>p[0]),ys=g.points.map(p=>p[1]),x=Math.min(...xs)-3,y=Math.min(...ys)-3,w=Math.max(6,Math.max(...xs)-x+3),h=Math.max(6,Math.max(...ys)-y+3);board.nodes.push({id:uid(),type:'stroke',x,y,w,h,originalW:w,originalH:h,points:g.points.map(p=>[p[0]-x,p[1]-y]),color:'#4779ac'})}render()}save()}
for (const type of ['pointerup','pointercancel']) {
  window.addEventListener(type,event=>{
    const g = gesture;
    if (g?.pointerId !== event.pointerId) return;
    const clicked = type === 'pointerup' && g.kind === 'move' && !g.changed &&
      event.target.closest?.('.node')?.dataset.id === g.node.id;
    endGesture();
    if (clicked && picking && isReferenceImage(g.node)) referenceNode(g.node);
  });
}
function zoom(f, {x, y} = canvasCenter()){const p=point(x,y),v=board.view;v.z=Math.min(4,Math.max(.15,v.z*f));v.x=x-p.x*v.z;v.y=y-p.y*v.z;transform();save()}
viewport.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.006), {x: e.clientX, y: e.clientY});else{board.view.x-=e.deltaX;board.view.y-=e.deltaY;transform();save()}},{passive:false});$('#zoomIn').onclick=()=>zoom(1.2);$('#zoomOut').onclick=()=>zoom(1/1.2);$('#zoomValue').onclick=()=>zoom(1/board.view.z);
$('#fit').onclick = () => {
  if (board.nodes.length) {
    const content = bounds();
    const {left, top, width, height} = canvasArea();
    const z = Math.min(1.5, Math.max(.15, Math.min(width / content.w, height / content.h)));
    board.view = {
      z,
      x: left + (width - content.w * z) / 2 - content.x * z,
      y: top + (height - content.h * z) / 2 - content.y * z,
    };
  } else {
    board.view = {x: 0, y: 0, z: 1};
  }
  transform();
  save();
};
function bounds(){const ns=board.nodes,x=Math.min(...ns.map(n=>n.x)),y=Math.min(...ns.map(n=>n.y));return{x,y,w:Math.max(...ns.map(n=>n.x+n.w))-x,h:Math.max(...ns.map(n=>n.y+n.h))-y}}
window.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,[contenteditable="true"]')||$('dialog[open]'))return;if(e.code==='Space'&&!e.target.closest('button,summary')){space=true;e.preventDefault()}const mod=e.metaKey||e.ctrlKey;if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click();return}if(mod&&e.key.toLowerCase()==='d'){e.preventDefault();$('#duplicate').click();return}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}if(e.key==='Escape'){select(null);setTool('select')}if(!mod){const map={v:()=>setTool('select'),h:()=>setTool('hand'),p:()=>setTool('pen'),n:()=>$('#note').click(),t:()=>$('#text').click(),s:()=>$('#shape').click()};map[e.key.toLowerCase()]?.()}});window.addEventListener('keyup',e=>{if(e.code==='Space')space=false});window.onblur=()=>{space=false;endGesture()};
async function uploadMedia(file) {
  const response = await fetch('/api/upload',{method:'POST',headers:{'Content-Type':file.type},body:file});
  const data = await response.json();
  if (!response.ok) throw Error(data.error || '上传失败');
  return data.url;
}
async function uploadFiles(files,at){let i=0;for(const file of files){if(!/^(image|video)\//.test(file.type)){toast('请选择图片或视频');continue}try{const url=await uploadMedia(file);let w=320,h=220;if(file.type.startsWith('image')){const img=new Image;img.src=url;await img.decode();h=w*img.naturalHeight/img.naturalWidth}const position=at?{x:at.x+i*30,y:at.y+i*30}:{};add('media',{url,mediaKind:file.type.startsWith('video')?'video':'image',name:file.name,...position,w,h});i++}catch(e){toast(e.message)}}}
$('#upload').onclick=()=>$('#fileInput').click();$('#fileInput').onchange=e=>{uploadFiles(e.target.files);e.target.value=''};const canvasShell = $('#canvasShell');
canvasShell.ondragover = event => {
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  canvasShell.classList.add('drop-active');
};
canvasShell.ondragleave = event => {
  if (!canvasShell.contains(event.relatedTarget)) canvasShell.classList.remove('drop-active');
};
canvasShell.ondrop = event => {
  if (!event.dataTransfer.files.length) return;
  event.preventDefault();
  canvasShell.classList.remove('drop-active');
  uploadFiles(event.dataTransfer.files,point(event.clientX,event.clientY));
};window.addEventListener('paste',e=>{if(e.target.closest('input,textarea,[contenteditable="true"]'))return;const files=[...e.clipboardData.files];if(files.length){e.preventDefault();uploadFiles(files)}});
function downloadFile(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$('#download').onclick=async()=>{const n=board.nodes.find(n=>n.id===selected);if(n?.url)downloadFile(await(await fetch(n.url)).blob(),n.name||'画布素材.png')};
$('#export').onclick=()=>$('#exportDialog').showModal();$$('.close-dialog').forEach(e=>e.onclick=()=>e.closest('dialog').close());
async function dataURL(url){return new Promise(async(resolve,reject)=>{try{const b=await(await fetch(url)).blob(),r=new FileReader;r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(b)}catch(e){reject(e)}})}
$('#exportJSON').onclick=async()=>{try{const copy=structuredClone(board);for(const n of copy.nodes)if(n.type==='media')n.url=await dataURL(n.url);downloadFile(new Blob([JSON.stringify({format:'boundless-canvas',version:1,...copy})],{type:'application/json'}),board.name+'.json');$('#exportDialog').close();toast('画布已导出，包含全部素材')}catch(e){toast('导出失败：'+e.message)}};
$('#importBoard').onclick=()=>$('#boardInput').click();$('#boardInput').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.format!=='boundless-canvas'||!Array.isArray(d.nodes)||d.nodes.some(n=>!['note','text','shape','stroke','media'].includes(n.type)||![n.x,n.y,n.w,n.h].every(Number.isFinite)))throw Error('不是有效的画布文件');for(const n of d.nodes){if(n.type==='media'&&!/^data:(image|video)\//.test(n.url))throw Error('素材必须包含在画布文件内')}checkpoint();board={name:d.name||'导入画布',nodes:d.nodes,view:d.view||{x:0,y:0,z:1}};selected=null;render();save();toast('画布已打开')}catch(err){toast(err.message)}e.target.value=''};
$('#exportPNG').onclick=async()=>{if(!board.nodes.length)return toast('画布还是空的，先添加一些内容');try{const b=bounds(),scale=Math.min(2,4096/Math.max(b.w+80,b.h+80)),c=document.createElement('canvas');c.width=Math.ceil((b.w+80)*scale);c.height=Math.ceil((b.h+80)*scale);const ctx=c.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#f6f7f9';ctx.fillRect(0,0,c.width/scale,c.height/scale);ctx.translate(40-b.x,40-b.y);for(const n of board.nodes){ctx.save();ctx.translate(n.x,n.y);if(['note','shape'].includes(n.type)){ctx.fillStyle=n.color;ctx.beginPath();ctx.roundRect(0,0,n.w,n.h,n.type==='shape'?24:2);ctx.fill()}if(n.type==='text'||n.type==='note'){ctx.fillStyle=n.type==='text'?n.color:'#292a30';const size=n.type==='text'?27:18,pad=n.type==='text'?8:24;ctx.font=`${size}px -apple-system, sans-serif`;ctx.textBaseline='top';let line='',y=pad;for(const ch of (n.text||'')+'\n'){if(ch==='\n'||ctx.measureText(line+ch).width>n.w-pad*2){if(y+size<=n.h)ctx.fillText(line,pad,y);y+=size*1.7;line=ch==='\n'?'':ch}else line+=ch}}if(n.type==='media'){const el=$(`[data-id="${n.id}"] ${n.mediaKind==='video'?'video':'img'}`);if(n.mediaKind!=='video'||el.readyState>=2){const iw=el.naturalWidth||el.videoWidth,ih=el.naturalHeight||el.videoHeight,r=Math.min(n.w/iw,n.h/ih);ctx.drawImage(el,(n.w-iw*r)/2,(n.h-ih*r)/2,iw*r,ih*r)}else{ctx.fillStyle='#dce3ed';ctx.fillRect(0,0,n.w,n.h);ctx.fillStyle='#596374';ctx.fillText('视频：'+(n.name||'素材'),12,30)}}if(n.type==='stroke'){ctx.scale(n.w/(n.originalW||n.w),n.h/(n.originalH||n.h));ctx.strokeStyle=n.color;ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();n.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke()}ctx.restore()}c.toBlob(blob=>downloadFile(blob,board.name+'.png'));$('#exportDialog').close()}catch(e){toast('图片导出失败：'+e.message)}};
let modelLoadError = '';
function showKeyStatus(input, status, connection, emptyHint) {
  const state = connection || {};
  $(input).placeholder = state.configured ? '已保存，留空可保留' : emptyHint;
  $(status).textContent = state.error || (state.configured ? '已读取 '+state.count+' 个图片模型' : '未配置');
}
async function loadModels() {
  try {
    const {models,connections} = await api('/api/models');
    modelList = models;
    showKeyStatus('#apiKey','#defaultKeyStatus',connections.default,'粘贴 GPT 图像 Key');
    showKeyStatus('#bananaKey','#bananaKeyStatus',connections.banana,'粘贴 Banana 生图分组的 Key');
    showKeyStatus('#seedreamKey','#seedreamKeyStatus',connections.seedream,'粘贴共同演示的即梦 Key');
    const imageCount = models.filter(model=>model.kind==='image').length;
    const errors = Object.values(connections).filter(connection=>connection.error);
    const configured = Object.values(connections).some(connection=>connection.configured);
    modelLoadError = imageCount ? '' : configured ? (errors[0]?.error || '当前 Key 没有可用的图片模型') : '请先在连接设置中保存 API Key';
    $('#connection').textContent = imageCount ? (errors.length ? '部分已连接' : '已连接') : (configured ? '连接失败' : '未连接');
    $('#connection').className = imageCount ? 'status ok' : 'status';
    $('#configStatus').textContent = imageCount ? '已读取 '+imageCount+' 个图片模型' : modelLoadError;
  } catch (error) {
    modelList = [];
    modelLoadError = error.message;
    $('#connection').textContent = '连接失败';
    $('#connection').className = 'status';
    $('#configStatus').textContent = error.message;
  }
  updateModels();
}
const imageSizes = [['1:1','1024x1024'],['3:2','1536x1024'],['2:3','1024x1536']];
function chooseOptions(element, items, preferred) {
  const before = element.value;
  element.replaceChildren(...items.map(([label,value])=>new Option(label,value)));
  if (items.some(([,value])=>String(value)===before)) element.value = before;
  else if (preferred !== undefined) element.value = preferred;
}
function updatePrice() {
  const model = modelList.find(item => item.id === $('#model').value);
  const price = model?.prices?.[$('#resolution').value];
  $('#videoPricing').textContent = price ? '目录标价 ' + price.amount + ' / ' + (price.unit==='second'?'秒':'次') : '';
}
function updateCapabilities() {
  const model = modelList.find(item=>item.id===$('#model').value);
  const seedream = model?.connection === 'seedream';
  $('#seedreamCapabilities').classList.toggle('hidden',!seedream);
  if (seedream) {
    chooseOptions($('#size'),model.ratios.map(ratio=>[ratio,ratio]),'1:1');
    chooseOptions($('#seedreamResolution'),model.resolutions.map(size=>[size,size]),'1K');
  }
  if (kind === 'image') {
    if (!seedream) chooseOptions($('#size'),imageSizes,'1024x1024');
  } else {
    chooseOptions($('#size'),(model?.ratios||[]).map(value=>[value,value]),model?.default_ratio);
    chooseOptions($('#resolution'),(model?.resolutions||[]).map(value=>[value,value]),model?.default_resolution);
    chooseOptions($('#duration'),(model?.durations||[]).map(value=>[value+' 秒',value]),model?.default_duration);
    updatePrice();
  }
  $('#modelHint').textContent = modelLoadError || (seedream ? '共同演示 · 参考图单张限 10 MB，合计限 30 MB' :
    kind === 'video' ? '当前 Key 的视频生成权限待验证' : modelList.filter(item=>item.kind==='image').length+' 个图片模型');
  opticalInvalidation(false);
}
function updateSend() {
  $('#generate').disabled = submitting || uploadingReferences || kind !== 'image' || !$('#model').value || !$('#prompt').value.trim();
  $('#generate').setAttribute('aria-busy',submitting);
}
function isReferenceImage(node) {
  return node?.type === 'media' && node.mediaKind !== 'video';
}
function setPicking(active) {
  picking = active && kind === 'image' && references.length < referenceLimit;
  if (!picking) pickOnCanvas = false;
  $('#pickReference').setAttribute('aria-pressed',picking);
  $('#canvasShell').classList.toggle('reference-picking',picking);
  $('#canvasReferenceHint').classList.toggle('hidden',!(picking && pickOnCanvas));
  updateReferenceHint();
}
function updateReferenceHint() {
  $('#referenceHint').textContent = kind !== 'image' ? '参考图用于图片生成。' :
    uploadingReferences ? '正在准备参考图…' :
    references.length === referenceLimit ? '已添加 4 张参考图。' :
    picking ? '点击画布图片即可引用 · Esc 退出' :
    references.length ? '点缩略图可将编号写入描述。' : '点输入框后可引用画布图片，也可粘贴或拖入。';
}
function renderReferences() {
  const list = $('#referenceList');
  list.replaceChildren();
  list.classList.toggle('hidden',!references.length || kind !== 'image');
  references.forEach(ref => {
    const chip = document.createElement('div');
    chip.className = 'reference-chip';
    const mention = document.createElement('button');
    mention.type = 'button';
    mention.title = '插入 '+ref.label+' · '+ref.name;
    mention.setAttribute('aria-label','在描述中插入'+ref.label);
    const image = new Image();
    image.src = ref.url;
    image.alt = '';
    const label = document.createElement('span');
    label.textContent = ref.label;
    mention.append(image,label);
    mention.onpointerdown = event => event.preventDefault();
    mention.onclick = () => {
      const prompt = $('#prompt');
      const start = prompt.selectionStart, end = prompt.selectionEnd;
      const prefix = start && /[a-z\d]$/i.test(prompt.value.slice(0,start)) ? ' ' : '';
      const suffix = /^[a-z\d]/i.test(prompt.value.slice(end)) ? ' ' : '';
      prompt.setRangeText(prefix+ref.label+suffix,start,end,'end');
      prompt.focus();
      updateSend();
    };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'reference-remove';
    remove.title = remove.ariaLabel = '移除'+ref.label;
    remove.innerHTML = svg('close');
    remove.onclick = () => {
      references = references.filter(item => item !== ref);
      renderReferences();
      $('#addReference').focus();
    };
    chip.append(mention,remove);
    list.append(chip);
  });
  const disabled = kind !== 'image' || references.length === referenceLimit || uploadingReferences;
  $('#addReference').disabled = disabled;
  $('#pickReference').disabled = disabled;
  if (references.length === referenceLimit) setPicking(false);
  updateReferenceHint();
  updateSend();
  opticalInvalidation(false);
}
function addReference({url,name}) {
  if (references.some(ref=>ref.url === url)) { toast('这张图片已在参考列表中'); return; }
  if (references.length >= referenceLimit) { toast('最多可添加 4 张参考图'); return; }
  if (!/^\/media\/[a-f0-9]{32}\.(png|jpe?g|webp)$/i.test(url) && !/^data:image\/(png|jpeg|webp)[;,]/i.test(url)) {
    toast('参考图仅支持 PNG、JPEG 和 WebP');
    return;
  }
  references.push({url,name:(name || '参考图片').slice(0,180),label:'图'+nextReference++});
  renderReferences();
}
function referenceNode(node) {
  if (!isReferenceImage(node) || uploadingReferences) return;
  if (kind !== 'image') {
    $('#kindSelect').value = kind = 'image';
    updateModels();
  }
  const onCanvas = pickOnCanvas;
  setStudioOpen(true);
  if (onCanvas) setPicking(false);
  addReference(node);
}
async function uploadReferences(files) {
  if (kind !== 'image' || uploadingReferences) return;
  uploadingReferences = true;
  renderReferences();
  try {
    for (const file of files) {
      if (references.length >= referenceLimit) { toast('最多可添加 4 张参考图'); break; }
      if (!referenceType.test(file.type) || !file.size || file.size > referenceFileLimit) {
        toast('请选择 20 MB 以内的 PNG、JPEG 或 WebP 图片');
        continue;
      }
      try { addReference({url:await uploadMedia(file),name:file.name}); }
      catch (error) { toast(error.message); }
    }
  } finally {
    uploadingReferences = false;
    renderReferences();
  }
}
$('#prompt').onfocus = $('#prompt').onpointerdown = () => {
  if (!compactCanvas.matches && tool === 'select') setPicking(true);
};
$('#pickReference').onclick = () => {
  const active = compactCanvas.matches || !picking;
  if (active) setTool('select');
  pickOnCanvas = active && compactCanvas.matches;
  setPicking(active);
  if (pickOnCanvas) setStudioOpen(false);
};
$('#useReference').onclick = () => referenceNode(board.nodes.find(node=>node.id===selected));
$('#addReference').onclick = () => $('#referenceInput').click();
$('#referenceInput').onchange = event => {
  const files = [...event.target.files];
  event.target.value = '';
  uploadReferences(files);
};
$('#composer').onpaste = event => {
  const files = [...event.clipboardData.files];
  if (!files.length || kind !== 'image') return;
  event.preventDefault();
  event.stopPropagation();
  uploadReferences(files);
};
$('#composer').ondragover = event => {
  if (kind !== 'image' || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  $('#composer').classList.add('reference-drop');
};
$('#composer').ondragleave = event => {
  if (!$('#composer').contains(event.relatedTarget)) $('#composer').classList.remove('reference-drop');
};
$('#composer').ondrop = event => {
  const files = [...event.dataTransfer.files];
  if (!files.length || kind !== 'image') return;
  event.preventDefault();
  $('#composer').classList.remove('reference-drop');
  uploadReferences(files);
};
document.addEventListener('pointerdown',event => {
  if (picking && !pickOnCanvas && !event.target.closest('#composer,#viewport .node.media')) setPicking(false);
},true);
window.addEventListener('keydown',event => {
  if (event.key !== 'Escape' || !picking || $('dialog[open]') || $('#composeParams').open) return;
  const onCanvas = pickOnCanvas;
  setPicking(false);
  if (onCanvas) setStudioOpen(true);
  event.preventDefault();
  event.stopImmediatePropagation();
},true);
function updateModels() {
  const models = modelList.filter(item => item.kind===kind);
  chooseOptions($('#model'),models.length ? models.map(m=>[m.name,m.id]) : [['无可用模型','']]);
  const video = kind === 'video';
  $('#kindIcon').innerHTML = svg(video ? 'video' : 'photo');
  $('#imageQuantity').classList.toggle('hidden',video);
  $('#videoCapabilities').classList.toggle('hidden',!video);
  $('#billing').textContent = video ? '可查看视频线路，生成暂未开放' : '生成会使用平台额度';
  $('#sendShortcut').classList.toggle('hidden',video);
  $('#referenceTools').classList.toggle('hidden',video);
  if (video) setPicking(false);
  updateCapabilities();
  renderReferences();
  opticalInvalidation(false);
}
$('#model').onchange = updateCapabilities;
$('#resolution').onchange = updatePrice;
$('#kindSelect').onchange = event => { kind=event.target.value; updateModels(); };
$('#prompt').oninput = updateSend;
$('#prompt').onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    $('#generate').click();
  }
};
function usePrompt(value) {
  $('#prompt').value = value;
  updateSend();
  $('#prompt').focus();
}
for (const button of $$('[data-prompt]')) button.onclick = () => usePrompt(button.dataset.prompt);
const composeParams = $('#composeParams');
function closeComposeParams() {
  composeParams.open = false;
  composeParams.querySelector('summary').focus();
}
composeParams.ontoggle = () => opticalInvalidation(false);
$('#closeParams').onclick = closeComposeParams;
composeParams.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !composeParams.open || event.target.closest('select')) return;
  event.preventDefault();
  event.stopPropagation();
  closeComposeParams();
});
document.addEventListener('click', event => {
  if (composeParams.open && !composeParams.contains(event.target)) composeParams.open = false;
});
$('#settings').onclick = async () => {
  $('#settingsDialog').showModal();
  opticalInvalidation(false);
  try { $('#concurrency').value = (await api('/api/config')).concurrency || 3; }
  catch (error) { $('#configStatus').textContent = error.message; }
};
$('#configForm').onsubmit = async event => {
  event.preventDefault();
  try {
    await api('/api/config',{api_key:$('#apiKey').value,banana_api_key:$('#bananaKey').value,seedream_api_key:$('#seedreamKey').value,concurrency:Number($('#concurrency').value)});
    $('#apiKey').value = $('#bananaKey').value = $('#seedreamKey').value = '';
    await loadModels();
  } catch (error) { $('#configStatus').textContent = error.message; }
};

function locateNode(node) {
  select(node.id);
  const {x,y} = canvasCenter();
  board.view.x = x-(node.x+node.w/2)*board.view.z;
  board.view.y = y-(node.y+node.h/2)*board.view.z;
  transform();
  save();
}
async function placeResult(job,id,url) {
  const existing = board.nodes.find(node=>node.sourceJob===id && node.url===url);
  if (existing) { locateNode(existing); return; }
  const image = new Image();
  image.src = url;
  await image.decode();
  add('media',{url,mediaKind:'image',name:job.model,sourceJob:id,w:360,h:360*image.naturalHeight/image.naturalWidth});
}
function scrollToLatest() {
  const feed = $('#studioFeed');
  feed.scrollTop = feed.scrollHeight;
}
function renderHistory(jobs,scroll = false) {
  const history = $('#history');
  const entries = Object.entries(jobs);
  history.replaceChildren();
  $('#studioIntro').classList.toggle('hidden',entries.length>0);
  $('#historyToggle').disabled = !entries.length;
  for (const [id,job] of entries) {
    const item = document.createElement('article');
    item.className = 'history-item';
    item.dataset.jobId = id;
    const bubble = document.createElement('div');
    bubble.className = 'prompt-bubble';
    bubble.textContent = job.prompt;
    const info = document.createElement('div');
    info.className = 'job-info';
    const status = document.createElement('span');
    const modelName = modelList.find(model=>model.id===job.model)?.name || job.model.replace(/^(banana|seedream):/,'');
    const batch = job.batch_count > 1 ? ' · '+job.batch_index+'/'+job.batch_count : '';
    status.textContent = modelName+batch+' · '+({queued:'排队中',running:'生成中',completed:'已完成',failed:'失败',cancelled:'已取消'}[job.status] || job.status);
    const reuse = document.createElement('button');
    reuse.className = 'text-btn';
    reuse.textContent = '复用';
    reuse.title = '复用描述与参考图';
    reuse.onclick = () => {
      $('#kindSelect').value = kind = 'image';
      references = (job.references || []).map(ref=>({...ref}));
      nextReference = Math.max(0,...references.map(ref=>Number(ref.label.slice(1)))) + 1;
      updateModels();
      if (modelList.some(model=>model.id===job.model && model.kind==='image')) $('#model').value = job.model;
      updateCapabilities();
      if ([...$('#size').options].some(option=>option.value===job.size)) $('#size').value = job.size;
      if (job.resolution && [...$('#seedreamResolution').options].some(option=>option.value===job.resolution)) {
        $('#seedreamResolution').value = job.resolution;
      }
      usePrompt(job.prompt);
    };
    const actions = document.createElement('div');
    actions.className = 'job-actions';
    actions.append(reuse);
    if (job.status === 'queued' && !job.upstream_task_id) {
      const cancel = document.createElement('button');
      cancel.className = 'text-btn';
      cancel.textContent = '取消排队';
      cancel.onclick = async () => {
        cancel.disabled = true;
        try { await api('/api/cancel',{id}); await showHistory(); }
        catch (error) { toast(error.message); cancel.disabled = false; }
      };
      actions.append(cancel);
    }
    info.append(status,actions);
    item.append(bubble);
    if (job.references?.length) {
      const images = document.createElement('div');
      images.className = 'job-references';
      images.setAttribute('aria-label','使用的参考图');
      for (const ref of job.references) {
        const image = new Image();
        image.src = ref.url;
        image.alt = ref.label;
        image.title = ref.label+' · '+ref.name;
        image.loading = 'lazy';
        images.append(image);
      }
      item.append(images);
    }
    item.append(info);
    if (job.status === 'completed') {
      const preview = document.createElement('div');
      preview.className = 'job-preview';
      for (const url of job.urls) {
        const button = document.createElement('button');
        const image = new Image();
        image.src=url;
        image.alt='';
        image.loading='lazy';
        const label = document.createElement('span');
        label.textContent = '在画布查看';
        button.append(image,label);
        button.onclick = () => placeResult(job,id,url).catch(error=>toast(error.message));
        preview.append(button);
      }
      item.append(preview);
    }
    if (job.status === 'failed') {
      const error = document.createElement('div');
      error.className = 'job-error';
      error.textContent = job.error;
      item.append(error);
    }
    history.append(item);
  }
  if (scroll) scrollToLatest();
  opticalInvalidation(false);
}
$('#historyToggle').onclick = scrollToLatest;
const watchedJobs = new Set();
let historyRefresh = null, historyTimer;
let lastHistorySignature = '';
const pendingSubmissions = new Map();
async function showHistory(scroll = false) {
  if (historyRefresh) {
    return historyRefresh;
  }
  clearTimeout(historyTimer);
  historyRefresh = (async () => {
    const jobs = await api('/api/jobs');
    const entries = Object.entries(jobs);
    for (const [id,job] of entries) {
      if (['queued','running'].includes(job.status)) watchedJobs.add(id);
    }
    for (const id of [...watchedJobs]) {
      const job = jobs[id];
      if (job?.status === 'completed') {
        try {
          for (const url of job.urls) {
            if (!board.nodes.some(node=>node.sourceJob===id && node.url===url)) await placeResult(job,id,url);
          }
        } catch (error) {
          toast('结果已保存，可从历史放入画布：'+error.message);
        }
      }
      if (job && !['queued','running'].includes(job.status)) watchedJobs.delete(id);
    }
    const running = entries.filter(([,job])=>job.status === 'running').length;
    const queued = entries.filter(([,job])=>job.status === 'queued').length;
    $('#queueStatus').textContent = running || queued ? running+' 个生成中 · '+queued+' 个排队中，可继续提交' : '';
    const signature = JSON.stringify([jobs,modelList.map(model=>[model.id,model.name])]);
    if (signature !== lastHistorySignature) {
      renderHistory(jobs,scroll);
      lastHistorySignature = signature;
    } else if (scroll) {
      scrollToLatest();
    }
    return jobs;
  })();
  try {
    return await historyRefresh;
  } finally {
    historyRefresh = null;
    if (watchedJobs.size) {
      historyTimer = setTimeout(()=>showHistory().catch(error=>{
        $('#jobStatus').textContent = '任务状态读取失败：'+error.message+'。恢复连接后会继续读取。';
      }),2500);
    }
  }
}
function setSubmissionError(error) {
  $('#jobStatus').textContent = error.message;
}
function renderSubmissionRetries() {
  const list = $('#retrySubmissions');
  list.replaceChildren();
  list.classList.toggle('hidden',!pendingSubmissions.size);
  for (const request of pendingSubmissions.values()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-btn';
    button.textContent = '核对并重试：'+request.prompt.slice(0,18)+(request.prompt.length > 18 ? '…' : '');
    button.title = '按原编号重试提交，已收到的任务不会重复创建';
    button.onclick = () => { if (!submitting) submitRequest(request); };
    list.append(button);
  }
}
async function submitRequest(request) {
  submitting = true;
  updateSend();
  $('#jobStatus').textContent = '正在提交 '+request.count+' 张…';
  try {
    const response = await api('/api/generate',request);
    const jobs = response.jobs || [response];
    jobs.forEach(job=>watchedJobs.add(job.id));
    pendingSubmissions.delete(request.request_id);
    renderSubmissionRetries();
    $('#jobStatus').textContent = '';
    if ($('#prompt').value.trim() === request.prompt) $('#prompt').value = '';
    showHistory(true).catch(setSubmissionError);
    $('#prompt').focus();
  } catch (error) {
    pendingSubmissions.set(request.request_id,request);
    renderSubmissionRetries();
    setSubmissionError(error);
  } finally {
    submitting = false;
    updateSend();
  }
}
$('#generate').onclick = async () => {
  if ($('#generate').disabled) return;
  const request = {
    prompt:$('#prompt').value.trim(),kind,model:$('#model').value,size:$('#size').value,
    request_id:uid(),count:Number($('#imageCount').value),
  };
  if (modelList.find(model=>model.id===request.model)?.connection === 'seedream') {
    request.resolution = $('#seedreamResolution').value;
  }
  submitting = true;
  updateSend();
  $('#jobStatus').textContent = '正在准备参考图…';
  const selectedReferences = references.map(ref=>({...ref}));
  try {
    request.references = [];
    for (const ref of selectedReferences) {
      let url = ref.url;
      if (url.startsWith('data:')) {
        const image = await (await fetch(url)).blob();
        if (image.size > referenceFileLimit) throw Error(ref.label+'超过 20 MB');
        url = ref.localUrl ||= await uploadMedia(image);
      }
      request.references.push({url,label:ref.label,name:ref.name});
    }
    await submitRequest(request);
  } catch (error) {
    $('#jobStatus').textContent = error.message;
  } finally {
    submitting = false;
    updateSend();
  }
};
(async()=>{
  try {
    const saved = await api('/api/board');
    if (saved) board=saved;
    render();
    await loadModels();
    await showHistory(true);
  } catch (error) { toast('初始化失败：'+error.message); }
})();
