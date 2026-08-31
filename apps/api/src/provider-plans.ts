import type { SyndicationPayload } from './syndication.js';

export type ProviderRequestPlan = {
  platform: string;
  requests: Array<{ method: 'GET' | 'POST'; url: string; headers: Record<string, string>; body?: Record<string, unknown> }>;
  credentialFields: string[];
};

export function buildProviderRequestPlan(platform: string, metadata: Record<string, unknown>, payload: SyndicationPayload): ProviderRequestPlan {
  if (platform === 'wordpress_self') {
    const siteUrl = typeof metadata.siteUrl === 'string' ? metadata.siteUrl.replace(/\/$/u, '') : '';
    if (!siteUrl) throw new Error('missing_site_url');
    return { platform, requests: [{ method: 'POST', url: `${siteUrl}/wp-json/wp/v2/posts`, headers: { Authorization: 'Basic <server-decrypted-credential>', 'Content-Type': 'application/json' }, body: { title: payload.title, content: `${payload.contentHtml.trim()}\n${payload.sourceFooterHtml}`, status: 'publish' } }], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'bluesky') {
    const handle = typeof metadata.handle === 'string' ? metadata.handle.trim() : '';
    if (!handle) throw new Error('missing_handle');
    const text = typeof payload.socialPostDrafts?.bluesky === 'string' && payload.socialPostDrafts.bluesky.trim() ? payload.socialPostDrafts.bluesky.trim() : `${payload.title}: ${payload.sourceFooterText}`;
    const postText = text.includes(payload.canonicalUrl) ? text : `${text} ${payload.canonicalUrl}`;
    return { platform, requests: [
      { method: 'POST', url: 'https://bsky.social/xrpc/com.atproto.server.createSession', headers: { 'Content-Type': 'application/json' }, body: { identifier: handle, password: '<server-decrypted-credential>' } },
      { method: 'POST', url: 'https://bsky.social/xrpc/com.atproto.repo.createRecord', headers: { Authorization: 'Bearer <server-session-token>', 'Content-Type': 'application/json' }, body: { repo: '<session-did>', collection: 'app.bsky.feed.post', record: { '$type': 'app.bsky.feed.post', text: postText, createdAt: '<request-time>', langs: ['en'] } } },
    ], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'wordpress_com') {
    const siteId = typeof metadata.blogId === 'string' || typeof metadata.blogId === 'number' ? String(metadata.blogId) : '<resolved-site-id>';
    return { platform, requests: [{ method: 'POST', url: `https://public-api.wordpress.com/rest/v1.1/sites/${siteId}/posts/new`, headers: { Authorization: 'Bearer <server-decrypted-credential>', 'Content-Type': 'application/json' }, body: { title: payload.title, content: `${payload.contentHtml.trim()}\n${payload.sourceFooterHtml}`, status: 'publish', format: 'standard', ...(payload.featuredImageUrl ? { featured_image: payload.featuredImageUrl } : {}) } }], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'blogger') {
    const blogId = typeof metadata.blogId === 'string' || typeof metadata.blogId === 'number' ? String(metadata.blogId) : '<configured-blog-id>';
    return { platform, requests: [{ method: 'POST', url: `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts`, headers: { Authorization: 'Bearer <server-decrypted-credential>', 'Content-Type': 'application/json' }, body: { kind: 'blogger#post', title: payload.title, content: `${payload.contentHtml.trim()}\n${payload.sourceFooterHtml}` } }], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'substack') {
    const host = typeof metadata.publicationHost === 'string' ? metadata.publicationHost.trim() : '';
    if (!host) throw new Error('missing_publication_host');
    return { platform, requests: [{ method: 'POST', url: `https://${host}/api/v1/drafts`, headers: { Cookie: 'connect.sid=<server-decrypted-credential>', 'Content-Type': 'application/json' }, body: { title: payload.title, body: `${payload.contentHtml.trim()}\n${payload.sourceFooterHtml}`, draft: false } }], credentialFields: ['metadata.session_cookie'] };
  }
  if (platform === 'linkedin') {
    return { platform, requests: [{ method: 'POST', url: 'https://api.linkedin.com/v2/ugcPosts', headers: { Authorization: 'Bearer <server-decrypted-credential>', 'Content-Type': 'application/json', 'X-Restli-Protocol-Version': '2.0.0' }, body: { author: 'urn:li:person:<resolved-member-id>', lifecycleState: 'PUBLISHED', specificContent: { 'com.linkedin.ugc.ShareContent': { shareCommentary: { text: `${payload.title}\n\n${payload.sourceFooterText}` }, shareMediaCategory: 'ARTICLE', media: [{ status: 'READY', originalUrl: payload.canonicalUrl, title: { text: payload.title } }] } }, visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' } } }], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'facebook') {
    const pageId = typeof metadata.pageId === 'string' ? metadata.pageId.trim() : '<configured-page-id>';
    return { platform, requests: [{ method: 'POST', url: `https://graph.facebook.com/v20.0/${pageId}/feed`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: { message: `${payload.title}\n\n${payload.sourceFooterText}`, link: payload.canonicalUrl, access_token: '<server-decrypted-credential>' } }], credentialFields: ['encrypted_access_token'] };
  }
  if (platform === 'instagram') {
    const userId = typeof metadata.instagramUserId === 'string' ? metadata.instagramUserId.trim() : '<configured-instagram-user-id>';
    return { platform, requests: [{ method: 'POST', url: `https://graph.facebook.com/v20.0/${userId}/media`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: { image_url: payload.featuredImageUrl || '<required-public-image-url>', caption: `${payload.title}\n\n${payload.sourceFooterText}`, access_token: '<server-decrypted-credential>' } }, { method: 'POST', url: `https://graph.facebook.com/v20.0/${userId}/media_publish`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: { creation_id: '<media-container-id>', access_token: '<server-decrypted-credential>' } }], credentialFields: ['encrypted_access_token'] };
  }
  throw new Error(`unsupported_platform:${platform}`);
}
