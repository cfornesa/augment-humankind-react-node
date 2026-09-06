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

const report = {
  ok: results.length === checks.length && results.every((result) => result.ok),
  localMvp: true,
  generatedAt: new Date().toISOString(),
  checks: results,
  skipped: checks.slice(results.length).map(([name]) => name),
  externalEvidence: ['browser/device hardware', 'live provider credentials/egress', 'published Replit deployment', 'production cutover'],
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
  externalEvidence: report.externalEvidence,
}, null, 2));
if (!report.ok) process.exitCode = 1;
