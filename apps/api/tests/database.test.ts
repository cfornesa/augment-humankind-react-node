import { describe, expect, it } from 'vitest';
import { PublicReadRepository, type QueryableDatabase } from '../src/database.js';

describe('verification-token consumption', () => {
  it('atomically claims a token before reading and deleting it', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('UPDATE verification_tokens')) return [{ affectedRows: 1 }, []];
      if (sql.startsWith('SELECT identifier')) return [[{ identifier: 'member@example.com|member' }], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).consumeVerificationToken('hash', 'member')).resolves.toBe('member@example.com');
    expect(calls[1].sql).toContain('SET token = ? WHERE token = ?');
    expect(calls[2].params).toEqual(['consumed:hash']);
    expect(calls[3].params).toEqual(['member@example.com|member', 'consumed:hash']);
  });

  it('rejects a token that another worker already claimed', async () => {
    let updateCalls = 0;
    const database: QueryableDatabase = { async query(sql: string) {
      if (sql.startsWith('UPDATE verification_tokens')) { updateCalls += 1; return [{ affectedRows: 0 }, []]; }
      return [[], []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).consumeVerificationToken('hash', 'member')).resolves.toBeNull();
    expect(updateCalls).toBe(1);
  });
});

describe('shared rate-limit repository operation', () => {
  it('uses an atomic upsert and returns the database-backed window state', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT window_started_at')) return [[{ window_started_at: new Date(Date.now() - 1000), request_count: 6 }], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).consumeRateLimit('magic-link-member', '127.0.0.1', 5, 300_000)).resolves.toMatchObject({ allowed: false });
    expect(calls[0].sql).toContain('ON DUPLICATE KEY UPDATE');
    expect(calls[0].sql).toContain('TIMESTAMPADD');
    expect(calls[1].params).toEqual(['magic-link-member', '127.0.0.1']);
  });
});

describe('admin artwork media references', () => {
  it('returns current-version media IDs for an edit form round-trip', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('SELECT ap.id')) return [[{
          id: 1, title: 'Piece', description: null, prompt: null, engine: 'p5', status: 'active',
          thumbnail_url: null, thumbnail_alt_text: null, comments_enabled: 0, sort_order: 0,
          current_version_id: 10, created_at: null, updated_at: null,
        }], []];
        if (sql.includes('FROM art_piece_categories')) return [[], []];
        if (sql.includes('FROM art_piece_versions')) return [[{
          id: 10, art_piece_id: 1, version_number: 1, prompt: 'Piece', structured_spec: null,
          html_code: '', css_code: '', generated_code: '', engine: 'p5', generation_mode: null,
          generation_vendor: null, generation_model: null, validation_status: 'unvalidated', created_at: null,
        }], []];
        if (sql.includes('FROM art_piece_version_media_refs')) return [[
          { art_piece_version_id: 10, media_file_id: 21, sort_order: 0, id: 1 },
          { art_piece_version_id: 10, media_file_id: 22, sort_order: 1, id: 2 },
        ], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).adminArtPieces(1)).resolves.toMatchObject({
      pieces: [{ id: 1, mediaIds: [21, 22] }],
    });
  });
});

describe('scheduled publishing repository operation', () => {
  it('returns only rows transitioned by this run and leaves concurrent transitions alone', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    let updateNumber = 0;
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('SELECT id')) return [[{ id: 11 }, { id: 12 }], []];
        updateNumber += 1;
        return [{ affectedRows: updateNumber === 1 ? 1 : 0 }, []];
      },
    } as unknown as QueryableDatabase;

    const published = await new PublicReadRepository(database).publishDuePosts(new Date('2026-08-29T12:00:00.000Z'));

    expect(published).toEqual([11]);
    expect(calls).toHaveLength(3);
    expect(calls[0].sql).toContain("status = 'scheduled'");
    expect(calls[1].sql).toContain("status = 'scheduled'");
    expect(calls[2].sql).toContain("status = 'scheduled'");
  });

  it('propagates database failures so the job cannot report false success', async () => {
    const database: QueryableDatabase = {
      async query() {
        throw new Error('database unavailable');
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).publishDuePosts()).rejects.toThrow('database unavailable');
  });

  it('records a sanitized cron audit event using the legacy audit schema', async () => {
    let statement = '';
    let params: unknown[] | undefined;
    const database: QueryableDatabase = {
      async query(sql: string, values?: unknown[]) {
        statement = sql;
        params = values;
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;

    await new PublicReadRepository(database).recordAuditEvent({
      scope: 'cron_publish_posts', outcome: 'error', httpStatus: 500,
      metadata: { job: 'publish_posts', posts_published: 0 },
    });

    expect(statement).toContain('INSERT INTO audit_log_events');
    expect(params).toEqual([
      'operation', 'cron_publish_posts', null, null, 'error', 500,
      '{"job":"publish_posts","posts_published":0}',
    ]);
  });
});

