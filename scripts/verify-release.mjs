import { spawnSync } from 'node:child_process';
import { platform } from 'node:process';
import fs from 'node:fs';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
const checks = [
  ['typecheck', ['run', 'typecheck']],
  ['api-tests', ['test', '--workspace', '@augment-humankind/api']],
  ['web-tests', ['test', '--workspace', '@augment-humankind/web']],
  ['web-build', ['run', 'build']],
  ['repository-safety', ['run', 'safety:verify']],
  ['discovery-inventory', ['run', 'discovery:verify']],
  ['development-smoke', ['run', 'dev:verify']],
];

export async function verifyPublishedRoutes(baseUrl) {
  const origin = new URL(baseUrl);
  origin.pathname = origin.pathname.replace(/\/$/u, '');
  const fetchJson = async (path) => {
    const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(15_000), headers: { accept: 'application/json' } });
    const text = await response.text();
    if (text.length > 1_000_000) throw new Error(`${path}: response exceeded bounded verification limit`);
    let body;
    try { body = JSON.parse(text); } catch { throw new Error(`${path}: expected JSON response`); }
    return { response, body };
  };
  const shell = await fetch(`${origin}/`, { signal: AbortSignal.timeout(15_000), headers: { accept: 'text/html' } });
  const shellBody = await shell.text();
  if (!shell.ok || !shellBody.includes('id="root"')) throw new Error(`/: shell unavailable (${shell.status})`);
  const health = await fetchJson('/health');
  if (health.response.status !== 200 || health.body.status !== 'ok') throw new Error('/health: liveness failed');
  const database = await fetchJson('/health/database');
  if (database.response.status !== 200 || database.body.status !== 'ok' || database.body.service !== 'database') {
    throw new Error('/health/database: database-backed readiness failed while liveness may be healthy');
  }
  const site = await fetchJson('/api/site');
  if (site.response.status !== 200 || !site.body.site || typeof site.body.site.title !== 'string' || site.body.site.title.trim() === '') throw new Error('/api/site: bounded public content unavailable');
  const navigation = await fetchJson('/api/navigation');
  if (navigation.response.status !== 200 || !Array.isArray(navigation.body.navigation)) throw new Error('/api/navigation: bounded navigation response unavailable');
  return {
    ok: true,
    baseUrl: origin.origin,
    shell: shell.status,
    health: health.response.status,
    database: database.response.status,
    site: site.response.status,
    navigation: navigation.response.status,
  };
}

if (process.env.RELEASE_RUN_POSTGRES === 'YES' || process.env.POSTGRES_MIGRATION_CONFIRM === 'YES') {
  checks.push(['postgres-verify', ['run', 'db:postgres:verify']]);
}
if (process.env.RELEASE_RUN_LOCAL_DB === 'YES') {
  checks.push(['database-concurrency', ['run', 'db:concurrency:verify']]);
}
if (process.env.RELEASE_RUN_MUTATING_DB === 'YES') {
  checks.push(['database-recovery', ['run', 'db:recovery:verify']]);
}
if (process.env.RELEASE_RUN_RECONCILIATION === 'YES') {
  checks.push(['source-local-reconciliation', ['run', 'db:reconcile:local']]);
}

function redact(output) {
  let value = output;
  for (const [key, secret] of Object.entries(process.env)) {
    if (secret && secret.length >= 8 && /pass|secret|token|key|password|credential|url/i.test(key)) value = value.replaceAll(secret, '<redacted>');
  }
  return value.replace(/(authorization\s*[:=]\s*bearer\s+)[^\s,}]+/giu, '$1<redacted>').slice(-20_000);
}

const results = [];
for (const [name, args] of checks) {
  const startedAt = Date.now();
  const result = spawnSync(npmCommand, args, { cwd: process.cwd(), env: process.env, encoding: 'utf8' });
  const stdout = typeof result.stdout === 'string' ? result.stdout : '';
  const stderr = typeof result.stderr === 'string' ? result.stderr : '';
  results.push({
    name,
    command: `${npmCommand} ${args.join(' ')}`,
    ok: result.status === 0,
    status: result.status,
    signal: result.signal,
    durationMs: Date.now() - startedAt,
    stdout: redact(stdout),
    stderr: redact(stderr),
  });
  if (result.status !== 0) break;
}

let published = null;
if (process.env.RELEASE_PUBLISHED_APP_URL) {
  try {
    published = await verifyPublishedRoutes(process.env.RELEASE_PUBLISHED_APP_URL);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    results.push({ name: 'published-database-routes', command: 'verifyPublishedRoutes(RELEASE_PUBLISHED_APP_URL)', ok: false, status: 1, signal: null, durationMs: 0, stdout: '', stderr: redact(message) });
  }
}

const report = {
  ok: results.length === checks.length && results.every((result) => result.ok),
  localMvp: true,
  generatedAt: new Date().toISOString(),
  checks: results,
  skipped: checks.slice(results.length).map(([name]) => name),
  externalEvidence: ['browser/device hardware', 'live provider credentials/egress', 'published Replit deployment', 'production cutover'],
  published,
};
if (process.env.RELEASE_REPORT_FILE) {
  fs.writeFileSync(process.env.RELEASE_REPORT_FILE, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
}
console.log(JSON.stringify({
  ok: report.ok,
  localMvp: report.localMvp,
  checks: results.map(({ name, ok, status, durationMs }) => ({ name, ok, status, durationMs })),
  skipped: report.skipped,
  reportFile: process.env.RELEASE_REPORT_FILE || null,
  published,
  externalEvidence: report.externalEvidence,
}, null, 2));
if (!report.ok) process.exitCode = 1;
