import { readFile } from 'node:fs/promises';

const routeDeclaration = /^- (GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD) /gm;
const markdownRouteRow = /^\| (GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD) \|/gm;
const sourceColumnRow = /^\| ([a-z_]+) \| ([^\n]+?) \|/gm;
const crosswalkRow = /^\| ([^|]+) \| ([^|]+) \|/gm;

async function countMatches(path, pattern) {
  const contents = await readFile(path, 'utf8');
  return [...contents.matchAll(pattern)].length;
}

async function countApprovedRewriteRouteRows(path) {
  const contents = await readFile(path, 'utf8');
  const approvedRows = [
    '| GET | `/media/([0-9]+)` | Media delivery | Anonymous | 200 / stored media type;',
    '| GET | `/image/([0-9]+)` | Media delivery | Anonymous | 200 / image media type;',
    '| GET | `/api/admin/comments` |',
    '| POST | `/api/admin/comments/([0-9]+)/delete` |',
    '| GET | `/api/admin/posts` |',
    '| GET | `/api/admin/pages` |',
    '| GET | `/api/admin/navigation` |',
    '| GET | `/api/admin/site-settings` |',
    '| POST | `/api/admin/site-settings` |',
    '| GET | `/api/admin/media` |',
    '| POST | `/api/admin/posts/([0-9]+)/categories` |',
    '| GET | `/api/forms/([0-9]+)` |',
    '| POST | `/api/forms/([0-9]+)/submit` |',
    '| GET | `/api/admin/forms` |',
    '| POST | `/api/admin/forms/create` |',
    '| POST | `/api/admin/forms/([0-9]+)/edit` |',
    '| GET | `/api/admin/forms/([0-9]+)/fields` |',
    '| POST | `/api/admin/forms/([0-9]+)/fields/create` |',
    '| POST | `/api/admin/forms/fields/([0-9]+)/edit` |',
    '| POST | `/api/admin/forms/fields/([0-9]+)/delete` |',
    '| POST | `/api/admin/pieces/([0-9]+)/categories` |',
    '| GET | `/api/admin/pieces` |',
    '| GET | `/api/admin/pieces/([0-9]+)/versions` |',
    '| GET | `/api/art-pieces/([0-9]+)/render` |',
    '| GET | `/api/admin/categories` |',
    '| POST | `/api/admin/media/upload` |',
    '| POST | `/api/admin/media/([0-9]+)/confirm` |',
    '| POST | `/api/admin/media/([0-9]+)/replace` |',
    '| POST | `/api/admin/media/([0-9]+)/delete` |',
    '| POST | `/api/admin/media/([0-9]+)/destroy` |',
    '| GET | `/api/admin/platform-connections` |',
    '| GET | `/api/admin/pages/trash` |',
    '| POST | `/api/admin/platform-connections/create` |',
    '| POST | `/api/admin/platform-connections/([0-9]+)/edit` |',
    '| POST | `/api/admin/platform-connections/([0-9]+)/delete` |',
    '| GET | `/api/admin/platform-oauth-apps` |',
    '| POST | `/api/admin/platform-oauth-apps` |',
    '| GET | `/api/admin/platform-definitions` |',
    '| GET | `/api/admin/platform-connections/diagnostics` |',
    '| POST | `/api/admin/syndication/preview` |',
    '| POST | `/api/admin/post-syndications/create` |',
    '| POST | `/api/admin/post-syndications/([0-9]+)/delete` |',
    '| GET | `/api/admin/reactions` |',
    '| POST | `/admin/reactions/([0-9]+)/delete` |',
    '| POST | `/admin/categories/create` |',
    '| POST | `/admin/categories/([0-9]+)/edit` |',
    '| POST | `/admin/categories/([0-9]+)/delete` |',
    '| POST | `/admin/categories/reorder` |',
    '| POST | `/admin/exhibits/([0-9]+)/delete` |',
    '| POST | `/admin/exhibit-collections/([0-9]+)/delete` |',
    '| GET | `/admin/collections` |',
    '| GET | `/admin/collections/create` |',
    '| POST | `/admin/collections/create` |',
    '| POST | `/admin/collections/create-inline` |',
    '| GET | `/admin/collections/([0-9]+)/edit` |',
    '| POST | `/admin/collections/([0-9]+)/edit` |',
    '| POST | `/admin/collections/([0-9]+)/delete` |',
    '| POST | `/admin/collections/reorder` |',
    '| POST | `/admin/art-media/create` |',
    '| POST | `/admin/art-media/create-inline` |',
    '| POST | `/admin/art-media/([0-9]+)/edit` |',
    '| POST | `/admin/art-media/([0-9]+)/delete` |',
    '| POST | `/admin/art-media/reorder` |',
    '| POST | `/admin/platform-collections/reorder` |',
    '| POST | `/admin/platform-collections/create` |',
    '| POST | `/admin/platform-collections/([0-9]+)/edit` |',
    '| POST | `/admin/platform-collections/([0-9]+)/delete` |',
    '| GET | `/admin/media` |',
    '| GET | `/admin/media/library` |',
    '| POST | `/admin/media/upload` |',
    '| POST | `/admin/media/poster-upload` |',
    '| POST | `/admin/media/([0-9]+)/confirm` |',
    '| POST | `/admin/media/([0-9]+)/discard` |',
    '| POST | `/admin/media/([0-9]+)/update` |',
    '| POST | `/admin/media/([0-9]+)/trash` |',
    '| POST | `/admin/media/([0-9]+)/destroy` |',
    '| POST | `/admin/media/asset/([0-9]+)/update` |',
    '| POST | `/admin/media/asset/([0-9]+)/trash` |',
    '| POST | `/admin/media/asset/([0-9]+)/destroy` |',
    '| GET | `/admin/pieces` |',
    '| POST | `/admin/pieces/reorder` |',
    '| GET | `/admin/pieces/library` |',
    '| GET | `/admin/pieces/create` |',
    '| GET | `/admin/pieces/([0-9]+)/edit` |',
    '| GET | `/admin/pieces/([0-9]+)/versions` |',
    '| GET | `/admin/pieces/([0-9]+)/versions/create` |',
    '| GET | `/admin/pieces/([0-9]+)/versions/([0-9]+)/edit` |',
    '| POST | `/admin/forms/create` |',
    '| POST | `/admin/forms/([0-9]+)/edit` |',
    '| POST | `/admin/forms/([0-9]+)/fields/create` |',
    '| POST | `/admin/forms/fields/([0-9]+)/edit` |',
    '| POST | `/admin/forms/fields/([0-9]+)/delete` |',
    '| POST | `/admin/comments/([0-9]+)/delete` |',
    '| POST | `/admin/feed-sources/create` |',
    '| POST | `/admin/feed-sources/([0-9]+)/edit` |',
    '| GET | `/user/auth/github/start` |',
    '| GET | `/user/auth/google/start` |',
    '| GET | `/user/auth/microsoft/start` |',
    '| GET | `/user/auth/facebook/start` |',
    '| GET | `/admin/auth/github/start` |',
    '| GET | `/admin/auth/google/start` |',
    '| GET | `/admin/auth/microsoft/start` |',
    '| GET | `/admin/auth/facebook/start` |',
    '| GET | `/user/auth/email` |',
    '| POST | `/user/auth/email` |',
    '| GET | `/auth/email/verify` |',
    '| GET | `/admin/auth/email` |',
    '| POST | `/admin/auth/email` |',
    '| GET | `/api/admin/post-syndications` |',
  ];
  const lines = contents.split('\n');
  return approvedRows.reduce(
    (count, row) => count + lines.filter((line) => line.startsWith(row)).length,
    0,
  );
}