describe('feature flag repository operations', () => {
  it('defaults every registered feature to enabled when settings are absent', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        expect(sql).toContain('FROM site_settings');
        return [[], []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);

    await expect(repository.isFeatureEnabled('pieces')).resolves.toBe(true);
    await expect(repository.isFeatureEnabled('ai_pieces_code')).resolves.toBe(true);
    await expect(repository.isFeatureEnabled('unknown')).resolves.toBe(true);
  });

  it('disables dependent features when their parent is disabled', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        expect(sql).toContain('FROM site_settings');
        return [[{ settings_json: JSON.stringify({ features_json: { pieces: false, ai_pieces_code: true } }) }], []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);

    await expect(repository.isFeatureEnabled('pieces')).resolves.toBe(false);
    await expect(repository.isFeatureEnabled('ai_pieces_code')).resolves.toBe(false);
  });

  it('matches legacy fail-open handling for string and malformed stored values', async () => {
    const database: QueryableDatabase = {
      async query() {
        return [[{ settings_json: JSON.stringify({ features_json: { blog: 'false', pieces: '1', ai: 'banana' } }) }], []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);

    await expect(repository.isFeatureEnabled('blog')).resolves.toBe(false);
    await expect(repository.isFeatureEnabled('pieces')).resolves.toBe(true);
    await expect(repository.isFeatureEnabled('ai')).resolves.toBe(true);
    await expect(repository.isFeatureEnabled('ai_theme')).resolves.toBe(true);
  });
});

describe('AI preference ownership', () => {
  it('rejects profile IDs owned by another user before updating preferences', async () => {
    const calls: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        calls.push(sql);
        if (sql.includes('FROM user_ai_vendor_settings')) return [[{ id: 10 }], []];
        throw new Error('the users update must not run');
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).updateAiVendorPreferences('owner-1', {
      artPieceProfileId: 10,
      textImproveProfileId: 99,
      altTextProfileId: null,
      themeDefaultProfileId: null,
    })).resolves.toBe(false);
    expect(calls).toHaveLength(1);
  });
});

describe('starter template repository operations', () => {
  it('returns bounded template source and metadata', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        expect(sql).toContain('FROM art_piece_starter_templates');
        return [[{ id: 4, template_key: 'p5-default', engine: 'p5', generation_mode: 'p5', label: 'P5 default', description: null, html_code: '<main></main>', css_code: 'main{}', js_code: 'setup()', is_default: 1, is_active: 1, created_at: '2026-08-30', updated_at: '2026-08-30' }], []];
      },
    } as unknown as QueryableDatabase;
    const result = await new PublicReadRepository(database).adminStarterTemplates(100);
    expect(result.templates[0]).toMatchObject({ id: 4, templateKey: 'p5-default', isDefault: true, isActive: true });
    expect(result.pagination).toEqual({ limit: 100, returned: 1 });
  });

  it('updates a template and clears another default in the same generation mode', async () => {
    const calls: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        calls.push(sql);
        if (sql.trimStart().startsWith('SELECT id, generation_mode')) return [[{ id: 4, generation_mode: 'p5' }], []];
        if (sql.trimStart().startsWith('UPDATE art_piece_starter_templates')) return [{ affectedRows: 1 }, []];
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).updateStarterTemplate(4, {
      label: 'Updated', description: null, htmlCode: '<main></main>', cssCode: '', jsCode: 'setup()', isDefault: true, isActive: true,
    })).resolves.toBe('updated');
    expect(calls).toHaveLength(3);
    expect(calls[2]).toContain('SET is_default = 0');
  });
});

describe('exhibit media-item persistence', () => {
  it('validates active media references and replaces the ordered item set', async () => {
    const calls: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        calls.push(sql);
        if (sql.includes('SELECT id FROM exhibits WHERE slug')) return [[], []];
        if (sql.includes('SELECT id FROM exhibits')) return [[{ id: 8 }], []];
        if (sql.includes('SELECT id FROM media_files')) return [[{ id: 21 }], []];
        return [{ affectedRows: 1, insertId: 8 }, []];
      },
    } as unknown as QueryableDatabase;
    const result = await new PublicReadRepository(database).updateExhibit(8, {
      title: 'Exhibit', artistName: null, slug: 'exhibit', year: null, medium: null,
      dimensions: null, description: null, placardNotes: null, thumbnailType: null,
      thumbnailValue: null, commentsEnabled: false, status: 'draft', sortOrder: 0,
      mediaItems: [{ mediaKind: 'image', mediaFileId: 21, posterMediaFileId: null, iframeHtml: null, altText: 'Image', title: null, caption: null, contentHtml: null, contentWrapperClass: null }],
    });
    expect(result).toBe('updated');
    expect(calls.some((sql) => sql.includes('DELETE FROM exhibit_media_items'))).toBe(true);
    expect(calls.some((sql) => sql.includes('INSERT INTO exhibit_media_items'))).toBe(true);
  });
});

