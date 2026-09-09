import assert from 'node:assert/strict';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

test('root dev command loads the repository env file before spawning services', () => {
  assert.equal(packageJson.scripts.dev, 'node --env-file-if-exists=.env scripts/dev.mjs');
});

test('root dev command tolerates a missing env file so CI smoke checks can start', () => {
  const result = spawnSync(process.execPath, [
    '--env-file-if-exists=/tmp/augment-humankind-env-file-that-does-not-exist',
    '--eval',
    'process.stdout.write("started")',
  ], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, 'started');
});

test('Node env-file preserves explicit process values and does not print env contents', () => {
  const envFile = `/tmp/augment-humankind-dev-env-${process.pid}.env`;
  return writeFile(envFile, 'LAUNCHER_TEST_VALUE=file-value\nSECRET_SENTINEL=do-not-print\n')
    .then(() => {
      const result = spawnSync(process.execPath, [
        `--env-file=${envFile}`,
        '--eval',
        'process.stdout.write(process.env.LAUNCHER_TEST_VALUE)',
      ], {
        env: { ...process.env, LAUNCHER_TEST_VALUE: 'process-value' },
        encoding: 'utf8',
      });
      assert.equal(result.status, 0);
      assert.equal(result.stdout, 'process-value');
      assert.doesNotMatch(result.stdout, /file-value|do-not-print/u);
      assert.doesNotMatch(result.stderr, /file-value|do-not-print/u);
    })
    .finally(() => unlink(envFile).catch(() => undefined));
});

test('a missing required env file fails before the launcher can start', () => {
  const result = spawnSync(process.execPath, [
    '--env-file=/tmp/augment-humankind-env-file-that-does-not-exist',
    '--eval',
    'process.stdout.write("started")',
  ], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /env-file|ENOENT|not found/u);
  assert.doesNotMatch(result.stderr, /DATABASE_URL|SESSION_SECRET|CRON_SECRET/u);
});
