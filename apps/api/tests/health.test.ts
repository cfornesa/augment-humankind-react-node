import request from 'supertest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { readConfig, startupSummary } from '../src/config.js';
import { PublicReadRepository, type QueryableDatabase } from '../src/database.js';
import { databasePoolOptions } from '../src/database-pool.js';
import { type AuthRepository, type AuthUser } from '../src/auth.js';

describe('GET /health', () => {
  it('returns a database-independent readiness response', async () => {
    const response = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'not_configured' })).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'api', database: 'not_configured' });
  });

  it('supports exact split-origin CORS preflight without wildcard access', async () => {
    const app = createApp({ port: 3001, host: '0.0.0.0', jsonBodyLimit: '1mb', database: 'not_configured', corsAllowedOrigins: ['https://web.example.test'] });
    const allowed = await request(app).options('/api/auth/csrf').set('origin', 'https://web.example.test');
    const rejected = await request(app).options('/api/auth/csrf').set('origin', 'https://other.example.test');
    expect(allowed.status).toBe(204);
    expect(allowed.headers['access-control-allow-origin']).toBe('https://web.example.test');
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    expect(rejected.status).toBe(404);
    expect(rejected.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('serves piece-runtime modules to opaque sandbox frames without credentials', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'augment-runtime-'));
    mkdirSync(join(directory, 'piece-runtime'));
    writeFileSync(join(directory, 'piece-runtime', 'three.module.js'), 'export const marker = true;');
    try {
      const app = createApp({ ...readConfig(), webDistDir: relative(process.cwd(), directory) });
      const response = await request(app).get('/piece-runtime/three.module.js').set('origin', 'null');
      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe('*');
      expect(response.headers['access-control-allow-credentials']).toBeUndefined();
      expect(response.headers['cross-origin-resource-policy']).toBe('cross-origin');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('serves vendored MediaPipe assets to opaque sandbox frames without credentials', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'augment-mediapipe-'));
    mkdirSync(join(directory, 'assets', 'vendor', 'mediapipe-hands'), { recursive: true });
    writeFileSync(join(directory, 'assets', 'vendor', 'mediapipe-hands', 'vision_bundle.mjs'), 'export const marker = true;');
    try {
      const app = createApp({ ...readConfig(), webDistDir: relative(process.cwd(), directory) });
      const response = await request(app).get('/assets/vendor/mediapipe-hands/vision_bundle.mjs').set('origin', 'null');
      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe('*');
      expect(response.headers['access-control-allow-credentials']).toBeUndefined();
      expect(response.headers['cross-origin-resource-policy']).toBe('cross-origin');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('serves the built React shell and preserves JSON API 404s in single-process mode', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'augment-web-'));
    writeFileSync(join(directory, 'index.html'), '<!doctype html><html><body><div id="root">built shell</div></body></html>');
    try {
      const app = createApp({ ...readConfig(), webDistDir: relative(process.cwd(), directory) });
      const shell = await request(app).get('/admin/pages').set('accept', 'text/html');
      expect(shell.status).toBe(200);
      expect(shell.text).toContain('id="root"');
      expect(shell.headers['content-security-policy']).not.toContain("unsafe-eval");
      const pieceShell = await request(app).get('/pieces/123').set('accept', 'text/html');
      expect(pieceShell.status).toBe(200);
      expect(pieceShell.headers['content-security-policy']).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
      const embedShell = await request(app).get('/embed/pieces/123').set('accept', 'text/html');
      expect(embedShell.headers['content-security-policy']).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
      const aggregateImmersiveShell = await request(app).get('/immersive/collections/selected-work?embed=1').set('accept', 'text/html');
      expect(aggregateImmersiveShell.status).toBe(200);
      expect(aggregateImmersiveShell.headers['content-security-policy']).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
      const exhibitShell = await request(app).get('/portfolio/exhibit/the-emerging').set('accept', 'text/html');
      expect(exhibitShell.headers['content-security-policy']).toContain('frame-src https:');
      const exhibitEmbedShell = await request(app).get('/embed/exhibits/the-emerging').set('accept', 'text/html');
      expect(exhibitEmbedShell.headers['content-security-policy']).toContain('frame-src https:');
      expect(exhibitEmbedShell.headers['content-security-policy']).not.toContain('unsafe-eval');
      const api404 = await request(app).get('/api/does-not-exist').set('accept', 'text/html');
      expect(api404.status).toBe(404);
      expect(api404.body).toEqual({ error: 'not_found' });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('GET /og/posts/:id', () => {
  const repository = {
    async post(id: number) {
      return id === 7 ? { title: 'Example post', createdAt: '2026-08-30T00:00:00.000Z', categories: [{ name: 'Notes', slug: 'notes' }] } : null;
    },
    async site() {
      return { site: { title: 'Example site', colors: { light: { background: '220 20% 97%', foreground: '220 10% 10%', primary: '160 50% 35%' } } } };
    },
  } as unknown as PublicReadRepository;

  it('returns a cached PNG for a published post', async () => {
    const response = await request(createApp(readConfig(), undefined, repository)).get('/og/posts/7');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^image\/png/);
    expect(response.headers['cache-control']).toBe('public, max-age=900');
    expect([...response.body.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });

  it('does not render missing or invalid posts', async () => {
    const app = createApp(readConfig(), undefined, repository);
    expect((await request(app).get('/og/posts/8')).status).toBe(404);
    expect((await request(app).get('/og/posts/nope')).status).toBe(404);
  });
});

describe('authentication boundary', () => {
  function authFixture(role: string = 'admin') {
    const user: AuthUser = { id: 'dev-user', name: 'Dev User', username: 'dev-user', role };
    const sessions = new Map<string, { userId: string; expiresAt: Date }>();
    const verificationTokens = new Map<string, { identifier: string; token: string; expires: Date }>();
    const auditScopes: string[] = [];
    const capturedMail: Array<{ to: string; subject: string; verificationUrl: string; context: 'member' | 'admin' }> = [];
    const featureFlags = new Map<string, boolean>();
    let capturedVersionInput: Record<string, unknown> | null = null;
    let capturedFormFieldInput: Record<string, unknown> | null = null;
    let scheduledPublished = false;
    let recordedSyndicationResult = false;
    const repository: AuthRepository = {
      async findUserById(userId) {
        return userId === user.id ? user : null;
      },
      async findUserBySessionHash(sessionHash) {
        const session = sessions.get(sessionHash);
        return session && session.expiresAt > new Date() ? user : null;
      },
      async createSession(userId, sessionHash, expiresAt) {
        sessions.set(sessionHash, { userId, expiresAt });
      },
      async deleteSession(sessionHash) {
        sessions.delete(sessionHash);
      },
    };
    const publicRepository = {
      async userSettings(userId: string) {
        return userId === user.id ? { id: user.id, name: user.name, username: user.username, image: null, bio: 'A profile', website: 'https://example.test' } : null;
      },
      async issueVerificationToken(identifier: string, token: string, expires: Date) {
        verificationTokens.set(identifier, { identifier, token, expires });
      },
      async consumeVerificationToken(token: string, context: 'member' | 'admin') {
        const record = [...verificationTokens.values()].find((candidate) => candidate.token === token && candidate.expires > new Date());
        if (!record) return null;
        const [email, recordContext] = record.identifier.split('|');
        if (recordContext !== context) return null;
        verificationTokens.delete(record.identifier);
        return email;
      },
      async findOrCreateEmailUser() {
        return user;
      },
      async userStyleSettings(userId: string) {
        return userId === user.id ? { theme: 'dark', palette: 'default' } : {};
      },
      async updateUserProfile(userId: string) {
        return userId === user.id;
      },
      async updateUserStyle(userId: string) {
        return userId === user.id ? 'updated' : 'not_found';
      },
      async adminUsers() {
        return { users: [{ id: user.id, name: user.name, username: user.username, email: 'dev@example.test', bio: 'A profile', website: null, image: null, role: user.role, status: 'active' }], pagination: { limit: 100, returned: 1 } };
      },
      async adminUser(userId: string) {
        return userId === user.id ? { id: user.id, name: user.name, username: user.username, email: 'dev@example.test', bio: 'A profile', website: null, image: null, role: user.role, status: 'active' } : null;
      },
      async updateAdminUser(userId: string) {
        return userId === user.id;
      },
      async saveUserProfilePhoto(userId: string, input: { filename: string }) {
        return userId === user.id ? `/api/profile-photos/${input.filename}` : null;
      },
      async removeUserProfilePhoto(userId: string) {
        return userId === user.id;
      },
      async commentTarget() {
        return { itemType: 'post', itemId: 7, postId: 7 };
      },
      async createComment(_target: unknown, actor: AuthUser, content: string) {
        return {
          id: 42,
          author_name: actor.name || 'Member',
          content,
          created_at: '2026-08-29 12:00:00.000',
          can_manage: true,
        };
      },
      async commentOwner(id: number) {
        return id === 42 ? user.id : 'another-user';
      },
      async updateComment(id: number, _userId: string, content: string) {
        return {
          id,
          author_name: user.name || 'Member',
          content,
          created_at: '2026-08-29 12:00:00.000',
          can_manage: true,
        };
      },
      async deleteComment() {
        return true;
      },
      async createPost(_input: unknown, _actor: AuthUser) {
        return 101;
      },
      async updatePost() {
        return true;
      },
      async deletePost() {
        return true;
      },
      async createPage() {
        return 202;
      },
      async updatePage(_id: number, input: { expectedUpdatedAt?: string | null }) {
        return input.expectedUpdatedAt === 'stale' ? 'conflict' : true;
      },
      async deletePage(id: number) {
        return id === 1 ? 'protected' : id === 202 ? 'deleted' : 'not_found';
      },
      async emptyTrash(type: string) {
        return type === 'page' ? 2 : 0;
      },
      async createPageSection(pageId: number) {
        return pageId === 202 ? 303 : null;
      },
      async updatePageSection(id: number) {
        return id === 303;
      },
      async updatePageSectionContent(id: number, content: string) {
        return id === 303 && content === 'Reviewed AI copy';
      },
      async deletePageSection(id: number) {
        return id === 304 ? 'required' : id === 303 ? 'deleted' : 'not_found';
      },
      async reorderPageSections(pageId: number) {
        return pageId === 202;
      },
      async createExternalNavigation() {
        return 404;
      },
      async updateExternalNavigationLabel(id: number) {
        return id === 404 ? 'updated' : id === 1 ? 'protected' : 'not_found';
      },
      async toggleNavigationVisibility(id: number) {
        return id === 404 ? 'updated' : 'not_found';
      },
      async toggleExternalNavigationTarget(id: number) {
        return id === 404 ? 'updated' : id === 1 ? 'protected' : 'not_found';
      },
      async deleteExternalNavigation(id: number) {
        return id === 404 ? 'deleted' : id === 1 ? 'protected' : 'not_found';
      },
      async reorderNavigation() {
        return undefined;
      },
      async createArtPiece() {
        return { id: 505, versionId: 606 };
      },
      async updateArtPiece(id: number, input: { code: unknown }) {
        return id === 505 ? { versionId: input.code ? 607 : null } : null;
      },
      async updateArtPieceStatus(id: number, status: 'active' | 'draft' | 'archived') {
        return id === 505 && ['active', 'draft', 'archived'].includes(status);
      },
      async updateArtPieceThumbnail(id: number, thumbnailUrl: string) {
        return id === 505 && thumbnailUrl === '/image/909';
      },
      async updateAiVendorPreferences(userId: string) {
        return userId === user.id;
      },
      async createAiProfile() { return 701; },
      async updateAiProfile(id: number) { return id === 701; },
      async deleteAiProfile(id: number) { return id === 701; },
      async createAiKey() { return 702; },
      async updateAiKey(id: number) { return id === 702; },
      async deleteAiKey(id: number) { return id === 702; },
      async createAiPersona() { return 703; },
      async updateAiPersona(id: number) { return id === 703; },
      async deleteAiPersona(id: number) { return id === 703; },
      async deleteArtPiece(id: number) {
        return id === 505;
      },
      async createMediaFile(data: Uint8Array, mimeType: string, filename: string) {
        if (data.length > 0 && mimeType === 'image/png' && filename === 'cover.png') return 909;
        if (data.length > 0 && mimeType === 'image/png' && filename === 'collection-thumbnail.png') return 910;
        return 0;
      },
      async confirmMediaFile(id: number, _title: string | null, altText: string) {
        return id === 909 && altText.length > 0;
      },
      async mediaFile(id: number) {
        return id === 909 ? { metadata: { id: 909, title: 'Cover', altText: 'Cover image', mimeType: 'image/png', filename: 'cover.png', byteSize: 8 }, data: new Uint8Array([1]) } : null;
      },
      async updateMediaFileMetadata(id: number, title: string | null, altText: string | null) {
        return id === 909 && ((title === 'Cover' && altText === 'A blue cover image') || (title === 'Accessible title' && altText === 'Cover image'));
      },
      async replaceMediaFile(id: number, data: Uint8Array, mimeType: string, filename: string) {
        return id === 909 && data.length > 0 && mimeType === 'image/png' && filename === 'cover.png';
      },
      async softDeleteMediaFile(id: number) {
        return id === 909;
      },
      async hardDeleteMediaFile(id: number) {
        return id === 909;
      },
      async adminPlatformCollections(limit: number) {
        return { collections: [{ id: 808, name: 'Interactive set', slug: 'interactive-set', description: 'Description', artistStatement: 'Statement', biography: 'Biography', rows: 2, cols: 3, iframeCode: null, thumbnailUrl: null, status: 'draft', sortOrder: 0, items: [{ itemType: 'art_piece', itemId: 505, sortOrder: 0 }] }].slice(0, limit), pagination: { limit, returned: 1 } };
      },
      async createPlatformCollection() { return 808; },
      async updatePlatformCollection(id: number) { return id === 808 ? 'updated' : 'not_found'; },
      async deletePlatformCollection(id: number) { return id === 808; },
      async reorderPlatformCollections() { return true; },
      async updatePlatformCollectionThumbnail(id: number) { return id === 808; },
      async recentComments(limit: number) {
        return {
          comments: [{ id: 42, authorName: 'Dev User', content: 'Needs review', createdAt: '2026-08-29 12:00:00.000', postId: 7, itemType: 'post', itemId: 7, postTitle: 'Example post' }].slice(0, limit),
          pagination: { limit, returned: 1 },
        };
      },
      async adminPosts(limit: number) {
        return {
          posts: [{ id: 7, title: 'Draft post', content: '<p>Draft body</p>', contentFormat: 'html', status: 'draft', scheduledAt: null }].slice(0, limit),
          pagination: { limit, returned: 1 },
        };
      },
      async adminPostSections(postId: number) {
        return { sections: postId === 7 ? [{ id: 301, postId: 7, heading: 'Intro', content: 'Body', wrapperClass: 'lead', sortOrder: 0 }] : [] };
      },
      async createPostSection(postId: number, input: Record<string, unknown>) { return postId === 7 ? 302 : null; },
      async updatePostSection(id: number) { return id === 301; },
      async updatePostSectionContent(id: number, content: string) { return id === 301 && content.length > 0; },
      async updateExhibitText(id: number, field: 'description' | 'placardNotes', content: string) { return id === 4 && Boolean(field) && content.length > 0; },
      async updatePlatformCollectionText(id: number, field: 'description' | 'artistStatement' | 'biography', content: string) { return id === 808 && Boolean(field) && content.length > 0; },
      async deletePostSection(id: number) { return id === 301; },
      async reorderPostSections(postId: number, ids: number[]) { return postId === 7 && ids.length > 0; },
      async adminPages() {
        return { pages: [{ id: 202, title: 'Draft page', slug: 'draft-page', status: 'draft', sections: [] }] };
      },
      async adminNavigation() {
        return { navigation: [{ id: 1, label: 'Home', url: '/', target: null, isVisible: true, sortOrder: 0 }] };
      },
      async adminSiteSettings() {
        return { settings: { siteTitle: 'Example', heroSubheading: 'Welcome', canonicalPublicUrl: 'https://example.test', ctaLabel: 'Read', ctaHref: '/', logoUrl: null, logoDarkUrl: null, logoLayout: 'text_only', theme: '', palette: '', defaultThemeMode: 'system' } };
      },
      async adminPublicCopy() { return { copy: { portfolio_copy: { heading: 'Portfolio' }, public_art_copy: { heading: 'Public art' } } }; },
      async updatePublicCopy(copy: Record<string, unknown>) { return Object.keys(copy).every((key) => key === 'portfolio_copy' || key === 'public_art_copy'); },
      async adminSiteAssets() { return { assets: [{ id: 12, assetKey: 'logo', filename: 'logo.png', mimeType: 'image/png', byteSize: 8 }] }; },
      async createSiteAsset(assetKey: string, filename: string, mimeType: string, data: Uint8Array) { return assetKey === 'logo' && filename === 'logo.png' && mimeType === 'image/png' && data.length > 0 ? 12 : 0; },
      async replaceSiteAsset(id: number, filename: string, mimeType: string, data: Uint8Array) { return id === 12 && filename === 'replacement.png' && mimeType === 'image/png' && data.length > 0; },
      async deleteSiteAsset(id: number) { return id === 12; },
      async adminFeatures() {
        return { features: [
          { key: 'pieces', label: 'Art Pieces', group: 'pieces', requires: [], enabled: featureFlags.get('pieces') !== false },
          { key: 'media_models', label: '3D Models', group: 'pieces', requires: [], enabled: featureFlags.get('media_models') !== false },
          { key: 'media_audio', label: 'Audio Files', group: 'pieces', requires: [], enabled: featureFlags.get('media_audio') !== false },
          { key: 'ai', label: 'AI', group: 'ai', requires: [], enabled: featureFlags.get('ai') !== false },
          { key: 'ai_pieces_code', label: 'Piece code generation', group: 'ai', requires: ['ai', 'pieces'], enabled: featureFlags.get('ai') !== false && featureFlags.get('pieces') !== false && featureFlags.get('ai_pieces_code') !== false },
          { key: 'ai_pieces_p5', label: 'P5.js', group: 'ai', requires: ['ai', 'ai_pieces_code'], enabled: featureFlags.get('ai') !== false && featureFlags.get('pieces') !== false && featureFlags.get('ai_pieces_code') !== false && featureFlags.get('ai_pieces_p5') !== false },
        ] };
      },
      async isFeatureEnabled(key: string) {
        const requires: Record<string, string[]> = { ai_editor: ['ai'], ai_pieces_code: ['ai', 'pieces'], ai_pieces_p5: ['ai', 'ai_pieces_code'] };
        return featureFlags.get(key) !== false && (requires[key] || []).every((requiredKey) => featureFlags.get(requiredKey) !== false);
      },
      async updateFeatureFlags(flags: Record<string, boolean>) {
        for (const [key, value] of Object.entries(flags)) featureFlags.set(key, value);
        return true;
      },
      async updateSiteSettings(input: { siteTitle: string }) {
        return input.siteTitle === 'Updated site';
      },
      async replacePostCategories(postId: number, categoryIds: number[]) {
        return postId === 7 && categoryIds.every((id) => id === 11 || id === 12) ? 'updated' : 'invalid_category';
      },
      async createCategory(input: { scope: string; name: string }) {
        return input.scope === 'blog' && input.name === 'New topic' ? 13 : 0;
      },
      async replaceArtPieceCategories(pieceId: number, categoryIds: number[]) {
        return pieceId === 505 && categoryIds.every((id) => id === 21 || id === 22) ? 'updated' : 'invalid_category';
      },
      async adminMedia(limit: number) {
        return {
          media: [{ id: 909, mimeType: 'image/png', byteSize: 8, filename: 'cover.png', title: 'Cover', altText: 'Cover image', status: 'ready', createdAt: '2026-08-29 12:00:00.000', confirmedAt: '2026-08-29 12:01:00.000' }].slice(0, limit),
          pagination: { limit, returned: 1 },
        };
      },
      async adminArtPieces(limit: number) {
        return { pieces: [{ id: 505, title: 'Piece', status: 'draft', categories: [] }].slice(0, limit), pagination: { limit, returned: 1 } };
      },
      async adminStarterTemplates(limit: number) {
        return { templates: [{ id: 3, templateKey: 'p5-default', engine: 'p5', generationMode: 'p5', label: 'P5 default', description: null, htmlCode: '<main></main>', cssCode: 'main{}', jsCode: 'setup()', isDefault: true, isActive: true }].slice(0, limit), pagination: { limit, returned: 1 } };
      },
      async adminStarterTemplate(id: number | string) {
        return Number(id) === 3 ? { id: 3, templateKey: 'p5-default', engine: 'p5', generationMode: 'p5', label: 'P5 default', description: null, htmlCode: '<main></main>', cssCode: 'main{}', jsCode: 'setup()', isDefault: true, isActive: true } : null;
      },
      async adminArtPieceVersions(pieceId: number) {
        return pieceId === 505 ? { versions: [{ id: 606, artPieceId: 505, versionNumber: 1, engine: 'p5', generationMode: 'manual', validationStatus: 'validated', isDraftAttempt: false, notes: null, createdAt: '2026-08-29 12:00:00.000' }] } : null;
      },
      async adminCategories(scope: string) {
        return { categories: scope === 'portfolio' ? [{ id: 21, name: 'Abstract', slug: 'abstract', description: null }] : [] };
      },
      async adminForms() {
        return { forms: [{ id: 4, formKey: 'newsletter', title: 'Newsletter', description: null, formType: 'newsletter', status: 'active', submitLabel: 'Subscribe', successMessage: null }] };
      },
      async createForm() { return 404; },
      async updateForm(id: number) { return id === 4; },
      async adminFormFields(id: number) {
        return id === 4 ? { fields: [{ id: 8, formId: 4, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 }] } : null;
      },
      async createFormField(formId: number, input: Record<string, unknown>) { capturedFormFieldInput = input; return formId === 4 ? 12 : null; },
      async updateFormField(id: number) { return id === 8; },
      async deleteFormField(id: number) { return id === 8; },
      async adminDeleteComment(id: number) {
        return id === 42;
      },
      async adminReactions() {
        return { reactions: [{ id: 77, postId: 7, postTitle: 'Post', userId: user.id, userName: user.name, type: 'like', createdAt: '2026-08-29 12:00:00.000' }], pagination: { limit: 100, returned: 1 }, available: true };
      },
      async deleteReaction(id: number) {
        return id === 77;
      },
      async createArtPieceVersion(pieceId: number, _input: Record<string, unknown>) {
        capturedVersionInput = _input;
        return pieceId === 505 ? 707 : null;
      },
      async updateArtPieceVersion(pieceId: number, versionId: number) {
        return pieceId === 505 && versionId === 707;
      },
      async deleteFeedSource(id: number) {
        return id === 808;
      },
      async feedSource(id: number) {
        return id === 808 ? { feedUrl: 'https://example.test/feed.xml', cadence: 'daily' } : null;
      },
      async themeCode(theme: string) {
        return theme === 'minimal' ? { themeName: 'minimal', label: 'Minimal', css: '.site {}', js: '', html: '', hasDefaults: true, isBuiltin: true } : null;
      },
      async themeSnapshots() {
        return { snapshots: [{ id: 1, snapshotNumber: 1, label: 'Initial', css: '', js: '', html: '', notes: null, createdAt: '2026-08-30 00:00:00' }] };
      },
      async saveNamedTheme() { return true; },
      async resetThemeDefaults(name: string) { return name === 'minimal' ? { themeName: 'minimal', label: 'Minimal', css: '.site {}', js: '', html: '', hasDefaults: true, isBuiltin: true } : null; },
      async saveThemeWithSnapshot() { return true; },
      async revertThemeSnapshot(id: number) { return id === 1 ? 'reverted' : 'not_found'; },
      async setCurrentArtPieceVersion(pieceId: number, versionId: number) {
        if (pieceId !== 505) return 'not_found';
        if (versionId === 999) return 'draft_attempt';
        return versionId === 707 ? 'updated' : 'not_found';
      },
      async deleteArtPieceVersion(pieceId: number, versionId: number) {
        if (pieceId !== 505) return 'not_found';
        if (versionId === 606) return 'current';
        if (versionId === 999) return 'draft_attempt';
        return versionId === 707 ? 'deleted' : 'not_found';
      },
      async forkArtPieceVersion(pieceId: number, versionId: number) {
        return pieceId === 505 && versionId === 606 ? { pieceId: 808, versionId: 809 } : null;
      },
      async publishDuePosts() {
        if (scheduledPublished) return [];
        scheduledPublished = true;
        return [901];
      },
      async syndicationPublishInput(id: number) {
        return id === 901 ? {
          syndicationId: id,
          postId: 7,
          platform: 'facebook',
          status: 'synced' as const,
          externalId: 'facebook-post-1',
          externalUrl: 'https://www.facebook.com/example-page/posts/post-1',
          accessToken: null,
          metadata: {},
          post: { title: 'Published post', content: '<p>Published</p>', content_format: 'html' },
        } : null;
      },
      async recordSyndicationResult() {
        recordedSyndicationResult = true;
        return true;
      },
      async recordAuditEvent(event: { scope: string }) {
        auditScopes.push(event.scope);
      },
    } as unknown as PublicReadRepository;
    const app = createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      sessionSecret: '01234567890123456789012345678901',
      devAuthUserId: user.id,
      cronSecret: '01234567890123456789012345678902',
      production: false,
      adminEmails: ['dev@example.test'],
    }, undefined, publicRepository, repository, async (message) => { capturedMail.push(message); });
    return { app, repository, publicRepository, sessions, verificationTokens, user, auditScopes, featureFlags, capturedMail, getCapturedVersionInput: () => capturedVersionInput, getCapturedFormFieldInput: () => capturedFormFieldInput, getRecordedSyndicationResult: () => recordedSyndicationResult };
  }

  it('issues and consumes single-use member magic links while enforcing context', async () => {
    const fixture = authFixture('member');
    const issued = await request(fixture.app).post('/user/auth/email').send({ email: ' Member@Example.COM ' });
    expect(issued.status).toBe(202);
    expect(issued.body).toMatchObject({ ok: true });
    expect(typeof issued.body.developmentToken).toBe('string');
    expect(fixture.capturedMail[0]).toMatchObject({ to: 'member@example.com', context: 'member' });
    expect(fixture.capturedMail[0].verificationUrl).toContain('/auth/email/verify?token=');

    const token = issued.body.developmentToken as string;
    expect((await request(fixture.app).get(`/auth/email/verify?token=${encodeURIComponent(token)}&context=admin`)).status).toBe(400);
    const verified = await request.agent(fixture.app).get(`/auth/email/verify?token=${encodeURIComponent(token)}&context=member`);
    expect(verified.status).toBe(302);
    expect(verified.headers.location).toBe('/user/dev-user');
    expect(verified.headers['set-cookie']).toBeDefined();
    expect((await request(fixture.app).get(`/auth/email/verify?token=${encodeURIComponent(token)}&context=member`)).status).toBe(400);
  });

  it('rejects malformed magic-link requests and permits configured admin email verification', async () => {
    const fixture = authFixture('admin');
    expect((await request(fixture.app).post('/admin/auth/email').send({ email: 'not-an-email' })).status).toBe(422);
    const issued = await request(fixture.app).post('/admin/auth/email').send({ email: 'dev@example.test' });
    const token = issued.body.developmentToken as string;
    const verified = await request(fixture.app).get(`/auth/email/verify?token=${encodeURIComponent(token)}&context=admin`);
    expect(verified.status).toBe(302);
    expect(verified.headers.location).toBe('/admin');
  });

  it('keeps unauthenticated sessions empty and hides the dev login in production', async () => {
    const fixture = authFixture();
    const anonymous = await request(fixture.app).get('/api/auth/session');
    expect(anonymous.body).toEqual({ authenticated: false, user: null });

    const production = createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      sessionSecret: '01234567890123456789012345678901',
      devAuthUserId: fixture.user.id,
      production: true,
    }, undefined, undefined, fixture.repository);
    const hidden = await request(production).post('/api/auth/dev-login').send({});
    expect(hidden.status).toBe(404);
    const deliveryMissing = await request(createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      sessionSecret: '01234567890123456789012345678901',
      production: true,
    }, undefined, fixture.publicRepository, fixture.repository)).post('/user/auth/email').send({ email: 'member@example.test' });
    expect(deliveryMissing.status).toBe(503);
    expect(deliveryMissing.body).toEqual({ error: 'delivery_unavailable' });
  });

  it('protects profile settings reads and updates with session and CSRF', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/auth/profile-settings')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    expect(csrf.status).toBe(200);
    const settings = await agent.get('/api/auth/profile-settings');
    expect(settings.status).toBe(200);
    expect(settings.body.profile).toMatchObject({ username: 'dev-user', bio: 'A profile' });
    expect(settings.body.style).toMatchObject({ theme: 'dark' });
    const invalid = await agent.post('/api/auth/profile').set('x-csrf-token', csrf.body.csrfToken).send({ name: 'Dev', bio: 'x'.repeat(501) });
    expect(invalid.status).toBe(422);
    const saved = await agent.post('/api/auth/profile').set('x-csrf-token', csrf.body.csrfToken).send({ name: 'Updated', bio: 'Updated bio', website: 'https://example.test' });
    expect(saved.status).toBe(200);
    expect(saved.body.ok).toBe(true);
    const style = await agent.post('/api/auth/profile/style').set('x-csrf-token', csrf.body.csrfToken).send({ theme: 'dark', palette: 'default', color_primary: '220 80% 50%' });
    expect(style.status).toBe(200);
    const invalidStyle = await agent.post('/api/auth/profile/style').set('x-csrf-token', csrf.body.csrfToken).send({ color_primary: 'unsafe' });
    expect(invalidStyle.status).toBe(422);
    const photo = await agent.post('/api/auth/profile/photo')
      .set('x-csrf-token', csrf.body.csrfToken)
      .set('x-filename', 'avatar.png')
      .set('content-type', 'image/png')
      .send(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(photo.status).toBe(200);
    expect(photo.body.imageUrl).toContain('/api/profile-photos/profile-dev-user-');
    const removed = await agent.post('/api/auth/profile/photo/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(removed.status).toBe(200);
    expect(removed.body).toEqual({ ok: true });
  });

  it('protects the admin user-profile inventory and edit', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/admin/users')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    expect((await agent.get('/api/admin/users')).status).toBe(200);
    expect((await agent.get('/api/admin/users/dev-user')).body.user.username).toBe('dev-user');
    const invalid = await agent.post('/api/admin/users/dev-user').set('x-csrf-token', csrf.body.csrfToken).send({ email: 'not-an-email' });
    expect(invalid.status).toBe(422);
    const saved = await agent.post('/api/admin/users/dev-user').set('x-csrf-token', csrf.body.csrfToken).send({ name: 'Updated', bio: 'Updated', website: null });
    expect(saved.status).toBe(200);
    expect(fixture.auditScopes).toContain('admin_user_update');
    const style = await agent.get('/api/admin/users/dev-user/style');
    expect(style.status).toBe(200);
    const styleSaved = await agent.post('/api/admin/users/dev-user/style').set('x-csrf-token', csrf.body.csrfToken).send({ theme: 'dark', palette: 'default', color_primary: '220 80% 50%' });
    expect(styleSaved.status).toBe(200);
    expect(fixture.auditScopes).toContain('admin_user_style_update');
    expect((await agent.post('/api/admin/users/dev-user/style').set('x-csrf-token', csrf.body.csrfToken).send({ color_primary: 'unsafe' })).status).toBe(422);
  });

  it('allows the legacy owner role to use the administrator console', async () => {
    const fixture = authFixture('owner');
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const pages = await agent.get('/api/admin/pages');
    expect(pages.status).toBe(200);
  });

  it('requires CSRF and records redacted audits for AI administration writes', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;

    const invalidCsrf = await agent.post('/admin/ai-settings/vendor').set('x-csrf-token', 'invalid').send({ preferredArtPieceProfileId: 12 });
    expect(invalidCsrf.status).toBe(403);

    const preferences = await agent.post('/admin/ai-settings/vendor').set('x-csrf-token', csrf).send({ preferredArtPieceProfileId: 12 });
    expect(preferences.status).toBe(200);

    const profile = await agent.post('/api/admin/ai-profiles/create').set('x-csrf-token', csrf).send({ userId: 'dev-user', vendor: 'local', profileName: 'Default', capabilities: 'text,code', enabled: true });
    expect(profile.status).toBe(201);
    const missingProfileOwner = await agent.post('/api/admin/ai-profiles/create').set('x-csrf-token', csrf).send({ userId: 'missing-user', vendor: 'local', profileName: 'Default', capabilities: 'text,code', enabled: true });
    expect(missingProfileOwner.status).toBe(404);
    const profileUpdate = await agent.post('/api/admin/ai-profiles/701/edit').set('x-csrf-token', csrf).send({ userId: 'dev-user', vendor: 'local', profileName: 'Updated', capabilities: 'text', enabled: true });
    expect(profileUpdate.status).toBe(200);
    expect((await agent.post('/api/admin/ai-profiles/701/delete').set('x-csrf-token', csrf).send({})).status).toBe(200);

    const key = await agent.post('/api/admin/ai-keys/create').set('x-csrf-token', csrf).send({ userId: 'dev-user', vendor: 'local', apiKey: 'secret-value' });
    expect(key.status).toBe(409);
    expect(fixture.auditScopes).toContain('ai_vendor_preferences_update');
    expect(fixture.auditScopes).not.toContain('ai_key_create');
  });

  it('protects admin artwork version metadata and returns bounded history', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/admin/pieces/505/versions')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    expect((await agent.get('/api/admin/pieces/not-an-id/versions').set('x-csrf-token', csrf.body.csrfToken)).body).toEqual({ error: 'invalid_piece_id' });
    const response = await agent.get('/api/admin/pieces/505/versions').set('x-csrf-token', csrf.body.csrfToken);
    expect(response.status).toBe(200);
    expect(response.body.versions[0]).toMatchObject({ id: 606, versionNumber: 1, isDraftAttempt: false });
    expect((await agent.get('/api/admin/pieces/999/versions').set('x-csrf-token', csrf.body.csrfToken)).status).toBe(404);
  });

  it('creates a secure session and signed CSRF token through the local login hook', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    const login = await agent.post('/api/auth/dev-login').send({});
    expect(login.status).toBe(200);
    expect(login.body).toEqual({ ok: true, user: fixture.user });
    expect(login.headers['set-cookie'][0]).toContain('ah_session=');
    expect(login.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(login.headers['set-cookie'][0]).toContain('SameSite=Lax');

    const session = await agent.get('/api/auth/session');
    expect(session.body).toEqual({ authenticated: true, user: fixture.user });
    const csrf = await agent.get('/api/auth/csrf');
    expect(csrf.status).toBe(200);
    expect(csrf.body.csrfToken).toMatch(/^[a-f0-9]{64}\.[a-f0-9]{64}$/);
    expect(csrf.headers['set-cookie'][0]).toContain('ah_csrf=');
  });

  it('rate-limits repeated deterministic login attempts', async () => {
    const fixture = authFixture();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await request(fixture.app).post('/api/auth/dev-login').send({})).status).toBe(200);
    }
    const limited = await request(fixture.app).post('/api/auth/dev-login').send({});
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ error: 'rate_limited' });
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('revokes the database session on logout', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const logout = await agent.post('/api/auth/logout').set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(logout.status).toBe(200);
    expect(logout.body).toEqual({ ok: true });
    expect(fixture.sessions.size).toBe(0);
    const session = await agent.get('/api/auth/session');
    expect(session.body).toEqual({ authenticated: false, user: null });
  });

  it('rejects an expired session before protected work is authorized', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const sessionHash = [...fixture.sessions.keys()][0];
    fixture.sessions.get(sessionHash)!.expiresAt = new Date(0);

    const session = await agent.get('/api/auth/session');
    const protectedRequest = await agent.post('/api/posts/7/comments').send({ content: 'Expired' });
    expect(session.body).toEqual({ authenticated: false, user: null });
    expect(protectedRequest.status).toBe(401);
  });

  it('requires CSRF and authentication for comment creation, then supports owner-only management', async () => {
    const fixture = authFixture();
    const anonymous = await request(fixture.app).post('/api/posts/7/comments').send({ content: 'Hello' });
    expect(anonymous.status).toBe(401);

    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const withoutCsrf = await agent.post('/api/posts/7/comments').send({ content: 'Hello' });
    expect(withoutCsrf.status).toBe(403);

    const csrf = await agent.get('/api/auth/csrf');
    const created = await agent.post('/api/posts/7/comments')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: '  Hello from the member  ' });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({ ok: true, comment: { id: 42, content: 'Hello from the member', can_manage: true } });

    const updated = await agent.post('/api/comments/42/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: 'Updated comment' });
    expect(updated.status).toBe(200);
    expect(updated.body.comment.content).toBe('Updated comment');

    const deleted = await agent.post('/api/comments/42/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });

    const wrongOwner = await agent.post('/api/comments/99/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(wrongOwner.status).toBe(403);
  });

  it('protects single feed-source deletion with admin authentication and CSRF', async () => {
    const fixture = authFixture();
    const anonymous = await request(fixture.app).post('/api/admin/feed-sources/808/delete').send({});
    expect(anonymous.status).toBe(401);

    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const withoutCsrf = await agent.post('/api/admin/feed-sources/808/delete').send({});
    expect(withoutCsrf.status).toBe(403);

    const csrf = await agent.get('/api/auth/csrf');
    const deleted = await agent.post('/api/admin/feed-sources/808/delete').set('x-csrf-token', csrf.body.csrfToken).send({});
    const missing = await agent.post('/api/admin/feed-sources/999/delete').set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(deleted.body).toEqual({ ok: true });
    expect(missing.status).toBe(404);
  });

  it('protects manual feed ingestion and reports missing sources', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).post('/api/admin/feed-sources/808/ingest')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    expect((await agent.post('/api/admin/feed-sources/808/ingest')).status).toBe(403);
    const csrf = await agent.get('/api/auth/csrf');
    expect((await agent.post('/api/admin/feed-sources/999/ingest').set('x-csrf-token', csrf.body.csrfToken)).status).toBe(404);
  });

  it('protects approved bulk trash empty operations and returns counts', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).post('/api/admin/trash/empty').send({ type: 'page' })).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    expect((await agent.post('/api/admin/trash/empty').send({ type: 'page' })).status).toBe(403);
    const csrf = await agent.get('/api/auth/csrf');
    const emptied = await agent.post('/api/admin/pages/trash/empty').set('x-csrf-token', csrf.body.csrfToken).send({});
    const invalid = await agent.post('/api/admin/trash/empty').set('x-csrf-token', csrf.body.csrfToken).send({ type: 'unknown' });
    expect(emptied.body).toEqual({ ok: true, deleted: 2, type: 'page' });
    expect(invalid.status).toBe(422);
  });

  it('returns a sanitized local publishing plan without provider access', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).post('/api/admin/platform-connections/publish/plan').send({})).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const planned = await agent.post('/api/admin/platform-connections/publish/plan')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ platform: 'wordpress_self', metadata: { siteUrl: 'https://blog.example.test' }, canonicalUrl: 'https://site.example.test/blog/posts/7', post: { title: 'A post', content: '<p>Body</p>', content_format: 'html' } });
    expect(planned.status).toBe(200);
    expect(planned.body).toMatchObject({ ok: true, platform: 'wordpress_self', credentialFields: ['encrypted_access_token'] });
    expect(planned.body.requests[0]).toMatchObject({ method: 'POST', url: 'https://blog.example.test/wp-json/wp/v2/posts', headers: { Authorization: '<redacted>' } });
    expect(JSON.stringify(planned.body)).not.toContain('<server-decrypted-credential>');
  });

  it('makes repeated successful syndication requests idempotent without another provider call', async () => {
    const fixture = authFixture();
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured', sessionSecret: '01234567890123456789012345678901', devAuthUserId: fixture.user.id, production: false, adminEmails: ['dev@example.test'], aiSettingsEncryptionKey: '01234567890123456789012345678901' }, undefined, fixture.publicRepository, fixture.repository);
    const agent = request.agent(app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const body = { canonicalUrl: 'https://site.example.test/blog/posts/7' };
    const first = await agent.post('/api/admin/post-syndications/901/publish').set('x-csrf-token', csrf.body.csrfToken).send(body);
    const repeated = await agent.post('/api/admin/post-syndications/901/publish').set('x-csrf-token', csrf.body.csrfToken).send(body);
    expect(first.body).toEqual({ ok: true, id: 901, status: 'synced', externalId: 'facebook-post-1', externalUrl: 'https://www.facebook.com/example-page/posts/post-1', idempotent: true });
    expect(repeated.body).toEqual(first.body);
    expect(fixture.getRecordedSyndicationResult()).toBe(false);
  });

  it('persists an initiated platform OAuth callback without creating a login session', async () => {
    const fixture = authFixture();
    let capturedConnection: Record<string, unknown> | null = null;
    (fixture.publicRepository as unknown as { upsertPlatformOAuthConnection: (input: Record<string, unknown>) => Promise<number> }).upsertPlatformOAuthConnection = async (input) => {
      capturedConnection = input;
      return 77;
    };
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'google-access', refresh_token: 'google-refresh', expires_in: 3600 }), { status: 200 });
      return new Response(JSON.stringify({ sub: 'google-sub', email: 'dev@example.test', name: 'Dev User' }), { status: 200 });
    }));
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured', sessionSecret: '01234567890123456789012345678901', devAuthUserId: fixture.user.id, production: false, adminEmails: ['dev@example.test'], aiSettingsEncryptionKey: '01234567890123456789012345678901', oauthClientIds: { google: 'client-id' }, oauthClientSecrets: { google: 'client-secret' } }, undefined, fixture.publicRepository, fixture.repository);
    const agent = request.agent(app);
    await agent.post('/api/auth/dev-login').send({});
    const start = await agent.get('/admin/platform-connections/auth/google/start');
    const startUrl = new URL(start.headers.location);
    const callback = await agent.get(`/admin/platform-connections/auth/google/callback?code=code&state=${encodeURIComponent(startUrl.searchParams.get('state') || '')}`);
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe('/admin/platform-connections?connected=google');
    const persisted = capturedConnection as unknown as Record<string, unknown>;
    expect(persisted).toMatchObject({ userId: fixture.user.id, platform: 'google', metadata: expect.stringContaining('google-sub') });
    expect(String(persisted.encryptedAccessToken)).not.toContain('google-access');
    expect(fixture.sessions.size).toBe(1);
  });

  it('protects read-only theme code and snapshot history', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/admin/site-identity/theme-code?theme=minimal')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const code = await agent.get('/admin/site-identity/theme-code?theme=minimal');
    const snapshots = await agent.get('/api/admin/theme-snapshots?limit=20');
    const missing = await agent.get('/admin/site-identity/theme-code?theme=missing');
    expect(code.status).toBe(200);
    expect(code.body).toMatchObject({ themeName: 'minimal', hasDefaults: true });
    expect(snapshots.status).toBe(200);
    expect(snapshots.body.snapshots).toHaveLength(1);
    expect(missing.status).toBe(404);
  });

  it('protects and validates approved theme persistence operations', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).post('/admin/site-identity/theme-save')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    expect((await agent.post('/admin/site-identity/theme-save').send({ css: '' })).status).toBe(403);
    const csrf = await agent.get('/api/auth/csrf');
    const named = await agent.post('/admin/site-identity/theme-save-named').set('x-csrf-token', csrf.body.csrfToken).send({ theme_name: 'minimal', css: '.site {}', js: '', html: '', set_active: true });
    const saved = await agent.post('/admin/site-identity/theme-save').set('x-csrf-token', csrf.body.csrfToken).send({ css: '.site { color: red; }', js: '', html: '' });
    const accepted = await agent.post('/api/admin/site-identity/theme-accept-ai').set('x-csrf-token', csrf.body.csrfToken).send({ css: '.site { color: blue; }', js: '', html: '<main></main>', vendor: 'local', model: 'test-model', prompt: 'Use a blue accent' });
    const reset = await agent.post('/admin/site-identity/theme-reset-defaults').set('x-csrf-token', csrf.body.csrfToken).send({ theme_name: 'minimal' });
    const reverted = await agent.post('/admin/site-identity/theme-revert/1').set('x-csrf-token', csrf.body.csrfToken).send({});
    const missing = await agent.post('/admin/site-identity/theme-revert/99').set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(named.body).toMatchObject({ success: true, theme_name: 'minimal' });
    expect(saved.body).toEqual({ success: true });
    expect(accepted.body).toEqual({ success: true, accepted: true });
    expect(reset.body).toMatchObject({ success: true, css: '.site {}' });
    expect(reverted.body).toEqual({ success: true });
    expect(missing.status).toBe(404);
    expect(fixture.auditScopes).toEqual(expect.arrayContaining(['theme_named_save', 'theme_save', 'ai_theme_accept', 'theme_reset_defaults', 'theme_revert']));
  });

  it('protects admin post mutations and validates draft/published/scheduled fields', async () => {
    const memberFixture = authFixture('member');
    const memberAgent = request.agent(memberFixture.app);
    await memberAgent.post('/api/auth/dev-login').send({});
    const memberCsrf = await memberAgent.get('/api/auth/csrf');
    const forbidden = await memberAgent.post('/api/admin/posts/create')
      .set('x-csrf-token', memberCsrf.body.csrfToken)
      .send({ title: 'Title', content: 'Body', contentFormat: 'plain', status: 'draft' });
    expect(forbidden.status).toBe(403);

    const fixture = authFixture();
    const anonymous = await request(fixture.app).post('/api/admin/posts/create').send({});
    expect(anonymous.status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const invalid = await agent.post('/api/admin/posts/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: '', content: '', contentFormat: 'plain', status: 'published' });
    expect(invalid.status).toBe(422);

    const created = await agent.post('/api/admin/posts/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'New post', content: '<p>Body</p>', contentFormat: 'html', status: 'draft' });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, post: { id: 101, status: 'draft' } });

    const scheduledWithoutDate = await agent.post('/api/admin/posts/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Scheduled', content: 'Body', contentFormat: 'plain', status: 'scheduled' });
    expect(scheduledWithoutDate.status).toBe(422);

    const updated = await agent.post('/api/admin/posts/101/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Updated', content: 'Body', contentFormat: 'plain', status: 'published' });
    expect(updated.status).toBe(200);
    expect(updated.body).toEqual({ ok: true, post: { id: 101, status: 'published' } });

    const deleted = await agent.post('/api/admin/posts/101/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });

    const adminPosts = await agent.get('/api/admin/posts?limit=10').set('x-csrf-token', csrf.body.csrfToken);
    expect(adminPosts.status).toBe(200);
    expect(adminPosts.body.posts[0]).toMatchObject({ id: 7, status: 'draft', contentFormat: 'html' });
    expect((await agent.get('/api/admin/posts?limit=101').set('x-csrf-token', csrf.body.csrfToken)).status).toBe(422);
    const adminPages = await agent.get('/api/admin/pages');
    expect(adminPages.status).toBe(200);
    expect(adminPages.body.pages[0]).toMatchObject({ id: 202, status: 'draft' });
    const adminNavigation = await agent.get('/api/admin/navigation');
    expect(adminNavigation.status).toBe(200);
    expect(adminNavigation.body.navigation[0]).toMatchObject({ id: 1, isVisible: true, sortOrder: 0 });
    const assigned = await agent.post('/api/admin/posts/7/categories')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ categoryIds: [11, 12] });
    expect(assigned.status).toBe(200);
    expect(assigned.body).toEqual({ ok: true, post: { id: 7, categoryIds: [11, 12] } });
    expect((await agent.post('/api/admin/posts/7/categories').set('x-csrf-token', csrf.body.csrfToken).send({ categoryIds: [11, 11] })).status).toBe(422);
    const inlineCategory = await agent.post('/admin/blog/categories/create-inline').set('x-csrf-token', csrf.body.csrfToken).send({ name: 'New topic' });
    expect(inlineCategory.status).toBe(201);
    expect(inlineCategory.body).toMatchObject({ ok: true, category: { id: 13, scope: 'blog', name: 'New topic' } });
    const sections = await agent.get('/api/admin/posts/7/sections').set('x-csrf-token', csrf.body.csrfToken);
    expect(sections.body.sections[0]).toMatchObject({ id: 301, postId: 7, heading: 'Intro' });
    const createdSection = await agent.post('/api/admin/posts/7/sections/create').set('x-csrf-token', csrf.body.csrfToken).send({ heading: 'Details', content: 'More', wrapperClass: 'details', sortOrder: 1 });
    expect(createdSection.status).toBe(201);
    expect((await agent.post('/api/admin/posts/sections/301/edit').set('x-csrf-token', csrf.body.csrfToken).send({ heading: 'Updated', content: 'Body', sortOrder: 0 })).status).toBe(200);
    expect((await agent.post('/api/admin/posts/7/sections/reorder').set('x-csrf-token', csrf.body.csrfToken).send({ ids: [301] })).status).toBe(200);
    expect((await agent.post('/api/admin/posts/sections/301/delete').set('x-csrf-token', csrf.body.csrfToken).send({})).status).toBe(200);
    expect((await agent.post('/api/admin/posts/7/sections/create').set('x-csrf-token', csrf.body.csrfToken).send({ content: '' })).status).toBe(422);
  });

  it('supports the approved admin media draft lifecycle and rejects non-admins', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const token = csrf.body.csrfToken as string;
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    const upload = await agent.post('/api/admin/media/upload')
      .set('x-csrf-token', token).set('x-filename', 'cover.png').set('content-type', 'image/png').send(png);
    expect(upload.status).toBe(201);
    expect(upload.body.media).toMatchObject({ id: 909, status: 'draft', mimeType: 'image/png' });
    expect((await agent.post('/api/admin/media/909/confirm').set('x-csrf-token', token).send({ altText: 'Cover image' })).status).toBe(200);
    const acceptedAltText = await agent.post('/api/admin/media/909/accept-ai-alt-text').set('x-csrf-token', token).send({ altText: 'A blue cover image', prompt: 'Describe this image', vendor: 'local', model: 'test-model' });
    expect(acceptedAltText.body).toEqual({ ok: true, accepted: true, id: 909 });
    const acceptedTitle = await agent.post('/api/admin/media/909/ai-accept').set('x-csrf-token', token).send({ field: 'title', content: 'Accessible title', prompt: 'Name this image', vendor: 'local', model: 'test-model' });
    expect(acceptedTitle.body).toEqual({ ok: true, accepted: true, id: 909, field: 'title' });
    expect((await agent.post('/api/admin/media/909/replace').set('x-csrf-token', token).set('x-filename', 'cover.png').set('content-type', 'image/png').send(png)).status).toBe(200);
    expect((await agent.post('/api/admin/media/909/delete').set('x-csrf-token', token).send({})).status).toBe(200);
    expect((await agent.post('/api/admin/media/909/destroy').set('x-csrf-token', token).send({})).status).toBe(200);
    expect((await agent.post('/api/admin/media/upload').set('x-csrf-token', token).set('x-filename', 'cover.png').set('content-type', 'image/jpeg').send(png)).status).toBe(422);
    const mediaList = await agent.get('/api/admin/media?limit=10').set('x-csrf-token', token);
    expect(mediaList.status).toBe(200);
    expect(mediaList.body.media[0]).toMatchObject({ id: 909, status: 'ready', mimeType: 'image/png' });
    expect((await agent.get('/api/admin/media?limit=101').set('x-csrf-token', token)).status).toBe(422);
    const pieces = await agent.get('/api/admin/pieces?limit=10').set('x-csrf-token', token);
    expect(pieces.status).toBe(200);
    expect(pieces.body.pieces[0]).toMatchObject({ id: 505, status: 'draft' });
    const portfolioCategories = await agent.get('/api/admin/categories?scope=portfolio').set('x-csrf-token', token);
    expect(portfolioCategories.status).toBe(200);
    expect(portfolioCategories.body.categories[0]).toMatchObject({ id: 21, slug: 'abstract' });

    const member = authFixture('member');
    const memberAgent = request.agent(member.app);
    await memberAgent.post('/api/auth/dev-login').send({});
    const memberCsrf = await memberAgent.get('/api/auth/csrf');
    expect((await memberAgent.post('/api/admin/media/upload').set('x-csrf-token', memberCsrf.body.csrfToken).set('x-filename', 'cover.png').set('content-type', 'image/png').send(png)).status).toBe(403);
  });

  it('supports approved admin comment moderation with bounded listing and soft deletion', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const token = csrf.body.csrfToken as string;
    const list = await agent.get('/api/admin/comments?limit=10').set('x-csrf-token', token);
    expect(list.status).toBe(200);
    expect(list.body.comments[0]).toMatchObject({ id: 42, authorName: 'Dev User', postId: 7 });
    expect((await agent.get('/api/admin/comments?limit=101').set('x-csrf-token', token)).status).toBe(422);
    expect((await agent.post('/api/admin/comments/42/delete').set('x-csrf-token', token).send({})).status).toBe(200);
    expect((await agent.post('/api/admin/comments/999/delete').set('x-csrf-token', token).send({})).status).toBe(404);
  });

  it('protects reaction moderation inventory and permanent deletion with admin CSRF', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/admin/reactions')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const token = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
    const list = await agent.get('/api/admin/reactions?limit=10').set('x-csrf-token', token);
    expect(list.status).toBe(200);
    expect(list.body.reactions[0]).toMatchObject({ id: 77, postId: 7, type: 'like' });
    expect((await agent.get('/api/admin/reactions?limit=101').set('x-csrf-token', token)).status).toBe(422);
    const noCsrfAgent = request.agent(fixture.app);
    await noCsrfAgent.post('/api/auth/dev-login').send({});
    expect((await noCsrfAgent.post('/admin/reactions/77/delete').send({})).status).toBe(403);
    expect((await agent.post('/admin/reactions/77/delete').set('x-csrf-token', token).send({})).body).toEqual({ ok: true, id: 77 });
    expect((await agent.post('/admin/reactions/999/delete').set('x-csrf-token', token).send({})).status).toBe(404);
    expect((await agent.post('/api/admin/reactions/77/delete').set('x-csrf-token', token).send({})).body).toEqual({ ok: true, id: 77 });
  });

  it('protects CMS page mutations, normalizes slugs, and refuses system-page deletion', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');

    const reserved = await agent.post('/api/admin/pages/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Reserved', slug: 'admin', status: 'draft' });
    expect(reserved.status).toBe(422);

    const created = await agent.post('/api/admin/pages/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'New Page', slug: 'New Page', status: 'draft', showInNav: true });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, page: { id: 202, slug: 'new-page', status: 'draft' } });

    const edited = await agent.post('/api/admin/pages/202/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Edited Page', slug: 'edited-page', status: 'draft', showInNav: true });
    expect(edited.status).toBe(200);

    const conflict = await agent.post('/api/admin/pages/202/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Edited Page', slug: 'edited-page', status: 'draft', expectedUpdatedAt: 'stale' });
    expect(conflict.status).toBe(409);
    expect(conflict.body).toEqual({ error: 'page_conflict' });

    const protectedDelete = await agent.post('/api/admin/pages/1/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(protectedDelete.status).toBe(409);
    expect(protectedDelete.body).toEqual({ error: 'protected_page' });

    const deleted = await agent.post('/api/admin/pages/202/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });
    expect(fixture.auditScopes).toEqual(['page_create', 'page_edit', 'page_delete']);
  });

  it('supports bounded page-section CRUD and page-scoped ordering', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');

    const invalid = await agent.post('/api/admin/pages/202/sections/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: 'Body', sectionKind: 'form' });
    expect(invalid.status).toBe(422);

    const formSection = await agent.post('/api/admin/pages/202/sections/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ heading: 'Contact', sectionKind: 'form', formId: 4 });
    expect(formSection.status).toBe(201);
    expect(formSection.body).toEqual({ ok: true, section: { id: 303, pageId: 202 } });

    const created = await agent.post('/api/admin/pages/202/sections/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ heading: 'Intro', content: '<p>Body</p>', sectionKind: 'content' });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, section: { id: 303, pageId: 202 } });

    const accepted = await agent.post('/api/admin/pages/sections/303/ai-accept')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: 'Reviewed AI copy', prompt: 'Improve the introduction', vendor: 'configured-provider', model: 'local-test-model' });
    expect(accepted.body).toEqual({ ok: true, id: 303, accepted: true });

    const updated = await agent.post('/api/admin/pages/sections/303/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: 'Updated', sectionKind: 'content' });
    expect(updated.body).toEqual({ ok: true, section: { id: 303 } });

    const acceptedPostText = await agent.post('/api/admin/posts/sections/301/ai-accept')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ content: 'Reviewed blog copy', prompt: 'Improve the blog section', vendor: 'configured-provider', model: 'local-test-model' });
    expect(acceptedPostText.body).toEqual({ ok: true, id: 301, accepted: true });

    const acceptedExhibitText = await agent.post('/api/admin/exhibits/4/ai-accept')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ field: 'placardNotes', content: 'Reviewed exhibit notes', prompt: 'Improve the placard', vendor: 'configured-provider', model: 'local-test-model' });
    expect(acceptedExhibitText.body).toEqual({ ok: true, id: 4, field: 'placardNotes', accepted: true });

    const acceptedCollectionText = await agent.post('/api/admin/platform-collections/808/ai-accept')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ field: 'artistStatement', content: 'Reviewed artist statement', prompt: 'Improve the statement', vendor: 'configured-provider', model: 'local-test-model' });
    expect(acceptedCollectionText.body).toEqual({ ok: true, id: 808, field: 'artistStatement', accepted: true });

    const invalidOrder = await agent.post('/api/admin/pages/202/sections/reorder')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ ids: [303, 303] });
    expect(invalidOrder.status).toBe(422);
    const reordered = await agent.post('/api/admin/pages/202/sections/reorder')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ ids: [303, 304] });
    expect(reordered.body).toEqual({ ok: true });

    const required = await agent.post('/api/admin/pages/sections/304/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(required.status).toBe(409);
    expect(required.body).toEqual({ error: 'required_section' });
    const deleted = await agent.post('/api/admin/pages/sections/303/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });
    expect(fixture.auditScopes).toEqual([
      'page_section_create', 'page_section_create', 'ai_text_page_accept', 'page_section_edit', 'ai_text_blog_accept', 'ai_text_exhibit_accept', 'ai_text_platform_collection_accept', 'page_section_reorder', 'page_section_delete',
    ]);
  });

  it('supports validated external navigation management without allowing protected-item edits', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');

    const invalid = await agent.post('/api/admin/navigation/external')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ label: 'Unsafe', url: 'javascript:alert(1)' });
    expect(invalid.status).toBe(422);

    const created = await agent.post('/admin/navigation/external')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ label: 'Docs', url: 'https://example.com', openInNewTab: true });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, item: { id: 404, sourceType: 'external' } });

    const renamed = await agent.post('/api/admin/navigation/404/label')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ label: 'Documentation' });
    expect(renamed.body).toEqual({ ok: true });
    const toggled = await agent.post('/api/admin/navigation/404/toggle')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(toggled.body).toEqual({ ok: true });
    const target = await agent.post('/api/admin/navigation/404/target')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(target.body).toEqual({ ok: true });
    const reordered = await agent.post('/api/admin/navigation/reorder')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ ids: [404], isVisible: true });
    expect(reordered.body).toEqual({ ok: true });

    const protectedLabel = await agent.post('/api/admin/navigation/1/label')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ label: 'Protected' });
    expect(protectedLabel.status).toBe(409);
    const deleted = await agent.post('/api/admin/navigation/404/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });
    expect(fixture.auditScopes).toEqual([
      'navigation_create', 'navigation_label_edit', 'navigation_visibility_toggle',
      'navigation_target_toggle', 'navigation_reorder', 'navigation_delete',
    ]);
  });

  it('supports provider-free artwork creation, append-only code versions, and soft deletion', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');

    const invalid = await agent.post('/api/admin/pieces/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Piece', engine: 'p5', status: 'active', htmlCode: 'x' });
    expect(invalid.status).toBe(422);

    const created = await agent.post('/api/admin/pieces/create')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({
        title: 'New piece', prompt: 'A local prompt', engine: 'p5', status: 'draft',
        htmlCode: '<canvas></canvas>', cssCode: 'canvas { display: block; }', generatedCode: 'setup();',
      });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, piece: { id: 505, versionId: 606 } });

    const updated = await agent.post('/api/admin/pieces/505/edit')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Updated piece', engine: 'p5', status: 'active', htmlCode: '<canvas></canvas>', cssCode: '', generatedCode: '' });
    expect(updated.body).toEqual({ ok: true, piece: { id: 505, versionId: 607 } });

    const invalidStatus = await agent.post('/admin/pieces/505/set-status')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ status: 'published' });
    expect(invalidStatus.status).toBe(422);

    const status = await agent.post('/admin/pieces/505/set-status')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ status: 'archived' });
    expect(status.status).toBe(200);
    expect(status.body).toEqual({ ok: true, piece: { id: 505, status: 'archived' } });

    const generatedSave = await agent.post('/admin/pieces/generate/save')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ title: 'Generated locally', prompt: 'A generated prompt', engine: 'p5', status: 'draft', htmlCode: '<canvas></canvas>', cssCode: '', generatedCode: 'setup();' });
    expect(generatedSave.status).toBe(201);
    expect(generatedSave.body).toEqual({ ok: true, piece: { id: 505, versionId: 606 } });

    const refined = await agent.post('/admin/pieces/505/refine-save')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ refinementPrompt: 'Make the motion slower', engine: 'p5', html_code: '<canvas></canvas>', css_code: '', generated_code: 'setup();', notes: 'Accepted locally', generationVendor: 'local-provider', generationModel: 'local-model', generationAttemptCount: 2 });
    expect(refined.status).toBe(200);
    expect(refined.body).toEqual({ ok: true, changed: true, versionId: 707, version: { id: 707, pieceId: 505, current: true } });
    expect(fixture.getCapturedVersionInput()).toMatchObject({ generationVendor: 'local-provider', generationModel: 'local-model', generationAttemptCount: 2 });

    const invalidAiPreferences = await agent.post('/admin/ai-settings/vendor')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ preferredArtPieceProfileId: 0 });
    expect(invalidAiPreferences.status).toBe(422);

    const aiPreferences = await agent.post('/admin/ai-settings/vendor')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ preferredArtPieceProfileId: 12, preferredTextImproveProfileId: '', preferredAltTextProfileId: null, aiThemeDefaultProfileId: 14 });
    expect(aiPreferences.status).toBe(200);
    expect(aiPreferences.body).toEqual({ ok: true });

    const thumbnail = await agent.post('/admin/pieces/505/capture-thumbnail')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({ imageData: `data:image/png;base64,${Buffer.from('not-an-image-but-test-data').toString('base64')}` });
    expect(thumbnail.status).toBe(422);

    const deleted = await agent.post('/admin/pieces/505/delete')
      .set('x-csrf-token', csrf.body.csrfToken)
      .send({});
    expect(deleted.body).toEqual({ ok: true });
  });

  it('supports version lifecycle management with safe current and draft-attempt guards', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const body = {
      prompt: 'A revised local prompt', engine: 'p5',
      htmlCode: '<canvas></canvas>', cssCode: 'canvas {}', generatedCode: 'setup();',
    };

    const created = await agent.post('/admin/pieces/505/versions/create')
      .set('x-csrf-token', csrf.body.csrfToken).send(body);
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ ok: true, version: { id: 707, pieceId: 505, current: true } });

    const edited = await agent.post('/api/admin/pieces/505/versions/707/edit')
      .set('x-csrf-token', csrf.body.csrfToken).send(body);
    expect(edited.body).toEqual({ ok: true, version: { id: 707, pieceId: 505 } });

    const current = await agent.post('/api/admin/pieces/505/versions/707/set-current')
      .set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(current.body).toEqual({ ok: true });

    const draftAttempt = await agent.post('/api/admin/pieces/505/versions/999/set-current')
      .set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(draftAttempt.status).toBe(409);
    expect(draftAttempt.body).toEqual({ error: 'draft_attempt' });

    const currentDelete = await agent.post('/api/admin/pieces/505/versions/606/delete')
      .set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(currentDelete.status).toBe(409);
    expect(currentDelete.body).toEqual({ error: 'current_version' });

    const deleted = await agent.post('/api/admin/pieces/505/versions/707/delete')
      .set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(deleted.body).toEqual({ ok: true });

    const forked = await agent.post('/admin/pieces/505/versions/606/fork')
      .set('x-csrf-token', csrf.body.csrfToken).send({});
    expect(forked.status).toBe(201);
    expect(forked.body).toEqual({ ok: true, piece: { pieceId: 808, versionId: 809 } });
  });

  it('protects platform-collection CRUD, ordering, thumbnail capture, and invalid media paths', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const token = csrf.body.csrfToken as string;
    const input = { name: 'Interactive set', slug: 'interactive-set', description: 'Description', artistStatement: 'Statement', biography: 'Biography', iframeCode: null, thumbnailUrl: null, rows: 2, cols: 3, commentsEnabled: false, status: 'draft', sortOrder: 0, items: [{ itemType: 'art_piece', itemId: 505 }] };

    expect((await agent.get('/api/admin/platform-collections?limit=10').set('x-csrf-token', token)).status).toBe(200);
    expect((await agent.post('/api/admin/platform-collections/create').set('x-csrf-token', token).send(input)).status).toBe(201);
    expect((await agent.post('/api/admin/platform-collections/808/edit').set('x-csrf-token', token).send(input)).status).toBe(200);
    expect((await agent.post('/api/admin/platform-collections/reorder').set('x-csrf-token', token).send({ ids: [808] })).status).toBe(200);
    expect((await agent.post('/api/admin/platform-collections/808/capture-thumbnail').set('x-csrf-token', token).send({ imageData: 'not-base64' })).body).toEqual({ error: 'invalid_thumbnail_data' });
    expect((await agent.post('/api/admin/platform-collections/808/delete').set('x-csrf-token', token).send({})).body).toEqual({ ok: true });
  });

  it('protects scheduled publishing with a cron secret and returns bounded job results', async () => {
    const fixture = authFixture();
    const missing = await request(fixture.app).post('/api/cron/publish-posts');
    expect(missing.status).toBe(403);

    const first = await request(fixture.app)
      .post('/api/cron/publish-posts')
      .set('x-cron-secret', '01234567890123456789012345678902');
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ postsPublished: 1, ids: [901], syndication: 'human_initiated_only' });

    const repeated = await request(fixture.app)
      .post('/api/cron/publish-posts')
      .set('authorization', 'Bearer 01234567890123456789012345678902');
    expect(repeated.status).toBe(200);
    expect(repeated.body).toEqual({ postsPublished: 0, ids: [], syndication: 'human_initiated_only' });
  });

  it('records scheduled-job failures without claiming success', async () => {
    let auditScope = '';
    const repository = {
      async publishDuePosts() {
        throw new Error('job database unavailable');
      },
      async recordAuditEvent(event: { scope: string; outcome: string }) {
        auditScope = `${event.scope}:${event.outcome}`;
      },
    } as unknown as PublicReadRepository;
    const app = createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      cronSecret: '01234567890123456789012345678902',
    }, undefined, repository);

    const response = await request(app)
      .post('/api/cron/publish-posts')
      .set('x-cron-secret', '01234567890123456789012345678902');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'job_failed' });
    expect(auditScope).toBe('cron_publish_posts:error');
  });

  it('serves starter templates without the numeric piece route shadowing them', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const list = await agent.get('/api/admin/pieces/templates');
    expect(list.status).toBe(200);
    expect(list.body.templates[0]).toMatchObject({ templateKey: 'p5-default', isActive: true });
    const template = await agent.get('/api/admin/pieces/templates/3');
    expect(template.status).toBe(200);
    expect(template.body.template).toMatchObject({ label: 'P5 default' });
    const missing = await agent.get('/api/admin/pieces/templates/404');
    expect(missing.status).toBe(404);
  });

  it('protects reusable form metadata management and excludes provider settings', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = await agent.get('/api/auth/csrf');
    const token = csrf.body.csrfToken as string;
    const list = await agent.get('/api/admin/forms').set('x-csrf-token', token);
    expect(list.status).toBe(200);
    expect(list.body.forms[0]).toMatchObject({ formKey: 'newsletter', status: 'active' });
    expect(JSON.stringify(list.body)).not.toContain('recipient_email');
    const invalid = await agent.post('/api/admin/forms/create').set('x-csrf-token', token).send({ formKey: '', title: '', formType: 'email', status: 'active', submitLabel: 'Send' });
    expect(invalid.status).toBe(422);
    const updated = await agent.post('/api/admin/forms/4/edit').set('x-csrf-token', token).send({ formKey: 'newsletter', title: 'News', formType: 'newsletter', status: 'active', submitLabel: 'Join' });
    expect(updated.status).toBe(200);
    const fields = await agent.get('/api/admin/forms/4/fields').set('x-csrf-token', token);
    expect(fields.status).toBe(200);
    expect(fields.body.fields[0]).toMatchObject({ fieldKey: 'email', fieldType: 'email' });
    const created = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'message', label: 'Message', fieldType: 'textarea', options: [], sortOrder: 1 });
    expect(created.status).toBe(201);
    const fieldUpdated = await agent.post('/api/admin/forms/fields/8/edit').set('x-csrf-token', token).send({ fieldKey: 'email', label: 'Email address', fieldType: 'email', options: [], sortOrder: 0 });
    expect(fieldUpdated.status).toBe(200);
    const deleted = await agent.post('/api/admin/forms/fields/8/delete').set('x-csrf-token', token).send({});
    expect(deleted.status).toBe(200);
    const categories = await agent.post('/api/admin/pieces/505/categories').set('x-csrf-token', token).send({ categoryIds: [21, 22] });
    expect(categories.status).toBe(200);
    const invalidCategories = await agent.post('/api/admin/pieces/505/categories').set('x-csrf-token', token).send({ categoryIds: [11] });
    expect(invalidCategories.status).toBe(422);
  });

  it('enforces the approved form-option representation on admin field writes', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const token = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
    const pairs = [
      { value: 'collaboration', label: 'Collaboration' },
      { value: 'hiring', label: 'Hiring' },
      { value: 'other', label: 'Other' },
    ];
    const withObjects = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'inquiry_type', label: 'Inquiry type', fieldType: 'select', options: pairs, isRequired: true, sortOrder: 1 });
    expect(withObjects.status).toBe(201);
    expect(fixture.getCapturedFormFieldInput()).toMatchObject({ fieldType: 'select', options: pairs, isRequired: true });
    const withLegacyStrings = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'topic', label: 'Topic', fieldType: 'select', options: ['collaboration', 'other'], isRequired: false, sortOrder: 2 });
    expect(withLegacyStrings.status).toBe(201);
    expect(fixture.getCapturedFormFieldInput()).toMatchObject({ options: [{ value: 'collaboration', label: 'collaboration' }, { value: 'other', label: 'other' }] });
    const requiredWithoutOptions = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'empty_select', label: 'Empty select', fieldType: 'select', options: [], isRequired: true, sortOrder: 3 });
    expect(requiredWithoutOptions.status).toBe(422);
    const duplicateValues = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'duplicate', label: 'Duplicate', fieldType: 'select', options: [{ value: 'a', label: 'First' }, { value: 'a', label: 'Second' }], isRequired: false, sortOrder: 4 });
    expect(duplicateValues.status).toBe(422);
    const malformedOption = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'malformed', label: 'Malformed', fieldType: 'select', options: [{ value: 'only-value' }], isRequired: false, sortOrder: 5 });
    expect(malformedOption.status).toBe(422);
    const nonSelectWithOptions = await agent.post('/api/admin/forms/4/fields/create').set('x-csrf-token', token).send({ fieldKey: 'message', label: 'Message', fieldType: 'textarea', options: pairs, isRequired: false, sortOrder: 6 });
    expect(nonSelectWithOptions.status).toBe(201);
    expect(fixture.getCapturedFormFieldInput()).toMatchObject({ fieldType: 'textarea', options: [] });
  });

  it('protects site-settings reads and writes with admin auth, CSRF, and URL validation', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/admin/site-settings')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
    const settings = await agent.get('/api/admin/site-settings');
    expect(settings.status).toBe(200);
    expect(settings.body.settings).not.toHaveProperty('customCode');
    const invalidCsrf = await agent.post('/api/admin/site-settings').set('x-csrf-token', 'invalid').send({});
    expect(invalidCsrf.status).toBe(403);
    const invalid = await agent.post('/api/admin/site-settings').set('x-csrf-token', csrf).send({ siteTitle: 'Updated site', heroSubheading: 'Welcome', ctaHref: 'javascript:alert(1)', defaultThemeMode: 'system' });
    expect(invalid.status).toBe(422);
    const updated = await agent.post('/api/admin/site-settings').set('x-csrf-token', csrf).send({ siteTitle: 'Updated site', heroSubheading: 'Welcome', canonicalPublicUrl: 'https://example.test', ctaLabel: 'Read', ctaHref: '/', logoUrl: null, logoDarkUrl: null, logoLayout: 'text_only', theme: '', palette: '', defaultThemeMode: 'system' });
    expect(updated.status).toBe(200);
    expect(updated.body).toEqual({ ok: true });
    expect(fixture.auditScopes).toContain('site_settings_update');
  });

  it('protects public-copy and site-asset lifecycle boundaries', async () => {
    const fixture = authFixture();
    const agent = request.agent(fixture.app);
    expect((await agent.get('/api/admin/public-copy')).status).toBe(401);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
    expect((await agent.get('/api/admin/public-copy')).body.copy.portfolio_copy.heading).toBe('Portfolio');
    expect((await agent.post('/api/admin/public-copy/save').set('x-csrf-token', csrf).send({ copy: { unknown: true } })).status).toBe(422);
    expect((await agent.post('/api/admin/public-copy/save').set('x-csrf-token', csrf).send({ copy: { portfolio_copy: {}, public_art_copy: {} } })).status).toBe(200);
    expect((await agent.get('/api/admin/site-assets')).body.assets[0]).toMatchObject({ assetKey: 'logo', mimeType: 'image/png' });
    expect((await agent.post('/admin/site-identity/assets').set('x-csrf-token', csrf).set('x-asset-key', 'logo').set('x-filename', 'logo.png').set('content-type', 'image/png').send(Buffer.from('not-an-image'))).status).toBe(422);
    const replacement = await agent.post('/admin/site-identity/assets/12/replace').set('x-csrf-token', csrf).set('x-filename', 'replacement.png').set('content-type', 'image/png').send(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(replacement.status).toBe(200);
    expect(replacement.body).toMatchObject({ ok: true, replaced: true, id: 12, asset: { filename: 'replacement.png', mimeType: 'image/png' } });
    expect((await agent.post('/admin/site-identity/assets/12/delete').set('x-csrf-token', csrf).send({})).body).toEqual({ ok: true, deleted: true, id: 12 });
  });

  it('lists feature flags, preserves dependency state, and blocks disabled creates', async () => {
    const fixture = authFixture();
    expect((await request(fixture.app).get('/api/admin/features')).status).toBe(401);
    const agent = request.agent(fixture.app);
    await agent.post('/api/auth/dev-login').send({});
    const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
    const listed = await agent.get('/api/admin/features');
    expect(listed.status).toBe(200);
    expect(listed.body.features.find((feature: { key: string }) => feature.key === 'pieces').enabled).toBe(true);

    const saved = await agent.post('/api/admin/features/save')
      .set('x-csrf-token', csrf)
      .send({ features: { pieces: false, ai: false, ai_pieces_code: true } });
    expect(saved.status).toBe(200);
    expect(fixture.auditScopes).toContain('feature_flags_update');

    const unknown = await agent.post('/api/admin/features/save')
      .set('x-csrf-token', csrf)
      .send({ features: { not_a_registered_feature: false } });
    expect(unknown.status).toBe(422);

    const blocked = await agent.post('/api/admin/pieces/create')
      .set('x-csrf-token', csrf)
      .send({});
    expect(blocked.status).toBe(409);
    expect(blocked.body).toEqual({ error: 'feature_disabled', feature: 'pieces' });
    expect(fixture.auditScopes).toContain('feature_disabled');

    const blockedAi = await agent.post('/api/admin/ai/process')
      .set('x-csrf-token', csrf)
      .send({ prompt: 'Generate a summary' });
    expect(blockedAi.status).toBe(409);
    expect(blockedAi.body).toEqual({ error: 'feature_disabled', feature: 'ai_editor' });

    const reenabled = await agent.post('/api/admin/features/save')
      .set('x-csrf-token', csrf)
      .send({ features: { pieces: true, ai: true, ai_pieces_code: true, ai_pieces_p5: false } });
    expect(reenabled.status).toBe(200);
    const blockedP5 = await agent.post('/api/admin/pieces/generate/save')
      .set('x-csrf-token', csrf)
      .send({ title: 'P5 draft', prompt: 'A draft', engine: 'p5', htmlCode: '<canvas></canvas>', cssCode: '', generatedCode: 'setup();' });
    expect(blockedP5.status).toBe(409);
    expect(blockedP5.body).toEqual({ error: 'feature_disabled', feature: 'ai_pieces_p5' });

    const mediaDisabled = await agent.post('/api/admin/features/save')
      .set('x-csrf-token', csrf)
      .send({ features: { media_audio: false } });
    expect(mediaDisabled.status).toBe(200);
    const wav = Buffer.from('RIFF0000WAVE', 'ascii');
    const blockedAudio = await agent.post('/api/admin/media/upload')
      .set('x-csrf-token', csrf)
      .set('x-filename', 'sound.wav')
      .set('content-type', 'audio/wav')
      .send(wav);
    expect(blockedAudio.status).toBe(409);
    expect(blockedAudio.body).toEqual({ error: 'feature_disabled', feature: 'media_audio' });
  });

  it('records redacted AI generation provenance without accepting output automatically', async () => {
    const fixture = authFixture();
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured', sessionSecret: '01234567890123456789012345678901', devAuthUserId: fixture.user.id, production: false, adminEmails: ['dev@example.test'], aiProvider: { endpoint: 'https://ai.example.test/v1/chat/completions', apiKey: 'test-secret', model: 'test-model' } }, undefined, fixture.publicRepository, fixture.repository);
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: 'reviewable draft' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    try {
      const agent = request.agent(app);
      await agent.post('/api/auth/dev-login').send({});
      const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
      const response = await agent.post('/api/admin/ai/process').set('x-csrf-token', csrf).send({ prompt: 'Create a draft' });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true, operation: 'text', result: 'reviewable draft', model: 'test-model' });
      expect(fixture.auditScopes).toContain('ai_generation');
      expect(JSON.stringify(response.body)).not.toContain('test-secret');
    } finally { globalThis.fetch = originalFetch; }
  });

  it('rejects unstructured piece AI output and returns validated fields', async () => {
    const fixture = authFixture();
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured', sessionSecret: '01234567890123456789012345678901', devAuthUserId: fixture.user.id, production: false, adminEmails: ['dev@example.test'], aiProvider: { endpoint: 'https://ai.example.test/v1/chat/completions', apiKey: 'test-secret', model: 'test-model' } }, undefined, fixture.publicRepository, fixture.repository);
    const originalFetch = globalThis.fetch;
    const responseBody = JSON.stringify({ choices: [{ message: { content: '{"htmlCode":"<canvas>","cssCode":"canvas{}","generatedCode":"setup();"}' } }] });
    globalThis.fetch = async () => new Response(responseBody, { status: 200, headers: { 'content-type': 'application/json' } });
    try {
      const agent = request.agent(app);
      await agent.post('/api/auth/dev-login').send({});
      const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
      const response = await agent.post('/admin/pieces/generate').set('x-csrf-token', csrf).send({ prompt: 'Create a piece' });
      expect(response.status).toBe(200);
      expect(response.body.structuredResult).toEqual({ htmlCode: '<canvas>', cssCode: 'canvas{}', generatedCode: 'setup();' });
      expect(response.body.result).toBe('setup();');

      globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: 'not json' } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
      const invalid = await agent.post('/admin/pieces/generate').set('x-csrf-token', csrf).send({ prompt: 'Create a piece' });
      expect(invalid.status).toBe(502);
      expect(invalid.body).toEqual({ error: 'ai_provider_invalid_response' });
    } finally { globalThis.fetch = originalFetch; }
  });
});