describe('page and navigation repository synchronization', () => {
  const page = {
    title: 'About us', slug: 'about-us', status: 'published' as const,
    template: 'standard' as const, navLabel: 'About', showInNav: true,
    metaTitle: null, metaDescription: null, ogTitle: null,
    ogDescription: null, ogImage: null, sortOrder: 2,
  };

  it('creates a visible page navigation item when requested', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        return sql.includes('INSERT INTO pages') ? [{ insertId: 12 }, []] : [{}, []];
      },
    } as unknown as QueryableDatabase;

    await new PublicReadRepository(database).createPage(page);
    expect(calls[1].sql).toContain('INSERT INTO navigation_items');
    expect(calls[1].params).toEqual([12, 'About', '/about-us', 2]);
  });

  it('hides an existing page navigation item when a page is removed from navigation', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('SELECT id, slug, system_key')) return [[{ id: 12, slug: 'about', system_key: null }], []];
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;

    await new PublicReadRepository(database).updatePage(12, { ...page, showInNav: false });
    expect(calls.some(({ sql, params }) => sql.includes('UPDATE navigation_items') && params?.[0] === 12)).toBe(true);
  });

  it('writes page ownership while keeping the public projection separate', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO pages')) return [{ insertId: 13 }, []];
        return [{}, []];
      },
    } as unknown as QueryableDatabase;

    await new PublicReadRepository(database).createPage({ ...page, authorUserId: 'user-7' });
    expect(calls[0].sql).toContain('author_user_id');
    expect(calls[0].params?.at(-1)).toBe('user-7');
  });

  it('rejects a stale page edit without synchronizing navigation', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('SELECT id, slug, system_key')) return [[{ id: 12, slug: 'about', system_key: null, updated_at: '2026-08-29 12:00:00.000' }], []];
        if (sql.startsWith('UPDATE pages')) return [{ affectedRows: 0 }, []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;

    const result = await new PublicReadRepository(database).updatePage(12, { ...page, expectedUpdatedAt: '2026-08-29 11:59:00.000' });
    expect(result).toBe('conflict');
    expect(calls).toHaveLength(2);
    expect(calls[1].sql).toContain('AND updated_at = ?');
    expect(calls[1].params?.at(-1)).toBe('2026-08-29 11:59:00.000');
  });

  it('keeps a plain-text compatibility projection alongside stored HTML', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM pages')) return [[{ id: 7, system_key: null, title: 'About', slug: 'about', status: 'published', show_in_nav: 1, show_description_section: 0, meta_title: null, meta_description: null, og_title: null, og_description: null, og_image: null, sort_order: 0, author_user_id: null, created_at: null, updated_at: null }], []];
        if (sql.includes('FROM page_sections')) return [[{ id: 8, page_id: 7, section_kind: 'content', form_id: null, heading: 'Intro', content: '<p>Hello <strong>world</strong>.</p><script>alert(1)</script>', wrapper_class: null, sort_order: 0, is_required: 0 }], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;

    const result = await new PublicReadRepository(database).pages();

    expect(result.pages[0]?.sections[0]).toMatchObject({
      content: 'Hello world.',
      contentHtml: '<p>Hello <strong>world</strong>.</p><script>alert(1)</script>',
    });
  });
});

