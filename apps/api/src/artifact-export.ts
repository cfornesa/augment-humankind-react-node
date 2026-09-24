import { buildZipArchive, type ArchiveFile } from './archive.js';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { resolvePieceEngine } from './piece-engine.js';

export type ArtifactMedia = {
  id: number;
  filename: string;
  mimeType: string;
  data: Uint8Array;
  sourcePaths: string[];
};

export type PieceArtifact = {
  id: number;
  title: string;
  versionNumber: number;
  engine?: string | null;
  /** Public capability contract for the stored-piece runtime. */
  cameraOverlay?: boolean;
  /** Public regular-surface hand steering capability. */
  handControl?: boolean;
  /** Public camera placement contract for the stored-piece runtime. */
  cameraPlacement?: 'background' | 'overlay';
  sonicParams?: unknown | null;
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
  media: ArtifactMedia[];
};

function safeFilename(filename: string, fallback: string): string {
  const cleaned = filename.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function rewriteMediaReferences(source: string, replacements: Map<string, string>): string {
  let result = source;
  for (const [from, to] of replacements) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`${escaped}(?![0-9])`, 'g'), to);
  }
  return result;
}

export function pieceArtifactFiles(piece: PieceArtifact, pathPrefix = ''): ArchiveFile[] {
  const replacements = new Map<string, string>();
  const mediaFiles: ArchiveFile[] = [];
  const usedPaths = new Set<string>();
  const prefix = pathPrefix ? `${pathPrefix.replace(/\/+$/g, '')}/` : '';
  for (const media of piece.media) {
    const path = `${prefix}assets/media-${media.id}-${safeFilename(media.filename, 'asset')}`;
    if (usedPaths.has(path)) throw new Error('duplicate_archive_path');
    usedPaths.add(path);
    mediaFiles.push({ path, data: media.data });
    const localPath = path;
    for (const sourcePath of media.sourcePaths) replacements.set(sourcePath, localPath);
  }

  return [
    {
      path: `${prefix}index.html`,
      data: rewriteMediaReferences(piece.htmlCode, replacements),
    },
    {
      path: `${prefix}style.css`,
      data: rewriteMediaReferences(piece.cssCode, replacements),
    },
    {
      path: `${prefix}script.js`,
      data: rewriteMediaReferences(piece.generatedCode, replacements),
    },
    {
      path: `${prefix}README.txt`,
      data: `Piece: ${piece.title}\nVersion: ${piece.versionNumber}\nEntry point: index.html\n`,
    },
    ...mediaFiles,
  ];
}

function runtimeRoot(): string {
  const candidates = [
    resolve(process.cwd(), 'apps/web/public/piece-runtime'),
    resolve(process.cwd(), 'apps/web/dist/piece-runtime'),
    resolve(process.cwd(), 'dist/piece-runtime'),
    resolve(dirname(new URL(import.meta.url).pathname), '../../web/public/piece-runtime'),
    resolve(dirname(new URL(import.meta.url).pathname), '../../web/dist/piece-runtime'),
  ];
  const root = candidates.find((candidate) => existsSync(resolve(candidate, 'piece-runtime.js')));
  if (!root) throw new Error('portable_runtime_assets_unavailable');
  return root;
}

const PORTABLE_RUNTIME_FILES = [
  'piece-runtime.js', 'sonic-controller.js', 'Tone.js', 'aframe.min.js', 'p5.min.js', 'c2.min.js',
  'three.module.js', 'OrbitControls.js', 'GLTFLoader.js', 'aframe-model-runtime.js',
  'utils/BufferGeometryUtils.js',
] as const;
const PORTABLE_MEDIAPIPE_FILES = [
  'vision_bundle.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'hand_landmarker.task',
] as const;

function portableRuntimeFiles(): ArchiveFile[] {
  const root = runtimeRoot();
  const files: ArchiveFile[] = PORTABLE_RUNTIME_FILES.map((relativePath) => ({
    path: `runtime/${relativePath}`,
    data: readFileSync(resolve(root, relativePath)),
  }));
  const mediaRoot = resolve(root, '../assets/vendor/mediapipe-hands');
  return files.concat(PORTABLE_MEDIAPIPE_FILES.map((relativePath) => ({
    path: `runtime/mediapipe-hands/${relativePath}`,
    data: readFileSync(resolve(mediaRoot, relativePath)),
  })));
}

