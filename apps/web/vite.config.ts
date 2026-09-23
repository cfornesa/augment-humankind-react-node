import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = process.env.VITE_API_PORT || '3001';
const apiTarget = `http://127.0.0.1:${apiPort}`;
const replitHosts = [
  process.env.REPLIT_DEV_DOMAIN,
  ...(process.env.REPLIT_DOMAINS || '').split(','),
].map((host) => host?.trim()).filter((host): host is string => Boolean(host));

const staticRedirects: Record<string, string> = {
  '/feeds': '/blog/feeds',
  '/portfolio/collections': '/portfolio/exhibit-collections',
  '/portfolio/categories': '/portfolio/art-media',
};

function legacyRedirectPlugin() {
  return {
    name: 'legacy-permanent-redirects',
    configureServer(server: { middlewares: { use: (handler: (request: { method?: string; url?: string }, response: { statusCode: number; setHeader: (name: string, value: string) => void; end: () => void }, next: () => void) => void) => void } }) {
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET') {
          next();
          return;
        }
        const path = (request.url || '').split('?')[0];
        const fixedTarget = staticRedirects[path];
        const post = path.match(/^\/posts\/(\d+)$/);
        const legacyCategory = path.match(/^\/categories\/([a-z0-9-]+)$/);
        const category = path.match(/^\/portfolio\/category\/([a-z0-9-]+)$/);
        const target = fixedTarget
          || (post ? `/blog/posts/${post[1]}` : null)
          || (legacyCategory ? `/blog/category/${encodeURIComponent(legacyCategory[1])}` : null)
          || (category ? `/portfolio/art-media/${encodeURIComponent(category[1])}` : null);
        if (!target) {
          next();
          return;
        }
        response.statusCode = 301;
        response.setHeader('Location', target);
        response.end();
      });
    },
  };
}

function opaqueRuntimeAssetHeaders() {
  return {
    name: 'opaque-runtime-asset-headers',
    configureServer(server: { middlewares: { use: (handler: (request: { url?: string }, response: { setHeader: (name: string, value: string) => void }, next: () => void) => void) => void } }) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url || '').split('?')[0];
        if (!path.startsWith('/assets/vendor/mediapipe-hands/')) {
          next();
          return;
        }
        response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        response.setHeader('Access-Control-Allow-Origin', '*');
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), legacyRedirectPlugin(), opaqueRuntimeAssetHeaders()],
  server: {
    host: '0.0.0.0',
    port: Number(process.env.VITE_PORT || 5173),
    allowedHosts: ['localhost', '127.0.0.1', ...replitHosts],
    strictPort: true,
    proxy: {
      '/api': { target: apiTarget },
      '/media': { target: apiTarget },
      '/image': { target: apiTarget },
      '^/pieces/[^/]+/download$': { target: apiTarget },
      '^/collections/[^/]+/download$': { target: apiTarget },
    },
  },
});
