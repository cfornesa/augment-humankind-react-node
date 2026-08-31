import { spawn } from 'node:child_process';
import net from 'node:net';
import { platform } from 'node:process';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
async function freePort() {
  if (process.env.SMOKE_API_PORT) return Number(process.env.SMOKE_API_PORT);
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') { server.close(); reject(new Error('Could not select a smoke port')); return; }
      server.close((error) => error ? reject(error) : resolve(address.port));
    });
  });
}

const apiPort = await freePort();
const webPort = Number(process.env.SMOKE_WEB_PORT || 5180);
const child = spawn(npmCommand, ['run', 'dev'], {
  cwd: process.cwd(),
  env: { ...process.env, API_PORT: String(apiPort), WEB_PORT: String(webPort) },
  stdio: 'inherit',
  detached: platform !== 'win32',
});

function stop() {
  if (!child.pid) return;
  if (platform !== 'win32') {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  } else child.kill('SIGTERM');
}

async function waitFor(url, predicate, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'not_started';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      const body = await response.text();
      if (response.ok && predicate(body)) return body;
      lastError = `${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}: ${lastError}`);
}

try {
  await waitFor(`http://127.0.0.1:${apiPort}/health`, (body) => body.includes('"status":"ok"'));
  const response = await fetch(`http://localhost:${webPort}/`);
  const body = await response.text();
  if (!response.ok || !body.includes('id="root"')) throw new Error(`Vite development server returned ${response.status}`);
  console.log(JSON.stringify({ ok: true, api: `http://127.0.0.1:${apiPort}/health`, web: `http://localhost:${webPort}/` }));
} finally {
  stop();
}