export function standalonePieceArtifactFiles(piece: PieceArtifact): ArchiveFile[] {
  const sourceFiles = pieceArtifactFiles(piece);
  const index = sourceFiles.find((file) => file.path === 'index.html');
  const style = sourceFiles.find((file) => file.path === 'style.css');
  const script = sourceFiles.find((file) => file.path === 'script.js');
  if (!index || !style || !script) throw new Error('portable_piece_sources_unavailable');
  const resolution = resolvePieceEngine({ engine: piece.engine, htmlCode: index.data, generatedCode: script.data });
  if (!resolution.engine) throw new Error(`piece_engine_unresolved:${resolution.reason}`);
  const engine = resolution.engine;
  const interactiveC2 = engine === 'c2_interactive' || (engine === 'c2' && /addEventListener|pointer|touch|mouse/i.test(`${index.data}\n${script.data}`));
  const camera = piece.cameraOverlay !== false;
  const hand = piece.handControl !== false && camera;
  const placement = piece.cameraPlacement === 'background' ? 'background' : 'overlay';
  const sonic = piece.sonicParams && typeof piece.sonicParams === 'object' ? JSON.stringify(piece.sonicParams) : 'null';
  const soundButton = sonic !== 'null' ? '<button data-creatr-piece-sound-toggle type="button" aria-label="Enable sound" class="portable-button portable-icon-button" data-tooltip="Enable sound"><span aria-hidden="true">◖))</span></button>' : '';
  const escapeScript = (value: string) => value.replace(/<\/script/gi, '<\\/script');
  const controlsCss = `
    html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#0d0d0f;color:#fff;font:14px/1.4 system-ui,sans-serif}
    #runtime-root{position:relative;width:100vw;height:100vh;overflow:hidden}
    #runtime-root>canvas,#runtime-root>a-scene{display:block;width:100%;height:100%}
    .portable-controls{position:fixed;top:calc(.75rem + env(safe-area-inset-top));left:calc(.75rem + env(safe-area-inset-left));right:calc(.75rem + env(safe-area-inset-right));z-index:200;display:flex;flex-direction:column;align-items:flex-start;gap:.5rem}
    .portable-toolbar{display:flex;flex-wrap:wrap;gap:.35rem}.portable-button{border:1px solid rgba(255,255,255,.2);border-radius:.65rem;background:rgba(0,0,0,.65);color:#fff;min-width:2.75rem;min-height:2.75rem;padding:.55rem;cursor:pointer;font:inherit;font-weight:600}
    .portable-icon-button{display:inline-flex;align-items:center;justify-content:center;font-size:1.05rem}.portable-icon-button svg{width:1.2rem;height:1.2rem;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.portable-button[data-tooltip]{position:relative}
    @media (hover:hover) and (pointer:fine){.portable-button[data-tooltip]::after{content:attr(data-tooltip);position:absolute;top:calc(100% + .4rem);left:50%;transform:translateX(-50%);padding:.35rem .5rem;border-radius:.35rem;background:#111;color:#fff;font:.7rem/1.2 system-ui,sans-serif;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s ease}.portable-button[data-tooltip]:hover::after,.portable-button[data-tooltip]:focus-visible::after{opacity:1}}
    .portable-button[aria-pressed=true]{background:rgba(255,255,255,.25);border-color:#fff}.portable-panel{display:none;width:min(18rem,calc(100vw - 1.5rem));padding:.85rem;border:1px solid rgba(255,255,255,.18);border-radius:.85rem;background:rgba(9,14,24,.94);box-shadow:0 1rem 2rem rgba(0,0,0,.4)}.portable-panel.is-open{display:flex;flex-direction:column;gap:.7rem}.portable-row{display:flex;align-items:center;justify-content:space-between;gap:.6rem}.portable-row input[type=range]{width:9rem}.portable-status{margin:0;color:#cffafe;font-size:.8rem}.portable-drawing-overlay{position:absolute;inset:0;z-index:12;width:100%;height:100%;touch-action:none;pointer-events:none}.portable-drawing-overlay.is-active{pointer-events:auto}
    .portable-dialog-backdrop{position:fixed;inset:0;z-index:400;display:grid;place-items:center;padding:1rem;background:rgba(0,0,0,.72)}.portable-dialog-backdrop[hidden]{display:none}.portable-dialog{width:min(32rem,100%);max-height:min(38rem,calc(100vh - 2rem));overflow:auto;padding:1.25rem;border:1px solid rgba(255,255,255,.24);border-radius:1rem;background:#111827;color:#fff;box-shadow:0 1.5rem 4rem rgba(0,0,0,.5)}.portable-dialog-header{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}.portable-dialog h2{margin:0;font-size:1.2rem}.portable-dialog p{margin:.75rem 0 0;color:#dbeafe}.portable-dialog-nav{display:flex;justify-content:space-between;gap:.6rem;margin-top:1.25rem}.portable-dialog-close{min-width:2.75rem}.portable-dialog-progress{margin:.9rem 0 0;color:#a5b4fc;font-size:.8rem}
    .portable-camera{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:-1;opacity:.35;pointer-events:none;display:none}
    #piece-error{position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:300;padding:.8rem;border:1px solid #fca5a5;background:#450a0a;color:#fee2e2;white-space:pre-wrap;display:none}
  `;
  const engineScript = engine === 'aframe' ? '<script src="runtime/aframe.min.js"></script>' : engine === 'p5' ? '<script src="runtime/p5.min.js"></script>' : engine === 'c2' || engine === 'c2_interactive' ? '<script src="runtime/c2.min.js"></script>' : '';
  const controlScript = `
<script>
(function(){
  var soundAllowed=${sonic !== 'null' ? 'true' : 'false'}, cameraAllowed=${camera ? 'true' : 'false'}, handAllowed=${hand ? 'true' : 'false'}, drawingAllowed=${interactiveC2 ? 'true' : 'false'}, placement=${JSON.stringify(placement)};
  var cameraOn=false, handOn=false, cameraVideo=null;
  function q(s){return document.querySelector(s)}
  function post(type,enabled){window.__creatrSonicGesture&&window.__creatrSonicGesture[type]&&window.__creatrSonicGesture[type](enabled)}
  function mount(){
    var wrap=document.createElement('div');wrap.className='portable-controls';
    var bar=document.createElement('div');bar.className='portable-toolbar';
    function icon(mark){return '<span aria-hidden="true">'+mark+'</span>'}
    var sound=document.querySelector('[data-creatr-piece-sound-toggle]');
    var shot=document.createElement('button');shot.className='portable-button portable-icon-button';shot.setAttribute('aria-label','Take screenshot');shot.dataset.tooltip='Take screenshot';shot.innerHTML=icon('⌾');shot.onclick=function(){var c=document.querySelector('#runtime-root canvas,a-scene canvas,canvas');if(!c)return;var a=document.createElement('a');var overlay=document.querySelector('.portable-drawing-overlay');if(overlay&&overlay.width){var image=new Image();image.onload=function(){var composite=document.createElement('canvas');composite.width=image.naturalWidth;composite.height=image.naturalHeight;var context=composite.getContext('2d');if(!context)return;context.drawImage(image,0,0,composite.width,composite.height);context.drawImage(overlay,0,0,composite.width,composite.height);a.href=composite.toDataURL('image/png');a.download='piece-screenshot.png';a.click()};image.src=c.toDataURL('image/png');return}a.href=c.toDataURL('image/png');a.download='piece-screenshot.png';a.click()};bar.appendChild(shot);
    if(sound) bar.appendChild(sound);
    var panelButton=null;if(soundAllowed||cameraAllowed||handAllowed||drawingAllowed){panelButton=document.createElement('button');panelButton.className='portable-button portable-icon-button';panelButton.setAttribute('aria-label','Piece controls');panelButton.dataset.tooltip='Piece controls';panelButton.innerHTML=icon('⌄');panelButton.setAttribute('aria-expanded','false');bar.appendChild(panelButton)}
    var full=document.createElement('button');full.className='portable-button portable-icon-button';full.setAttribute('aria-label','Expand piece to fullscreen');full.dataset.tooltip='Expand piece to fullscreen';full.innerHTML=icon('⛶');full.onclick=function(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()};bar.appendChild(full);
    var guide=null;
    if(handAllowed){
      guide=document.createElement('button');guide.className='portable-button portable-icon-button';guide.setAttribute('aria-label','Show hand gesture guide');guide.dataset.tooltip='Show hand gesture guide';guide.innerHTML=icon('✋');bar.appendChild(guide);
    }
    wrap.appendChild(bar);var panel=document.createElement('div');panel.className='portable-panel';panel.setAttribute('role','region');panel.setAttribute('aria-label','Piece controls');if(soundAllowed||cameraAllowed||handAllowed||drawingAllowed)wrap.appendChild(panel);
    var status=document.createElement('p');status.className='portable-status';status.setAttribute('role','status');panel.appendChild(status);
    if(cameraAllowed){var row=document.createElement('div');row.className='portable-row';var label=document.createElement('span');label.textContent='Camera view';var cam=document.createElement('button');cam.className='portable-button';cam.textContent='Show camera';cam.onclick=async function(){var controller=window.CreatrSonicController;if(cameraOn){post('toggleCameraBackground',false);if(controller&&controller.cameraFeed&&controller.cameraFeed.release)controller.cameraFeed.release();cameraVideo=null;cameraOn=false;cam.textContent='Show camera';return}try{if(!controller||!controller.cameraFeed||!controller.cameraFeed.acquire)throw new Error('camera controller unavailable');cameraVideo=await controller.cameraFeed.acquire();post('toggleCameraBackground',true);cameraOn=true;cam.textContent='Hide camera';}catch(e){status.textContent='Camera access is unavailable.'}};row.append(label,cam);panel.appendChild(row);var opacityRow=document.createElement('label');opacityRow.className='portable-row';opacityRow.textContent='Camera opacity';var opacity=document.createElement('input');opacity.type='range';opacity.min='0';opacity.max='100';opacity.value='35';opacity.oninput=function(){var h=window.__pieceHandHooks;if(h&&h.setBackgroundOpacity)h.setBackgroundOpacity(Number(opacity.value)/100)};opacityRow.appendChild(opacity);panel.appendChild(opacityRow)}
    if(handAllowed){var hrow=document.createElement('div');hrow.className='portable-row';var hl=document.createElement('span');hl.textContent='Hand steering';var hb=document.createElement('button');hb.className='portable-button';hb.textContent='Steer the piece';hb.onclick=function(){handOn=!handOn;post('toggleHandControl',handOn);hb.textContent=handOn?'Stop steering':'Steer the piece';status.textContent=handOn?'Hand steering is active.':'Hand steering is off'};hrow.append(hl,hb);panel.appendChild(hrow)}
    if(soundAllowed||cameraAllowed||handAllowed){var reset=document.createElement('button');reset.className='portable-button';reset.textContent='Reset view';reset.onclick=function(){window.__creatrSonicGesture?.resetView?.()};panel.appendChild(reset)}
    if(drawingAllowed){var drawingCanvas=document.createElement('canvas');drawingCanvas.className='portable-drawing-overlay';document.body.appendChild(drawingCanvas);var drawingOn=false,drawingTool='pencil',drawingSize=4,drawingColor='#ffffff',drawingStrokes=[],drawingHistory=[],drawingFuture=[],drawingPointer=null;var drawToggle=document.createElement('button');drawToggle.className='portable-button';drawToggle.textContent='Draw';drawToggle.setAttribute('aria-pressed','false');var drawTools=document.createElement('div');drawTools.className='portable-row';['Pencil','Brush','Eraser'].forEach(function(name){var button=document.createElement('button');button.className='portable-button';button.textContent=name;button.onclick=function(){drawingTool=name.toLowerCase()};drawTools.appendChild(button)});var drawColors=document.createElement('div');drawColors.className='portable-row';['#000000','#ffffff','#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#a855f7'].forEach(function(color){var button=document.createElement('button');button.className='portable-button';button.style.background=color;button.setAttribute('aria-label','Stroke color '+color);button.onclick=function(){drawingColor=color};drawColors.appendChild(button)});var custom=document.createElement('input');custom.type='color';custom.value=drawingColor;custom.setAttribute('aria-label','Custom stroke color');custom.oninput=function(){drawingColor=custom.value};drawColors.appendChild(custom);var size=document.createElement('input');size.type='range';size.min='1';size.max='40';size.value='4';size.setAttribute('aria-label','Drawing size');size.oninput=function(){drawingSize=Number(size.value)};var undo=document.createElement('button');undo.className='portable-button';undo.textContent='Undo';undo.onclick=function(){var previous=drawingHistory.pop();if(!previous)return;drawingFuture.unshift(drawingStrokes);drawingStrokes=previous;renderDrawing()};var redo=document.createElement('button');redo.className='portable-button';redo.textContent='Redo';redo.onclick=function(){var next=drawingFuture.shift();if(!next)return;drawingHistory.push(drawingStrokes);drawingStrokes=next;renderDrawing()};var clear=document.createElement('button');clear.className='portable-button';clear.textContent='Clear';clear.onclick=function(){if(drawingStrokes.length){drawingHistory.push(drawingStrokes);drawingStrokes=[];drawingFuture=[];renderDrawing()}};drawToggle.onclick=function(){drawingOn=!drawingOn;drawingCanvas.classList.toggle('is-active',drawingOn);drawToggle.textContent=drawingOn?'Stop drawing':'Draw';drawToggle.setAttribute('aria-pressed',String(drawingOn))};panel.append(drawToggle,drawTools,drawColors,size,undo,redo,clear);function resizeDrawing(){var rect=document.getElementById('runtime-root').getBoundingClientRect();var scale=window.devicePixelRatio||1;drawingCanvas.width=Math.max(1,Math.floor(rect.width*scale));drawingCanvas.height=Math.max(1,Math.floor(rect.height*scale));renderDrawing()}function point(event){var rect=drawingCanvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))}}function renderDrawing(){var context=drawingCanvas.getContext('2d');if(!context)return;context.clearRect(0,0,drawingCanvas.width,drawingCanvas.height);drawingStrokes.forEach(function(stroke){var width=stroke.size*(window.devicePixelRatio||1)*(stroke.tool==='brush'?1.75:1);context.strokeStyle=stroke.color;context.lineWidth=width;context.lineCap=stroke.tool==='brush'?'round':'butt';context.lineJoin=stroke.tool==='brush'?'round':'miter';var first=stroke.points[0];if(!first)return;context.beginPath();context.moveTo(first.x*drawingCanvas.width,first.y*drawingCanvas.height);stroke.points.slice(1).forEach(function(item){context.lineTo(item.x*drawingCanvas.width,item.y*drawingCanvas.height)});if(stroke.points.length===1)context.fillRect(first.x*drawingCanvas.width-width/2,first.y*drawingCanvas.height-width/2,width,width);else context.stroke()})}drawingCanvas.onpointerdown=function(event){if(!drawingOn)return;drawingCanvas.setPointerCapture(event.pointerId);drawingPointer=event.pointerId;drawingHistory.push(drawingStrokes);drawingFuture=[];drawingStrokes=drawingTool==='eraser'?drawingStrokes:drawingStrokes.concat([{points:[point(event)],tool:drawingTool,size:drawingSize,color:drawingColor}]);renderDrawing()};drawingCanvas.onpointermove=function(event){if(!drawingOn||drawingPointer!==event.pointerId)return;var current=point(event);if(drawingTool==='eraser'){drawingStrokes=drawingStrokes.filter(function(stroke){return !stroke.points.some(function(item){return Math.hypot(item.x-current.x,item.y-current.y)<drawingSize/Math.max(1,drawingCanvas.clientWidth)})})}else{var last=drawingStrokes[drawingStrokes.length-1];if(last)last.points.push(current)}renderDrawing()};drawingCanvas.onpointerup=drawingCanvas.onpointercancel=function(event){if(drawingPointer===event.pointerId)drawingPointer=null};window.addEventListener('resize',resizeDrawing);resizeDrawing()}
    if(guide){
      var slides=[['Look','Move your hand to look around the artwork.'],['Move','Move your hand closer or farther away to reposition your view.'],['Orbit','Turn your hand or drag across the artwork to orbit around it.'],['Zoom','Use a pinch or a two-finger gesture to zoom when the artwork supports it.'],['Safe stopping','Lower your hand or use Reset view to return to the pose home.']];
      var backdrop=document.createElement('div');backdrop.className='portable-dialog-backdrop';backdrop.hidden=true;
      var dialog=document.createElement('div');dialog.className='portable-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','portable-guide-title');
      var header=document.createElement('div');header.className='portable-dialog-header';var title=document.createElement('h2');title.id='portable-guide-title';header.appendChild(title);var close=document.createElement('button');close.className='portable-button portable-icon-button portable-dialog-close';close.type='button';close.setAttribute('aria-label','Close hand gesture guide');close.dataset.tooltip='Close';close.innerHTML=icon('×');header.appendChild(close);dialog.appendChild(header);
      var copy=document.createElement('p');dialog.appendChild(copy);var progress=document.createElement('p');progress.className='portable-dialog-progress';progress.setAttribute('aria-live','polite');dialog.appendChild(progress);var nav=document.createElement('div');nav.className='portable-dialog-nav';var previous=document.createElement('button');previous.className='portable-button';previous.type='button';previous.textContent='Previous';var next=document.createElement('button');next.className='portable-button';next.type='button';next.textContent='Next';nav.append(previous,next);dialog.appendChild(nav);backdrop.appendChild(dialog);document.body.appendChild(backdrop);
      var slideIndex=0, lastGuideFocus=null;function renderGuide(){var slide=slides[slideIndex];title.textContent=slide[0];copy.textContent=slide[1];progress.textContent=(slideIndex+1)+' of '+slides.length;previous.disabled=slideIndex===0;next.disabled=slideIndex===slides.length-1}
      function closeGuide(){backdrop.hidden=true;backdrop.style.display='none';if(lastGuideFocus)lastGuideFocus.focus()}
      function openGuide(){lastGuideFocus=document.activeElement;slideIndex=0;renderGuide();backdrop.hidden=false;backdrop.style.display='grid';close.focus()}
      guide.onclick=openGuide;close.onclick=closeGuide;backdrop.onclick=function(event){if(event.target===backdrop)closeGuide()};previous.onclick=function(){if(slideIndex>0){slideIndex-=1;renderGuide()}};next.onclick=function(){if(slideIndex<slides.length-1){slideIndex+=1;renderGuide()}};dialog.onkeydown=function(event){if(event.key==='Escape'){event.preventDefault();closeGuide()}else if(event.key==='ArrowLeft'&&!previous.disabled){event.preventDefault();previous.click()}else if(event.key==='ArrowRight'&&!next.disabled){event.preventDefault();next.click()}};
    }

    if(panelButton)panelButton.onclick=function(){var open=panel.classList.toggle('is-open');panelButton.setAttribute('aria-expanded',String(open))};document.body.appendChild(wrap);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
</script>`;
  const html = String(index.data);
  const css = String(style.data);
  const code = escapeScript(String(script.data));
  const context = JSON.stringify({ pieceId: piece.id, c2Interactive: interactiveC2, cameraOverlay: camera, handControl: hand, cameraPlacement: placement, sonic: piece.sonicParams || null });
  const shell = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${piece.title.replace(/[<&>"']/g, '')}</title><style>${controlsCss}${css}</style>${engineScript}</head><body><div id="runtime-root">${html}</div><div id="piece-error" role="alert"></div>${soundButton}<script>window.__CREATR_RUNTIME_BASE='runtime/';window.__creatrMediaPipeVisionSrc='runtime/mediapipe-hands/vision_bundle.mjs';window.__creatrMediaPipeWasmDir='runtime/mediapipe-hands';window.__creatrMediaPipeModelSrc='runtime/mediapipe-hands/hand_landmarker.task';window.CREATR_PIECE_CONTEXT=${escapeScript(context)};window.PIECE_ENGINE=${JSON.stringify(engine)};window.PIECE_CODE=${JSON.stringify(code)};window.PIECE_ID=${piece.id};window.__CREATR_RUNTIME_CONFIG={engine:${JSON.stringify(engine)},code:${JSON.stringify(code)},id:${piece.id}};</script><script src="runtime/piece-runtime.js"></script>${controlScript}</body></html>`;
  return [{ path: 'index.html', data: shell }, style, script, ...sourceFiles.filter((file) => !['index.html', 'style.css', 'script.js'].includes(file.path)), ...portableRuntimeFiles()];
}

/** Assemble a complete, self-contained piece bundle without database or HTTP side effects. */
export function buildPieceArtifactArchive(piece: PieceArtifact): Buffer {
  return buildZipArchive(standalonePieceArtifactFiles(piece));
}

/** Assemble multiple complete pieces under isolated paths in one collection bundle. */
export function buildCollectionArtifactArchive(
  collectionName: string,
  pieces: PieceArtifact[],
  extraFiles: ArchiveFile[] = [],
): Buffer {
  if (pieces.length === 0) throw new Error('empty_collection_archive');
  const files: ArchiveFile[] = [{
    path: 'README.txt',
    data: `Collection: ${collectionName}\nPieces: ${pieces.length}\n`,
  }];
  files.push(...extraFiles);
  for (const piece of pieces) {
    files.push(...pieceArtifactFiles(piece, `pieces/${piece.id}`));
  }
  return buildZipArchive(files);
}
