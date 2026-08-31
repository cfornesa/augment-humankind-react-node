import { describe, expect, it } from 'vitest';
import { buildProviderRequestPlan } from '../src/provider-plans.js';
import { syndicationPayloadFromPost } from '../src/syndication.js';
import { InstagramPublishError, publishInstagram } from '../src/instagram-adapter.js';
import { BloggerPublishError, publishBlogger } from '../src/blogger-adapter.js';
import { FacebookPublishError, publishFacebook } from '../src/facebook-adapter.js';
import { SubstackPublishError, publishSubstack } from '../src/substack-adapter.js';
import { BlueskyPublishError, publishBluesky } from '../src/bluesky-adapter.js';
import { WordPressPublishError, publishWordPressCom, publishWordPressSelf } from '../src/wordpress-adapter.js';
import { LinkedInPublishError, publishLinkedIn } from '../src/linkedin-adapter.js';

const payload = syndicationPayloadFromPost({ title: 'Hello', content: '<p>Body</p>', content_format: 'html' }, 'https://example.test/posts/1', 'Example');

describe('provider request plans', () => {
  it('builds server-only WordPress request shape without credentials', () => {
    const plan = buildProviderRequestPlan('wordpress_self', { siteUrl: 'https://blog.example.test/' }, payload);
    expect(plan.requests[0].url).toBe('https://blog.example.test/wp-json/wp/v2/posts');
    expect(plan.requests[0].headers.Authorization).toContain('<server-decrypted-credential>');
    expect(JSON.stringify(plan)).not.toContain('password');
  });

  it('builds the two-step Bluesky session and record plan', () => {
    const plan = buildProviderRequestPlan('bluesky', { handle: 'author.example' }, payload);
    expect(plan.requests).toHaveLength(2);
    expect(plan.requests[1].body?.record).toBeTruthy();
    expect(JSON.stringify(plan)).toContain('<server-decrypted-credential>');
  });

  it('provides a request plan for every legacy provider', () => {
    const metadataByPlatform: Record<string, Record<string, unknown>> = { wordpress_com: { blogId: 1 }, blogger: { blogId: 2 }, substack: { publicationHost: 'publication.substack.com' }, linkedin: {}, facebook: { pageId: 'page-1' }, instagram: { instagramUserId: 'ig-1' } };
    for (const [platform, metadata] of Object.entries(metadataByPlatform)) {
      const plan = buildProviderRequestPlan(platform, metadata, payload);
      expect(plan.platform).toBe(platform);
      expect(plan.requests.length).toBeGreaterThan(0);
      expect(JSON.stringify(plan)).not.toContain('real-secret');
    }
  });

  it('publishes Instagram through the mocked two-step container lifecycle', async () => {
    const calls: Array<{ url: string; body: Record<string, string> }> = [];
    const result = await publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'secret-token', { igUserId: 'ig-1', igUsername: 'example' }, {
      fetchImpl: async (url, init) => { calls.push({ url, body: JSON.parse(init.body) as Record<string, string> }); return { ok: true, status: 200, json: async () => calls.length === 1 ? { id: 'container-1' } : { id: 'media-1' } }; },
    });
    expect(result).toMatchObject({ externalId: 'media-1', externalUrl: 'https://www.instagram.com/example/' });
    expect(result.attempts).toBe(2);
    expect(calls).toHaveLength(2);
    expect(calls[0].body).toMatchObject({ image_url: 'https://cdn.example.test/image.jpg' });
    expect(calls[1].body).toEqual({ creation_id: 'container-1' });
  });

  it('rejects missing media, retries transient provider errors, and bounds captions', async () => {
    await expect(publishInstagram(payload, 'token', { igUserId: 'ig-1' })).rejects.toMatchObject({ code: 'missing_media' });
    let attempts = 0;
    const result = await publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg', socialPostDrafts: { instagram: 'x'.repeat(3000) } }, 'token', { igUserId: 'ig-1' }, { maxRetries: 1, fetchImpl: async (_url, init) => { attempts += 1; const body = JSON.parse(init.body) as Record<string, string>; if (attempts === 1) return { ok: false, status: 503, json: async () => ({ error: 'temporary' }) }; if (body.caption) expect(body.caption.length).toBeLessThanOrEqual(2200); return { ok: true, status: 200, json: async () => ({ id: attempts === 2 ? 'container-1' : 'media-1' }) }; } });
    expect(result.externalId).toBe('media-1');
    expect(attempts).toBe(3);
    await expect(publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { igUserId: 'ig-1' }, { fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ error: 'bad request' }) }) })).rejects.toMatchObject({ code: 'provider_error', status: 400 });
    await expect(publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { igUserId: 'ig-1' }, { fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: 'expired' }) }) })).rejects.toMatchObject({ code: 'auth_error', status: 401 });
    await expect(publishInstagram({ ...payload, canonicalUrl: 'javascript:alert(1)', featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { igUserId: 'ig-1' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { igUserId: 'ig 1' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishInstagram({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { igUserId: 'ig-1' }, { timeoutMs: 1, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); }) })).rejects.toMatchObject({ code: 'timeout' });
    expect(InstagramPublishError).toBeDefined();
  });

  it('publishes Blogger HTML with the featured image and records provider failures safely', async () => {
    let call: { url: string; body: Record<string, unknown> } | null = null;
    const result = await publishBlogger({ ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' }, 'token', { blogId: 'blog-7' }, { fetchImpl: async (url, init) => { call = { url, body: JSON.parse(init.body) as Record<string, unknown> }; return { ok: true, status: 200, json: async () => ({ id: 'post-7', url: 'https://blog.example.test/2026/post-7' }) }; } });
    expect(result).toMatchObject({ externalId: 'post-7', externalUrl: 'https://blog.example.test/2026/post-7' });
    const observed = call as unknown as { url: string; body: Record<string, unknown> };
    expect(observed.url).toContain('/blogs/blog-7/posts/');
    expect(String(observed.body.content)).toContain('<img src="https://cdn.example.test/image.jpg"');
    await expect(publishBlogger(payload, 'token', { blogId: 'blog-7' }, { fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ error: 'expired' }) }) })).rejects.toMatchObject({ code: 'auth_error' });
    await expect(publishBlogger(payload, 'token', {}, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }) })).rejects.toBeInstanceOf(BloggerPublishError);
    await expect(publishBlogger(payload, 'token', { blogId: 'blog-7' }, { fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'rate_limit', status: 429 });
    await expect(publishBlogger(payload, 'token', { blogId: 'blog-7' }, { fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'provider_error', status: 400 });
    await expect(publishBlogger(payload, 'token', { blogId: 'blog-7' }, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: 'post-7', url: 'javascript:alert(1)' }) }) })).rejects.toMatchObject({ code: 'provider_error' });
    await expect(publishBlogger(payload, 'token', { blogId: 'blog-7' }, { timeoutMs: 1, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); }) })).rejects.toMatchObject({ code: 'timeout' });
  });

  it('publishes a Facebook Page post with a canonical link and truthful errors', async () => {
    let body: Record<string, string> | null = null;
    const result = await publishFacebook({ ...payload, categorySlugs: ['react-node', 'art'] }, 'token', { pageId: 'page-7', username: 'example-page' }, { fetchImpl: async (_url, init) => { body = JSON.parse(init.body) as Record<string, string>; return { ok: true, status: 200, json: async () => ({ id: 'page-7_post-9' }) }; } });
    expect(result).toEqual({ externalId: 'page-7_post-9', externalUrl: 'https://www.facebook.com/example-page/posts/post-9', attempts: 1 });
    expect((body as unknown as Record<string, string>).link).toBe(payload.canonicalUrl);
    expect((body as unknown as Record<string, string>).message).toContain('#reactnode #art');
    await expect(publishFacebook(payload, 'token', { pageId: 'page-7' }, { fetchImpl: async () => ({ ok: false, status: 403, json: async () => ({ error: 'denied' }) }) })).rejects.toMatchObject({ code: 'auth_error' });
    await expect(publishFacebook(payload, null, { pageId: 'page-7' })).rejects.toBeInstanceOf(FacebookPublishError);
    await expect(publishFacebook({ ...payload, canonicalUrl: 'javascript:alert(1)' }, 'token', { pageId: 'page-7' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishFacebook(payload, 'token', { pageId: 'page 7' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    let attempts = 0;
    const retried = await publishFacebook(payload, 'token', { pageId: 'page-7' }, { maxRetries: 1, fetchImpl: async () => { attempts += 1; return attempts === 1 ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ id: 'page-7_post-10' }) }; } });
    expect(retried.attempts).toBe(2);
    await expect(publishFacebook(payload, 'token', { pageId: 'page-7' }, { fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'provider_error', status: 500 });
    await expect(publishFacebook(payload, 'token', { pageId: 'page-7' }, { timeoutMs: 1, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); }) })).rejects.toMatchObject({ code: 'timeout' });
  });

  it('publishes Substack through profile, draft, prepublish, and publish steps', async () => {
    const calls: string[] = [];
    let draftBody: Record<string, unknown> | null = null;
    const result = await publishSubstack(payload, 'connect.sid=session', { publicationId: 'pub-7', publicationHost: 'publication.substack.com' }, { fetchImpl: async (url, init) => { calls.push(`${init.method} ${url}`); if (url.includes('/user/profile')) return { ok: true, status: 200, json: async () => ({ id: 42 }) }; if (url.endsWith('/drafts')) { draftBody = JSON.parse(init.body || '{}') as Record<string, unknown>; return { ok: true, status: 200, json: async () => ({ id: 7 }) }; } if (url.includes('/prepublish')) return { ok: true, status: 200, json: async () => ({}) }; return { ok: true, status: 200, json: async () => ({ id: 'post-7', url: 'https://publication.substack.com/p/post-7' }) }; } });
    expect(result.externalId).toBe('post-7');
    expect(draftBody).toMatchObject({ draft_podcast_url: null, draft_podcast_duration: null, draft_section_id: null, section_chosen: false });
    expect(calls.map((item) => item.split(' ')[0])).toEqual(['GET', 'POST', 'GET', 'POST']);
    expect(result.attempts).toBe(4);
    await expect(publishSubstack(payload, 'connect.sid=session', { publicationHost: 'publication.substack.com' }, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }) })).rejects.toBeInstanceOf(SubstackPublishError);
    await expect(publishSubstack(payload, 'connect.sid=session', { publicationId: 'pub-7', publicationHost: 'publication.substack.com' }, { fetchImpl: async (url) => ({ ok: true, status: 200, json: async () => url.includes('/user/profile') ? { id: 42 } : url.endsWith('/drafts') ? { id: 7 } : url.includes('/publish') ? { id: 8, url: 'javascript:alert(1)' } : {} }) })).rejects.toMatchObject({ code: 'provider_error' });
  });

  it('classifies Substack auth, rate-limit, retry, and timeout outcomes', async () => {
    const options = { publicationId: 'pub-7', publicationHost: 'publication.substack.com' };
    await expect(publishSubstack(payload, 'connect.sid=session', options, { fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'auth_error' });
    await expect(publishSubstack(payload, 'connect.sid=session', options, { fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'rate_limit' });
    let attempts = 0;
    await expect(publishSubstack(payload, 'connect.sid=session', options, { maxRetries: 1, fetchImpl: async (url) => { attempts += 1; if (attempts === 1) return { ok: false, status: 503, json: async () => ({}) }; return { ok: true, status: 200, json: async () => url.includes('/user/profile') ? { id: 42 } : url.endsWith('/drafts') ? { id: 7 } : url.includes('/publish') ? { id: 8, url: 'https://publication.substack.com/p/post-8' } : {} }; } })).resolves.toMatchObject({ externalId: '8' });
    await expect(publishSubstack(payload, 'connect.sid=session', options, { timeoutMs: 1, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); }) })).rejects.toMatchObject({ code: 'timeout' });
  });

  it('creates a Bluesky session and posts a canonical external record', async () => {
    const urls: string[] = [];
    const featuredPayload = { ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' };
    const result = await publishBluesky(featuredPayload, 'app-password', { handle: 'author.example' }, { fetchImpl: async (url, init) => { urls.push(url); const body = JSON.parse(init.body) as Record<string, unknown>; if (url.includes('createSession')) { expect(body.identifier).toBe('author.example'); return { ok: true, status: 200, json: async () => ({ accessJwt: 'jwt', did: 'did:plc:1' }) }; } expect((body.record as Record<string, unknown>).text).toContain(payload.canonicalUrl); expect(((body.record as Record<string, unknown>).embed as Record<string, unknown>).external).toMatchObject({ thumb: { ref: 'blob-ref' } }); return { ok: true, status: 200, json: async () => ({ uri: 'at://did:plc:1/app.bsky.feed.post/abc' }) }; }, mediaFetchImpl: async (url, init) => { urls.push(url); if (init.method === 'GET') return { ok: true, status: 200, headers: { get: () => 'image/jpeg' }, arrayBuffer: async () => new Uint8Array([1, 2]).buffer, json: async () => ({}) }; return { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0), json: async () => ({ blob: { ref: 'blob-ref' } }) }; } });
    expect(result.externalUrl).toBe('https://bsky.app/profile/author.example/post/abc');
    expect(urls).toHaveLength(4);
    expect(result.attempts).toBe(2);
    expect(urls).toEqual(['https://bsky.social/xrpc/com.atproto.server.createSession', 'https://cdn.example.test/image.jpg', 'https://bsky.social/xrpc/com.atproto.repo.uploadBlob', 'https://bsky.social/xrpc/com.atproto.repo.createRecord']);
    await expect(publishBluesky(payload, null, { handle: 'author.example' })).rejects.toBeInstanceOf(BlueskyPublishError);
    await expect(publishBluesky({ ...payload, canonicalUrl: 'javascript:alert(1)' }, 'app-password', { handle: 'author.example' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishBluesky(payload, 'app-password', { handle: 'invalid handle' })).rejects.toMatchObject({ code: 'invalid_configuration' });
  });

  it('publishes both WordPress variants with distinct endpoints and auth', async () => {
    const calls: Array<{ url: string; auth: string }> = [];
    const fetchImpl = async (url: string, init: { headers: Record<string, string>; body?: string; method: 'GET' | 'POST'; signal: AbortSignal }) => { calls.push({ url, auth: init.headers.Authorization }); return { ok: true, status: 200, json: async () => init.method === 'GET' ? { sites: [{ ID: 7 }] } : ({ id: calls.length, link: `https://example.test/posts/${calls.length}` }) }; };
    await publishWordPressCom(payload, 'oauth-token', { blogId: 7 }, { fetchImpl });
    await publishWordPressSelf(payload, 'app-password', { siteUrl: 'https://wp.example.test/' }, { fetchImpl });
    expect(calls[0]).toMatchObject({ url: 'https://public-api.wordpress.com/rest/v1.1/sites/7/posts/new', auth: 'Bearer oauth-token' });
    expect(calls[1]).toMatchObject({ url: 'https://wp.example.test/wp-json/wp/v2/posts', auth: 'Basic app-password' });
    await expect(publishWordPressCom(payload, 'oauth-token', { blogId: 7 }, { fetchImpl, maxRetries: 1 })).resolves.toMatchObject({ attempts: 1 });
    let retryCalls = 0;
    await expect(publishWordPressCom(payload, 'oauth-token', { blogId: 7 }, { maxRetries: 1, fetchImpl: async () => { retryCalls += 1; return retryCalls === 1 ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ ID: 8, URL: 'https://example.test/posts/8' }) }; } })).resolves.toMatchObject({ attempts: 2 });
    await expect(publishWordPressCom(payload, 'token', {}, { fetchImpl: async (_url, init) => ({ ok: true, status: 200, json: async () => init.method === 'GET' ? { sites: [] } : ({}) }) })).rejects.toBeInstanceOf(WordPressPublishError);
    await expect(publishWordPressSelf(payload, 'token', { siteUrl: 'javascript:alert(1)' }, { fetchImpl })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishWordPressCom(payload, 'token', { blogId: 7 }, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: 8, link: 'javascript:alert(1)' }) }) })).rejects.toMatchObject({ code: 'provider_error' });
  });

  it('uploads self-hosted featured media before publishing the post', async () => {
    const calls: string[] = [];
    const featuredPayload = syndicationPayloadFromPost({ title: 'Hello', content: '<p>Body</p>', content_format: 'html', featured_image_url: 'https://site.example.test/uploads/hero.png' }, 'https://example.test/posts/1', 'Example');
    const result = await publishWordPressSelf(featuredPayload, 'basic-credential', { siteUrl: 'https://blog.example.test' }, {
      fetchImpl: async (url, init) => { calls.push(`${init.method} ${url}`); const body = JSON.parse(init.body || '{}') as Record<string, unknown>; expect(body.featured_media).toBe(42); return { ok: true, status: 201, json: async () => ({ id: 7, link: 'https://blog.example.test/hello' }) }; },
      mediaFetchImpl: async (url, init) => { calls.push(`${init.method} ${url}`); if (init.method === 'GET') return { ok: true, status: 200, headers: { get: (name: string) => name === 'content-type' ? 'image/png' : null }, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer, json: async () => ({}) }; return { ok: true, status: 201, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0), json: async () => ({ id: 42 }) }; },
    });
    expect(result).toMatchObject({ externalId: '7', externalUrl: 'https://blog.example.test/hello' });
    expect(calls).toEqual(['GET https://site.example.test/uploads/hero.png', 'POST https://blog.example.test/wp-json/wp/v2/media', 'POST https://blog.example.test/wp-json/wp/v2/posts']);
  });

  it('reports actual Blogger attempts when retrying transient provider failures', async () => {
    let calls = 0;
    await expect(publishBlogger(payload, 'token', { blogId: 7 }, { maxRetries: 1, fetchImpl: async () => {
      calls += 1;
      return calls === 1
        ? { ok: false, status: 503, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => ({ id: 'post-7', url: 'https://blog.example.test/post-7' }) };
    } })).resolves.toMatchObject({ attempts: 2 });
  });

  it('publishes a LinkedIn article with the person author URN and handles auth errors', async () => {
    let posted: Record<string, unknown> | null = null;
    const featuredPayload = { ...payload, featuredImageUrl: 'https://cdn.example.test/image.jpg' };
    const result = await publishLinkedIn(featuredPayload, 'token', { personId: 'person-7' }, { fetchImpl: async (_url, init) => { posted = JSON.parse(init.body) as Record<string, unknown>; expect(((posted.content as Record<string, unknown>).article as Record<string, unknown>).thumbnail).toBe('urn:li:image:7'); return { ok: true, status: 201, headers: { get: (name: string) => name === 'x-linkedin-id' ? 'urn:li:share:7' : null }, json: async () => ({}) }; }, mediaFetchImpl: async (url, init) => { if (init.method === 'GET') return { ok: true, status: 200, headers: { get: () => 'image/jpeg' }, arrayBuffer: async () => new Uint8Array([1, 2]).buffer, json: async () => ({}) }; if (url.includes('initializeUpload')) return { ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0), json: async () => ({ value: { uploadUrl: 'https://upload.example.test/image', image: 'urn:li:image:7' } }) }; return { ok: true, status: 201, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(0), json: async () => ({}) }; } });
    expect(result.externalUrl).toBe('https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A7/');
    expect(result.attempts).toBe(1);
    expect((posted as unknown as Record<string, unknown>).author).toBe('urn:li:person:person-7');
    await expect(publishLinkedIn(payload, 'token', { personId: 'person-7' }, { fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'auth_error' });
    await expect(publishLinkedIn(payload, null, { personId: 'person-7' })).rejects.toBeInstanceOf(LinkedInPublishError);
    await expect(publishLinkedIn({ ...payload, canonicalUrl: 'javascript:alert(1)' }, 'token', { personId: 'person-7' })).rejects.toMatchObject({ code: 'invalid_configuration' });
    await expect(publishLinkedIn(payload, 'token', { personId: 'person 7' })).rejects.toMatchObject({ code: 'invalid_configuration' });
  });

  it('classifies LinkedIn rate limits, retries transient failures, and times out', async () => {
    const metadata = { personId: 'person-7' };
    await expect(publishLinkedIn(payload, 'token', metadata, { fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }) })).rejects.toMatchObject({ code: 'rate_limit' });
    let attempts = 0;
    await expect(publishLinkedIn(payload, 'token', metadata, { maxRetries: 1, fetchImpl: async () => { attempts += 1; return attempts === 1 ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 201, headers: { get: () => 'urn:li:share:8' }, json: async () => ({}) }; } })).resolves.toMatchObject({ externalId: 'urn:li:share:8', attempts: 2 });
    await expect(publishLinkedIn(payload, 'token', metadata, { timeoutMs: 1, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }); }) })).rejects.toMatchObject({ code: 'timeout' });
  });
});
