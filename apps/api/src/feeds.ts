export type FeedPost = {
  id: number;
  title: string;
  content: string;
  sourceUrl: string | null;
  createdAt: string | null;
  author: { name: string };
  categories: Array<{ name: string; slug: string }>;
  url?: string;
};

type FeedScope = {
  title: string;
  description: string;
  origin: string;
  id?: string;
  alternateUrl?: string;
  feedUrl?: string;
};

function dateValue(value: string | null): string {
  const date = value ? new Date(value) : new Date(0);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

function xml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  })[character] || character);
}

function html(value: string): string {
  return `<p>${xml(value).replace(/\n/g, '<br>')}</p>`;
}

function entry(post: FeedPost, origin: string) {
  const url = post.url || `${origin}/blog/posts/${post.id}`;
  const published = dateValue(post.createdAt);
  return {
    id: url,
    url,
    title: post.title || 'Untitled post',
    published,
    contentHtml: html(post.content),
    contentText: post.content,
    summary: post.content.slice(0, 220),
    authorName: post.author.name,
    categories: post.categories,
  };
}

export function buildAtomFeed(posts: FeedPost[], scope: FeedScope): string {
  const entries = posts.map((post) => entry(post, scope.origin));
  const updated = entries[0]?.published || new Date(0).toISOString();
  const lines = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    `<title>${xml(scope.title)}</title>`,
    scope.description ? `<subtitle>${xml(scope.description)}</subtitle>` : '',
    `<id>${xml(scope.id || scope.origin + '/blog')}</id>`,
    `<link rel="alternate" href="${xml(scope.alternateUrl || scope.origin + '/blog')}" />`,
    `<link rel="self" href="${xml(scope.feedUrl || scope.origin + '/api/feeds/atom')}" />`,
    `<updated>${xml(updated)}</updated>`,
  ];
  for (const item of entries) {
    lines.push(
      '<entry>',
      `<title>${xml(item.title)}</title>`,
      `<id>${xml(item.id)}</id>`,
      `<link href="${xml(item.url)}" />`,
      `<updated>${xml(item.published)}</updated>`,
      `<published>${xml(item.published)}</published>`,
      item.authorName ? `<author><name>${xml(item.authorName)}</name></author>` : '',
      item.summary ? `<summary>${xml(item.summary)}</summary>` : '',
      ...item.categories.map((category) => `<category term="${xml(category.slug)}" label="${xml(category.name)}" />`),
      `<content type="html">${xml(item.contentHtml)}</content>`,
      '</entry>',
    );
  }
  lines.push('</feed>');
  return lines.filter(Boolean).join('\n') + '\n';
}

export function buildJsonFeed(posts: FeedPost[], scope: FeedScope) {
  const entries = posts.map((post) => entry(post, scope.origin));
  return {
    version: 'https://jsonfeed.org/version/1.1',
    title: scope.title,
    home_page_url: scope.alternateUrl || `${scope.origin}/blog`,
    feed_url: scope.feedUrl || `${scope.origin}/api/feeds/json`,
    ...(scope.description ? { description: scope.description } : {}),
    items: entries.map((item) => ({
      id: item.id,
      url: item.url,
      title: item.title,
      content_html: item.contentHtml,
      content_text: item.contentText,
      summary: item.summary,
      date_published: item.published,
      ...(item.authorName ? { authors: [{ name: item.authorName }] } : {}),
      ...(item.categories.length ? { tags: item.categories.map((category) => category.name) } : {}),
    })),
  };
}

export function buildMf2Feed(posts: FeedPost[], scope: FeedScope) {
  return {
    items: posts.map((post) => {
      const item = entry(post, scope.origin);
      return {
        type: ['h-entry'],
        properties: {
          name: [item.title],
          content: [{ html: item.contentHtml, value: item.contentText }],
          url: [item.url],
          published: [item.published],
          author: [{
            type: ['h-card'],
            properties: { name: [item.authorName], url: [scope.origin] },
          }],
          ...(item.categories.length ? { category: item.categories.map((category) => category.name) } : {}),
        },
      };
    }),
  };
}