describe('form-field repository operations', () => {
  const field = {
    fieldKey: 'message', label: 'Message', fieldType: 'textarea' as const,
    helpText: 'Optional note', placeholder: 'Write here', options: [],
    isRequired: false, sortOrder: 1,
  };

  it('keeps form fields scoped to an existing form and preserves bounded metadata', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.startsWith('SELECT id FROM forms')) return [[{ id: 4 }], []];
        if (sql.includes('DELETE FROM form_fields')) return [{ affectedRows: 1 }, []];
        if (sql.includes('FROM form_fields')) return [[{ id: 8, field_key: 'email', label: 'Email', field_type: 'email', help_text: null, placeholder: null, options_json: '[]', is_required: 1, sort_order: 0 }], []];
        return [{ insertId: 12, affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    expect(await repository.adminFormFields(4)).toEqual({ fields: [{ id: 8, formId: 4, fieldKey: 'email', label: 'Email', fieldType: 'email', helpText: null, placeholder: null, options: [], isRequired: true, sortOrder: 0 }] });
    expect(await repository.createFormField(4, field)).toBe(12);
    expect(await repository.updateFormField(8, field)).toBe(true);
    expect(await repository.deleteFormField(8)).toBe(true);
    expect(calls.some(({ sql, params }) => sql.includes('INSERT INTO form_fields') && params?.includes('message'))).toBe(true);
    expect(calls.some(({ sql }) => sql.includes('UPDATE form_fields'))).toBe(true);
    expect(calls.some(({ sql }) => sql.includes('DELETE FROM form_fields'))).toBe(true);
  });

  it('returns null for a missing parent form without attempting an insert', async () => {
    const statements: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        statements.push(sql);
        return [[], []];
      },
    } as unknown as QueryableDatabase;
    expect(await new PublicReadRepository(database).createFormField(404, field)).toBeNull();
    expect(statements).toHaveLength(1);
  });

  const legacyOptionsJson = JSON.stringify([
    { value: 'collaboration', label: 'Collaboration' },
    { value: 'hiring', label: 'Hiring' },
    { value: 'project_help', label: 'Project help' },
    { value: 'strategy_help', label: 'Strategy help' },
    { value: 'other', label: 'Other' },
  ]);
  const legacyOptions = [
    { value: 'collaboration', label: 'Collaboration' },
    { value: 'hiring', label: 'Hiring' },
    { value: 'project_help', label: 'Project help' },
    { value: 'strategy_help', label: 'Strategy help' },
    { value: 'other', label: 'Other' },
  ];

  it('normalizes legacy object and string select options in public and admin reads', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM form_fields')) return [[{ id: 4, field_key: 'inquiry_type', label: 'Inquiry type', field_type: 'select', help_text: null, placeholder: null, options_json: legacyOptionsJson, is_required: 1, sort_order: 0 }], []];
        if (sql.includes('FROM forms')) return [[{ id: 1, form_key: 'contact', title: 'Contact Form', description: null, form_type: 'email', submit_label: 'Send', success_message: null }], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    const form = await repository.form(1);
    expect(form?.form.fields[0]?.options).toEqual(legacyOptions);
    const fields = await repository.adminFormFields(1);
    expect(fields?.fields[0]?.options).toEqual(legacyOptions);
  });

  it('normalizes already-parsed jsonb option arrays delivered by PostgreSQL', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM form_fields')) return [[{ id: 4, field_key: 'inquiry_type', label: 'Inquiry type', field_type: 'select', help_text: null, placeholder: null, options_json: legacyOptions, is_required: 1, sort_order: 0 }], []];
        if (sql.includes('FROM forms')) return [[{ id: 1, form_key: 'contact', title: 'Contact Form', description: null, form_type: 'email', submit_label: 'Send', success_message: null }], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;
    const form = await new PublicReadRepository(database).form(1);
    expect(form?.form.fields[0]?.options).toEqual(legacyOptions);
  });

  it('deterministically rejects malformed, blank, duplicate, and over-limit option entries', async () => {
    const mixed = [
      { value: 'collaboration', label: 'Collaboration' },
      'hiring',
      { value: '', label: 'Blank value' },
      { value: 'blank-label', label: '' },
      { value: 'duplicate', label: 'First' },
      { value: 'duplicate', label: 'Second' },
      42,
      { value: 'other', label: 'Other' },
      ...Array.from({ length: 105 }, (_, index) => `opt-${index + 1}`),
    ];
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM form_fields')) return [[{ id: 4, field_key: 'inquiry_type', label: 'Inquiry type', field_type: 'select', help_text: null, placeholder: null, options_json: JSON.stringify(mixed), is_required: 1, sort_order: 0 }], []];
        if (sql.includes('FROM forms')) return [[{ id: 1, form_key: 'contact', title: 'Contact Form', description: null, form_type: 'email', submit_label: 'Send', success_message: null }], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;
    const form = await new PublicReadRepository(database).form(1);
    const options = form?.form.fields[0]?.options ?? [];
    expect(options.slice(0, 4)).toEqual([legacyOptions[0], { value: 'hiring', label: 'hiring' }, { value: 'duplicate', label: 'First' }, { value: 'other', label: 'Other' }]);
    expect(options).toHaveLength(100);
    expect(options[99]).toEqual({ value: 'opt-96', label: 'opt-96' });
  });

  it('round-trips normalized object options through admin writes', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.startsWith('SELECT id FROM forms')) return [[{ id: 4 }], []];
        return [{ insertId: 12, affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    await repository.createFormField(4, { ...field, fieldType: 'select', options: legacyOptions });
    const insert = calls.find(({ sql }) => sql.includes('INSERT INTO form_fields'));
    expect(insert?.params?.[6]).toBe(legacyOptionsJson);
  });

  it('does not fabricate version prompt provenance from the piece title', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('MAX(version_number)')) return [[{ max_version: 0 }], []];
        return [{ insertId: 21, affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    await new PublicReadRepository(database).createArtPiece({
      title: 'Untitled piece', prompt: null, engine: 'p5', status: 'draft', thumbnailUrl: null,
      description: null, sortOrder: 0, commentsEnabled: false,
      code: { htmlCode: '<main></main>', cssCode: '', generatedCode: 'setup()' },
    }, { id: 'creator', name: 'Creator', username: 'creator', role: 'admin' });
    const insert = calls.find(({ sql }) => sql.includes('INSERT INTO art_piece_versions'));
    expect(insert?.params?.[2]).toBeNull();
  });
});

