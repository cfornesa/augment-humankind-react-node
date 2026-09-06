import mysql from 'mysql2/promise';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PublicReadRepository, type QueryableDatabase } from '../src/database.js';

const localConfig = {
  host: process.env.LOCAL_DB_HOST,
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
};
const hasLocalConfig = Object.values(localConfig).every((value) => value !== undefined);

describe.skipIf(!hasLocalConfig)('CMS parity writes against the disposable local MySQL schema', () => {
  let connection: mysql.PoolConnection;
  let pool: mysql.Pool;
  let repository: PublicReadRepository;

  beforeAll(async () => {
    pool = mysql.createPool({ ...localConfig, port: 3306 });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    // This guarded suite exercises the historical MySQL parity source directly;
    // the active runtime supplies the PostgreSQL compatibility adapter.
    repository = new PublicReadRepository(connection as unknown as QueryableDatabase);
  });

  afterAll(async () => {
    await connection.rollback();
    connection.release();
    await pool.end();
  });

  it('creates, edits, and deletes form metadata and fields without provider secrets', async () => {
    const formId = await repository.createForm({
      formKey: `integration_${Date.now()}`, title: 'Integration form', description: null,
      formType: 'email', status: 'inactive', recipientEmail: 'admin@example.test',
      submitLabel: 'Send', successMessage: null,
    });
    expect(formId).toBeGreaterThan(0);
    expect(await repository.updateForm(formId, {
      formKey: `integration_${Date.now()}`, title: 'Updated form', description: 'Description',
      formType: 'email', status: 'active', recipientEmail: 'owner@example.test',
      submitLabel: 'Submit', successMessage: 'Thanks',
    })).toBe(true);
    const fieldId = await repository.createFormField(formId, {
      fieldKey: 'message', label: 'Message', fieldType: 'textarea', helpText: null,
      placeholder: 'Write here', options: [], isRequired: true, sortOrder: 0,
    });
    expect(fieldId).toBeGreaterThan(0);
    expect((await repository.adminFormFields(formId))?.fields[0]).toMatchObject({ fieldKey: 'message', isRequired: true });
    expect(await repository.updateFormField(fieldId!, { fieldKey: 'note', label: 'Note', fieldType: 'text', helpText: null, placeholder: null, options: [], isRequired: false, sortOrder: 1 })).toBe(true);
    expect(await repository.deleteFormField(fieldId!)).toBe(true);
  });

  it('assigns only portfolio categories to an active artwork record', async () => {
    const pieces = await repository.adminArtPieces(1);
    const categories = await repository.adminCategories('portfolio');
    if (pieces.pieces.length === 0 || categories.categories.length === 0) return;
    const pieceId = pieces.pieces[0].id;
    const categoryId = categories.categories[0].id;
    expect(await repository.replaceArtPieceCategories(pieceId, [categoryId])).toBe('updated');
    expect(await repository.replaceArtPieceCategories(pieceId, [])).toBe('updated');
  });

  it('reads and updates bounded non-secret site identity settings transactionally', async () => {
    const before = await repository.adminSiteSettings();
    expect(before).not.toBeNull();
    const settings = before!.settings;
    const [beforeRows] = await connection.query('SELECT updated_at FROM site_settings WHERE id = 1');
    const beforeUpdatedAt = (beforeRows as Array<{ updated_at: Date | string | null }>)[0]?.updated_at;
    expect(await repository.updateSiteSettings({
      ...settings,
      siteTitle: `${settings.siteTitle} test`,
    })).toBe(true);
    expect((await repository.adminSiteSettings())?.settings.siteTitle).toBe(`${settings.siteTitle} test`);
    const [afterRows] = await connection.query('SELECT updated_at FROM site_settings WHERE id = 1');
    expect((afterRows as Array<{ updated_at: Date | string | null }>)[0]?.updated_at).not.toEqual(beforeUpdatedAt);
  });

  it('rejects a stale page edit before changing the disposable database', async () => {
    const pages = await repository.adminPages();
    const page = pages.pages[0];
    if (!page) return;
    const result = await repository.updatePage(page.id, {
      title: page.title,
      slug: page.slug,
      status: page.status === 'published' ? 'published' : 'draft',
      template: 'standard',
      navLabel: page.navLabel,
      showInNav: page.showInNav,
      metaTitle: page.meta.title,
      metaDescription: page.meta.description,
      ogTitle: page.meta.ogTitle,
      ogDescription: page.meta.ogDescription,
      ogImage: page.meta.ogImage,
      sortOrder: page.sortOrder,
      expectedUpdatedAt: '1900-01-01 00:00:00.000',
    });
    expect(result).toBe('conflict');
  });

  it('maps page creation to the authenticated author in the protected read', async () => {
    const [rows] = await connection.query("SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1");
    const authorUserId = String((rows as Array<{ id: string }>)[0]?.id || '');
    if (!authorUserId) return;
    const id = await repository.createPage({
      authorUserId,
      title: 'Integration ownership page', slug: `integration-ownership-${Date.now()}`,
      status: 'draft', template: 'standard', navLabel: null, showInNav: false,
      metaTitle: null, metaDescription: null, ogTitle: null, ogDescription: null,
      ogImage: null, sortOrder: 999,
    });
    const page = (await repository.adminPages()).pages.find((item) => item.id === id);
    expect(page?.authorUserId).toBe(authorUserId);
  });
});
