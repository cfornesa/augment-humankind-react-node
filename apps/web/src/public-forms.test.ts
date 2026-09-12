import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');

test('public managed forms render select fields as labelled machine-value options', () => {
  assert.match(source, /field\.options\.map\(\(option\) => <option key=\{option\.value\} value=\{option\.value\}>\{option\.label\}<\/option>\)/u);
  assert.match(source, /<option value="" disabled>Select an option<\/option>/u);
});

test('a select field with zero valid options renders a truthful unavailable state', () => {
  assert.match(source, /field\.options\.length === 0 \? <span className="empty-state" role="alert">This select field has no available options yet\.<\/span>/u);
});

test('a dead required select disables the submit control rather than allowing a broken submission', () => {
  assert.match(source, /const hasDeadRequiredSelect = form\.fields\.some\(\(field\) => field\.fieldType === 'select' && field\.isRequired && field\.options\.length === 0\);/u);
  assert.match(source, /<button className="button" type="submit" disabled=\{hasDeadRequiredSelect\}>\{form\.submitLabel\}<\/button>/u);
});

test('form submission posts bounded values to the existing submit boundary', () => {
  assert.match(source, /\/api\/forms\/\$\{activeForm\.id\}\/submit/u);
  assert.match(source, /JSON\.stringify\(\{ values \}\)/u);
});

test('public contact forms consume the server-owned delivery readiness signal', () => {
  assert.match(source, /deliveryAvailable: boolean/u);
  assert.match(source, /if \(!form\.deliveryAvailable\) return <p className="error" role="alert">This form is currently unavailable\. Please try again later\.<\/p>/u);
});