describe('artwork version media references', () => {
  const version = {
    prompt: 'Reference image', engine: 'p5',
    code: { htmlCode: '<canvas></canvas>', cssCode: '', generatedCode: '' },
    notes: null, mediaRefs: [{ mediaFileId: 21, intentText: 'Use as a texture', sortOrder: 0 }],
  };

  it('replaces structured references only with active ready media', async () => {
    const statements: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        statements.push(sql);
        if (sql.includes('UPDATE art_piece_versions')) return [{ affectedRows: 1 }, []];
        if (sql.includes('SELECT id FROM media_files')) return [[{ id: 21 }], []];
        return [{ affectedRows: 1, insertId: 0 }, []];
      },
    } as unknown as QueryableDatabase;
    const updated = await new PublicReadRepository(database).updateArtPieceVersion(5, 8, version);
    expect(updated).toBe(true);
    expect(statements.some((sql) => sql.includes('DELETE FROM art_piece_version_media_refs'))).toBe(true);
    expect(statements.some((sql) => sql.includes('INSERT INTO art_piece_version_media_refs'))).toBe(true);
  });

  it('rejects unavailable media before replacing existing references', async () => {
    const statements: string[] = [];
    const database: QueryableDatabase = {
      async query(sql: string) {
        statements.push(sql);
        if (sql.includes('UPDATE art_piece_versions')) return [{ affectedRows: 1 }, []];
        if (sql.includes('SELECT id FROM media_files')) return [[], []];
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).updateArtPieceVersion(5, 8, version)).rejects.toThrow('invalid_media_reference');
    expect(statements.some((sql) => sql.includes('DELETE FROM art_piece_version_media_refs'))).toBe(false);
  });
});

describe('profile photo repository reads', () => {
  it('returns binary profile-photo metadata by filename without exposing unrelated columns', async () => {
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        expect(sql).toContain('FROM profile_photo_assets');
        expect(sql).toContain('file_data');
        expect(params).toEqual(['avatar.png']);
        return [[{
          id: 17,
          filename: 'avatar.png',
          mime_type: 'image/png',
          byte_size: 3,
          file_data: Buffer.from([1, 2, 3]),
          uploaded_at: '2026-08-29 12:00:00.000',
          user_id: 'private-user',
        }], []];
      },
    } as unknown as QueryableDatabase;

    const photo = await new PublicReadRepository(database).profilePhoto('avatar.png');

    expect(photo?.metadata).toEqual({
      id: 17,
      filename: 'avatar.png',
      mimeType: 'image/png',
      byteSize: 3,
      uploadedAt: '2026-08-29 12:00:00.000',
    });
    expect(Array.from(photo?.data || [])).toEqual([1, 2, 3]);
  });
});

describe('profile photo repository lifecycle', () => {
  it('stores ownership and removes prior assets after replacing the user pointer', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('SELECT id, image FROM users')) return [[{ id: 'user-1', image: '/api/profile-photos/old.png' }], []];
        if (sql.startsWith('UPDATE users')) return [{ affectedRows: 1 }, []];
        return [{ affectedRows: 1, insertId: 22 }, []];
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).saveUserProfilePhoto('user-1', {
      filename: 'new.png', mimeType: 'image/png', data: Buffer.from([1, 2, 3]),
    })).resolves.toBe('/api/profile-photos/new.png');

    expect(calls[1].sql).toContain('INSERT INTO profile_photo_assets (user_id, filename');
    expect(calls[1].params).toEqual(['user-1', 'new.png', 'image/png', Buffer.from([1, 2, 3])]);
    expect(calls[3].sql).toContain('DELETE FROM profile_photo_assets WHERE user_id = ? AND filename <> ?');
    expect(calls[3].params).toEqual(['user-1', 'new.png']);
  });

  it('deletes all owned assets when removing the active photo', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT image')) return [[{ image: '/api/profile-photos/old.png' }], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).removeUserProfilePhoto('user-1')).resolves.toBe(true);
    expect(calls[2].sql).toContain('DELETE FROM profile_photo_assets WHERE user_id = ?');
    expect(calls[2].params).toEqual(['user-1']);
  });
});

