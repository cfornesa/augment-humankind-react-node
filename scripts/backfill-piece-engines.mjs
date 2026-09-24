#!/usr/bin/env node
import fs from 'node:fs/promises';
import process from 'node:process';
import { resolvePieceEngine } from '../apps/api/src/piece-engine.ts';

const args = process.argv.slice(2);
const mode = args[0];
const file = args[1];
if (!['--plan', '--apply', '--rollback'].includes(mode) || !file) {
  console.error('Usage: node --import tsx/esm scripts/backfill-piece-engines.mjs --plan|--apply|--rollback PLAN.json');
  process.exit(2);
}

function guarded() {
  if (process.env.ENGINE_BACKFILL_CONFIRM !== 'YES') throw new Error('Set ENGINE_BACKFILL_CONFIRM=YES after reviewing the plan.');
  if (process.env.NODE_ENV === 'production' && process.env.ENGINE_BACKFILL_PRODUCTION_CONFIRM !== 'YES') {
    throw new Error('Production requires ENGINE_BACKFILL_PRODUCTION_CONFIRM=YES.');
  }
}

async function connect() {
  const { readConfig } = await import('../apps/api/src/config.ts');
  const { createDatabasePool } = await import('../apps/api/src/database-pool.ts');
  const config = readConfig();
  if (!config.databaseConfig) throw new Error('DATABASE_URL is required for the backfill tool.');
  return createDatabasePool(config.databaseConfig, config.databasePool);
}

const database = await connect();
try {
  if (mode === '--plan') {
    const [rows] = await database.query(`
      SELECT ap.id, ap.engine, ap.current_version_id, v.html_code, v.generated_code
        FROM art_pieces ap
        LEFT JOIN art_piece_versions v ON v.id = ap.current_version_id
       WHERE ap.deleted_at IS NULL
    `);
    const updates = [];
    const ambiguous = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const resolution = resolvePieceEngine({ engine: row.engine, htmlCode: row.html_code, generatedCode: row.generated_code });
      const item = { pieceId: Number(row.id), versionId: row.current_version_id == null ? null : Number(row.current_version_id), oldPieceEngine: row.engine ?? null, resolution };
      if (resolution.engine) updates.push({ ...item, newEngine: resolution.engine });
      else ambiguous.push(item);
    }
    await fs.writeFile(file, `${JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), updates, ambiguous }, null, 2)}\n`);
    console.log(JSON.stringify({ updates: updates.length, ambiguous: ambiguous.length, file }));
  } else {
    guarded();
    const plan = JSON.parse(await fs.readFile(file, 'utf8'));
    if (plan.version !== 1 || !Array.isArray(plan.updates)) throw new Error('Unsupported or malformed plan.');
    if (typeof database.getConnection !== 'function') throw new Error('Database driver does not support transactions.');
    const connection = await database.getConnection();
    try {
      await connection.beginTransaction();
      for (const item of plan.updates) {
        const expected = mode === '--apply' ? item.oldPieceEngine : item.newEngine;
        const replacement = mode === '--apply' ? item.newEngine : item.oldPieceEngine;
        const [result] = await connection.query(
          'UPDATE art_pieces SET engine = ? WHERE id = ? AND (engine = ? OR (engine IS NULL AND ? IS NULL))',
          [replacement, item.pieceId, expected, expected],
        );
        if (Number(result?.affectedRows ?? 0) !== 1) throw new Error(`Plan conflict for piece ${item.pieceId}`);
        if (item.versionId != null) {
          await connection.query(
            'UPDATE art_piece_versions SET engine = ? WHERE id = ? AND (engine = ? OR (engine IS NULL AND ? IS NULL))',
            [replacement, item.versionId, expected, expected],
          );
        }
      }
      await connection.commit();
      console.log(JSON.stringify({ mode, updated: plan.updates.length }));
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
} finally {
  await database.end?.();
}
