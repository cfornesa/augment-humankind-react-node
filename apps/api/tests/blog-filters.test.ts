import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { PublicReadRepository, type QueryableDatabase } from '../src/database.js';

describe('blog combined filters and search API', () => {
  function createTestApp(database: QueryableDatabase) {
    const repository = new PublicReadRepository(database);
    return createApp(
      { port: 3001, jsonBodyLimit: '1mb', database: 'configured' },
      undefined,
      repository,
    );
  }

  it('serves default published posts without extra filters', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('FROM posts p')) {
          return [[{
            id: 1, author_name: 'Author', author_image_url: null, title: 'First Post',
            content: 'Hello world', content_text: 'Hello world', source_canonical_url: null,
            featured_image_url: null, comments_enabled: 1, created_at: '2026-01-01',
            comment_count: 0, reaction_count: 0,
          }], []];
        }
        if (sql.includes('FROM post_categories pc')) {
          return [[], []];
        }
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const app = createTestApp(db);
    const res = await request(app).get('/api/posts');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      posts: [expect.objectContaining({ id: 1, title: 'First Post' })],
      pagination: { limit: 25, offset: 0, returned: 1 },
    });
    expect(calls[0].sql).toContain("p.status = 'published'");
    expect(calls[0].sql).toContain('p.deleted_at IS NULL');
    expect(calls[0].sql).toContain('ORDER BY p.created_at DESC, p.id DESC');
    expect(calls[0].params).toEqual([25, 0]);
  });

  it('filters by category slug with category scope blog', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('FROM posts p')) {
          return [[{
            id: 2, author_name: 'Author', author_image_url: null, title: 'Categorized Post',
            content: 'Art post', content_text: 'Art post', source_canonical_url: null,
            featured_image_url: null, comments_enabled: 1, created_at: '2026-02-01',
            comment_count: 0, reaction_count: 0,
          }], []];
        }
        if (sql.includes('FROM post_categories pc')) {
          return [[{ post_id: 2, id: 10, name: 'Essays', slug: 'essays', description: null }], []];
        }
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const app = createTestApp(db);
    const res = await request(app).get('/api/posts?cat=essays');
    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(1);
    expect(res.body.posts[0].categories[0].slug).toBe('essays');

    const postQuery = calls.find((c) => c.sql.includes('FROM posts p'))!;
    expect(postQuery.sql).toContain('INNER JOIN post_categories pc');
    expect(postQuery.sql).toContain("c.category_scope = 'blog'");
    expect(postQuery.params).toEqual(['essays', 25, 0]);
  });

  it('filters by search term and sorts oldest first', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('FROM posts p')) {
          return [[{
            id: 3, author_name: 'Author', author_image_url: null, title: 'Quantum Computing',
            content: 'Entanglement explanation', content_text: 'Entanglement explanation',
            source_canonical_url: null, featured_image_url: null, comments_enabled: 1,
            created_at: '2025-01-01', comment_count: 0, reaction_count: 0,
          }], []];
        }
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const app = createTestApp(db);
    const res = await request(app).get('/api/posts?q=quantum&sort=oldest');
    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(1);

    const postQuery = calls.find((c) => c.sql.includes('FROM posts p'))!;
    expect(postQuery.sql).toContain('p.title LIKE ? OR p.content_text LIKE ? OR p.content LIKE ?');
    expect(postQuery.sql).toContain('ORDER BY p.created_at ASC, p.id ASC');
    expect(postQuery.params).toEqual(['%quantum%', '%quantum%', '%quantum%', 25, 0]);
  });

  it('combines category, search query, sort, and pagination', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (sql.includes('FROM posts p')) {
          return [[], []];
        }
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const app = createTestApp(db);
    const res = await request(app).get('/api/posts?q=ai&cat=research&sort=oldest&limit=10&offset=20');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      posts: [],
      pagination: { limit: 10, offset: 20, returned: 0 },
    });

    const postQuery = calls.find((c) => c.sql.includes('FROM posts p'))!;
    expect(postQuery.sql).toContain('INNER JOIN post_categories pc');
    expect(postQuery.sql).toContain('p.title LIKE ? OR p.content_text LIKE ? OR p.content LIKE ?');
    expect(postQuery.sql).toContain('ORDER BY p.created_at ASC, p.id ASC');
    expect(postQuery.params).toEqual(['research', '%ai%', '%ai%', '%ai%', 10, 20]);
  });

  it('falls back to newest sort when relevance is requested without a query', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const app = createTestApp(db);
    const res = await request(app).get('/api/posts?sort=relevance');
    expect(res.status).toBe(200);

    const postQuery = calls.find((c) => c.sql.includes('FROM posts p'))!;
    expect(postQuery.sql).toContain('ORDER BY p.created_at DESC, p.id DESC');
    expect(postQuery.sql).not.toContain('MATCH(');
  });

  it('rejects invalid filter inputs with 400 status codes', async () => {
    const db: QueryableDatabase = {
      async query() { return [[], []]; },
    } as unknown as QueryableDatabase;
    const app = createTestApp(db);

    // Overly long query (> 200 chars)
    const longQ = 'a'.repeat(201);
    const resLongQ = await request(app).get(`/api/posts?q=${longQ}`);
    expect(resLongQ.status).toBe(400);
    expect(resLongQ.body).toEqual({ error: 'invalid_filter_query' });

    // Invalid category slug
    const resBadCat = await request(app).get('/api/posts?cat=bad/category/slug');
    expect(resBadCat.status).toBe(400);
    expect(resBadCat.body).toEqual({ error: 'invalid_category' });

    // Invalid sort parameter
    const resBadSort = await request(app).get('/api/posts?sort=random');
    expect(resBadSort.status).toBe(400);
    expect(resBadSort.body).toEqual({ error: 'invalid_sort' });

    // Invalid pagination
    const resBadLimit = await request(app).get('/api/posts?limit=0');
    expect(resBadLimit.status).toBe(400);
    expect(resBadLimit.body).toEqual({ error: 'invalid_pagination' });

    const resBadOffset = await request(app).get('/api/posts?offset=-5');
    expect(resBadOffset.status).toBe(400);
    expect(resBadOffset.body).toEqual({ error: 'invalid_pagination' });
  });

  it('executes relevance matching with MATCH AGAINST and falls back cleanly on fulltext failure', async () => {
    let callCount = 0;
    const db: QueryableDatabase = {
      async query(sql: string) {
        callCount++;
        if (sql.includes('MATCH(p.content_text)')) {
          throw new Error('ER_TABLE_CANT_HANDLE_FT: Table does not support fulltext search');
        }
        if (sql.includes('FROM posts p')) {
          return [[{
            id: 4, author_name: 'Author', author_image_url: null, title: 'Generative AI',
            content: 'Exploring models', content_text: 'Exploring models',
            source_canonical_url: null, featured_image_url: null, comments_enabled: 1,
            created_at: '2026-03-01', comment_count: 0, reaction_count: 0,
          }], []];
        }
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const repo = new PublicReadRepository(db);
    const result = await repo.posts({ q: 'generative', sort: 'relevance' });
    expect(result.posts).toHaveLength(1);
    expect(result.posts[0].title).toBe('Generative AI');
    // First query with MATCH fails, second fallback query with LIKE succeeds
    expect(callCount).toBeGreaterThanOrEqual(2);
  });

  it('strictly isolates drafts, scheduled, and soft-deleted posts in the WHERE contract', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const db: QueryableDatabase = {
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        return [[], []];
      },
    } as unknown as QueryableDatabase;

    const repo = new PublicReadRepository(db);
    await repo.posts({ q: 'secret draft', cat: 'internal', sort: 'newest' });

    const postQuery = calls.find((c) => c.sql.includes('FROM posts p'))!;
    expect(postQuery.sql).toContain("p.status = 'published'");
    expect(postQuery.sql).toContain('p.deleted_at IS NULL');
    expect(postQuery.sql).not.toContain("'draft'");
    expect(postQuery.sql).not.toContain("'scheduled'");
  });

  it('handles database failures with 503 service_unavailable', async () => {
    const db: QueryableDatabase = {
      async query() { throw new Error('connection_refused'); },
    } as unknown as QueryableDatabase;
    const app = createTestApp(db);

    const res = await request(app).get('/api/posts');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: 'service_unavailable' });
  });
});