describe('native media ownership', () => {
  it('records the authenticated owner while preserving nullable ownership for imports', async () => {
    let params: unknown[] | undefined;
    const database: QueryableDatabase = { async query(_sql: string, values?: unknown[]) {
      params = values;
      return [{ insertId: 44 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).createMediaFile(Buffer.from([1, 2]), 'image/png', 'cover.png', 'user-1')).resolves.toBe(44);
    expect(params?.[0]).toBe('user-1');
  });

  it('falls back to the shared legacy schema when ownership is not yet migrated', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, values?: unknown[]) {
      calls.push({ sql, params: values });
      if (calls.length === 1) throw Object.assign(new Error('Unknown column owner_user_id'), { code: 'ER_BAD_FIELD_ERROR' });
      return [{ insertId: 45 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).createMediaFile(Buffer.from([1, 2]), 'image/png', 'cover.png', 'user-1')).resolves.toBe(45);
    expect(calls[1].sql).not.toContain('owner_user_id');
    expect(calls[1].params).toEqual([Buffer.from([1, 2]), 'image/png', 2, 'cover.png', 'cover']);
  });
});

describe('site asset repository reads', () => {
  it('returns only stored binary site-asset data for delivery', async () => {
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        expect(sql).toContain('FROM site_assets');
        expect(sql).toContain('COALESCE(file_data, data)');
        expect(params).toEqual([9]);
        return [[{
          id: 9,
          asset_key: 'brand-logo',
          filename: 'logo.png',
          mime_type: 'image/png',
          byte_size: 3,
          binary_data: Buffer.from([1, 2, 3]),
          data: Buffer.from([4, 5, 6]),
        }], []];
      },
    } as unknown as QueryableDatabase;

    const asset = await new PublicReadRepository(database).siteAsset(9);

    expect(asset?.metadata).toEqual({
      id: 9,
      filename: 'logo.png',
      mimeType: 'image/png',
      byteSize: 3,
    });
    expect(Buffer.from(asset?.data || [])).toEqual(Buffer.from([1, 2, 3]));
  });

  it('does not deliver an asset without stored binary data', async () => {
    const database: QueryableDatabase = {
      async query() { return [[{ id: 9, filename: 'missing.bin', mime_type: 'application/octet-stream', binary_data: null }], []]; },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).siteAsset(9)).resolves.toBeNull();
  });
});

describe('scoped category administration', () => {
  it('creates a normalized unique category without crossing scopes', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('SELECT id FROM categories')) return [[], []];
        return [{ insertId: 41 }, []];
      },
    } as unknown as QueryableDatabase;

    const id = await new PublicReadRepository(database).createCategory({ scope: 'blog', name: '  Café News  ', slug: null, description: ' Notes ' });

    expect(id).toBe(41);
    expect(calls[0].params).toEqual(['blog', 'cafe-news']);
    expect(calls[1].sql).toContain('category_scope');
    expect(calls[1].params).toEqual(['Café News', 'cafe-news', 'blog', 'Notes', 'blog']);
  });

  it('updates, soft-deletes, and reorders only within the requested scope', async () => {
    const statements: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        statements.push({ sql, params });
        if (sql.includes('SELECT id FROM categories') && sql.includes('deleted_at IS NULL')) return [params?.length === 3 ? [] : [{ id: 9 }], []];
        if (sql.startsWith('UPDATE categories SET name')) return [{ affectedRows: 1 }, []];
        if (sql.includes('SET deleted_at')) return [{ affectedRows: 1 }, []];
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);

    expect(await repository.updateCategory(9, { scope: 'portfolio', name: 'Sketches', slug: 'sketches', description: null })).toBe('updated');
    expect(await repository.deleteCategory(9, 'portfolio')).toBe('deleted');
    expect(await repository.reorderCategories('portfolio', [9, 10])).toBe(true);

    expect(statements.some(({ sql, params }) => sql.includes('UPDATE categories SET name') && params?.includes('portfolio'))).toBe(true);
    expect(statements.some(({ sql, params }) => sql.includes('SET deleted_at') && params?.includes('portfolio'))).toBe(true);
    expect(statements.filter(({ sql }) => sql.includes('SET sort_order')).length).toBe(2);
  });
});

describe('recycle-bin administration', () => {
  it('lists soft-deleted legacy domains with safe labels', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM posts')) return [[{ id: 12, deleted_at: '2026-08-29 12:00:00', label: 'Old post' }], []];
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).adminTrash()).resolves.toEqual({
      items: [{ type: 'post', id: 12, label: 'Old post', deletedAt: '2026-08-29 12:00:00' }],
    });
  });

  it('restores only a soft-deleted record in its legacy scope', async () => {
    let sql = '';
    let params: unknown[] | undefined;
    const database: QueryableDatabase = {
      async query(statement: string, values?: unknown[]) {
        sql = statement; params = values;
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).restoreTrash('category', 8)).resolves.toBe(true);
    expect(sql).toContain('UPDATE categories SET deleted_at = NULL');
    expect(params).toEqual([8, 'blog']);
  });
});

