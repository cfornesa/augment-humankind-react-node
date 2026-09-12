import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');

test('public managed form sections are omitted completely', () => {
  assert.match(source, /sections\.filter\(\(section\) => section\.sectionKind !== 'form'\)/u);
  assert.doesNotMatch(source, /function FormSection/u);
  assert.doesNotMatch(source, /\/api\/forms\/\$\{activeForm\.id\}\/submit/u);
});

test('contact route and contact navigation targets are suppressed', () => {
  assert.match(source, /const isContactRoute = requestedPath === '\/contact'/u);
  assert.match(source, /new URL\(href, window\.location\.origin\)\.pathname === '\/contact' \? null/u);
  assert.match(source, /const publicNavigation = state\.navigation\.map/u);
});
