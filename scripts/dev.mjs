import { spawn } from 'node:child_process';
import { platform } from 'node:process';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
const apiPort = process.env.API_PORT || '3001';
const webPort = process.env.WEB_PORT || '5173';
const apiEnvironment = { ...process.env, PORT: apiPort };
const children = [
  spawn(npmCommand, ['run', 'dev', '--workspace', '@augment-humankind/web'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_API_PORT: apiPort, VITE_PORT: webPort },
    detached: platform !== 'win32',
  }),
  spawn(npmCommand, ['run', 'dev', '--workspace', '@augment-humankind/api'], {
    stdio: 'inherit',
    env: apiEnvironment,
    detached: platform !== 'win32',
  }),
];

let stopping = false;
function stopChildren() {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.pid && platform !== 'win32') {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        child.kill('SIGTERM');
      }
    } else {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => {
    for (const child of children) {
      if (child.pid && !child.killed) {
        if (platform !== 'win32') {
          try {
            process.kill(-child.pid, 'SIGKILL');
          } catch {
            child.kill('SIGKILL');
          }
        } else child.kill('SIGKILL');
      }
    }
  }, 750).unref();
}

process.on('SIGINT', stopChildren);
process.on('SIGTERM', stopChildren);
process.on('exit', stopChildren);

for (const child of children) {
  child.on('exit', (code, signal) => {
    if (code !== 0 && signal === null) {
      process.exitCode = code ?? 1;
    }
  });
}
