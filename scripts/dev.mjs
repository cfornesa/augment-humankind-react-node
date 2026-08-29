import { spawn } from 'node:child_process';
import { platform } from 'node:process';

const npmCommand = platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [
  spawn(npmCommand, ['run', 'dev', '--workspace', '@augment-humankind/web'], {
    stdio: 'inherit',
  }),
  spawn(npmCommand, ['run', 'dev', '--workspace', '@augment-humankind/api'], {
    stdio: 'inherit',
    env: { ...process.env, PORT: '3001' },
  }),
];

function stopChildren() {
  for (const child of children) {
    child.kill('SIGTERM');
  }
}

process.on('SIGINT', stopChildren);
process.on('SIGTERM', stopChildren);

for (const child of children) {
  child.on('exit', (code, signal) => {
    if (code !== 0 && signal === null) {
      process.exitCode = code ?? 1;
    }
  });
}
