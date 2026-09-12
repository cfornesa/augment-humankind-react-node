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

test('portfolio gallery cards use a neutral geometry-preserving thumbnail placeholder', () => {
  assert.doesNotMatch(source, /Thumbnail unavailable/i);
  assert.match(source, /<div className="content-thumbnail thumbnail-placeholder" aria-hidden="true" \/>/u);
  const gallery = source.slice(source.indexOf('<div className="portfolio-gallery-sections">'), source.indexOf('</section>', source.indexOf('gallery-pieces-heading')));
  assert.equal((gallery.match(/<GalleryThumbnail /gu) || []).length, 4);
  assert.doesNotMatch(gallery, /&& <img className="content-thumbnail"/u);
});

test('portfolio gallery title and browse-all links are styled with public tokens, not default anchors', () => {
  assert.match(source, /className="gallery-section-link"/u);
  assert.match(styles, /\.page-list \.page-card a(?:,\s*\.page-list \.page-card a:visited)?\s*\{ color: inherit;/u);
  assert.match(styles, /\.gallery-section-link\s*\{[^}]*var\(--color-primary\)/u);
  assert.match(styles, /\.gallery-section-link:hover,\s*\.gallery-section-link:focus-visible\s*\{[^}]*text-decoration/u);
});

test('catalog routes use truthful loading and archive filter controls', () => {
  assert.match(source, /const isCatalogRoute = requestedPath === '\/portfolio'/u);
  assert.match(source, /isCatalogRoute \? Promise\.resolve\(\{ pages: \[\] as Page\[\] \}\)/u);
  assert.match(source, /function CatalogFilters\(/u);
  assert.match(source, /No exhibits match your search\./u);
  assert.match(source, /No exhibit collections match your search\./u);
  assert.match(source, /Loading portfolio items…/u);
});

function detailBranch(marker: string): string {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `detail branch marker not found: ${marker}`);
  return source.slice(start, start + 4000);
}

test('exhibit detail presents the media surface before the long description', () => {
  const branch = detailBranch('exhibitRoute ? exhibit ? <article className="exhibit-detail">');
  const mediaIndex = branch.indexOf('<ExhibitMedia items={exhibit.items || []} />');
  const descriptionIndex = branch.indexOf('<RichContent html={exhibit.descriptionHtml}');
  assert.notEqual(mediaIndex, -1);
  assert.notEqual(descriptionIndex, -1);
  assert.ok(mediaIndex < descriptionIndex, 'exhibit artwork must precede the long description');
  assert.doesNotMatch(branch, /Back to exhibits/u);
});

test('return navigation renders before the detail title, matching PHP work-back order', () => {
  const navIndex = source.indexOf('<nav className="section-links" aria-label="Return navigation">');
  assert.notEqual(navIndex, -1);
  const headingIndex = source.indexOf('<div className="section-heading"><p className="eyebrow">{publicCopyText(copy, [\'eyebrow\'], \'Art platform\')}</p>');
  assert.notEqual(headingIndex, -1);
  assert.ok(navIndex < headingIndex, 'return navigation must precede the section heading');
  assert.match(source, /\{collectionRoute && <a href="\/collections">Back to collections<\/a>\}/u);
  assert.match(source, /\{nativeCollectionRoute && <a href="\/portfolio\/exhibit-collections">Back to exhibit collections<\/a>\}/u);
  assert.match(source, /\{exhibitRoute && <a href="\/portfolio\/exhibits">Back to exhibits<\/a>\}/u);
});

test('collection details present the stage surface before the description', () => {
  const platform = detailBranch('collectionRoute ? collection ? <article className="collection-detail">');
  assert.ok(platform.indexOf('CollectionStage') < platform.indexOf('{collection.description ||'), 'collection stage must precede the description');
  assert.doesNotMatch(platform, /Back to collections/u);
  const native = detailBranch('nativeCollectionRoute ? nativeCollection ? <article className="collection-detail">');
  assert.ok(native.indexOf('ExhibitCollectionStage') < native.indexOf('{nativeCollection.description ||'), 'exhibit-collection stage must precede the description');
  assert.doesNotMatch(native, /Back to exhibit collections/u);
});

test('collection and exhibit stage surfaces keep bounded keyboard navigation', () => {
  const stage = source.slice(source.indexOf('function RuntimeWallGallery'), source.indexOf('function CollectionStage'));
  assert.match(stage, /aria-label=\{`\$\{title\} gallery controls`\}/u);
  assert.match(stage, /'ArrowLeft'/u);
  assert.match(stage, /data-live-budget=\{liveBudget\}/u);
  assert.match(stage, /data-wall-slot=\{liveIds\.includes/u);
  const exhibit = source.slice(source.indexOf('function ExhibitMedia'), source.indexOf('function CollectionItems'));
  assert.match(exhibit, /aria-label="Show previous artwork slide"/u);
  assert.match(exhibit, /role="tablist" aria-label="Artwork slide chooser"/u);
  assert.match(exhibit, /requestFullscreen/u);
});

test('exhibit detail stage fills the available viewport without automatic fullscreen', () => {
  assert.match(styles, /\.exhibit-carousel \{[^}]*min-height: min\(70vh, 52rem\)/u);
  assert.match(styles, /\.exhibit-detail \.exhibit-carousel-stage \{[^}]*min-height: min\(58vh, 40rem\)/u);
  assert.match(styles, /@media \(max-width: 44rem\) \{[\s\S]*?\.exhibit-carousel \{ min-height: calc\(100vh - 8rem\); \}/u);
  assert.match(styles, /@media \(max-width: 44rem\) \{[\s\S]*?\.exhibit-carousel-stage \{ grid-template-columns: 1fr; min-height: calc\(70vh - 4rem\); \}/u);
  assert.match(source, /<button className="button secondary-button" type="button" onClick=\{\(\) => void carouselRef\.current\?\.requestFullscreen\?\.\(\)\}>Fullscreen<\/button>/u);
});

test('exhibit headings use explicit theme foreground tokens', () => {
  assert.match(styles, /\.portfolio-panel #portfolio-heading, \.portfolio-panel #comments-heading \{ color: var\(--color-foreground\); \}/u);
  assert.ok(styles.includes('[data-layout-theme="celestial"] .portfolio-panel #comments-heading'));
  assert.ok(styles.includes('color: var(--color-foreground);'));
});

test('public comment fields and portfolio cards have responsive boundaries', () => {
  assert.match(styles, /\.comment-form textarea \{[^}]*width: 100%/u);
  assert.match(styles, /\.portfolio-gallery-sections \.page-card \{ display: grid/u);
});

test('immersive exhibit thumbnails fall back to an approved poster media field', () => {
  assert.match(source, /exhibit\.items\?\.find\(\(item\) => item\.mediaKind === 'video' && item\.posterMediaFileId\)/u);
  assert.match(source, /safeImageUrl\(`\/media\/\$\{poster\}`\)/u);
});

test('immersive exhibit thumbnails prefer the first approved image before video posters', () => {
  assert.match(source, /item\.mediaKind === 'image' && item\.mediaFileId/u);
  assert.match(source, /item\.mediaKind === 'video' && item\.posterMediaFileId/u);
});

test('immersive exhibit stages pass the resolved structured preview into the wall', () => {
  const exhibit = source.slice(source.indexOf('function RuntimeExhibitView'), source.indexOf('function decodeImmersiveImageReference'));
  assert.match(exhibit, /const preview = exhibitThumbnailUrl\(exhibit\)/u);
  assert.match(exhibit, /index === 0 \? preview : null/u);
  assert.match(exhibit, /const stagedItems = items\.length > 0 \? items : preview \?/u);
  assert.match(exhibit, /<RuntimeWallGallery title=\{exhibit\.title \|\| 'Exhibit'\} items=\{stagedItems\}/u);
});

test('non-embed immersive collections retain the public shell while embed stays isolated', () => {
  assert.match(source, /isRuntimeCollectionRoute && \(requestedPath\.startsWith\('\/embed\/'\) \|\| searchParams\.get\('embed'\) === '1'\)/u);
});

test('exhibit iframe media renders only HTTPS sources in a sandbox with a safe fallback', () => {
  assert.match(source, /const url = new URL\(source\.startsWith\('\/\/'\) \? `https:\$\{source\}` : source, window\.location\.origin\);/u);
  assert.match(source, /return url\.protocol === 'https:' \? url\.href : null;/u);
  assert.match(source, /sandbox="allow-scripts allow-same-origin allow-forms allow-popups"/u);
  assert.match(source, /<span className="media-placeholder">Embedded artwork is unavailable\.<\/span>/u);
});

test('dedicated embed and immersive collection and exhibit routes are isolated with return navigation', () => {
  assert.ok(source.includes('requestedPath.match(/^\\/(?:embed|immersive)\\/collections\\/([a-z0-9-]+)$/)'));
  assert.ok(source.includes('requestedPath.match(/^\\/(?:embed|immersive)\\/exhibits\\/([a-z0-9-]+)$/)'));
  assert.match(source, /const isolatedRoute = isRuntimePieceRoute[\s\S]*isRuntimeCollectionRoute && \(requestedPath\.startsWith\('\/embed\/'\) \|\| searchParams\.get\('embed'\) === '1'\)[\s\S]*\|\| isRuntimeExhibitRoute/u);
  assert.match(source, /<RuntimeCollectionView collection=\{state\.selectedCollection\} pieces=\{state\.pieces\} isolated \/>/u);
  assert.match(source, /embedPath=\{`\/immersive\/collections\/\$\{encodeURIComponent\(collection\.slug\)\}\?embed=1`\}/u);
  assert.match(source, /embedPath=\{null\}/u);
});

test('the Site content catch-all guard and page listing are removed', () => {
  assert.doesNotMatch(source, /Published pages/u);
  assert.doesNotMatch(source, /Site content/u);
  assert.doesNotMatch(source, /Back to all pages/u);
  assert.doesNotMatch(source, /aria-labelledby="pages-heading"/u);
  assert.doesNotMatch(source, /\{!state\.loading && !state\.error && !isNotFound && !isBlogRoute && !isPortfolioRoute && !isSearchRoute/u);
});

test('home and CMS page routes render the selected page content without generic chrome', () => {
  assert.match(source, /currentPage && !isNotFound && !isBlogRoute && !isPortfolioRoute && !isSearchRoute && !isProfileRoute && !isLoginRoute && !isUserSettingsRoute && !isRuntimePieceRoute && !isRuntimeCollectionRoute && !isRuntimeExhibitRoute && !isImmersiveImageRoute && !runtimePostId && !isAdminRoute/u);
  assert.match(source, /<section className="content-panel page-content-panel" aria-labelledby="page-content-title">/u);
  assert.match(source, /<h2 id="page-content-title">\{currentPage\.title\}<\/h2>/u);
  assert.doesNotMatch(source, /<a href="\/">Back to all pages<\/a>/u);
});

test('isolated collection loading has a primary-only boundary, exact-404 native fallback, and bounded recovery', () => {
  assert.match(source, /import \{ CollectionRequestError, loadRuntimeCollection \} from '\.\/runtime-collection-loading\.js';/u);
  assert.match(source, /throw new CollectionRequestError\(errorCode \|\| `Request failed: \$\{response\.status\}`, response\.status\);/u);
  assert.match(source, /runtimeCollectionSlug\) \{\s*\n\s*const runtimeCollection = await loadRuntimeCollection<PortfolioCollection, NativeCollection, ArtPiece>\(runtimeCollectionSlug, getJson\);/u);
  assert.match(source, /function RuntimeCollectionUnavailable\(/u);
  assert.match(source, /role="alert"><p>\{name\} is currently unavailable\.<\/p><button type="button" onClick=\{onRetry\}>Try again<\/button>/u);
});

test('isolated collection runtimes omit their details footers and preserve stage controls', () => {
  assert.match(source, /function RuntimeNativeCollectionView\(/u);
  assert.match(source, /<RuntimeNativeCollectionView collection=\{state\.selectedNativeCollection\} isolated \/>/u);
  assert.match(source, /\{!isolated && <p className="runtime-piece-footer"><a href=\{`\/collections\/\$\{collection\.slug\}`\}>View collection details<\/a><\/p>\}/u);
  assert.match(source, /\{!isolated && <p className="runtime-piece-footer"><a href=\{`\/portfolio\/collection\/\$\{collection\.slug\}`\}>View collection details<\/a><\/p>\}/u);
  assert.match(source, /runtimeCollectionSlug && !state\.runtimeCollectionUnavailable && !state\.selectedCollection && <RuntimeNativeCollectionView/u);
});

test('platform immersive collections expose a bounded wall gallery with safe fallbacks', () => {
  const wall = source.slice(source.indexOf('function RuntimeWallGallery'), source.indexOf('function RuntimePieceView'));
  assert.match(wall, /className="collection-wall" aria-label=\{`\$\{title\} wall gallery`\}/u);
  assert.match(wall, /className="collection-wall-scene" data-wall-state=\{wallState\}/u);
  assert.match(wall, /Three\.js gallery wall/u);
  assert.match(wall, /className="collection-wall-selected"/u);
  assert.match(wall, /The 3D wall is unavailable; use the item controls below/u);
  assert.match(wall, /Retry artwork/u);
  assert.match(wall, /className="collection-wall-items"/u);
  assert.match(wall, /data-live-budget=\{liveBudget\}/u);
  assert.match(wall, /data-wall-slot=\{liveIds\.includes/u);
  assert.match(wall, /data-wall-engine=\{item\.engine \|\| 'media'\}/u);
  assert.match(source, /event\.target instanceof HTMLInputElement/u);
});

test('platform collection staging preserves ordered media and renderer identity', () => {
  const stage = source.slice(source.indexOf('function CollectionStage'), source.indexOf('function ExhibitCollectionStage'));
  assert.match(stage, /sort\(\(left, right\) => left\.sortOrder - right\.sortOrder\)/u);
  assert.match(stage, /candidate\.itemType === 'art_piece'/u);
  assert.match(stage, /source: piece \? safeImageUrl\(piece\.thumbnailUrl\) : apiOriginUrl\(`\/api\/media-assets\/\$\{candidate\.itemId\}`\)/u);
  assert.match(stage, /engine: piece\?\.engine \|\| null/u);
  assert.match(stage, /renderId: piece\?\.id/u);
});

test('the /portfolio gallery cards reserve thumbnail geometry with placeholders', () => {
  const gallery = source.slice(source.indexOf('<div className="portfolio-gallery-sections">'), source.indexOf('</section>', source.indexOf('gallery-pieces-heading')));
  assert.equal((gallery.match(/<GalleryThumbnail /gu) || []).length, 4);
  assert.doesNotMatch(gallery, /&& <img className="content-thumbnail"/u);
});
