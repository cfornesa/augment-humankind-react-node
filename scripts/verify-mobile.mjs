import { readFile } from 'node:fs/promises';

const stylesheet = await readFile(new URL('../apps/web/src/styles.css', import.meta.url), 'utf8');
const checks = [
  ['narrow layouts do not force a body minimum width', /body\s*\{[^}]*line-height:/s.test(stylesheet) && !/body\s*\{[^}]*min-width:/s.test(stylesheet)],
  ['navigation controls have 44px minimum targets', /nav a\s*\{[^}]*min-height:\s*2\.75rem/s.test(stylesheet)],
  ['mobile navigation uses a dedicated narrow breakpoint', /@media\s*\(max-width:\s*44rem\)/s.test(stylesheet)],
  ['forms constrain controls to their container', /\.admin-form input, \.admin-form textarea, \.admin-form select, \.managed-form input, \.managed-form textarea, \.managed-form select\s*\{[^}]*max-width:\s*100%[^}]*width:\s*100%/s.test(stylesheet)],
  ['keyboard focus remains visible', /a:focus-visible, button:focus-visible\s*\{[^}]*outline:\s*3px/s.test(stylesheet)],
  ['reduced motion is explicitly handled', /prefers-reduced-motion:\s*reduce/s.test(stylesheet)],
  ['development fixtures are available for empty and loading-state browser QA', /contentFixture === 'loading'/s.test(await readFile(new URL('../apps/web/src/main.tsx', import.meta.url), 'utf8')) && /contentFixture === 'empty'/s.test(await readFile(new URL('../apps/web/src/main.tsx', import.meta.url), 'utf8'))],
];

const failures = checks.filter(([, passed]) => !passed).map(([name]) => name);
if (failures.length > 0) {
  console.error(JSON.stringify({ ok: false, failures }));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, checks: checks.map(([name]) => name) }, null, 2));
