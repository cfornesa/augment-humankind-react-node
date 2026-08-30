const viteBase = process.env.ROUTE_VERIFY_VITE_URL || 'http://localhost:5173';
const apiBase = process.env.ROUTE_VERIFY_API_URL || 'http://localhost:3001';

const redirects = [
  ['/feeds', '/blog/feeds'],
  ['/portfolio/collections', '/portfolio/exhibit-collections'],
  ['/portfolio/categories', '/portfolio/art-media'],
  ['/posts/7', '/blog/posts/7'],
  ['/categories/notes', '/blog/category/notes'],
  ['/portfolio/category/abstract-art', '/portfolio/art-media/abstract-art'],
];

async function request(base, path, options = {}) {
  const response = await fetch(new URL(path, base), { redirect: 'manual', ...options });
  return response;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

for (const [path, target] of redirects) {
  for (const [name, base] of [['Vite', viteBase], ['API', apiBase]]) {
    const response = await request(base, path);
    assert(response.status === 301, `${name} ${path}: expected 301, got ${response.status}`);
    assert(response.headers.get('location') === target, `${name} ${path}: expected Location ${target}, got ${response.headers.get('location')}`);
  }
}

const shell = await request(viteBase, '/route-that-does-not-exist');
const shellBody = await shell.text();
assert(shell.status === 200, `Vite unknown public route: expected 200 shell, got ${shell.status}`);
assert(shell.headers.get('content-type')?.includes('text/html'), 'Vite unknown public route: expected HTML shell');
assert(shellBody.includes('<div id="root"></div>'), 'Vite unknown public route: expected React root');

const apiNotFound = await request(apiBase, '/api/route-that-does-not-exist');
assert(apiNotFound.status === 404, `API unknown route: expected 404, got ${apiNotFound.status}`);
assert((await apiNotFound.json()).error === 'not_found', 'API unknown route: expected bounded not_found JSON');

console.log(`Route verification passed: ${redirects.length * 2} permanent redirects, Vite SPA shell 404, API JSON 404 (${viteBase}, ${apiBase})`);
