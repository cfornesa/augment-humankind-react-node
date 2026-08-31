import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import mysql from 'mysql2/promise';

if (process.env.LOCAL_DB_RESTORE_CONFIRM !== 'YES') throw new Error('Set LOCAL_DB_RESTORE_CONFIRM=YES to authorize a local test-database restore');
const inputFile = process.env.LOCAL_DB_BACKUP_FILE;
const base = process.env.LOCAL_DB_NAME;
const database = process.env.LOCAL_DB_RESTORE_DATABASE || `${base}_test`;
if (!inputFile || !base || !/^[A-Za-z0-9_]+$/.test(database) || !database.endsWith('_test') || database === process.env.DB_NAME) throw new Error('Restore requires a disposable LOCAL_DB *_test target and LOCAL_DB_BACKUP_FILE');
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.LOCAL_DB_HOST)) throw new Error('Restore is restricted to a loopback local database host');
const sql = await fs.readFile(inputFile, 'utf8');
if (!sql.startsWith('-- Disposable local test-database backup;')) throw new Error('Refusing to restore an unrecognized local backup format');
const sha256 = createHash('sha256').update(sql).digest('hex');
const expectedSha256 = process.env.LOCAL_DB_BACKUP_SHA256;
if (expectedSha256 !== undefined && (!/^[a-f0-9]{64}$/i.test(expectedSha256) || expectedSha256.toLowerCase() !== sha256)) {
  throw new Error('Refusing to restore a backup with an unexpected SHA-256 checksum');
}
function statements(text) {
  const result = [];
  let start = 0; let quoteChar = null; let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoteChar) {
      if (escaped) { escaped = false; continue; }
      if (char === '\\') { escaped = true; continue; }
      if (char === quoteChar) quoteChar = null;
      continue;
    }
    if (char === "'" || char === '`' || char === '"') { quoteChar = char; continue; }
    if (char === ';') { const statement = text.slice(start, index).trim(); if (statement && !statement.startsWith('--')) result.push(statement); start = index + 1; }
  }
  const trailing = text.slice(start).trim(); if (trailing && !trailing.startsWith('--')) result.push(trailing);
  return result;
}
const connection = await mysql.createConnection({ host: process.env.LOCAL_DB_HOST, port: Number(process.env.LOCAL_DB_PORT || 3306), database, user: process.env.LOCAL_DB_USER, password: process.env.LOCAL_DB_PASS, connectTimeout: 10_000 });
try {
  const commands = statements(sql.replace(/^--[^\n]*\n/, ''));
  for (const command of commands) await connection.query(command);
  console.log(JSON.stringify({ ok: true, database, inputFile, statements: commands.length, sha256, restored: true, productionWrite: false }));
} finally { await connection.end(); }
