import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../public/piece-runtime/piece-runtime.js', import.meta.url), 'utf8');
const sonicRuntime = readFileSync(new URL('../public/piece-runtime/sonic-controller.js', import.meta.url), 'utf8');
const threeControls = readFileSync(new URL('../public/piece-runtime/OrbitControls.js', import.meta.url), 'utf8');
const gltfLoader = readFileSync(new URL('../public/piece-runtime/GLTFLoader.js', import.meta.url), 'utf8');
const controls = source.slice(source.indexOf('function PieceStageControls'), source.indexOf('function RuntimePieceFrame'));

test('piece stage controls retain PHP icon affordances with accessible labels', () => {
  assert.match(source, /function PieceToolbarIcon/);
  assert.match(controls, /data-tooltip="Take screenshot"[\s\S]*?aria-label="Take screenshot"/);
  assert.match(controls, /data-tooltip="Download artwork"[\s\S]*?aria-label="Open download menu"/);
  assert.match(controls, /data-tooltip="Expand piece to fullscreen"[\s\S]*?aria-label="Expand piece to fullscreen"/);
  assert.match(controls, /data-tooltip="Show interaction guide"[\s\S]*?aria-label="Show hand gesture guide"/);
  assert.match(controls, /data-tooltip=\{controlsOpen \? 'Close camera and piece controls' : 'Open camera and piece controls'\}/u);
  assert.match(controls, /<PieceToolbarIcon name=\{cameraAvailable \? 'camera' : 'hand'\} \/>/u);
  assert.match(styles, /\.piece-stage-icon-button\[data-tooltip\]::after/);
  assert.match(styles, /\.piece-stage-icon-button\[data-tooltip\]:hover::after/);
  assert.match(styles, /\.piece-stage-icon-button\[data-tooltip\]:focus-visible::after/);
  assert.doesNotMatch(controls, />Screenshot<|>Download<|>Fullscreen<|>Interaction guide<\/button>/u);
});

