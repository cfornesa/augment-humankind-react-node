import fs from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';
import {
  EXCLUDED_TABLES,
  canonicalMappedValue,
  digestMappedRows,
  mysqlTables,
  pgForeignKeys,
  pgSchema,
  sourceConfig,
} from './rehearse-postgres-parity.mjs';

const { Client } = pg;
const quoteMysql = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const quotePg = (value) => `"${String(value).replaceAll('"', '""')}"`;
const field = (row, name) => row[name] ?? row[name.toUpperCase()] ?? row[name.toLowerCase()];

async function mysqlColumns(source, table) {
  const [rows] = await source.query(
    'SELECT column_name, ordinal_position, data_type, column_key FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? ORDER BY ordinal_position',
    [table],
  );
  return rows.map((row) => ({
    name: String(field(row, 'column_name')),
    ordinal: Number(field(row, 'ordinal_position')),
    dataType: String(field(row, 'data_type')).toLowerCase(),
    key: String(field(row, 'column_key')),
  }));
}

async function sourceRows(source, table, columns) {
  const keys = columns.filter((column) => column.key === 'PRI').map((column) => quoteMysql(column.name));
  const order = keys.length > 0 ? ` ORDER BY ${keys.join(', ')}` : '';
  const [rows] = await source.query(`SELECT * FROM ${quoteMysql(table)}${order}`);
  return rows;
}

async function targetRows(target, table, columns) {
  const names = columns.map((column) => quotePg(column.name)).join(', ');
  const keys = columns.filter((column) => column.key === 'PRI').map((column) => quotePg(column.name));
  const order = keys.length > 0 ? ` ORDER BY ${keys.join(', ')}` : '';
  return (await target.query(`SELECT ${names} FROM ${quotePg(table)}${order}`)).rows;
}

async function main() {
  const source = await mysql.createConnection(sourceConfig());
  const target = new Client({ connectionString: process.env.PRODUCTION_POSTGRES_URL });
  await target.connect();
  try {
    const sourceNames = await mysqlTables(source);
    const mapped = sourceNames.filter((table) => !EXCLUDED_TABLES.has(table));
    const targetSchema = await pgSchema(target);
    const reconciliation = [];
    for (const table of mapped) {
      const sourceColumns = await mysqlColumns(source, table);
      const targetColumns = targetSchema.byTable.get(table) || [];
      const targetByName = new Map(targetColumns.map((column) => [column.name, column]));
      const columns = sourceColumns.map((column) => ({ ...column, target: targetByName.get(column.name) }));
      const sourceValues = await sourceRows(source, table, columns);
      const targetValues = await targetRows(target, table, columns.map((column) => ({ ...column.target, key: column.key })));
      reconciliation.push({
        table,
        sourceRows: sourceValues.length,
        targetRows: targetValues.length,
        sourceSha256: digestMappedRows(sourceValues, columns.map((column) => ({ ...column, table })), 'source'),
        targetSha256: digestMappedRows(targetValues, columns.map((column) => ({ ...column, table })), 'target'),
      });
    }
    const foreignKeys = await pgForeignKeys(target);
    const orphanMismatches = [];
    for (const key of foreignKeys.filter((candidate) => mapped.includes(candidate.table) && mapped.includes(candidate.referencedTable))) {
      const sql = `SELECT COUNT(*)::int AS count FROM ${quotePg(key.table)} child WHERE child.${quotePg(key.column)} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${quotePg(key.referencedTable)} parent WHERE parent.${quotePg(key.referencedColumn)} = child.${quotePg(key.column)})`;
      const count = Number((await target.query(sql)).rows[0]?.count || 0);
      if (count !== 0) orphanMismatches.push({ ...key, count });
    }
    const mismatches = reconciliation.filter((row) => row.sourceRows !== row.targetRows || row.sourceSha256 !== row.targetSha256);
    const report = { ok: mismatches.length === 0 && orphanMismatches.length === 0, sourceReadOnly: true, targetName: 'Replit Production Database', mappedTables: reconciliation.length, mismatches, orphanMismatches, reconciliation, noRawRows: true };
    const destination = process.env.PRODUCTION_VERIFY_REPORT_FILE;
    if (destination) fs.writeFileSync(destination, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
    console.log(JSON.stringify({ ok: report.ok, mappedTables: report.mappedTables, mismatches: mismatches.length, orphanMismatches: orphanMismatches.length, reportFile: destination || null }, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await target.end();
    await source.end();
  }
}

await main();
