import { describe, expect, it } from 'vitest';
import { buildSourceFooter, buildSyndicatedContent, platformDefinitions, syndicationPayloadFromPost } from '../src/syndication.js';

describe('syndication contract', () => {
  it('ports the complete legacy platform inventory', () => {
    expect(platformDefinitions.map((item) => item.key)).toEqual(['wordpress_com', 'wordpress_self', 'blogger', 'substack', 'bluesky', 'linkedin', 'facebook', 'instagram']);
  });

  it('builds escaped source footers and preserves HTML/plain rendering', () => {
    const footer = buildSourceFooter('A <Site>', 'https://example.test/posts/1?a=1&b=2');
    expect(footer.html).toContain('A &lt;Site&gt;');
    const payload = syndicationPayloadFromPost({ title: 'Hello', content: '<p>Body</p>', content_format: 'html' }, 'https://example.test/posts/1', 'Site');
    expect(buildSyndicatedContent(payload)).toContain('Original source at Site');
    expect(buildSyndicatedContent({ ...payload, contentFormat: 'plain' })).toContain('Original source at Site:');
  });
});