describe('feed import moderation', () => {
  it('returns bounded pending imports from the legacy moderation table', async () => {
    const database: QueryableDatabase = {
      async query(sql: string) {
        if (sql.includes('FROM feed_import_items')) return [[{ seen_id: 4, source_id: 2, source_name: 'Example', title: 'Imported title', content_text: 'Imported body', source_url: 'https://example.test/post', author_name: 'Author', published_at: '2026-08-29 12:00:00' }], []];
        throw new Error(`unexpected query: ${sql}`);
      },
    } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).pendingFeedImports(25)).resolves.toEqual({ imports: [{ seenId: 4, sourceId: 2, sourceName: 'Example', title: 'Imported title', content: '', contentText: 'Imported body', guid: '', sourceUrl: 'https://example.test/post', authorName: 'Author', publishedAt: '2026-08-29 12:00:00' }] });
  });

  it('rejects only an item still pending import', async () => {
    let statement = ''; let values: unknown[] | undefined;
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) { statement = sql; values = params; return [{ affectedRows: 1 }, []]; } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).rejectFeedImport(4)).resolves.toBe(true);
    expect(statement).toContain("status = 'rejected'"); expect(statement).toContain("status = 'pending'"); expect(values).toEqual([4]);
  });

  it('approves a pending item as a draft while preserving source provenance', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('FROM feed_import_items')) return [[{ source_id: 2, guid: 'https://example.test/item', guid_hash: 'abcdef123456789', title: 'Imported', content: '<p>Body</p>', content_text: 'Body', source_url: 'https://example.test/item', author_name: 'Author', source_name: 'Example', source_author_name: null, source_image_url: null }], []];
        if (sql.startsWith('INSERT INTO posts')) return [{ insertId: 88 }, []];
        return [{ affectedRows: 1 }, []];
      },
    } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).approveFeedImport(4)).resolves.toBe(88);
    expect(calls[1].sql).toContain('source_feed_id');
    expect(calls[1].params).toContain('feed-source-2');
    expect(calls[2].sql).toContain("status = 'approved'");
    expect(calls[3].sql).toContain('UPDATE feed_items_seen');
  });
});

describe('exhibit administration', () => {
  const exhibit = {
    title: 'New Exhibit', artistName: 'Artist', slug: 'new-exhibit', year: '2026',
    medium: 'Mixed media', dimensions: '10 × 10', description: 'Description',
    placardNotes: 'Notes', thumbnailType: null, thumbnailValue: null,
    commentsEnabled: false, status: 'draft' as const, sortOrder: 3, collectionIds: [6, 9],
  };

  it('creates an exhibit with a unique normalized slug', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM exhibits')) return [[], []];
      return [{ insertId: 41 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).createExhibit(exhibit)).resolves.toBe(41);
    expect(calls[0].params).toEqual(['new-exhibit']);
    expect(calls[1].sql).toContain('INSERT INTO exhibits');
    expect(calls[1].params).toContain('new-exhibit');
    expect(calls.some(({ sql, params }) => sql.includes('INSERT INTO collection_exhibits') && params?.[2] === 6)).toBe(true);
  });

  it('updates an existing exhibit without claiming its own slug', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM exhibits WHERE id')) return [[{ id: 9 }], []];
      if (sql.startsWith('SELECT id FROM exhibits WHERE slug')) return [[], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).updateExhibit(9, exhibit)).resolves.toBe('updated');
    expect(calls[1].params).toEqual(['new-exhibit', 9]);
    expect(calls[2].sql).toContain('UPDATE exhibits SET title');
  });

  it('reorders exhibits through the legacy sort-order field', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params }); return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).reorderExhibits([9, 4])).resolves.toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[0].params).toEqual([0, 9]);
    expect(calls[1].params).toEqual([1, 4]);
  });
});

describe('native exhibit collection administration', () => {
  const collection = {
    name: 'Curated set', slug: 'curated-set', description: 'Selected exhibits',
    thumbnailType: null, thumbnailValue: null, commentsEnabled: false,
    status: 'draft' as const, sortOrder: 2, exhibitIds: [7, 3],
  };

  it('creates a collection and synchronizes only valid active exhibits in order', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM collections')) return [[], []];
      if (sql.startsWith('INSERT INTO collections')) return [{ insertId: 22 }, []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).createExhibitCollection(collection)).resolves.toBe(22);
    expect(calls.filter(({ sql }) => sql.includes('INSERT INTO collection_exhibits'))).toHaveLength(2);
    expect(calls[3].params).toEqual([22, 0, 7]);
    expect(calls[4].params).toEqual([22, 1, 3]);
  });

  it('updates a collection and replaces its exhibit assignment', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM collections WHERE id')) return [[{ id: 4 }], []];
      if (sql.startsWith('SELECT id FROM collections WHERE slug')) return [[], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).updateExhibitCollection(4, collection)).resolves.toBe('updated');
    expect(calls.some(({ sql }) => sql.startsWith('UPDATE collections SET name'))).toBe(true);
    expect(calls.some(({ sql, params }) => sql.includes('DELETE FROM collection_exhibits') && params?.[0] === 4)).toBe(true);
  });

  it('soft-deletes and reorders native collections', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params }); return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    await expect(repository.deleteExhibitCollection(4)).resolves.toBe(true);
    await expect(repository.reorderExhibitCollections([4, 8])).resolves.toBe(true);
    expect(calls[0].sql).toContain('SET deleted_at = NOW()');
    expect(calls[1].params).toEqual([0, 4]);
    expect(calls[2].params).toEqual([1, 8]);
  });
});

