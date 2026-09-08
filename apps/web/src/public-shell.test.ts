import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

test('public footer follows the PHP attribution and footer-navigation contract', () => {
  assert.match(source, /&copy; \{new Date\(\)\.getFullYear\(\)\} \{title\}\{footerCredit \? `\. \$\{footerCredit\}` : ''\}/u);
  assert.match(source, /<nav aria-label="Footer navigation">/u);
  assert.match(source, /publicCopyText\(publicCopy\?\.publicArt, \['footer_credit'\]/u);
  assert.doesNotMatch(source, /Content is served from the configured CMS database\./u);
  assert.match(styles, /\.site-footer nav \{ display: flex; flex-wrap: wrap; gap: 0\.5rem 1\.25rem; \}/u);
});

test('exactly one lower-right visitor theme icon exists and no visitor System/Light/Dark pills are rendered', () => {
  assert.match(styles, /\.theme-toggle \{[^}]*position: fixed; right: 1\.5rem; bottom: 1\.5rem;/u);
  assert.match(source, /<ThemeControl value=\{visitorThemeMode\} onChange=\{updateVisitorTheme\} \/>/u);
  assert.equal(source.match(/<ThemeControl /gu)?.length, 1);
  assert.doesNotMatch(source, /aria-label="System theme"|'system'[^;]*Visitor|Light \/ Dark pills/u);
  assert.match(source, /defaultThemeMode\?: 'system' \| 'light' \| 'dark'/u);
});

test('public gallery card links use the PHP artwork-card treatment instead of browser defaults', () => {
  assert.match(styles, /\.page-list \.page-card a \{ color: inherit; font-weight: 400; text-decoration: none; \}/u);
  assert.match(styles, /\.page-list \.page-card a:hover, \.page-list \.page-card a:focus-visible \{ text-decoration: underline;/u);
});

test('the public header exposes Account as the rightmost control with session-aware actions', () => {
  assert.match(source, /<AccountControl \/>\s*\n?\s*<ThemeControl value=\{visitorThemeMode\}/u);
  assert.match(source, /getJson<AccountSession>\('\/api\/auth\/session'\)/u);
  assert.match(source, /getJson<\{ profile: \{ image: string \| null \} \}>\('\/api\/auth\/profile-settings'\)/u);
  assert.match(source, /fetch\('\/api\/auth\/logout', \{ method: 'POST', headers: \{ 'x-csrf-token': csrfToken \}/u);
  assert.match(source, /aria-label=\{`Account menu for \$\{displayName\}`\}/u);
  assert.match(source, /aria-label="Sign in to your account"/u);
  assert.match(source, /photoUrl \? <img className="account-photo" src=\{photoUrl\} alt="" \/> : <PieceToolbarIcon name="user" \/>/u);
  assert.match(source, /setPhotoUrl\(safeImageUrl\(profile\.profile\?\.image \|\| null\)\)/u);
  assert.match(styles, /\.account-menu \{[^}]*position: absolute; right: 0;/u);
});
