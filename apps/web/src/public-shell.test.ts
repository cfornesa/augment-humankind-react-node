import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const pieceRuntime = readFileSync(new URL('../public/piece-runtime/piece-runtime.js', import.meta.url), 'utf8');

test('public footer follows the PHP attribution and footer-navigation contract', () => {
  assert.match(source, /&copy; \{new Date\(\)\.getFullYear\(\)\} \{title\}\{footerCredit \? `\. \$\{footerCredit\}` : ''\}/u);
  assert.match(source, /<nav aria-label="Footer navigation">/u);
  assert.match(source, /publicCopyText\(publicCopy\?\.publicArt, \['footer_credit'\]/u);
  assert.doesNotMatch(source, /Content is served from the configured CMS database\./u);
  assert.match(styles, /\.site-footer nav \{ display: flex; flex-wrap: wrap; gap: 0\.5rem 1\.25rem; \}/u);
});

test('the repeated hero is restricted to home and admin routes', () => {
  assert.match(source, /const showGlobalHero = requestedPath === '\/' \|\| isAdminRoute/u);
});

test('public headings and links use local readable theme tokens', () => {
  assert.match(styles, /h1, h2, h3 \{ font-family: 'Pinyon Script'/u);
  assert.match(styles, /a \{ color: var\(--color-primary\); \}/u);
  assert.match(styles, /\[data-layout-theme="celestial"\] body \{ background: var\(--color-background\); color: var\(--color-foreground\); \}/u);
  assert.match(styles, /\[data-layout-theme="celestial"\] \.page-card,[\s\S]*background: var\(--color-panel\); border-color: var\(--color-border\)/u);
  assert.match(styles, /\.section-links \{ color: var\(--color-muted-foreground\);/u);
  assert.match(styles, /\.site-footer \{ border-top: 1px solid var\(--color-border\); color: var\(--color-muted-foreground\);/u);
  assert.match(styles, /\[data-layout-theme="celestial"\] main a:not\(\.button\) \{ color: var\(--color-foreground\); \}/u);
});

test('exactly one lower-right visitor theme icon exists and no visitor System/Light/Dark pills are rendered', () => {
  assert.match(styles, /\.theme-toggle \{[^}]*position: fixed; right: 1\.5rem; bottom: 1\.5rem;/u);
  assert.match(source, /<ThemeControl value=\{visitorThemeMode\} onChange=\{updateVisitorTheme\} \/>/u);
  assert.equal(source.match(/<ThemeControl /gu)?.length, 1);
  assert.doesNotMatch(source, /aria-label="System theme"|'system'[^;]*Visitor|Light \/ Dark pills/u);
  assert.match(source, /defaultThemeMode\?: 'system' \| 'light' \| 'dark'/u);
});

test('the visitor theme control is outside the header stacking context so its fixed hit target stays above mobile navigation and footer', () => {
  assert.match(source, /<\/header>\}\s*\{!isolatedRoute && <ThemeControl value=\{visitorThemeMode\} onChange=\{updateVisitorTheme\} \/>\}\s*<main/u);
});

test('public gallery card links use the PHP artwork-card treatment instead of browser defaults', () => {
  assert.match(styles, /\.page-list \.page-card a(?:,\s*\.page-list \.page-card a:visited)?\s*\{ color: inherit; font-weight: 400; text-decoration: none; \}/u);
  assert.match(styles, /\.page-list \.page-card a:hover,\s*\.page-list \.page-card a:focus-visible\s*\{ text-decoration: underline;/u);
});

test('the public header exposes Account as the rightmost control with session-aware actions', () => {
  assert.match(source, /<AccountControl \/>/u);
  assert.match(source, /<\/header>\}\s*\{!isolatedRoute && <ThemeControl value=\{visitorThemeMode\}/u);
  assert.match(source, /getJson<AccountSession>\('\/api\/auth\/session'\)/u);
  assert.match(source, /getJson<\{ profile: \{ image: string \| null \} \}>\('\/api\/auth\/profile-settings'\)/u);
  assert.match(source, /fetch\('\/api\/auth\/logout', \{ method: 'POST', headers: \{ 'x-csrf-token': csrfToken \}/u);
  assert.match(source, /aria-label=\{`Account menu for \$\{displayName\}`\}/u);
  assert.match(source, /aria-label="Open sign-in menu"/u);
  assert.match(source, /photoUrl \? <img className="account-photo" src=\{photoUrl\} alt="" \/> : <PieceToolbarIcon name="user" \/>/u);
  assert.match(source, /setPhotoUrl\(safeImageUrl\(profile\.profile\?\.image \|\| null\)\)/u);
  assert.match(styles, /\.account-menu \{[^}]*position: absolute; right: 0;/u);
});

test('anonymous account menu is the PHP-style icon trigger with a single sign-in choice', () => {
  assert.doesNotMatch(source, /<a className="account-toggle"[^>]*href="\/login"[^>]*>Sign in<\/a>/u);
  assert.match(source, /<button className="account-toggle"[^>]*aria-label="Open sign-in menu"/u);
  assert.match(source, /<div className="account-menu" role="menu" aria-label="Sign-in choices">/u);
  assert.match(source, /<a role="menuitem" href="\/login">Sign in<\/a>/u);
});

test('account affordance keeps visible keyboard focus and stays rightmost at desktop widths', () => {
  assert.match(styles, /\.account-control \{[^}]*flex-shrink: 0;/u);
  assert.match(styles, /\.site-header \{[^}]*flex-wrap: nowrap;/u);
  assert.match(styles, /\.account-toggle:focus-visible \{[^}]*outline:/u);
});

test('public header centers the nav independently and preserves PHP nav states', () => {
  assert.match(styles, /\.site-header \{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\);/u);
  assert.match(styles, /\.site-header > nav \{[^}]*justify-content: center;[^}]*justify-self: center;/u);
  assert.match(styles, /\.site-header nav a \{[^}]*font-weight: 900;[^}]*padding: \.5rem \.9rem;/u);
  assert.match(styles, /\.site-header nav a:hover, \.site-header nav a:focus-visible, \.site-header nav a\[aria-current="page"\] \{[^}]*background: #f5a23b;[^}]*transform: translate\(2px, 2px\);/u);
  assert.match(source, /aria-current=\{requestedPath === item\.href \|\| \(item\.href !== '\/' && requestedPath\.startsWith\(`\$\{item\.href\}\/`\)\) \? 'page' : undefined\}/u);
  assert.doesNotMatch(source, /href="\/blog" aria-current=\{requestedPath === '\/blog' \|\| requestedPath\.startsWith\('\/blog\/'\) \? 'page' : undefined\}/u);
});

test('public identity and navigation come from one API projection without a duplicate Blog fallback', () => {
  assert.match(source, /const title = state\.site\?\.site\.title\?\.trim\(\) \|\| 'Augment Humankind';/u);
  assert.doesNotMatch(source, /hasBlogNavigation/u);
  assert.equal((source.match(/publicNavigation\.map\(\(item\) =>/gu) || []).length, 2);
  assert.doesNotMatch(source, /title: value\('site_title'\) \|\| 'My Site'/u);
});

test('regular stored pieces use the approved PHP-compatible sandbox while themes stay opaque', () => {
  assert.match(source, /sandbox=\{immersive \? 'allow-scripts' : 'allow-scripts allow-same-origin'\}/u);
  assert.match(source, /cameraAvailable=\{runtimeRender\?\.cameraOverlay !== false\}/u);
  assert.match(source, /runtimeRender\.cameraOverlay !== false \? 'fullscreen; camera;/u);
  assert.match(source, /: 'fullscreen; accelerometer; gyroscope; autoplay'/u);
  assert.match(source, /Content-Security-Policy[^`]*connect-src \$\{runtimeOrigin\} data: blob:[^`]*frame-src 'none'[^`]*form-action 'none'/u);
  assert.match(source, /className="theme-runtime"[^>]*sandbox="allow-scripts"/u);
});

test('piece camera controls are capability-gated and preserve camera lifecycle safeguards', () => {
  assert.match(source, /aria-label="Piece controls"/u);
  assert.match(source, /'Show camera'/u);
  assert.match(source, /Camera opacity/u);
  assert.match(source, /useState\(0\.35\)/u);
  assert.match(source, /Camera permission was denied/u);
  assert.match(source, /bindStreamLifecycle\(stream/u);
  assert.match(source, /cameraReleaseRef\.current\?\./u);
  assert.match(styles, /\.piece-controls-panel \{[^}]*position: absolute;/u);
  assert.match(styles, /\.piece-camera-overlay \{[^}]*inset: 0;/u);
  assert.match(pieceRuntime, /event\.source !== window\.parent/u);
  assert.match(pieceRuntime, /event\.origin !== window\.location\.origin/u);
  assert.match(pieceRuntime, /postToParent\(/u);
});
