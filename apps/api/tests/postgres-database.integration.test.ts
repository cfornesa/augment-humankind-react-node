import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readConfig } from '../src/config.js';
import { PublicReadRepository } from '../src/database.js';
import { createDatabasePool, type DatabaseClient, type DatabasePool } from '../src/database-pool.js';

const hasPostgres = Boolean(process.env.DATABASE_URL) && process.env.NODE_ENV !== 'production';

describe.runIf(hasPostgres)('generated IDs against the active PostgreSQL schema', () => {
  let pool: DatabasePool;
  let connection: DatabaseClient;
  let repository: PublicReadRepository;

  beforeAll(async () => {
    const config = readConfig();
    if (!config.databaseConfig || !config.databasePool) throw new Error('postgres_test_database_missing');
    pool = createDatabasePool(config.databaseConfig, config.databasePool);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    repository = new PublicReadRepository(connection);
  });

  afterAll(async () => {
    await connection.rollback();
    connection.release();
    await pool.end();
  });

  it('returns generated IDs for category, feed, form, and form-field create flows', async () => {
    const suffix = randomUUID();
    const categoryId = await repository.createCategory({
      name: `PostgreSQL category ${suffix}`,
      slug: `postgres-category-${suffix}`,
      description: 'Generated-ID integration check',
      scope: 'blog',
    });
    const feedSourceId = await repository.createFeedSource({
      name: `PostgreSQL feed ${suffix}`,
      authorName: null,
      username: null,
      bio: null,
      imageUrl: null,
      siteUrl: null,
      feedUrl: `https://example.com/${suffix}.xml`,
      cadence: 'daily',
      enabled: true,
      profilePhotoUrl: null,
    });
    const formId = await repository.createForm({
      formKey: `postgres-form-${suffix}`,
      title: 'PostgreSQL form',
      description: null,
      formType: 'email',
      status: 'active',
      recipientEmail: null,
      submitLabel: 'Submit',
      successMessage: null,
    });
    const formFieldId = await repository.createFormField(formId, {
      fieldKey: `field-${suffix}`,
      label: 'Email',
      fieldType: 'email',
      helpText: null,
      placeholder: null,
      options: [],
      isRequired: true,
      sortOrder: 0,
    });

    expect(categoryId).toBeGreaterThan(0);
    expect(feedSourceId).toBeGreaterThan(0);
    expect(formId).toBeGreaterThan(0);
    expect(formFieldId).toBeTypeOf('number');
    expect(formFieldId).toBeGreaterThan(0);
  });
});