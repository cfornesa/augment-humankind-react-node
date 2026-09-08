import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../public/piece-runtime/piece-runtime.js', import.meta.url), 'utf8');
const controls = source.slice(source.indexOf('function PieceStageControls'), source.indexOf('function RuntimePieceFrame'));

test('piece stage controls retain PHP icon affordances with accessible labels', () => {
  assert.match(source, /function PieceToolbarIcon/);
  assert.match(controls, /aria-label="Take screenshot" title="Take screenshot"/);
  assert.match(controls, /aria-label="Open download menu" title="Download"/);
  assert.match(controls, /aria-label="Expand piece to fullscreen" title="Fullscreen"/);
  assert.match(controls, /aria-label="Show hand gesture guide" title="Interaction guide"/);
  assert.doesNotMatch(controls, />Screenshot<|>Download<|>Fullscreen<|>Interaction guide<\/button>/u);
});

test('piece runtime does not add a duplicate visible heading', () => {
  assert.match(source, /aria-label=\{`\$\{render\.title \|\| 'Interactive piece'\} artwork runtime`\}/);
  assert.doesNotMatch(source, /<h1 id="runtime-piece-heading"/);
  assert.match(source, /piece-detail-heading/);
  assert.match(styles, /\.piece-detail-heading \{ font-size:/);
});

test('piece detail keeps only non-duplicative outer actions and places versions below context', () => {
  const surfaceActions = source.slice(source.indexOf('function SurfaceActions'), source.indexOf('function ProgressiveGrid'));
  assert.match(surfaceActions, /kind !== 'piece' && <a className="button secondary-button" href=\{path\}/);
  assert.match(surfaceActions, /kind !== 'piece' && <button className="button secondary-button" type="button" onClick=\{\(\) => void share\(\)\}/);
  assert.match(surfaceActions, /<PublicPieceVersions pieceId=\{Number\(slugOrId\)\} currentVersionNumber=\{null\} \/>/);
  assert.match(styles, /\.piece-detail > \.surface-actions > \.piece-versions \{ order: 6\.5; \}/);
});

test('global-mode p5 declarations reach the runtime global scope and boot in p5 global mode', () => {
  assert.match(runtime, /\(0, eval\)\(PIECE_CODE/u);
  assert.doesNotMatch(runtime, /new Function\(PIECE_CODE/u);
  assert.match(runtime, /typeof window\.sketch === 'function' \|\| typeof window\.setup === 'function' \|\| typeof window\.draw === 'function'/u);
  assert.match(runtime, /new window\.p5\(window\.sketch, parent\) : new window\.p5\(parent\)/u);
});

test('isolated piece routes are stage-only without site chrome or a details footer', () => {  const frame = source.slice(source.indexOf('function RuntimePieceFrame'), source.indexOf('function RuntimeCollectionView'));
  assert.doesNotMatch(frame, /runtime-piece-footer/u);
  assert.match(frame, /\{!isolatedRoute && <a className="button" href=\{`\/pieces\/\$\{render\.id\}`\}>View piece details<\/a>\}/u);
  assert.doesNotMatch(frame, /Optional device access|Optional immersive controls/u);
  assert.match(source, /immersive=\{requestedPath\.startsWith\('\/immersive\/'\)\} isolatedRoute/u);
});

test('immersive routes keep compact in-stage camera, microphone, motion, and exit controls', () => {
  const controlsSource = source.slice(source.indexOf('function PieceStageControls'), source.indexOf('function RuntimePieceFrame'));
  assert.match(controlsSource, /aria-label=\{device === 'camera' \? 'Stop camera access' : 'Enable camera'\}/u);
  assert.match(controlsSource, /aria-label=\{device === 'microphone' \? 'Stop microphone access' : 'Enable microphone'\}/u);
  assert.match(controlsSource, /aria-label="Enable device orientation" title="Enable device orientation"/u);
  assert.match(controlsSource, /aria-label="Exit immersive view" title="Exit immersive view"/u);
  assert.match(source, /returnToParam\.startsWith\('\/'\) && !returnToParam\.startsWith\('\/\/'\) \? returnToParam : `\/pieces\/\$\{render\.id\}`/u);
  assert.doesNotMatch(source, /function ImmersiveDeviceControls|function ImmersiveInteractionControls/u);
});
