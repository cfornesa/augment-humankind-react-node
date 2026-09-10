import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const surface = source.slice(source.indexOf('function SurfaceActions'), source.indexOf('function ProgressiveGrid'));

test('public art surfaces use one accessible Share overlay and route-bound Embed disclosure', () => {
  assert.match(surface, /<dialog ref=\{shareDialogRef\} className="share-dialog"/u);
  assert.match(surface, /aria-haspopup="dialog"/u);
  assert.match(surface, /\['X'/u);
  assert.match(surface, /\['Bluesky'/u);
  assert.match(surface, /\['LinkedIn'/u);
  assert.match(surface, /\['Facebook'/u);
  assert.match(surface, /Copy link/u);
  assert.match(surface, /event\.key === 'Escape'/u);
  assert.match(surface, /const onCancel = \(event: Event\)/u);
  assert.match(surface, /dialog\.addEventListener\('cancel', onCancel\)/u);
  assert.match(surface, /event\.target === event\.currentTarget/u);
  assert.match(surface, /focusable\(\)/u);
  assert.doesNotMatch(surface, /Share was cancelled/u);
  assert.doesNotMatch(surface, /Copy embed<\/button>/u);
  assert.match(surface, /Embed unavailable/u);
  assert.match(surface, /requestedEmbedPath === undefined/u);
  assert.match(source, /embedPath=\{`\/immersive\/collections\/\$\{encodeURIComponent\(collection\.slug\)\}\?embed=1`\}/u);
  assert.match(source, /embedPath=\{null\}/u);
  assert.match(surface, /new URL\(embedPath, window\.location\.origin\)\.href/u);
  assert.match(styles, /\.share-dialog::backdrop/u);
});