describe('API boundaries', () => {
  it('preserves deterministic legacy redirects as permanent redirects', async () => {
    const app = createApp();

    const feeds = await request(app).get('/feeds');
    const collections = await request(app).get('/portfolio/collections');
    const category = await request(app).get('/portfolio/category/abstract-art');
    const postAlias = await request(app).get('/posts/7');
    const categoryAlias = await request(app).get('/categories/notes');

    expect(feeds.status).toBe(301);
    expect(feeds.headers.location).toBe('/blog/feeds');
    expect(collections.status).toBe(301);
    expect(collections.headers.location).toBe('/portfolio/exhibit-collections');
    expect(category.status).toBe(301);
    expect(category.headers.location).toBe('/portfolio/art-media/abstract-art');
    expect(postAlias.status).toBe(301);
    expect(postAlias.headers.location).toBe('/blog/posts/7');
    expect(categoryAlias.status).toBe(301);
    expect(categoryAlias.headers.location).toBe('/blog/category/notes');
  });

  it('returns a bounded not-found response for unknown API paths', async () => {
    const response = await request(createApp()).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'not_found' });
  });

  it('reports database readiness separately from API readiness', async () => {
    const response = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'not_configured' })).get('/health/database');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'unavailable',
      service: 'database',
      reason: 'not_configured',
    });
  });

  it('probes a configured database without exposing connection details', async () => {
    const response = await request(createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      databaseConfig: {
        host: 'localhost',
        port: 3306,
        database: 'rewrite',
        user: 'rewrite',
        password: 'secret',
      },
    }, async () => undefined)).get('/health/database');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'database' });
    expect(JSON.stringify(response.body)).not.toContain('secret');
  });

  it('bounds configured database failures without returning driver details', async () => {
    const response = await request(createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
    }, async () => {
      throw new Error('driver details must not escape');
    })).get('/health/database');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'unavailable',
      service: 'database',
      reason: 'connection_failed',
    });
    expect(JSON.stringify(response.body)).not.toContain('driver');
  });

  it('serves the approved public read surfaces from the repository', async () => {
    const database = {
      query: async (sql: string) => {
        if (sql.includes('site_settings')) {
          return [[{
            site_title: 'Example Site',
            hero_subheading: 'A public description',
            default_theme_mode: 'dark',
            color_primary: '#123456',
            color_primary_dark: '#abcdef',
            settings_json: JSON.stringify({
              portfolio_copy: { heading: 'Portfolio words', nested: { footer_copy: 'Portfolio footer' }, secret_token: 'must-not-leak' },
              public_art_copy: { site_eyebrow: 'Public art words' },
            }),
            custom_css: '.custom { color: red; }',
            custom_js: 'document.body.dataset.runtime = "ready";',
            custom_html_body: '<p>Theme body</p>',
          }], []];
        }
        if (sql.includes('navigation_items')) {
          return [[{
            id: 1,
            source_type: 'external',
            label: 'Example',
            url: 'https://example.test',
            target: '_blank',
            system_key: null,
          }, {
            id: 5,
            source_type: 'system',
            label: 'Portfolio',
            url: '/portfolio',
            target: null,
            system_key: 'portfolio',
          }], []];
        }
        if (sql.includes('page_sections')) {
          return [[{
            id: 3,
            page_id: 2,
            section_kind: 'content',
            heading: 'Welcome',
            content: '<p>Hello <strong>world</strong>.</p><script>alert(1)</script>',
            wrapper_class: 'managed-section',
            sort_order: 0,
            is_required: 1,
          }], []];
        }
        return [[{
          id: 2,
          system_key: 'about',
          title: 'About',
          slug: 'about',
          nav_label: 'About',
          description: 'About this site',
          show_description_section: 1,
          meta_title: 'About',
          meta_description: null,
          og_title: null,
          og_description: null,
          og_image: null,
          sort_order: 0,
          created_at: '2026-08-29 00:00:00',
          updated_at: '2026-08-29 00:00:00',
        }], []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const site = await request(app).get('/api/site');
    const navigation = await request(app).get('/api/navigation');
    const pages = await request(app).get('/api/pages');

    expect(site.status).toBe(200);
    expect(site.body.site).toMatchObject({
      title: 'Example Site',
      defaultThemeMode: 'dark',
      colors: { light: { primary: '#123456' }, dark: { primary: '#abcdef' } },
      publicCopy: { portfolio: { heading: 'Portfolio words', nested: { footer_copy: 'Portfolio footer' } }, publicArt: { site_eyebrow: 'Public art words' } },
      themeRuntime: { status: 'ready', css: '.custom { color: red; }', js: 'document.body.dataset.runtime = "ready";', html: '<p>Theme body</p>' },
    });
    expect(JSON.stringify(site.body)).not.toContain('must-not-leak');
    expect(navigation.body.navigation).toEqual([{
      id: 1,
      source_type: 'external',
      label: 'Example',
      url: 'https://example.test',
      target: '_blank',
      active_key: null,
    }, {
      id: 5,
      source_type: 'system',
      label: 'Portfolio',
      url: '/portfolio',
      target: null,
      active_key: 'portfolio',
    }]);
    expect(pages.body.pages[0]).toMatchObject({
      id: 2,
      systemKey: 'about',
      slug: 'about',
      url: '/about',
    });
    expect(pages.body.pages[0].sections).toEqual([{
      id: 3,
      sectionKind: 'content',
      formId: null,
      heading: 'Welcome',
      content: 'Hello world.',
      contentHtml: '<p>Hello <strong>world</strong>.</p><script>alert(1)</script>',
      wrapperClass: 'managed-section',
      sortOrder: 0,
      isRequired: true,
    }]);
    expect(pages.body.pages[0].sections[0].content).not.toContain('<script>');
  });

  it('uses one bounded identity and navigation fallback when public settings are empty', async () => {
    const database = {
      query: async (sql: string) => {
        if (sql.includes('site_settings')) return [[{ site_title: '   ', hero_subheading: '' }], []];
        if (sql.includes('navigation_items')) return [[], []];
        return [[], []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);

    expect((await repository.site()).site.title).toBe('Augment Humankind');
    expect((await repository.navigation()).navigation).toEqual([
      { id: -1, source_type: 'fallback', label: 'Home', url: '/', target: null, active_key: null },
      { id: -2, source_type: 'fallback', label: 'Services', url: '/services', target: null, active_key: null },
      { id: -3, source_type: 'fallback', label: 'Notes', url: '/notes', target: null, active_key: null },
      { id: -4, source_type: 'fallback', label: 'Blog', url: '/blog', target: null, active_key: null },
      { id: -5, source_type: 'fallback', label: 'Contact', url: '/contact', target: null, active_key: null },
      { id: -6, source_type: 'fallback', label: 'Portfolio', url: '/portfolio', target: null, active_key: null },
    ]);
  });

  it('serves the published page compatibility endpoint with bounded slugs', async () => {
    const repository = {
      pageBySlug: async (slug: string) => slug === 'about' ? {
        id: 2, slug: 'about', title: 'About', url: '/about', sections: [{ content: 'Safe text' }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const page = await request(app).get('/api/p/about');
    const missing = await request(app).get('/api/p/missing');
    const invalid = await request(app).get('/api/p/not%20valid');

    expect(page.status).toBe(200);
    expect(page.body.page.slug).toBe('about');
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(404);
  });

  it('serves display-safe active form metadata without provider secrets', async () => {
    const repository = {
      form: async (id: number) => id === 4 ? {
        form: {
          id: 4, formKey: 'contact', title: 'Contact', description: 'Send a note',
          formType: 'email', submitLabel: 'Send', successMessage: 'Thanks',
          fields: [{ id: 8, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 }],
        },
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);
    const form = await request(app).get('/api/forms/4');
    const missing = await request(app).get('/api/forms/0');
    expect(form.status).toBe(200);
    expect(form.body.form.fields[0]).toMatchObject({ fieldKey: 'email', isRequired: true });
    expect(JSON.stringify(form.body)).not.toContain('recipient');
    expect(missing.status).toBe(400);
  });

  it('exposes only server-owned contact delivery readiness', async () => {
    const repository = {
      form: async () => ({ form: {
        id: 4, formKey: 'contact', title: 'Contact', description: 'Send a note',
        formType: 'email', submitLabel: 'Send', successMessage: 'Thanks',
        fields: [],
      } }),
      formDeliveryConfig: async () => ({ recipientEmail: 'owner@example.test' }),
    } as unknown as PublicReadRepository;
    const ready = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository, undefined, undefined, async () => undefined)).get('/api/forms/4');
    const unavailable = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository)).get('/api/forms/4');

    expect(ready.status).toBe(200);
    expect(ready.body.form.deliveryAvailable).toBe(true);
    expect(unavailable.status).toBe(200);
    expect(unavailable.body.form.deliveryAvailable).toBe(false);
    expect(JSON.stringify(ready.body)).not.toContain('owner@example.test');
  });

  it('marks newsletter forms unavailable so public clients do not render them', async () => {
    const repository = {
      form: async () => ({ form: {
        id: 5, formKey: 'newsletter', title: 'Newsletter', description: 'Subscribe',
        formType: 'newsletter', submitLabel: 'Subscribe', successMessage: 'Thanks',
        fields: [{ id: 1, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 }],
      } }),
    } as unknown as PublicReadRepository;
    const response = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository)).get('/api/forms/5');

    expect(response.status).toBe(200);
    expect(response.body.form.deliveryAvailable).toBe(false);
  });

  it('accepts bounded newsletter submissions with duplicate-safe behavior', async () => {
    const repository = {
      form: async (id: number) => id === 4 ? {
        form: {
          id: 4, formKey: 'newsletter', title: 'Newsletter', description: null,
          formType: 'newsletter', submitLabel: 'Subscribe', successMessage: null,
          fields: [{ id: 8, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 }],
        },
      } : null,
      submitNewsletter: async () => 'created',
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);
    const created = await request(app).post('/api/forms/4/submit').send({ values: { email: 'reader@example.com' } });
    const invalid = await request(app).post('/api/forms/4/submit').send({ values: { email: 'not-an-email' } });
    expect(created.body).toEqual({ ok: true, duplicate: false });
    expect(invalid.status).toBe(422);
  });

  it('validates select submissions against the configured option values', async () => {
    const repository = {
      form: async (id: number) => id === 1 ? {
        form: {
          id: 1, formKey: 'contact', title: 'Contact Form', description: null,
          formType: 'newsletter', submitLabel: 'Send', successMessage: null,
          fields: [
            { id: 8, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 },
            { id: 4, fieldKey: 'inquiry_type', label: 'Inquiry type', fieldType: 'select', helpText: null, placeholder: null, options: [
              { value: 'collaboration', label: 'Collaboration' },
              { value: 'hiring', label: 'Hiring' },
              { value: 'other', label: 'Other' },
            ], isRequired: true, sortOrder: 1 },
          ],
        },
      } : null,
      submitNewsletter: async () => 'created',
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);
    const unknownValue = await request(app).post('/api/forms/1/submit').send({ values: { email: 'reader@example.com', inquiry_type: 'sales' } });
    expect(unknownValue.status).toBe(422);
    expect(unknownValue.body).toEqual({ error: 'invalid_form_submission' });
    const configuredValue = await request(app).post('/api/forms/1/submit').send({ values: { email: 'reader@example.com', inquiry_type: 'collaboration' } });
    expect(configuredValue.status).toBe(200);
    expect(configuredValue.body).toEqual({ ok: true, duplicate: false });
    const missingRequiredValue = await request(app).post('/api/forms/1/submit').send({ values: { email: 'reader@example.com' } });
    expect(missingRequiredValue.status).toBe(422);
  });

  it('only reports contact delivery success after the configured sender accepts it', async () => {
    const messages: Array<{ to: string; subject: string; text: string }> = [];
    const repository = {
      form: async () => ({ form: {
        id: 4, formKey: 'contact', title: 'Contact', description: null,
        formType: 'email', submitLabel: 'Send', successMessage: 'Thanks',
        fields: [
          { id: 8, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 },
          { id: 9, fieldKey: 'message', label: 'Message', fieldType: 'textarea', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 1 },
        ],
      } }),
      formDeliveryConfig: async () => ({ recipientEmail: 'owner@example.test' }),
    } as unknown as PublicReadRepository;
    const unavailable = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository))
      .post('/api/forms/4/submit').send({ values: { email: 'reader@example.test', message: 'Hello' } });
    expect(unavailable.status).toBe(503);
    const delivered = await request(createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository, undefined, undefined, async (message) => { messages.push(message); }))
      .post('/api/forms/4/submit').send({ values: { email: 'reader@example.test', message: 'Hello' } });
    expect(delivered.body).toEqual({ ok: true });
    expect(messages[0]).toMatchObject({ to: 'owner@example.test', subject: 'Contact form: Contact', text: 'email: reader@example.test\nmessage: Hello' });
  });

  it('normalizes native checkbox submissions to the legacy 1/empty contract', async () => {
    const messages: string[] = [];
    const repository = {
      form: async () => ({ form: {
        id: 4, formKey: 'contact', title: 'Contact', description: null,
        formType: 'email', submitLabel: 'Send', successMessage: null,
        fields: [
          { id: 8, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 },
          { id: 9, fieldKey: 'consent', label: 'Consent', fieldType: 'checkbox', helpText: null, placeholder: null, options: [], isRequired: false, sortOrder: 1 },
        ],
      } }),
      formDeliveryConfig: async () => ({ recipientEmail: 'owner@example.test' }),
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository, undefined, undefined, async (message) => { messages.push(message.text); });
    const checked = await request(app).post('/api/forms/4/submit').send({ values: { email: 'reader@example.test', consent: 'on' } });
    const unchecked = await request(app).post('/api/forms/4/submit').send({ values: { email: 'reader@example.test' } });
    expect(checked.status).toBe(200);
    expect(unchecked.status).toBe(200);
    expect(messages).toEqual(['email: reader@example.test\nconsent: 1', 'email: reader@example.test\nconsent: ']);
  });

  it('serves the approved bounded blog and category read surfaces', async () => {
    const repository = {
      posts: async (limit: number, offset: number) => ({
        posts: [{ id: 7, title: 'Hello', content: 'Safe text', categories: [] }],
        pagination: { limit, offset, returned: 1 },
      }),
      post: async (id: number) => id === 7 ? { id, title: 'Hello', content: 'Safe text' } : null,
      categories: async () => ({ categories: [{ id: 3, name: 'Notes', slug: 'notes', publishedPostCount: 1 }] }),
      categoryPosts: async (slug: string, limit: number) => ({
        posts: [{ id: 7, title: 'Hello', content: 'Safe text', categories: [{ name: 'Notes', slug }] }],
        pagination: { limit, offset: 0, returned: 1 },
      }),
      category: async (slug: string) => ({ id: 3, name: 'Notes', slug, description: null, publishedPostCount: 1 }),
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const posts = await request(app).get('/api/posts?limit=10&offset=2');
    const post = await request(app).get('/api/posts/7');
    const categories = await request(app).get('/api/categories');
    const categoryPosts = await request(app).get('/api/categories/notes/posts?limit=5');
    const category = await request(app).get('/api/categories/notes');
    const invalid = await request(app).get('/api/posts?limit=0');

    expect(posts.status).toBe(200);
    expect(posts.body.pagination).toEqual({ limit: 10, offset: 2, returned: 1 });
    expect(post.status).toBe(200);
    expect(post.body.post.id).toBe(7);
    expect(categories.status).toBe(200);
    expect(categories.body.categories[0].slug).toBe('notes');
    expect(categoryPosts.status).toBe(200);
    expect(categoryPosts.body.pagination.limit).toBe(5);
    expect(category.status).toBe(200);
    expect(category.body.category.slug).toBe('notes');
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ error: 'invalid_pagination' });
    const invalidCategory = await request(app).get('/api/categories/notes/posts?limit=101');
    expect(invalidCategory.status).toBe(400);
    expect(invalidCategory.body).toEqual({ error: 'invalid_category_query' });
  });

  it('serves safe art-piece discovery and version metadata with bounded errors', async () => {
    const repository = {
      artPieces: async (limit: number, offset: number) => ({
        pieces: [{
          id: 123,
          title: 'Piece',
          description: 'Public description',
          engine: 'p5',
          status: 'active',
          thumbnailUrl: '/image/123',
          categories: [],
          versionCount: 1,
          currentVersion: { id: 8, versionNumber: 1, engine: 'p5' },
        }],
        pagination: { limit, offset, returned: 1 },
      }),
      artPiece: async (id: number) => id === 123 ? {
        id, title: 'Piece', description: 'Public description', status: 'active',
        categories: [], versionCount: 1, currentVersion: { id: 8, versionNumber: 1 },
      } : null,
      artPieceVersions: async (id: number) => id === 123 ? {
        versions: [{ id: 8, artPieceId: id, versionNumber: 1, engine: 'p5' }],
      } : null,
      artPieceRender: async (id: number) => id === 123 ? {
        id, title: 'Piece', versionNumber: 1, engine: 'p5',
        cameraOverlay: true,
        handControl: true,
        cameraPlacement: 'background',
        htmlCode: '<canvas></canvas>', cssCode: 'canvas { width: 100%; }',
        generatedCode: 'document.querySelector("canvas");',
        media: [{ id: 9, filename: 'texture.png', mimeType: 'image/png', url: '/media/9' }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const pieces = await request(app).get('/api/art-pieces?limit=10&offset=2');
    const piece = await request(app).get('/api/art-pieces/123');
    const versions = await request(app).get('/api/art-pieces/123/versions');
    const render = await request(app).get('/api/art-pieces/123/render');
    const invalid = await request(app).get('/api/art-pieces/0');
    const missing = await request(app).get('/api/art-pieces/999999');

    expect(pieces.status).toBe(200);
    expect(pieces.body.pagination).toEqual({ limit: 10, offset: 2, returned: 1 });
    expect(piece.status).toBe(200);
    expect(piece.body.piece.id).toBe(123);
    expect(piece.body.piece).not.toHaveProperty('generatedCode');
    expect(versions.status).toBe(200);
    expect(versions.body.versions[0].versionNumber).toBe(1);
    expect(render.status).toBe(200);
    expect(render.body.render).toMatchObject({ id: 123, versionNumber: 1, cameraOverlay: true, handControl: true, cameraPlacement: 'background', htmlCode: '<canvas></canvas>' });
    expect(render.body.render.media[0].url).toBe('/media/9');
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ error: 'invalid_art_piece_id' });
    expect(missing.status).toBe(404);
  });

  it('serves safe exhibit discovery, detail, and item reads', async () => {
    const repository = {
      exhibits: async (limit: number, offset: number) => ({
        exhibits: [{ id: 4, slug: 'selected', title: 'Selected exhibit', items: [] }],
        pagination: { limit, offset, returned: 1 },
      }),
      exhibit: async (slug: string) => slug === 'selected' ? {
        id: 4, slug, title: 'Selected exhibit', items: [{ id: 8, mediaKind: 'image', mediaFileId: 9 }],
      } : null,
      exhibitItems: async (slug: string) => slug === 'selected' ? {
        items: [{ id: 8, mediaKind: 'image', mediaFileId: 9 }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const list = await request(app).get('/api/exhibits?limit=10&offset=2');
    const detail = await request(app).get('/api/exhibits/selected');
    const items = await request(app).get('/api/exhibits/selected/items');
    const invalid = await request(app).get('/api/exhibits/not%20valid');
    const missing = await request(app).get('/api/exhibits/missing');

    expect(list.status).toBe(200);
    expect(list.body.pagination).toEqual({ limit: 10, offset: 2, returned: 1 });
    expect(detail.status).toBe(200);
    expect(detail.body.exhibit.items[0]).toMatchObject({ mediaKind: 'image', mediaFileId: 9 });
    expect(items.status).toBe(200);
    expect(items.body.items).toHaveLength(1);
    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('serves safe collection discovery and ordered item references', async () => {
    const repository = {
      collections: async (limit: number, offset: number) => ({
        collections: [{ id: 4, slug: 'selected-work', name: 'Selected Work', itemCount: 2 }],
        pagination: { limit, offset, returned: 1 },
      }),
      collection: async (slug: string) => slug === 'selected-work' ? {
        id: 4, slug, name: 'Selected Work', itemCount: 2,
        items: [{ itemType: 'art_piece', itemId: 123, sortOrder: 0 }],
      } : null,
      collectionItems: async (slug: string) => slug === 'selected-work' ? {
        items: [{ itemType: 'art_piece', itemId: 123, sortOrder: 0 }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const collections = await request(app).get('/api/collections?limit=10&offset=1');
    const collection = await request(app).get('/api/collections/selected-work');
    const items = await request(app).get('/api/collections/selected-work/items');
    const invalid = await request(app).get('/api/collections/Bad_Slug');
    const missing = await request(app).get('/api/collections/missing/items');

    expect(collections.status).toBe(200);
    expect(collections.body.pagination).toEqual({ limit: 10, offset: 1, returned: 1 });
    expect(collection.status).toBe(200);
    expect(collection.body.collection.slug).toBe('selected-work');
    expect(items.status).toBe(200);
    expect(items.body.items[0]).toEqual({ itemType: 'art_piece', itemId: 123, sortOrder: 0 });
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ error: 'invalid_collection_slug' });
    expect(missing.status).toBe(404);
  });

  it('serves complete piece and collection archives as bounded attachments', async () => {
    let requestedCameraExclusion = false;
    const repository = {
      pieceArtifact: async (id: number, versionId?: number, excludeCamera = false) => {
        requestedCameraExclusion = excludeCamera;
        return id === 123 ? {
        filename: `piece-${id}-v${versionId ?? 1}.zip`,
        archive: Buffer.from('PK\u0003\u0004piece'),
        } : null;
      },
      collectionArtifact: async (slug: string) => slug === 'selected-work' ? {
        filename: 'collection-selected-work.zip',
        archive: Buffer.from('PK\u0003\u0004collection'),
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const piece = await request(app).get('/pieces/123/download?version=4');
    const nonCameraPiece = await request(app).get('/pieces/123/download?dl_camera=none');
    const collection = await request(app).get('/collections/selected-work/download');
    const invalidPiece = await request(app).get('/pieces/0/download');
    const invalidVersion = await request(app).get('/pieces/123/download?version=0');
    const missing = await request(app).get('/collections/missing/download');

    expect(piece.status).toBe(200);
    expect(piece.headers['content-type']).toContain('application/zip');
    expect(piece.headers['content-disposition']).toContain('attachment');
    expect(piece.headers['cache-control']).toBe('no-store');
    expect(Number(piece.headers['content-length'])).toBeGreaterThan(0);
    expect(nonCameraPiece.status).toBe(200);
    expect(requestedCameraExclusion).toBe(true);
    expect(collection.status).toBe(200);
    expect(collection.headers['content-type']).toContain('application/zip');
    expect(invalidPiece.status).toBe(400);
    expect(invalidVersion.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('delivers approved media routes with type validation, validators, ranges, and collection metadata', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const video = new Uint8Array([0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 1, 2, 3, 4]);
    const repository = {
      mediaFile: async (id: number) => id === 3
        ? { metadata: { id: 3, mimeType: 'image/png', byteSize: png.length, filename: 'cover.png' }, data: png }
        : id === 4
          ? { metadata: { id: 4, mimeType: 'video/mp4', byteSize: video.length, filename: 'clip.mp4' }, data: video }
          : null,
      mediaAsset: async (id: number) => id === 8
        ? { metadata: { id: 8, mimeType: 'image/png', byteSize: png.length, filename: 'asset.png' }, data: png }
        : null,
      siteAsset: async (id: number) => id === 9
        ? { metadata: { id: 9, mimeType: 'image/svg+xml', byteSize: 6, filename: 'logo.svg' }, data: Buffer.from('<svg/>') }
        : null,
      mediaAssetByFilename: async (filename: string) => filename === 'asset.png'
        ? { metadata: { id: 8, mimeType: 'image/png', byteSize: png.length, filename }, data: png }
        : null,
      mediaAssetCollections: async (filename: string) => filename === 'asset.png'
        ? { media: { id: 8, filename, mimeType: 'image/png' }, collections: [{ id: 2, slug: 'selected' }] }
        : null,
      profilePhoto: async (filename: string) => filename === 'avatar.png'
        ? { metadata: { id: 12, mimeType: 'image/png', byteSize: png.length, filename }, data: png }
        : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const image = await request(app).get('/image/3');
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toContain('image/png');
    expect(image.headers.etag).toBeTruthy();
    expect(image.body).toEqual(Buffer.from(png));
    const cached = await request(app).get('/media/3').set('if-none-match', image.headers.etag);
    expect(cached.status).toBe(304);
    expect((await request(app).get('/image/4')).status).toBe(404);

    const ranged = await request(app).get('/media/4').set('range', 'bytes=2-5');
    expect(ranged.status).toBe(206);
    expect(ranged.headers['content-range']).toBe(`bytes 2-5/${video.length}`);
    expect(ranged.body).toEqual(Buffer.from(video.slice(2, 6)));

    const asset = await request(app).get('/api/media-assets/8');
    expect(asset.status).toBe(200);
    expect(asset.headers['content-type']).toContain('image/png');
    const siteAsset = await request(app).get('/api/site-assets/9');
    expect(siteAsset.status).toBe(200);
    expect(siteAsset.headers['content-type']).toContain('image/svg+xml');
    expect(siteAsset.body).toEqual(Buffer.from('<svg/>'));
    expect((await request(app).get('/api/site-assets/0')).status).toBe(400);
    expect((await request(app).get('/api/site-assets/404')).status).toBe(404);
    const byFilename = await request(app).get('/api/media/asset.png');
    expect(byFilename.status).toBe(200);
    const collections = await request(app).get('/api/media/asset.png/collections');
    expect(collections.status).toBe(200);
    expect(collections.body).toEqual({ media: { id: 8, filename: 'asset.png', mimeType: 'image/png' }, collections: [{ id: 2, slug: 'selected' }] });
    expect((await request(app).get('/api/media-assets/0')).status).toBe(400);
    expect((await request(app).get('/api/media/missing.png')).status).toBe(404);
    const profilePhoto = await request(app).get('/api/profile-photos/avatar.png');
    expect(profilePhoto.status).toBe(200);
    expect(profilePhoto.headers['content-type']).toContain('image/png');
    expect(profilePhoto.body).toEqual(Buffer.from(png));
    expect((await request(app).get('/api/profile-photos/missing.png')).status).toBe(404);
    expect((await request(app).get('/api/profile-photos/a/b.png')).status).toBe(404);

    const runtime = await request(app).get('/api/runtimes/p5/p5.min.js');
    expect(runtime.status).toBe(302);
    expect(runtime.headers.location).toBe('https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js');
    expect((await request(app).get('/api/runtimes/unknown.js')).status).toBe(404);
  });

  it('serves escaped Atom, JSON Feed, and mf2 output without internal fields', async () => {
    const repository = {
      site: async () => ({ site: { title: 'Example & Site', description: 'Published updates' } }),
      posts: async () => ({
        posts: [{
          id: 7,
          title: 'A <safe> post',
          content: 'Text & details',
          author: { name: 'Author', imageUrl: null },
          sourceUrl: null,
          featuredImageUrl: null,
          createdAt: '2026-08-29T12:00:00Z',
          categories: [{ name: 'Notes', slug: 'notes' }],
          commentCount: 0,
          reactionCount: 0,
        }],
        pagination: { limit: 50, offset: 0, returned: 1 },
      }),
      category: async (slug: string) => slug === 'notes'
        ? { name: 'Notes', description: 'Notes feed' }
        : null,
      categoryPosts: async (slug: string) => slug === 'notes' ? ({
        posts: [{
          id: 7,
          title: 'A <safe> post',
          content: 'Text & details',
          author: { name: 'Author' },
          sourceUrl: null,
          createdAt: '2026-08-29T12:00:00Z',
          categories: [{ name: 'Notes', slug: 'notes' }],
        }],
        pagination: { limit: 50, offset: 0, returned: 1 },
      }) : null,
      pageBySlug: async (slug: string) => slug === 'about' ? {
        id: 22,
        title: 'About',
        slug: 'about',
        description: 'About the site',
        createdAt: '2026-08-01T00:00:00Z',
        updatedAt: '2026-08-29T00:00:00Z',
        sections: [{ heading: 'Welcome', content: 'A page update.' }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const atom = await request(app).get('/api/feeds/atom');
    const json = await request(app).get('/api/feeds/json');
    const mf2 = await request(app).get('/api/feeds/mf2');
    const catalog = await request(app).get('/api/feeds');
    const atomAlias = await request(app).get('/feed.xml');
    const jsonAlias = await request(app).get('/jsonfeed');
    const exportJsonAlias = await request(app).get('/export.json');
    const exportPathAlias = await request(app).get('/export/json');
    const mf2Alias = await request(app).get('/feeds/mf2');
    const categoryAtom = await request(app).get('/blog/category/notes/feed.xml');
    const categoryJson = await request(app).get('/categories/notes/feeds/json');
    const categoryAtomAlias = await request(app).get('/categories/notes/atom');
    const categoryMissing = await request(app).get('/categories/missing/feed.xml');
    const categoryInvalid = await request(app).get('/categories/NOTES/feed.xml');
    const pageAtom = await request(app).get('/about/feed.xml');
    const pageJson = await request(app).get('/about/feed.json');
    const apiPageAtom = await request(app).get('/api/p/about/feeds/atom');
    const apiPageJson = await request(app).get('/api/p/about/feeds/json');
    const pageAlias = await request(app).get('/p/about/feed.xml');
    const pageMissing = await request(app).get('/missing/feed.xml');

    expect(atom.status).toBe(200);
    expect(atom.headers['content-type']).toContain('application/atom+xml');
    expect(atom.text).toContain('&lt;safe&gt;');
    expect(atom.text).toContain('Text &amp; details');
    expect(json.status).toBe(200);
    expect(json.headers['content-type']).toContain('application/feed+json');
    expect(json.body.items[0]).toMatchObject({ title: 'A <safe> post', content_text: 'Text & details' });
    expect(mf2.status).toBe(200);
    expect(mf2.body.items[0].type).toEqual(['h-entry']);
    expect(atomAlias.status).toBe(200);
    expect(atomAlias.headers['content-type']).toContain('application/atom+xml');
    expect(jsonAlias.status).toBe(200);
    expect(jsonAlias.headers['content-type']).toContain('application/feed+json');
    expect(exportJsonAlias.status).toBe(200);
    expect(exportJsonAlias.headers['content-type']).toContain('application/feed+json');
    expect(exportJsonAlias.body).toMatchObject({
      title: json.body.title,
      version: json.body.version,
      items: [{ title: json.body.items[0].title, content_text: json.body.items[0].content_text }],
    });
    expect(exportJsonAlias.body.feed_url).toContain('/api/feeds/json');
    expect(exportPathAlias.status).toBe(200);
    expect(exportPathAlias.headers['content-type']).toContain('application/feed+json');
    expect(exportPathAlias.body).toMatchObject({
      title: json.body.title,
      version: json.body.version,
      items: [{ title: json.body.items[0].title, content_text: json.body.items[0].content_text }],
    });
    expect(exportPathAlias.body.feed_url).toContain('/api/feeds/json');
    expect(mf2Alias.status).toBe(200);
    expect(mf2Alias.body.items[0].type).toEqual(['h-entry']);
    expect(categoryAtom.status).toBe(200);
    expect(categoryAtom.headers['content-type']).toContain('application/atom+xml');
    expect(categoryAtom.text).toContain('Notes');
    expect(categoryAtom.text).toContain('Text &amp; details');
    expect(categoryJson.status).toBe(200);
    expect(categoryJson.headers['content-type']).toContain('application/feed+json');
    expect(categoryJson.body.title).toContain('Notes');
    expect(categoryAtomAlias.status).toBe(200);
    expect(categoryAtomAlias.headers['content-type']).toContain('application/atom+xml');
    expect(categoryMissing.status).toBe(404);
    expect(categoryInvalid.status).toBe(404);
    expect(pageAtom.status).toBe(200);
    expect(pageAtom.headers['content-type']).toContain('application/atom+xml');
    expect(pageAtom.text).toContain('/about');
    expect(pageAtom.text).toContain('A page update.');
    expect(pageJson.status).toBe(200);
    expect(pageJson.headers['content-type']).toContain('application/feed+json');
    expect(pageJson.body.items[0].url).toContain('/about');
    expect(apiPageAtom.status).toBe(200);
    expect(apiPageAtom.headers['content-type']).toContain('application/atom+xml');
    expect(apiPageAtom.text).toContain('/about');
    expect(apiPageJson.status).toBe(200);
    expect(apiPageJson.headers['content-type']).toContain('application/feed+json');
    expect(apiPageJson.body.items[0].url).toContain('/about');
    expect(pageAlias.status).toBe(301);
    expect(pageAlias.headers.location).toBe('/about/feed.xml');
    expect(pageMissing.status).toBe(404);
    expect(catalog.body.feeds).toHaveLength(3);
    const serialized = `${atom.text}${JSON.stringify(json.body)}${JSON.stringify(mf2.body)}`;
    expect(serialized).not.toContain('social_post_drafts');
  });

  it('does not serve public read surfaces without database configuration', async () => {
    const response = await request(createApp()).get('/api/site');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ error: 'database_not_configured' });
  });

  it('serves bounded cross-content search results and rejects invalid filters', async () => {
    const repository = {
      search: async (query: string, type: string, sort: string) => ({
        query,
        type,
        sort,
        results: [{ id: 7, type: 'posts', title: 'Hello', url: '/blog/posts/7', snippet: '<mark>hello</mark>' }],
      }),
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const result = await request(app).get('/api/search?q=hello&type=posts&sort=relevance');
    const invalidType = await request(app).get('/api/search?q=hello&type=users');
    const invalidSort = await request(app).get('/api/search?q=hello&sort=oldest');
    const oversized = await request(app).get(`/api/search?q=${'x'.repeat(201)}`);

    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ query: 'hello', type: 'posts', sort: 'relevance' });
    expect(result.body.results[0].url).toBe('/blog/posts/7');
    expect(invalidType.status).toBe(400);
    expect(invalidType.body).toEqual({ error: 'invalid_search_query' });
    expect(invalidSort.status).toBe(400);
    expect(invalidSort.body).toEqual({ error: 'invalid_search_sort' });
    expect(oversized.status).toBe(400);
  });

  it('serves public comments in legacy order without exposing actor controls', async () => {
    const repository = {
      commentsFor: async (itemType: string, itemId: number) => [{
        id: 4, author_name: 'Reader', content: 'A comment', created_at: '2026-08-29 00:00:00', can_manage: false,
        itemType, itemId,
      }],
      commentsForSlug: async (itemType: string, slug: string) => itemType === 'collection' && slug === 'selected'
        ? [{ id: 5, author_name: 'Reader', content: 'Another comment', created_at: '2026-08-29 00:01:00', can_manage: false }]
        : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const postComments = await request(app).get('/api/posts/7/comments');
    const pieceComments = await request(app).get('/api/pieces/8/comments');
    const collectionComments = await request(app).get('/api/exhibit-collections/selected/comments');
    const platformCollectionComments = await request(app).get('/api/collections/selected/comments');
    const missingCollection = await request(app).get('/api/exhibit-collections/missing/comments');
    const invalid = await request(app).get('/api/posts/no/comments');

    expect(postComments.status).toBe(200);
    expect(postComments.body[0]).toMatchObject({ id: 4, author_name: 'Reader', content: 'A comment', can_manage: false });
    expect(pieceComments.status).toBe(200);
    expect(collectionComments.status).toBe(200);
    expect(platformCollectionComments.status).toBe(200);
    expect(platformCollectionComments.body[0]).toMatchObject({ id: 5, can_manage: false });
    expect(missingCollection.status).toBe(404);
    expect(invalid.status).toBe(404);
    expect(JSON.stringify(postComments.body)).not.toContain('author_user_id');
  });

  it('serves complete published post content through the explicit full-content endpoint', async () => {
    const repository = {
      postFull: async (id: number) => id === 7 ? { content: '<p>Complete <strong>content</strong>.</p>' } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const full = await request(app).get('/api/posts/7/full');
    const missing = await request(app).get('/api/posts/8/full');
    const invalid = await request(app).get('/api/posts/no/full');

    expect(full.status).toBe(200);
    expect(full.body).toEqual({ content: '<p>Complete <strong>content</strong>.</p>' });
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(404);
  });

  it('serves bounded public profile data without private identity fields', async () => {
    const repository = {
      userProfile: async (username: string) => username === 'reader' ? {
        user: { id: 9, name: 'Reader', username: 'reader', image: null, bio: 'About reader', website: null },
        posts: [{ id: 7, title: 'A post', createdAt: '2026-08-29' }],
        pieces: [{ id: 123, title: 'A piece', engine: 'p5', description: 'A piece' }],
        comments: [{ id: 4, content: 'A comment', createdAt: '2026-08-29', itemType: 'post', itemId: 7 }],
      } : null,
    } as unknown as PublicReadRepository;
    const app = createApp({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' }, undefined, repository);

    const profile = await request(app).get('/api/users/reader');
    const missing = await request(app).get('/api/users/missing');
    const invalid = await request(app).get('/api/users/bad%20name');

    expect(profile.status).toBe(200);
    expect(profile.body.user).toMatchObject({ name: 'Reader', username: 'reader' });
    expect(profile.body.posts).toHaveLength(1);
    expect(profile.body.pieces).toHaveLength(1);
    expect(JSON.stringify(profile.body)).not.toContain('email');
    expect(JSON.stringify(profile.body)).not.toContain('role');
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(404);
  });

  it('returns bounded errors for malformed and oversized JSON', async () => {
    const app = createApp({ port: 3001, jsonBodyLimit: '10b', database: 'not_configured' });
    const malformed = await request(app)
      .post('/echo')
      .set('content-type', 'application/json')
      .send('{');
    const oversized = await request(app)
      .post('/echo')
      .set('content-type', 'application/json')
      .send({ value: 'this is larger than ten bytes' });

    expect(malformed.status).toBe(400);
    expect(malformed.body).toEqual({ error: 'invalid_json' });
    expect(oversized.status).toBe(413);
    expect(oversized.body).toEqual({ error: 'payload_too_large' });
  });

  it('does not expose secrets in startup diagnostics', () => {
    const summary = startupSummary({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' });

    expect(summary).not.toContain('REWRITE_DATABASE_URL');
    expect(summary).not.toContain('mysql');
    expect(summary).toContain('configured');
  });

  it('rejects malformed configuration with a truthful, non-secret error', () => {
    expect(() => readConfig({ PORT: 'not-a-port' })).toThrow('Invalid local configuration');
  });

  it('recognizes the existing PHP-style DB_* configuration without exposing the password', () => {
    const config = readConfig({
      DB_HOST: 'localhost',
      DB_NAME: 'rewrite',
      DB_USER: 'rewrite',
      DB_PASS: 'secret',
    });

    expect(config.database).toBe('configured');
    expect(config.databaseConfig).toMatchObject({
      host: 'localhost',
      port: 3306,
      database: 'rewrite',
      user: 'rewrite',
    });
    expect(startupSummary(config)).not.toContain('secret');
    expect(config.databasePool).toMatchObject({ connectionLimit: 10, queueLimit: 0, workerCount: 1 });
  });

  it('configures a shared pool for concurrent workers and enforces the aggregate budget', () => {
    const config = readConfig({
      DB_HOST: 'shared.mysql.test', DB_NAME: 'augment', DB_USER: 'rewrite', DB_PASS: 'secret',
      DB_POOL_SIZE: '8', DB_POOL_QUEUE_LIMIT: '0', DB_WORKER_COUNT: '3', DB_CONNECTION_BUDGET: '24',
    });
    expect(config.databasePool).toEqual({ connectionLimit: 8, queueLimit: 0, connectTimeoutMs: 10_000, idleTimeoutMs: 60_000, workerCount: 3, connectionBudget: 24 });
    expect(databasePoolOptions(config.databaseConfig!, config.databasePool!)).toMatchObject({ waitForConnections: true, connectionLimit: 8, queueLimit: 0, connectTimeout: 10_000, maxIdle: 8, enableKeepAlive: true });
    expect(() => readConfig({ DB_HOST: 'shared.mysql.test', DB_NAME: 'augment', DB_USER: 'rewrite', DB_PASS: 'secret', DB_POOL_SIZE: '9', DB_WORKER_COUNT: '3', DB_CONNECTION_BUDGET: '24' })).toThrow('DB_POOL_SIZE multiplied by DB_WORKER_COUNT exceeds DB_CONNECTION_BUDGET');
  });

  it('preserves a configured local MySQL port', () => {
    const config = readConfig({ LOCAL_DB_HOST: '127.0.0.1', LOCAL_DB_PORT: '3307', LOCAL_DB_NAME: 'local', LOCAL_DB_USER: 'user', LOCAL_DB_PASS: 'secret' });
    expect(config.databaseConfig?.port).toBe(3307);
  });

  it('recognizes the explicit local MySQL configuration and prefers it safely', () => {
    const config = readConfig({
      LOCAL_DB_HOST: '127.0.0.1',
      LOCAL_DB_NAME: 'augment_humankind_local',
      LOCAL_DB_USER: 'rewrite_local',
      LOCAL_DB_PASS: 'local-secret',
      DB_HOST: 'production.example.test',
      DB_NAME: 'production',
      DB_USER: 'production-user',
      DB_PASS: 'production-secret',
    });

    expect(config.database).toBe('configured');
    expect(config.databaseConfig).toMatchObject({
      host: '127.0.0.1',
      port: 3306,
      database: 'augment_humankind_local',
      user: 'rewrite_local',
    });
    expect(startupSummary(config)).not.toContain('local-secret');
    expect(startupSummary(config)).not.toContain('production-secret');
  });

  it('rejects a partial local MySQL configuration instead of falling through', () => {
    expect(() => readConfig({
      LOCAL_DB_HOST: '127.0.0.1',
      LOCAL_DB_NAME: 'augment_humankind_local',
    })).toThrow('LOCAL_DB_HOST, LOCAL_DB_NAME, LOCAL_DB_USER, and LOCAL_DB_PASS must be provided together');
  });

  it('parses an explicitly supplied MySQL URL without exposing credentials', () => {
    const config = readConfig({
      REWRITE_DATABASE_URL: 'mysql://rewrite:p%40ss@db.example.test:3307/rewrite_db',
    });

    expect(config.database).toBe('configured');
    expect(config.databaseConfig).toEqual({
      dialect: 'mysql', host: 'db.example.test', port: 3307, database: 'rewrite_db', user: 'rewrite', password: 'p@ss',
    });
    expect(startupSummary(config)).not.toContain('p@ss');
  });

  it('rejects an invalid MySQL URL instead of claiming the database is usable', () => {
    expect(() => readConfig({ REWRITE_DATABASE_URL: 'https://example.test/database' }))
      .toThrow('Invalid local database URL');
  });
});
