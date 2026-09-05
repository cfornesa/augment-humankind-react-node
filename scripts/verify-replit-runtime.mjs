import { spawn } from 'node:child_process';
import net from 'node:net';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close((error) => error ? reject(error) : resolve(address.port));
    });
  });
}

const port = await freePort();
const testSessionSecret = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const testCronSecret = 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210';

const child = spawn(npmCommand, ['start'], {
  env: {
    ...process.env,
    NODE_ENV: 'production',
    HOST: '127.0.0.1',
    PORT: String(port),
    WEB_DIST_DIR: 'apps/web/dist',
    SESSION_SECRET: testSessionSecret,
    CRON_SECRET: testCronSecret,
    CORS_ALLOWED_ORIGINS: 'https://preview.example.test',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
child.stdout.on('data', (chunk) => { output += chunk.toString(); });
child.stderr.on('data', (chunk) => { output += chunk.toString(); });

try {
  const deadline = Date.now() + 30_000;
  let response;
  while (Date.now() < deadline) {
    try {
      response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!response?.ok) throw new Error(`runtime health check failed: ${output.slice(-500)}`);
  const health = await response.json();

  // 1. Database readiness endpoint reports 503 separately from liveness without leaking secrets or driver details
  const dbHealthRes = await fetch(`http://127.0.0.1:${port}/health/database`);
  const dbHealth = await dbHealthRes.json();
  if (dbHealthRes.status !== 503 || dbHealth.reason !== 'not_configured') {
    throw new Error(`runtime database health check unexpected response: ${dbHealthRes.status} ${JSON.stringify(dbHealth)}`);
  }

  // 2. Shell serving on root
  const shell = await fetch(`http://127.0.0.1:${port}/`);
  const html = await shell.text();
  if (!shell.ok || !html.includes('id="root"')) throw new Error(`runtime shell check failed: ${shell.status}`);

  // 3. Unknown API route returns 404 JSON, not SPA shell
  const apiNotFound = await fetch(`http://127.0.0.1:${port}/api/non-existent-endpoint`);
  if (apiNotFound.status !== 404) throw new Error(`runtime expected 404 for unknown API path, got ${apiNotFound.status}`);
  const apiNotFoundJson = await apiNotFound.json();
  if (apiNotFoundJson.error !== 'not_found') throw new Error(`runtime expected error: not_found, got ${JSON.stringify(apiNotFoundJson)}`);

  // 4. Exact-origin CORS preflight
  const corsAllowed = await fetch(`http://127.0.0.1:${port}/api/auth/csrf`, {
    method: 'OPTIONS',
    headers: { origin: 'https://preview.example.test' },
  });
  if (corsAllowed.status !== 204 || corsAllowed.headers.get('access-control-allow-origin') !== 'https://preview.example.test') {
    throw new Error(`runtime CORS preflight failed: ${corsAllowed.status}`);
  }

  // 5. Cron authentication boundary
  const cronUnauth = await fetch(`http://127.0.0.1:${port}/api/cron/publish-posts`, { method: 'POST' });
  if (cronUnauth.status !== 403) {
    throw new Error(`runtime expected 403 for cron request without secret, got ${cronUnauth.status}`);
  }

  // 6. Redaction check
  if (output.includes('DATABASE_URL=') || output.includes('DB_PASS=') || output.includes(testSessionSecret) || output.includes(testCronSecret)) {
    throw new Error('runtime log exposed secrets or sensitive database configuration');
  }

  console.log(JSON.stringify({
    ok: true,
    host: '127.0.0.1',
    port,
    health,
    dbHealthStatus: dbHealthRes.status,
    dbHealth,
    shell: shell.status,
    apiNotFound: apiNotFound.status,
    corsPreflight: corsAllowed.status,
    cronAuthEnforced: cronUnauth.status,
    secretsRedacted: true,
  }));
} finally {
  child.kill('SIGTERM');
  await new Promise((resolve) => child.once('exit', resolve));
}