describe('platform collection administration', () => {
  const collection = {
    name: 'Interactive set', slug: 'interactive-set', description: 'Description',
    artistStatement: 'Statement', biography: 'Biography', rows: 2, cols: 3,
    iframeCode: null, thumbnailUrl: null, commentsEnabled: false,
    status: 'draft' as const, sortOrder: 1,
    items: [{ itemType: 'art_piece' as const, itemId: 5, sortOrder: 0 }, { itemType: 'media_asset' as const, itemId: 8, sortOrder: 1 }],
  };

  it('creates and synchronizes heterogeneous platform collection items', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM platform_collections')) return [[], []];
      if (sql.startsWith('INSERT INTO platform_collections')) return [{ insertId: 31 }, []];
      if (sql.includes('FROM art_pieces')) return [[{ id: 5 }], []];
      if (sql.includes('FROM media_assets')) return [[{ id: 8 }], []];
      if (sql.includes('FROM platform_collection_items')) return [[], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).createPlatformCollection(collection)).resolves.toBe(31);
    expect(calls.filter(({ sql }) => sql.includes('INSERT INTO platform_collection_items'))).toHaveLength(2);
    expect(calls.at(-2)?.params).toEqual([31, 'art_piece', 5, 0]);
    expect(calls.at(-1)?.params).toEqual([31, 'media_asset', 8, 1]);
  });

  it('rejects missing collection references before replacing existing items', async () => {
    const statements: string[] = [];
    const database: QueryableDatabase = { async query(sql: string) {
      statements.push(sql);
      if (sql.startsWith('SELECT id FROM platform_collections')) return [[], []];
      if (sql.startsWith('INSERT INTO platform_collections')) return [{ insertId: 32 }, []];
      if (sql.includes('FROM art_pieces')) return [[], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;

    await expect(new PublicReadRepository(database).createPlatformCollection(collection)).rejects.toThrow('invalid_platform_collection_item');
    expect(statements.some((sql) => sql.startsWith('DELETE FROM platform_collection_items'))).toBe(false);
  });

  it('updates, soft-deletes, and reorders platform collections', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const database: QueryableDatabase = { async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM platform_collections WHERE id')) return [[{ id: 3 }], []];
      if (sql.startsWith('SELECT id FROM platform_collections WHERE slug')) return [[], []];
      if (sql.includes('FROM art_pieces')) return [[{ id: 5 }], []];
      if (sql.includes('FROM media_assets')) return [[{ id: 8 }], []];
      return [{ affectedRows: 1 }, []];
    } } as unknown as QueryableDatabase;
    const repository = new PublicReadRepository(database);
    await expect(repository.updatePlatformCollection(3, collection)).resolves.toBe('updated');
    await expect(repository.deletePlatformCollection(3)).resolves.toBe(true);
    await expect(repository.reorderPlatformCollections([3, 4])).resolves.toBe(true);
    expect(calls.some(({ sql }) => sql.startsWith('UPDATE platform_collections SET slug'))).toBe(true);
    expect(calls.some(({ sql }) => sql.includes('SET deleted_at = NOW()'))).toBe(true);
    expect(calls.at(-2)?.params).toEqual([0, 3]);
    expect(calls.at(-1)?.params).toEqual([1, 4]);
  });
});

describe('native collection public reads', () => {
  it('resolves native collection comments against collections, not platform_collections', async () => {
    const database: QueryableDatabase = { async query(sql: string) {
      expect(sql).toContain('FROM collections');
      return [[{ id: 12, comments_enabled: 1 }], []];
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).nativeCollectionCommentTarget('selected')).resolves.toEqual({ itemType: 'collection', itemId: 12, postId: null });
  });

  it('preserves empty native collections in public discovery', async () => {
    const database: QueryableDatabase = { async query(sql: string) {
      if (sql.includes('FROM collections c')) return [[{ id: 2, slug: 'empty', name: 'Empty', description: null, thumbnail_type: null, thumbnail_value: null, sort_order: 0, comments_enabled: 0, exhibit_count: 0 }], []];
      throw new Error(`unexpected query: ${sql}`);
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).exhibitCollections()).resolves.toMatchObject({ collections: [{ slug: 'empty', exhibitCount: 0 }] });
  });

  it('projects the first active child thumbnail without expanding the collection list', async () => {
    const database: QueryableDatabase = { async query(sql: string) {
      if (sql.includes('FROM collections c')) {
        expect(sql).toContain('first_active_exhibit_thumbnail_value');
        return [[{ id: 3, slug: 'before-ai', name: 'Before AI', description: null, thumbnail_type: null, thumbnail_value: null, sort_order: 0, comments_enabled: 0, exhibit_count: 1, first_active_exhibit_thumbnail_type: 'upload', first_active_exhibit_thumbnail_value: '/media/144' }], []];
      }
      throw new Error(`unexpected query: ${sql}`);
    } } as unknown as QueryableDatabase;
    await expect(new PublicReadRepository(database).exhibitCollections()).resolves.toMatchObject({ collections: [{ slug: 'before-ai', firstActiveExhibitThumbnailValue: '/media/144' }] });
  });
});
