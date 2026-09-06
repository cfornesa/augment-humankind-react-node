import { resolve } from 'node:path';

const webDistDir = process.env.WEB_DIST_DIR ? resolve(process.env.WEB_DIST_DIR) : resolve(process.cwd(), 'apps/web/dist');
process.env.WEB_DIST_DIR = webDistDir;
await import('../apps/api/dist/server.js');
