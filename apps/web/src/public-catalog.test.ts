import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

test('public catalog grids use explicit full-width variants and preserve progressive loading', () => {
  assert.match(source, /function ProgressiveGrid<[\s\S]*className = ''/u);
  assert.match(source, /className="catalog-grid exhibit-list"/u);
  assert.match(source, /className="catalog-grid exhibit-collection-grid"/u);
  assert.match(source, /className="catalog-grid collection-list"/u);
  assert.match(source, /See more \{label\.toLowerCase\(\)\}/u);
  assert.match(styles, /\.catalog-grid,\s*\.portfolio-gallery-sections \.page-list,\s*\.exhibit-collection-items \{ grid-template-columns: minmax\(0, 1fr\); \}/u);
});

test('public catalog cards retain bounded descriptions and thumbnail fallbacks', () => {
  assert.match(source, /function GalleryThumbnail\(/u);
  assert.match(source, /excerptText\(item\.description\)/u);
  assert.match(source, /Thumbnail unavailable/u);
});

test('catalog routes use truthful loading and archive filter controls', () => {
  assert.match(source, /const isCatalogRoute = requestedPath === '\/portfolio'/u);
  assert.match(source, /isCatalogRoute \? Promise\.resolve\(\{ pages: \[\] as Page\[\] \}\)/u);
  assert.match(source, /function CatalogFilters\(/u);
  assert.match(source, /No exhibits match your search\./u);
  assert.match(source, /No exhibit collections match your search\./u);
  assert.match(source, /Loading portfolio items…/u);
});
