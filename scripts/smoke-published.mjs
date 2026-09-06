import { redact } from './smoke-published-lib.mjs';

export async function collectPublishedSmoke(baseUrl) {
  if (!baseUrl) throw new Error('Set PUBLISHED_APP_URL to the published origin');

  const origin = new URL(baseUrl);
  origin.pathname = origin.pathname.replace(/\/$/u, '');

  async function probe(path, accept = 'application/json') {
  try {
    const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(15_000), headers: { accept } });
    const text = await response.text();
    if (text.length > 1_000_000) return { path, status: response.status, body: null, parse: 'oversized' };
    if (accept === 'text/html') return { path, status: response.status, body: text, parse: 'html' };
    try { return { path, status: response.status, body: JSON.parse(text), parse: 'json' }; }
    catch { return { path, status: response.status, body: null, parse: 'invalid_json' }; }
  } catch (error) {
    return { path, status: 0, body: null, parse: redact(error instanceof Error ? error.message : String(error)) };
  }
  }

  const results = [
    await probe('/', 'text/html'),
    await probe('/health'),
    await probe('/health/database'),
    await probe('/api/site'),
    await probe('/api/navigation'),
    await probe('/api/pages'),
  ];

  return {
    ...classifyPublishedSmoke(results),
    origin: origin.origin,
    probes: results.map(({ path, status, parse }) => ({ path, status, parse })),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = await collectPublishedSmoke(process.env.PUBLISHED_APP_URL);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

export function classifyPublishedSmoke(probes) {
  const byPath = new Map(probes.map((probe) => [probe.path, probe]));
  const shell = byPath.get('/') || {};
  const health = byPath.get('/health') || {};
  const database = byPath.get('/health/database') || {};
  const site = byPath.get('/api/site') || {};
  const navigation = byPath.get('/api/navigation') || {};
  const pages = byPath.get('/api/pages') || {};
  const checks = [];
  if (shell.status !== 200 || shell.parse !== 'html' || !String(shell.body || '').includes('id="root"')) checks.push({ check: 'shell', classification: 'liveness_failed' });
  if (health.status !== 200 || health.body?.status !== 'ok') checks.push({ check: 'health', classification: 'liveness_failed' });
  if (database.status !== 200 || database.body?.status !== 'ok' || database.body?.service !== 'database') {
    checks.push({ check: 'database', classification: database.body?.reason === 'connection_failed' ? 'database_connectivity_failed' : 'database_unavailable' });
  }
  if (site.status !== 200 || site.parse !== 'json' || !site.body?.site) checks.push({ check: 'site', classification: 'route_schema_failed' });
  if (navigation.status !== 200 || navigation.parse !== 'json' || !Array.isArray(navigation.body?.navigation)) checks.push({ check: 'navigation', classification: 'route_schema_failed' });
  if (pages.status !== 200 || pages.parse !== 'json' || !Array.isArray(pages.body?.pages)) checks.push({ check: 'pages', classification: 'route_schema_failed' });
  if (checks.length === 0 && (navigation.body.navigation.length === 0 || pages.body.pages.length === 0 || String(site.body.site.title || '').trim() === '')) checks.push({ check: 'content', classification: 'empty_content' });
  return { ok: checks.length === 0, classifications: [...new Set(checks.map((check) => check.classification))], checks };
}
