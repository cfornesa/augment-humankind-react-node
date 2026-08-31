import { spawn } from 'node:child_process';
import { platform } from 'node:process';
import { resolve } from 'node:path';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
const webDistDir = process.env.WEB_DIST_DIR ? resolve(process.env.WEB_DIST_DIR) : resolve(process.cwd(), 'apps/web/dist');
const child = spawn(npmCommand, ['run', 'start', '--workspace', '@augment-humankind/api'], {
  cwd: process.cwd(),
  env: { ...process.env, WEB_DIST_DIR: webDistDir },
  stdio: 'inherit',
});

let stopping = false;
function stop(signal = 'SIGTERM') {
  if (stopping) return;
  stopping = true;
  child.kill(signal);
}

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exitCode = code ?? 1;
});
