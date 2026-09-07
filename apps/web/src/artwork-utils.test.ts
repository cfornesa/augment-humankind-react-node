import assert from 'node:assert/strict';
import test from 'node:test';
import { excerptText } from './artwork-utils.js';

test('excerptText turns stored markup into a concise readable summary', () => {
  assert.equal(excerptText('<p>First&nbsp;line</p><p>Second &amp; line</p>'), 'First line Second & line');
});

test('excerptText bounds long summaries with an ellipsis', () => {
  assert.equal(excerptText('0123456789', 6), '01234…');
});
