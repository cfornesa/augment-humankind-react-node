import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');

test('public managed form sections are omitted completely', () => {
  assert.match(source, /sections\.filter\(\(section\) => section\.sectionKind !== 'form'\)/u);
  assert.doesNotMatch(source, /function FormSection/u);
  assert.doesNotMatch(source, /\/api\/forms\/\$\{activeForm\.id\}\/submit/u);
});

test('contact route behavior stays bounded while configured contact navigation remains visible', () => {
  assert.match(source, /const isContactRoute = requestedPath === '\/contact'/u);
  assert.match(source, /const publicNavigation = state\.navigation\.map/u);
  assert.doesNotMatch(source, /pathname === '\/contact' \? null/u);
});
