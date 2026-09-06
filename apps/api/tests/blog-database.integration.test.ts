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

describe.skipIf(!hasLocalConfig)('blog lifecycle against the local MySQL schema', () => {
  let connection: mysql.PoolConnection;
  let pool: mysql.Pool;
  let repository: PublicReadRepository;
  let userId: string;

  beforeAll(async () => {
    pool = mysql.createPool({ ...localConfig, port: 3306 });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    // This guarded suite exercises the historical MySQL parity source directly;
    // the active runtime supplies the PostgreSQL compatibility adapter.
    repository = new PublicReadRepository(connection as unknown as QueryableDatabase);
    const [rows] = await connection.query('SELECT id FROM users WHERE status = \'active\' ORDER BY id LIMIT 1');
    userId = String((rows as Array<{ id: string }>)[0]?.id || '');
    if (!userId) throw new Error('local_test_user_missing');
  });

  afterAll(async () => {
    await connection.rollback();
    connection.release();
    await pool.end();
  });

  it('keeps drafts private, publishes due schedules, and soft-deletes posts', async () => {
    const draftId = await repository.createPost({
      title: 'Integration draft', content: 'Draft content', contentFormat: 'plain',
      status: 'draft', scheduledAt: null, featuredImageUrl: null,
    }, { id: userId, name: 'Integration', username: 'integration', role: 'member' });
    const scheduledId = await repository.createPost({
      title: 'Integration scheduled', content: 'Scheduled content', contentFormat: 'plain',
      status: 'scheduled', scheduledAt: new Date(Date.now() - 60_000), featuredImageUrl: null,
    }, { id: userId, name: 'Integration', username: 'integration', role: 'member' });

    expect((await repository.posts(100)).posts.some((post) => post.id === draftId)).toBe(false);
    expect((await repository.posts(100)).posts.some((post) => post.id === scheduledId)).toBe(false);
    expect(await repository.publishDuePosts(new Date())).toEqual([scheduledId]);
    expect((await repository.posts(100)).posts.some((post) => post.id === scheduledId)).toBe(true);
    expect(await repository.deletePost(draftId)).toBe(true);
    expect(await repository.post(draftId)).toBeNull();

    const [commentTargets] = await connection.query(
      "SELECT id FROM posts WHERE status = 'published' AND deleted_at IS NULL ORDER BY id LIMIT 1",
    );
    const postId = Number((commentTargets as Array<{ id: number }>)[0]?.id || 0);
    if (!postId) throw new Error('local_comment_target_missing');
    await connection.query('UPDATE posts SET comments_enabled = 1 WHERE id = ?', [postId]);
    const target = await repository.commentTarget('post', postId);
    if (!target) throw new Error('local_comment_target_unavailable');
    const comment = await repository.createComment(target, { id: userId, name: 'Integration', username: 'integration', role: 'member' }, 'Integration moderation comment');
    expect((await repository.recentComments(100)).comments.some((item) => item.id === comment.id)).toBe(true);
    expect(await repository.adminDeleteComment(comment.id)).toBe(true);
    expect((await repository.recentComments(100)).comments.some((item) => item.id === comment.id)).toBe(false);
    expect(await repository.adminDeleteComment(comment.id)).toBe(false);
  });
});
