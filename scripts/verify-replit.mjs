import { spawn } from 'node:child_process';
import net from 'node:net';
import { networkInterfaces } from 'node:os';
import { platform } from 'node:process';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
const verificationSessionSecret = 'replit-verification-session-secret-32';
const verificationCronSecret = 'replit-verification-cron-secret-32xx';

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Could not select a verification port'));
        return;
      }
      server.close((error) => error ? reject(error) : resolve(address.port));
    });
  });
}

async function waitFor(url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'not_started';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}: ${lastError}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const port = await freePort();
const baseUrl = `http://127.0.0.1:${port}`;
const externalAddress = Object.values(networkInterfaces()).flat()
  .find((address) => address?.family === 'IPv4' && !address.internal)?.address;
const output = [];
const child = spawn(npmCommand, ['start'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    NODE_ENV: 'production',
    SESSION_SECRET: process.env.SESSION_SECRET || verificationSessionSecret,
    CRON_SECRET: process.env.CRON_SECRET || verificationCronSecret,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: platform !== 'win32',
});
child.stdout.on('data', (chunk) => output.push(String(chunk)));
child.stderr.on('data', (chunk) => output.push(String(chunk)));

function stop() {
  if (!child.pid) return;
  if (platform !== 'win32') {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  } else child.kill('SIGTERM');
}

try {
  const healthResponse = await waitFor(`${baseUrl}/health`);
  const health = await healthResponse.json();
  assert(health.status === 'ok' && health.service === 'api', '/health did not return API readiness');
  assert(externalAddress, 'Could not identify a non-loopback interface for binding verification');
  const externalHealthResponse = await fetch(`http://${externalAddress}:${port}/health`);
  const externalHealth = await externalHealthResponse.json();
  assert(externalHealthResponse.ok && externalHealth.status === 'ok', 'Server was not reachable through a non-loopback interface');

  const rootResponse = await fetch(`${baseUrl}/`);
  const rootBody = await rootResponse.text();
  assert(rootResponse.ok && rootResponse.headers.get('content-type')?.includes('text/html'), 'Production root did not serve HTML');
  assert(rootBody.includes('id="root"'), 'Production root did not serve the React shell');

  const spaResponse = await fetch(`${baseUrl}/admin/pages`, { headers: { accept: 'text/html' } });
  const spaBody = await spaResponse.text();
  assert(spaResponse.ok && spaBody.includes('id="root"'), 'SPA fallback did not serve the React shell');

  const databaseResponse = await fetch(`${baseUrl}/health/database`);
  const database = await databaseResponse.json();
  if (process.env.DATABASE_URL) {
    assert(databaseResponse.ok && database.status === 'ok', '/health/database did not confirm configured PostgreSQL readiness');
  } else {
    assert(databaseResponse.status === 503 && database.reason === 'not_configured', '/health/database did not bound the unconfigured state');
  }

  const crossOriginResponse = await fetch(`${baseUrl}/health`, {
    headers: { origin: 'https://cross-origin.invalid' },
  });
  const allowOrigin = crossOriginResponse.headers.get('access-control-allow-origin');
  assert(!allowOrigin, 'API unexpectedly permits cross-origin browser access');

  await new Promise((resolve) => setTimeout(resolve, 100));
  const diagnostics = output.join('');
  assert(diagnostics.includes('"host":"0.0.0.0"'), 'Server did not report the required all-interface binding');
  assert(!diagnostics.includes(verificationSessionSecret), 'Startup diagnostics exposed SESSION_SECRET');
  assert(!diagnostics.includes(verificationCronSecret), 'Startup diagnostics exposed CRON_SECRET');
  assert(!/postgres(?:ql)?:\/\//iu.test(diagnostics), 'Startup diagnostics exposed DATABASE_URL');

  console.log(JSON.stringify({
    ok: true,
    host: '0.0.0.0',
    port: 'dynamic',
    spa: true,
    cors: 'same-origin',
    health: 'ok',
    database: database.status,
    secrets: 'redacted',
  }));
} finally {
  stop();
  await new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) resolve();
    else child.once('exit', resolve);
    setTimeout(resolve, 2_000).unref();
  });
}