test('regular piece toolbar follows the PHP capability contract and global action order', () => {
  assert.match(source, /function hasSoundCapability\(sonicParams: ArtPieceVersion\['sonicParams'\]\)/u);
  assert.match(source, /sonicParams\.enabled !== false/u);
  assert.match(controls, /const pieceControlsAvailable = soundAvailable \|\| cameraAvailable \|\| handControlAllowed/u);
  assert.match(controls, /\{pieceControlsAvailable && <button className="piece-stage-icon-button piece-controls-toggle"/u);
  assert.match(controls, /\{handControlAllowed && <button className="piece-stage-icon-button" data-tooltip="Show interaction guide"/u);
  const screenshotIndex = controls.indexOf('<PieceToolbarIcon name="screenshot" />');
  const downloadIndex = controls.indexOf('{downloadControl}');
  const immersiveIndex = controls.indexOf('{!immersive && <a className="piece-stage-icon-button piece-stage-vr-button"');
  const soundIndex = controls.indexOf('{soundAvailable && <button');
  const pieceControlsIndex = controls.indexOf('{pieceControlsAvailable && <button');
  const guideIndex = controls.indexOf('{handControlAllowed && <button');
  const fullscreenIndex = controls.indexOf('data-tooltip="Expand piece to fullscreen"');
  assert.ok(screenshotIndex < downloadIndex && downloadIndex < immersiveIndex && immersiveIndex < soundIndex && soundIndex < pieceControlsIndex && pieceControlsIndex < guideIndex && guideIndex < fullscreenIndex, 'regular toolbar controls must follow the global action order');
  assert.match(styles, /\.piece-stage-icon-button \{[^}]*height: 2\.75rem;[^}]*min-width: 2\.75rem;/u);
});

test('piece runtime does not add a duplicate visible heading', () => {
  assert.match(source, /aria-label=\{`\$\{render\.title \|\| 'Interactive piece'\} artwork runtime`\}/);
  assert.doesNotMatch(source, /<h1 id="runtime-piece-heading"/);
  assert.match(source, /piece-detail-heading/);
  assert.match(styles, /\.piece-detail-heading \{ font-size:/);
});

test('piece detail renders one below-stage Embed action and places Versions after current-version context', () => {
  const pieceRouteStart = source.indexOf('if (pieceRoute)');
  const pieceDetailBranch = source.slice(pieceRouteStart, source.indexOf('return (', pieceRouteStart));
  const surfaceActions = source.slice(source.indexOf('function SurfaceActions'), source.indexOf('function ProgressiveGrid'));
  assert.match(pieceDetailBranch, /<RuntimePieceView render=\{render\}/);
  assert.match(pieceDetailBranch, /<SurfaceActions title=\{piece\.title \|\| 'Art piece'\} kind="piece" slugOrId=\{piece\.id\} \/>/);
  assert.match(pieceDetailBranch, /<PublicPieceVersions pieceId=\{piece\.id\} currentVersionNumber=\{piece\.currentVersion\?\.versionNumber \|\| null\} \/>/);
  assert.match(surfaceActions, /aria-label=\{embedPath \? 'Embed' : 'Embed unavailable'\}/);
  assert.doesNotMatch(surfaceActions, /Copy embed<\/button>/);
  assert.match(styles, /\.piece-detail > \.runtime-piece \{ order: 3; \}/);
  assert.match(styles, /\.piece-detail > \.surface-actions \{ order: 4; \}/);
  assert.match(styles, /\.piece-detail > \.piece-versions \{ order: 7; \}/);
  assert.match(styles, /\.piece-detail > \.comments-panel \{ order: 8; \}/);
  assert.doesNotMatch(styles, /\.piece-detail > \.comments \{ order: 8; \}/);
});

test('ordinary piece detail exposes exactly one accessible Embed copy control', () => {
  const pieceRouteStart = source.indexOf('if (pieceRoute)');
  const pieceDetailBranch = source.slice(pieceRouteStart, source.indexOf('return (', pieceRouteStart));
  const surfaceActions = source.slice(source.indexOf('function SurfaceActions'), source.indexOf('function ProgressiveGrid'));
  const surfaceActionsCalls = [...pieceDetailBranch.matchAll(/<SurfaceActions[^>]*kind="piece"/g)];
  assert.strictEqual(surfaceActionsCalls.length, 1, 'Expected exactly one SurfaceActions call for piece in the detail branch');
  assert.match(surfaceActions, /aria-label=\{embedPath \? 'Embed' : 'Embed unavailable'\}/);
  assert.doesNotMatch(surfaceActions, /Copy embed<\/button>/);
  assert.doesNotMatch(pieceDetailBranch, /Copy embed/);
});

test('ordinary piece detail renders stage, embed, context, Versions, then comments', () => {
  const pieceRouteStart = source.indexOf('if (pieceRoute)');
  const pieceDetailBranch = source.slice(pieceRouteStart, source.indexOf('return (', pieceRouteStart));
  const stageIndex = pieceDetailBranch.indexOf('<RuntimePieceView render={render}');
  const embedIndex = pieceDetailBranch.indexOf('<SurfaceActions title={piece.title || \'Art piece\'} kind="piece"');
  const contextIndex = pieceDetailBranch.indexOf('<section className="piece-context"');
  const versionsIndex = pieceDetailBranch.indexOf('<PublicPieceVersions pieceId={piece.id}');
  const commentsIndex = pieceDetailBranch.indexOf('<CommentsView comments={comments} endpoint={`/api/pieces/${piece.id}/comments`} />');
  assert(stageIndex > -1 && embedIndex > stageIndex, 'Stage must render before Embed');
  assert(embedIndex > -1 && contextIndex > embedIndex, 'Embed must render before current-version context');
  assert(contextIndex > -1 && versionsIndex > contextIndex, 'Current-version context must render before Versions');
  assert(versionsIndex > -1 && commentsIndex > versionsIndex, 'Versions must render before comments');
});

test('Embed snippet targets the PHP-compatible iframe URL with safe title and permissions', () => {
  const surfaceActions = source.slice(source.indexOf('function SurfaceActions'), source.indexOf('function ProgressiveGrid'));
  assert.match(surfaceActions, /requestedEmbedPath === undefined \? `\/embed\/pieces\/\$\{slugOrId\}`/);
  assert.match(surfaceActions, /escapeHtmlAttribute\(title\)/);
  assert.match(surfaceActions, /title="\$\{safeTitle\}"/);
  assert.match(surfaceActions, /loading="lazy"/);
  assert.match(surfaceActions, /allow="fullscreen; camera; microphone"/);
  assert.doesNotMatch(surfaceActions, /title="\$\{title\}"/);
});

test('ordinary piece detail does not render an outer Download complete piece control', () => {
  const pieceRouteStart = source.indexOf('if (pieceRoute)');
  const pieceDetailBranch = source.slice(pieceRouteStart, source.indexOf('return (', pieceRouteStart));
  assert.doesNotMatch(pieceDetailBranch, /Download complete piece/);
});

test('global-mode p5 declarations reach the runtime global scope and boot in p5 global mode', () => {
  assert.match(runtime, /\(0, eval\)\(PIECE_CODE/u);
  assert.doesNotMatch(runtime, /new Function\(PIECE_CODE/u);
  assert.match(runtime, /error\?\.name === 'EvalError'/u);
  assert.match(runtime, /fallback\.textContent = PIECE_CODE/u);
  assert.match(runtime, /piece-runtime-inline\.js/u);
  assert.match(runtime, /typeof window\.sketch === 'function' \|\| typeof window\.setup === 'function' \|\| typeof window\.draw === 'function'/u);
  assert.match(runtime, /new window\.p5\(window\.sketch, parent\) : new window\.p5\(parent\)/u);
});

test('local Three.js runtime helpers resolve the bundled module inside sandboxed frames', () => {
  assert.match(threeControls, /from '\.\/three\.module\.js';/u);
  assert.match(gltfLoader, /from '\.\/three\.module\.js';/u);
  assert.doesNotMatch(threeControls, /from 'three';/u);
  assert.doesNotMatch(gltfLoader, /from 'three';/u);
});

test('the published Three.js helper graph includes BufferGeometryUtils', () => {
  const helper = readFileSync(new URL('../public/piece-runtime/utils/BufferGeometryUtils.js', import.meta.url), 'utf8');
  assert.match(gltfLoader, /\.\/utils\/BufferGeometryUtils\.js/u);
  assert.match(helper, /export function toTrianglesDrawMode/u);
  assert.match(helper, /\.\.\/three\.module\.js/u);
});

test('aggregate immersive collection routes receive the runtime CSP boundary', () => {
  const apiSource = readFileSync(new URL('../../api/src/app.ts', import.meta.url), 'utf8');
  assert.match(apiSource, /const PIECE_RUNTIME_ROUTE[\s\S]*collections/u);
});

test('isolated piece routes are stage-only without site chrome or a details footer', () => {  const frame = source.slice(source.indexOf('function RuntimePieceFrame'), source.indexOf('function RuntimeCollectionView'));
  assert.doesNotMatch(frame, /runtime-piece-footer/u);
  assert.match(frame, /\{!isolatedRoute && <a className="button" href=\{`\/pieces\/\$\{render\.id\}`\}>View piece details<\/a>\}/u);
  assert.doesNotMatch(frame, /Optional device access|Optional immersive controls/u);
  assert.match(source, /immersive=\{requestedPath\.startsWith\('\/immersive\/'\)\} isolatedRoute/u);
});

test('immersive routes keep compact in-stage camera, microphone, motion, and exit controls', () => {
  const controlsSource = source.slice(source.indexOf('function PieceStageControls'), source.indexOf('function RuntimePieceFrame'));
  assert.match(controlsSource, /aria-label=\{cameraActive \? 'Stop camera access' : 'Enable camera'\}/u);
  assert.match(controlsSource, /\{pieceControlsAvailable && <button/u);
  assert.match(controlsSource, /\{controlsOpen && <div className="piece-controls-panel"/u);
  assert.match(controlsSource, /onClick=\{\(\) => cameraActive \? releaseCamera\(\) : void showCamera\(\)\}/u);
  assert.match(controlsSource, /aria-label=\{device === 'microphone' \? 'Stop microphone access' : 'Enable microphone'\}/u);
  assert.match(controlsSource, /data-tooltip="Enable device orientation"[\s\S]*?aria-label="Enable device orientation"/u);
  assert.match(controlsSource, /data-tooltip="Exit immersive view"[\s\S]*?aria-label="Exit immersive view"/u);
  assert.match(source, new RegExp("returnToParam\\.startsWith\\('/'\\) && !returnToParam\\.startsWith\\('//'\\) \\? returnToParam : `/pieces/\\$\\{render\\.id\\}`"));
  assert.doesNotMatch(source, /function ImmersiveDeviceControls|function ImmersiveInteractionControls/u);
});

test('immersive toolbar follows the PHP control grouping on narrow stages', () => {
  const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
  assert.match(styles, /\.immersive-piece \.piece-stage-toolbar \[data-tooltip="Enable camera"\][\s\S]*display: none/u);
  assert.match(styles, /\.immersive-piece \.piece-stage-toolbar \[data-tooltip="Enable microphone"\][\s\S]*display: none/u);
  assert.match(styles, /\.immersive-piece \.piece-stage-toolbar \[data-tooltip="Enable device orientation"\][\s\S]*display: none/u);
  assert.match(styles, /@media \(max-width: 600px\)[\s\S]*\.immersive-piece \.piece-controls-panel/u);
});

test('regular hand steering is handshake-gated and exposes status, reset, and camera cleanup controls', () => {
  assert.match(controls, /data\.voices\?\.handControlSupported === true/u);
  assert.match(controls, /creatr-sound-capabilities-request/u);
  assert.match(runtime, /notifyParentVoices\(\);[\s\S]*creatr-sound-capabilities-request/u);
  assert.match(runtime, /notifyParentRuntimeCapabilities\(\);/u);
  assert.match(controls, /aria-label="Piece controls"/u);
  assert.match(controls, /Steer the piece/u);
  assert.match(controls, /Reset view/u);
  assert.match(controls, /No hand detected\. Show your hand to continue steering\./u);
  assert.match(controls, /Camera permission was denied\. You can try again from this control\./u);
  assert.match(controls, /handOwnedCameraRef/u);
  assert.match(controls, /releaseCamera\('Camera access is off until you choose Show camera\.'/u);
  assert.match(controls, /creatr-hand-control-pose/u);
  assert.match(controls, /data-hand-pose/u);
  assert.match(runtime, /publishParentAFramePose\('hand'\)/u);
  assert.match(runtime, /publishParentAFramePose\('reset', true\)/u);
  assert.match(source, /handControlAllowed=\{runtimeRender\?\.handControl !== false\}/u);
});

test('c2 interactive pieces expose session-only visitor drawing controls and overlay capture', () => {
  assert.match(source, /drawingAvailable=\{Boolean\(runtimeRender && \(runtimeRender\.engine === 'c2_interactive'|addEventListener\|pointer\|touch\|mouse/u);
  assert.match(controls, /Draw on piece|Stop drawing/u);
  assert.match(controls, /\['pencil', 'brush', 'eraser'\]/u);
  assert.match(controls, /tool\[0\]\.toUpperCase\(\)/u);
  assert.match(controls, /Undo/u);
  assert.match(controls, /Redo/u);
  assert.match(controls, /Clear/u);
  assert.match(controls, /Visitor drawing overlay/u);
  assert.match(controls, /drawingStrokesRef/u);
  assert.match(controls, /composite.toDataURL/u);
  assert.match(styles, /piece-drawing-swatch/u);
});

test('opaque immersive frames use the parent camera frame relay for hand steering', () => {
  assert.match(controls, /createImageBitmap\(canvas\)/u);
  assert.match(controls, /type: 'creatr-camera-frame'/u);
  assert.match(runtime, /data\.type === 'creatr-camera-frame'/u);
  assert.match(runtime, /creatr-camera-frame-ack/u);
  assert.match(sonicRuntime, /setExternalFrame/u);
  assert.match(sonicRuntime, /externalCameraCanvas/u);
  assert.match(sonicRuntime, /parent camera frame relay unavailable/u);
});

test('regular camera placement preserves overlay and background rendering contracts with centered cover fit', () => {
  assert.match(source, /cameraPlacement: render\.cameraPlacement === 'background' \? 'background' : 'overlay'/u);
  assert.match(source, /cameraPlacement=\{runtimeRender\?\.cameraPlacement\}/u);
  assert.match(runtime, /PIECE_CAMERA_PLACEMENT === 'overlay'/u);
  assert.match(runtime, /createDomCameraOverlayHooks\(getSurface, PIECE_CAMERA_PLACEMENT\)/u);
  assert.match(runtime, /createCameraBlendQuadHooks\(/u);
  assert.match(runtime, /texture\.repeat\.set\(-cropX, cropY\)/u);
  assert.match(runtime, /texture\.offset\.set\(\(1 \+ cropX\) \/ 2, \(1 - cropY\) \/ 2\)/u);
  assert.match(runtime, /inset:0;width:100%;height:100%;.*object-fit:cover;object-position:center/u);
  assert.match(runtime, /creatr-sound-camera-bg-opacity/u);
  assert.match(source, /creatr-sound-camera-bg-opacity/u);
  assert.match(styles, /\.piece-camera-overlay \{[^}]*height: 100%;[^}]*object-fit: cover;[^}]*object-position: center;[^}]*width: 100%;/u);
  assert.match(source, /cameraActive && cameraStreamRef\.current && cameraPlacement === 'overlay'/u);
});
