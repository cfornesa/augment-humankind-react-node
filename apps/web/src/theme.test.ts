import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveThemeMode, readStoredThemePreference, themePreferenceStorageKey, writeStoredThemePreference } from './theme.js';

test('theme preference storage accepts only known values', () => {
  const values = new Map<string, string>([[themePreferenceStorageKey, 'dark']]);
  assert.equal(readStoredThemePreference({ getItem: (key) => values.get(key) || null }), 'dark');
  values.set(themePreferenceStorageKey, 'sepia');
  assert.equal(readStoredThemePreference({ getItem: (key) => values.get(key) || null }), null);
});

test('theme preference storage failures are harmless', () => {
  assert.equal(readStoredThemePreference({ getItem: () => { throw new Error('blocked'); } }), null);
  assert.doesNotThrow(() => writeStoredThemePreference({ setItem: () => { throw new Error('blocked'); } }, 'light'));
});

test('system preference follows the operating system while explicit modes win', () => {
  assert.equal(effectiveThemeMode('system', true), 'dark');
  assert.equal(effectiveThemeMode('system', false), 'light');
  assert.equal(effectiveThemeMode('light', true), 'light');
  assert.equal(effectiveThemeMode('dark', false), 'dark');
});
