import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'rich-content.ts'), 'utf8');
const mainSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'main.tsx'), 'utf8');

test('rich-content retains safe external links with a safe new-tab relationship', () => {
  assert.match(source, /safeResource\(value, attribute\.name === 'href'\)/u);
  assert.match(source, /target', '_blank'/u);
  assert.match(source, /rel', 'noreferrer noopener'/u);
  assert.match(source, /!\['http:', 'https:'\]\.includes\(url\.protocol\)/u);
});

test('public exhibit and native collection details sanitize authored rich fields', () => {
  assert.match(mainSource, /html=\{nativeCollection\.descriptionHtml\}/u);
  assert.match(mainSource, /html=\{exhibit\.descriptionHtml\}/u);
  assert.match(mainSource, /html=\{exhibit\.placardNotesHtml\}/u);
  assert.match(mainSource, /sanitizeRichHtml\(html\)/u);
});

test('published post detail sanitizes the full authored content response', () => {
  assert.match(mainSource, /getJson<\{ content: string \}>\(`\/api\/posts\/\$\{blogPostMatch/u);
  assert.match(mainSource, /state\.fullPostContent \? <div className="rich-content" dangerouslySetInnerHTML=\{\{ __html: sanitizeRichHtml\(state\.fullPostContent\) \}\}/u);
});
