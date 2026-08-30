const encodeSegment = (value: string): string => encodeURIComponent(value);

/**
 * Returns only redirects whose target is deterministic from the legacy route
 * declaration. Database-backed slug-history redirects belong to migration
 * work and are intentionally not guessed here.
 */
export function legacyRedirectTarget(path: string): string | null {
  if (path === '/feeds') return '/blog/feeds';
  if (path === '/portfolio/collections') return '/portfolio/exhibit-collections';
  if (path === '/portfolio/categories') return '/portfolio/art-media';

  const immersiveExhibit = path.match(/^\/immersive\/exhibits\/([a-z0-9-]+)$/);
  if (immersiveExhibit) return `/immersive/collections/${encodeSegment(immersiveExhibit[1])}`;

  const post = path.match(/^\/posts\/(\d+)$/);
  if (post) return `/blog/posts/${post[1]}`;

  const category = path.match(/^\/categories\/([a-z0-9-]+)$/);
  if (category) return `/blog/category/${encodeSegment(category[1])}`;

  const portfolioCategory = path.match(/^\/portfolio\/category\/([a-z0-9-]+)$/);
  if (portfolioCategory) return `/portfolio/art-media/${encodeSegment(portfolioCategory[1])}`;

  return null;
}
