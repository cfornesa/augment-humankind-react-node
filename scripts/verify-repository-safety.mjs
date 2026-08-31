import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .filter((file) => !file.startsWith('.git/') && !file.startsWith('node_modules/') && !file.startsWith('dist/'));

const prohibitedNames = /(^|\/)(?!\.env\.example$)(?:\.env(?:\..*)?|.*\.(?:dump|sql\.gz|log|sqlite|sqlite3|db))$/i;
const highConfidenceSecret = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /AKIA[0-9A-Z]{16}/,
  /(?:sk|rk)-live-[A-Za-z0-9_-]{16,}/,
];

const prohibitedFiles = files.filter((file) => prohibitedNames.test(file));
const secretMatches = [];
for (const file of files) {
  if (prohibitedNames.test(file)) continue;
  let content;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (highConfidenceSecret.some((pattern) => pattern.test(content))) secretMatches.push(file);
}

const trackedEnv = (() => {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', '.env'], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
})();

const result = {
  ok: !trackedEnv && prohibitedFiles.length === 0 && secretMatches.length === 0,
  checkedFiles: files.length,
  trackedEnv,
  prohibitedFiles,
  secretMatches,
};
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exit(1);
