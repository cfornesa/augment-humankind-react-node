import assert from 'node:assert/strict';
import test from 'node:test';
import { computeDiffLines } from './artwork-utils.js';

test('computeDiffLines returns no-change marker when texts match exactly', () => {
  const result = computeDiffLines('const a = 1;\nconsole.log(a);', 'const a = 1;\nconsole.log(a);');
  assert.equal(result.length, 1);
  assert.equal(result[0].type, 'same');
  assert.equal(result[0].text, '  (No changes)');
});

test('computeDiffLines detects added lines correctly', () => {
  const oldText = 'function setup() {\n  createCanvas(400, 400);\n}';
  const newText = 'function setup() {\n  createCanvas(400, 400);\n  background(0);\n}';
  const result = computeDiffLines(oldText, newText);
  const added = result.filter((r) => r.type === 'add');
  assert.equal(added.length, 1);
  assert.match(added[0].text, /\+.*background\(0\)/);
});

test('computeDiffLines detects removed and modified lines', () => {
  const oldText = 'color = red;\nsize = 10;';
  const newText = 'color = blue;\nsize = 10;';
  const result = computeDiffLines(oldText, newText);
  const del = result.filter((r) => r.type === 'del');
  const add = result.filter((r) => r.type === 'add');
  assert.equal(del.length, 1);
  assert.match(del[0].text, /-.*color = red/);
  assert.equal(add.length, 1);
  assert.match(add[0].text, /\+.*color = blue/);
});

test('computeDiffLines handles empty initial code gracefully', () => {
  const result = computeDiffLines('', 'console.log("hello");');
  assert.ok(result.some((r) => r.type === 'add' && r.text.includes('hello')));
});
