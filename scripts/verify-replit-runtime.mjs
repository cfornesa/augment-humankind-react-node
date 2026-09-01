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
const child = spawn(npmCommand, ['start'], {
  env: { ...process.env, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), WEB_DIST_DIR: 'apps/web/dist' },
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
  const shell = await fetch(`http://127.0.0.1:${port}/`);
  const html = await shell.text();
  if (!shell.ok || !html.includes('id="root"')) throw new Error(`runtime shell check failed: ${shell.status}`);
  if (output.includes('DATABASE_URL=') || output.includes('DB_PASS=')) throw new Error('runtime log exposed database configuration');
  console.log(JSON.stringify({ ok: true, host: '127.0.0.1', port, health, shell: shell.status, secretsRedacted: true }));
} finally {
  child.kill('SIGTERM');
  await new Promise((resolve) => child.once('exit', resolve));
}
