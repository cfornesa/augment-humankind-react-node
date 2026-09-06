import fs from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';
import {
  EXCLUDED_TABLES,
  mysqlTables,
  pgForeignKeys,
  pgSchema,
  runPass,
  sourceConfig,
} from './rehearse-postgres-parity.mjs';

const { Client } = pg;

function productionTargetConfig() {
  if (process.env.PRODUCTION_CUTOVER_CONFIRM !== 'YES') {
    throw new Error('Set PRODUCTION_CUTOVER_CONFIRM=YES to authorize the production retained-content import');
  }
  if (process.env.PRODUCTION_TARGET_NAME !== 'Replit Production Database') {
    throw new Error('PRODUCTION_TARGET_NAME must be exactly Replit Production Database');
  }
  const value = process.env.PRODUCTION_POSTGRES_URL;
  if (!value) throw new Error('PRODUCTION_POSTGRES_URL is required');
  let url;
  try { url = new URL(value); } catch { throw new Error('PRODUCTION_POSTGRES_URL must be a valid PostgreSQL URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('PRODUCTION_POSTGRES_URL must use PostgreSQL');
  if (['localhost', '127.0.0.1', '::1'].includes(url.hostname)) throw new Error('Production target must not be loopback');
  return { url };
}

async function mappedTableCounts(client, tables) {
  const counts = [];
  for (const table of tables) {
    const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM "${table.replaceAll('"', '""')}"`);
    counts.push({ table, count: Number(rows[0]?.count || 0) });
  }
  return counts;
}

function writeReport(report) {
  const destination = process.env.PRODUCTION_IMPORT_REPORT_FILE;
  if (destination) fs.writeFileSync(destination, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
}

async function detectTargetSchemaRepair(client) {
  const { rows: personaRows } = await client.query(`
    SELECT tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     WHERE tc.constraint_type = 'FOREIGN KEY'
       AND tc.table_schema = current_schema()
       AND tc.table_name = 'ai_personas'
       AND kcu.column_name = 'user_id'
  `);
  const personaConstraints = personaRows.map((row) => row.constraint_name);
  if (personaConstraints.length > 1 || (personaConstraints.length === 1 && personaConstraints[0] !== 'ai_personas_user_id_fkey')) {
    throw new Error(`Unexpected ai_personas.user_id target constraint drift: ${personaConstraints.join(', ')}`);
  }
  const { rows: versionRows } = await client.query(`
    SELECT constraint_name
      FROM information_schema.table_constraints
     WHERE constraint_type = 'UNIQUE'
       AND table_schema = current_schema()
       AND table_name = 'art_piece_versions'
       AND constraint_name = 'art_piece_versions_piece_version_unique'
  `);
  if (versionRows.length > 1) throw new Error('Unexpected duplicate art_piece_versions_piece_version_unique constraints');
  const repairs = [];
  if (personaConstraints.length === 1) repairs.push({
    table: 'ai_personas',
    removedConstraint: 'ai_personas_user_id_fkey',
    reason: 'target-only constraint conflicts with approved migration schema and legacy orphan preservation',
  });
  if (versionRows.length === 1) repairs.push({
    table: 'art_piece_versions',
    removedConstraint: 'art_piece_versions_piece_version_unique',
    reason: 'target-only uniqueness conflicts with approved migration schema and preserved legacy version history',
  });
  return repairs;
}

async function main() {
  const targetIdentity = productionTargetConfig();
  const source = await mysql.createConnection(sourceConfig());
  const target = new Client({ connectionString: targetIdentity.url.toString() });
  try {
    await target.connect();
    const sourceNames = await mysqlTables(source);
    const mapped = sourceNames.filter((table) => !EXCLUDED_TABLES.has(table));
    const targetSchema = await pgSchema(target);
    const targetForeignKeys = await pgForeignKeys(target);
    const migrationRows = await target.query('SELECT COUNT(*)::int AS count FROM "rewrite_schema_migrations"');
    const migrationsApplied = Number(migrationRows.rows[0]?.count || 0);
    if (migrationsApplied !== 5) throw new Error(`Expected 5 application migrations, found ${migrationsApplied}`);
    const beforeCounts = await mappedTableCounts(target, mapped);
    const nonEmpty = beforeCounts.filter((row) => row.count !== 0);
    if (nonEmpty.length > 0) throw new Error(`Refusing production import into nonempty mapped target: ${nonEmpty.map((row) => `${row.table}=${row.count}`).join(', ')}`);
    const schemaRepairs = await detectTargetSchemaRepair(target);
    const effectiveForeignKeys = schemaRepairs.some((repair) => repair.table === 'ai_personas')
      ? targetForeignKeys.filter((key) => !(key.table === 'ai_personas' && key.column === 'user_id'))
      : targetForeignKeys;
    const result = await runPass(source, target, { names: sourceNames }, targetSchema, effectiveForeignKeys, {
      beforeImport: async (client) => {
        for (const repair of schemaRepairs) await client.query(`ALTER TABLE "${repair.table}" DROP CONSTRAINT "${repair.removedConstraint}"`);
      },
    });
    const report = {
      ok: result.mismatches.length === 0 && result.orphanMismatches.length === 0,
      sourceReadOnly: true,
      targetName: 'Replit Production Database',
      mappedTables: result.reconciliation.length,
      migrationsApplied,
      beforeNonEmptyMappedTables: 0,
      mismatches: result.mismatches,
      orphanMismatches: result.orphanMismatches,
      reconciliation: result.reconciliation,
      imported: result.imported,
      targetSchemaRepairs: schemaRepairs,
      noRawRows: true,
    };
    writeReport(report);
    console.log(JSON.stringify({
      ok: report.ok,
      sourceReadOnly: report.sourceReadOnly,
      targetName: report.targetName,
      mappedTables: report.mappedTables,
      migrationsApplied: report.migrationsApplied,
      beforeNonEmptyMappedTables: report.beforeNonEmptyMappedTables,
      mismatches: report.mismatches.length,
      orphanMismatches: report.orphanMismatches.length,
      reportFile: process.env.PRODUCTION_IMPORT_REPORT_FILE || null,
    }, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await target.end().catch(() => undefined);
    await source.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
