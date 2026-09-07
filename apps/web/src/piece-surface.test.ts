import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const controls = source.slice(source.indexOf('function PieceStageControls'), source.indexOf('function ImmersiveDeviceControls'));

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
