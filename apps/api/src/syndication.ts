export type PlatformKind = 'oauth' | 'credentials';

export type PlatformDefinition = {
  key: string;
  label: string;
  kind: PlatformKind;
  setupHref: string;
  setupInstruction: string;
  fields: string[];
};

export const platformDefinitions: readonly PlatformDefinition[] = [
  { key: 'wordpress_com', label: 'WordPress.com', kind: 'oauth', setupHref: 'https://developer.wordpress.com/apps/new/', setupInstruction: 'Register an OAuth app, then connect the hosted blog you want to publish to.', fields: [] },
  { key: 'wordpress_self', label: 'WordPress (self-hosted)', kind: 'credentials', setupHref: 'https://wordpress.org/documentation/article/application-passwords/', setupInstruction: 'Create an Application Password in WordPress under Users → Profile.', fields: ['site_url', 'username', 'app_password'] },
  { key: 'blogger', label: 'Blogger', kind: 'oauth', setupHref: 'https://console.cloud.google.com/apis/credentials', setupInstruction: 'Create Google OAuth credentials and enable the Blogger API before connecting.', fields: [] },
  { key: 'substack', label: 'Substack', kind: 'credentials', setupHref: 'https://substack.com/', setupInstruction: 'Enter the connect.sid cookie plus the publication ID and hostname for the publication you own.', fields: ['session_cookie', 'publication_id', 'publication_host'] },
  { key: 'bluesky', label: 'Bluesky', kind: 'credentials', setupHref: 'https://bsky.app/settings/app-passwords', setupInstruction: 'Create an App Password in Bluesky Settings → App Passwords and enter your handle.', fields: ['handle', 'app_password'] },
  { key: 'linkedin', label: 'LinkedIn', kind: 'oauth', setupHref: 'https://www.linkedin.com/developers/apps/', setupInstruction: 'Configure a LinkedIn developer app with profile sign-in and posting scopes, then connect your account.', fields: [] },
  { key: 'facebook', label: 'Facebook Page', kind: 'oauth', setupHref: 'https://developers.facebook.com/apps/', setupInstruction: 'Create a Meta app with Facebook Login and page publishing permissions, then connect the page owner account.', fields: [] },
  { key: 'instagram', label: 'Instagram', kind: 'oauth', setupHref: 'https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/content-publishing/', setupInstruction: 'Use the same Meta app as Facebook and connect the Business or Creator account linked to your page.', fields: [] },
];

export type SyndicationPayload = {
  title: string;
  contentHtml: string;
  contentFormat: string;
  canonicalUrl: string;
  sourceFooterHtml: string;
  sourceFooterText: string;
  featuredImageUrl: string | null;
  socialPostDrafts: Record<string, unknown> | null;
  categorySlugs: string[] | null;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/gu, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
}

export function buildSourceFooter(siteTitle: string | null, canonicalUrl: string): { html: string; text: string } {
  const label = siteTitle?.trim() || (() => { try { return new URL(canonicalUrl).hostname; } catch { return 'the original site'; } })();
  const safeLabel = escapeHtml(label); const safeUrl = escapeHtml(canonicalUrl);
  return { html: `<p><em>Original source at ${safeLabel}: <a href="${safeUrl}" class="u-url" rel="noopener noreferrer nofollow" target="_blank">${safeUrl}</a></em></p>`, text: `Original source at ${label}: ${canonicalUrl}` };
}

export function syndicationPayloadFromPost(post: Record<string, unknown>, canonicalUrl: string, siteTitle: string | null): SyndicationPayload {
  const footer = buildSourceFooter(siteTitle, canonicalUrl);
  let socialPostDrafts: Record<string, unknown> | null = null;
  if (typeof post.social_post_drafts === 'string') { try { const parsed = JSON.parse(post.social_post_drafts); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) socialPostDrafts = parsed; } catch { /* malformed legacy JSON remains absent */ } }
  else if (post.social_post_drafts && typeof post.social_post_drafts === 'object' && !Array.isArray(post.social_post_drafts)) socialPostDrafts = post.social_post_drafts as Record<string, unknown>;
  return { title: String(post.title || 'Untitled'), contentHtml: String(post.content || ''), contentFormat: String(post.content_format || 'html'), canonicalUrl, sourceFooterHtml: footer.html, sourceFooterText: footer.text, featuredImageUrl: post.featured_image_url == null ? null : String(post.featured_image_url), socialPostDrafts, categorySlugs: null };
}

export function buildSyndicatedContent(payload: SyndicationPayload, options: { prependFeaturedImage?: boolean } = {}): string {
  let body = payload.contentHtml;
  if (options.prependFeaturedImage && payload.featuredImageUrl && payload.contentFormat === 'html') {
    const image = `<img src="${escapeHtml(payload.featuredImageUrl)}" alt="">`;
    if (!body.trimStart().startsWith(image)) body = `${image}\n${body}`;
  }
  return payload.contentFormat === 'html' ? `${body.trim()}\n${payload.sourceFooterHtml}` : `${body.trim()}\n\n${payload.sourceFooterText}`;
}