async function countSourceColumns(path) {
  const contents = await readFile(path, 'utf8');
  let tableCount = 0;
  let columnCount = 0;

  for (const match of contents.matchAll(sourceColumnRow)) {
    const columns = match[2].trim();
    if (!columns.includes('[')) continue;
    tableCount += 1;
    columnCount += columns.split(',').length;
  }

  return { tableCount, columnCount };
}

async function inspectCrosswalk(path) {
  const contents = await readFile(path, 'utf8');
  const allowed = new Set(['Preserve', 'Preserve boundary', 'Retire from rewrite runtime', 'Retire']);
  const dispositions = [];

  for (const match of contents.matchAll(crosswalkRow)) {
    const domain = match[1].trim();
    const disposition = match[2].trim();
    if (domain === 'Domain' || domain.startsWith('---')) continue;
    dispositions.push({ domain, disposition });
  }

  return {
    rowCount: dispositions.length,
    unclassified: dispositions.filter(({ disposition }) => !allowed.has(disposition)),
  };
}

const [catalog, matrix, handlers, source, crosswalk, approvedRewriteRows] = await Promise.all([
  countMatches('docs/legacy-route-catalog.md', routeDeclaration),
  countMatches('docs/route-matrix.md', markdownRouteRow),
  countMatches('docs/legacy-route-handlers.md', markdownRouteRow),
  countSourceColumns('docs/source-column-inventory.md'),
  inspectCrosswalk('docs/behavior-crosswalk.md'),
  countApprovedRewriteRouteRows('docs/route-matrix.md'),
]);

const observed = {
  route_catalog: catalog,
  route_matrix: matrix,
  approved_rewrite_route_rows: approvedRewriteRows,
  route_handlers: handlers,
  source_tables: source.tableCount,
  source_columns: source.columnCount,
  crosswalk_rows: crosswalk.rowCount,
  crosswalk_unclassified: crosswalk.unclassified.length,
};
const expected = {
  route_catalog: 323,
  // Two approved route rows were added after the original catalog baseline;
  // keep the explicit delta visible so future route additions fail loudly.
  route_matrix: 323 + 77,
  approved_rewrite_route_rows: 109,
  route_handlers: 323,
  source_tables: 49,
  source_columns: 590,
  crosswalk_rows: 13,
  crosswalk_unclassified: 0,
};

const mismatches = Object.keys(expected).filter((key) => observed[key] !== expected[key]);
console.log(JSON.stringify({ ok: mismatches.length === 0, expected, observed, mismatches }, null, 2));

if (mismatches.length > 0) process.exitCode = 1;
