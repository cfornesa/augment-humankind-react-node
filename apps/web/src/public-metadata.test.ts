import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { computePageMetadata, resolveOgImageUrl } from './public-metadata.js';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');

const siteFallback = { title: 'Augment Humankind', description: 'A local-first content system.' };
const origin = 'https://augmenthumankind.com';

test('populated page metadata is applied verbatim with an absolute same-origin Open Graph image', () => {
  const resolved = computePageMetadata({
    title: 'Bio | Augment Humankind | AI-empowered exploration',
    description: 'Artist biography and practice overview.',
    ogTitle: 'Bio | Augment Humankind | AI-empowered exploration',
    ogDescription: 'Artist biography and practice overview.',
    ogImage: '/image/83',
  }, siteFallback, origin);
  assert.equal(resolved.title, 'Bio | Augment Humankind | AI-empowered exploration');
  assert.equal(resolved.description, 'Artist biography and practice overview.');
  assert.equal(resolved.ogTitle, 'Bio | Augment Humankind | AI-empowered exploration');
  assert.equal(resolved.ogDescription, 'Artist biography and practice overview.');
  assert.equal(resolved.ogImage, 'https://augmenthumankind.com/image/83');
});

test('null page metadata falls back to the documented site title and description with no Open Graph values', () => {
  const resolved = computePageMetadata(null, siteFallback, origin);
  assert.deepEqual(resolved, { title: siteFallback.title, description: siteFallback.description, ogTitle: null, ogDescription: null, ogImage: null });
});

test('individual null or blank metadata fields fall back per field and emit no Open Graph value', () => {
  const resolved = computePageMetadata({ title: null, description: '   ', ogTitle: null, ogDescription: '', ogImage: null }, siteFallback, origin);
  assert.equal(resolved.title, siteFallback.title);
  assert.equal(resolved.description, siteFallback.description);
  assert.equal(resolved.ogTitle, null);
  assert.equal(resolved.ogDescription, null);
  assert.equal(resolved.ogImage, null);
});

test('invalid Open Graph image schemes and cross-origin values are rejected', () => {
  assert.equal(resolveOgImageUrl('javascript:alert(1)', origin), null);
  assert.equal(resolveOgImageUrl('data:image/png;base64,AAAA', origin), null);
  assert.equal(resolveOgImageUrl('vbscript:x', origin), null);
  assert.equal(resolveOgImageUrl('//evil.example.com/image/83', origin), null);
  assert.equal(resolveOgImageUrl('https://evil.example.com/image/83', origin), null);
  assert.equal(resolveOgImageUrl('   ', origin), null);
  assert.equal(resolveOgImageUrl(null, origin), null);
});

test('same-origin absolute and relative Open Graph image URLs resolve to absolute public URLs', () => {
  assert.equal(resolveOgImageUrl('/image/83', origin), 'https://augmenthumankind.com/image/83');
  assert.equal(resolveOgImageUrl('https://augmenthumankind.com/image/83', origin), 'https://augmenthumankind.com/image/83');
});

test('the document head prefers stored page titles and applies metadata through attributes only', () => {
  assert.match(source, /document\.title = currentPage\?\.meta\?\.title\?\.trim\(\) \? currentPage\.meta\.title\.trim\(\) : routeTitle;/u);
  assert.match(source, /computePageMetadata\(currentPage\.meta, \{ title, description \}, window\.location\.origin\)/u);
  assert.match(source, /existing\.setAttribute\('content', value\)/u);
  assert.doesNotMatch(source, /innerHTML[\s\S]{0,80}og:/u);
});

test('metadata application is bounded to CMS page routes and cleans up on transition', () => {
  assert.match(source, /if \(state\.loading \|\| state\.error \|\| isAdminRoute \|\| isNotFound \|\| !currentPage\) \{\s*\n\s*for \(const element of managedOpenGraph\(\)\) element\.remove\(\);\s*\n\s*applyDescription\(description\);/u);
  assert.match(source, /return \(\) => \{ for \(const element of head\.querySelectorAll\('meta\[data-page-meta="og"\]'\)\) element\.remove\(\); \};/u);
  assert.match(source, /existing \? existing\.setAttribute\('content', value\) : document\.createElement\('meta'\)|const element = existing \|\| document\.createElement\('meta'\);/u);
});

test('the existing one-canonical-link behavior remains intact', () => {
  assert.match(source, /const existing = document\.head\.querySelector\('link\[rel="canonical"\]'\);/u);
  assert.match(source, /link\.setAttribute\('rel', 'canonical'\);/u);
  assert.match(source, /if \(!existing\) document\.head\.appendChild\(link\);/u);
});
