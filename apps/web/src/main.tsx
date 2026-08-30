import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { sanitizeRichHtml } from './rich-content.js';

type SiteResponse = {
  site: {
    title: string;
    description: string;
    canonicalPublicUrl?: string | null;
    logo?: { light: string | null; dark: string | null; layout: string };
    cta: { label: string | null; href: string | null };
  };
};
type NavigationItem = { id: number; label: string; url: string; target: string | null; isVisible?: boolean; sortOrder?: number };
type PageSection = { id: number; sectionKind: string; formId: number | null; heading: string | null; content: string; contentHtml?: string; wrapperClass: string | null };
type AdminSiteSettings = { siteTitle: string; heroSubheading: string; canonicalPublicUrl: string | null; ctaLabel: string | null; ctaHref: string | null; logoUrl: string | null; logoDarkUrl: string | null; logoLayout: string; theme: string; palette: string; defaultThemeMode: 'system' | 'light' | 'dark' };
type Page = { id: number; systemKey: string | null; title: string; slug: string; url: string; navLabel: string | null; description: string | null; status?: 'draft' | 'published'; showInNav?: boolean; updatedAt?: string | null; meta?: { title: string | null; description: string | null; ogTitle: string | null; ogDescription: string | null; ogImage: string | null }; sections: PageSection[] };
type BlogPost = { id: number; author: { name: string; imageUrl: string | null }; title: string; content: string; sourceUrl: string | null; featuredImageUrl: string | null; createdAt: string | null; categories: Array<{ id?: number; name: string; slug: string }>; commentCount: number; reactionCount: number; commentsEnabled?: boolean; status?: string; contentFormat?: 'plain' | 'html'; scheduledAt?: string | null };
type BlogCategory = { id: number; name: string; slug: string; description: string | null; publishedPostCount: number };
type ArtPieceVersion = { id: number; versionNumber: number; engine: string | null; generationMode?: string | null; validationStatus?: string | null };
type ArtPiece = { id: number; title: string; description: string; engine: string | null; status: string; thumbnailUrl: string | null; thumbnailAltText?: string | null; commentsEnabled?: boolean; categories: Array<{ id: number; name: string; slug: string }>; versionCount: number; currentVersion: ArtPieceVersion | null };
type ArtPieceRender = { id: number; title: string; versionNumber: number; engine: string | null; htmlCode: string; cssCode: string; generatedCode: string; media: Array<{ id: number; filename: string; mimeType: string; url: string }> };
type CollectionItem = { itemType: string; itemId: number; sortOrder: number };
type PortfolioCollection = { id: number; slug: string; name: string; description: string; artistStatement: string; biography: string; commentsEnabled?: boolean; itemCount: number; items?: CollectionItem[] };
type NativeCollection = { id: number; slug: string; name: string; description: string; commentsEnabled?: boolean; exhibitCount: number; exhibits?: Exhibit[] };
type Exhibit = { id: number; slug: string; title: string; artistName: string | null; year: string | null; medium: string | null; dimensions: string | null; description: string; placardNotes: string; thumbnailType: string | null; thumbnailValue: string | null; commentsEnabled?: boolean; items?: Array<{ id: number; mediaKind: string; mediaFileId: number | null; posterMediaFileId: number | null; altText: string | null; title: string | null; caption: string | null; sortOrder: number }> };
type SearchResult = { id: number; type: string; title: string; url: string | null; snippet: string; engine?: string; createdAt: string | null };
type PublicComment = { id: number; author_name: string; content: string; created_at: string; can_manage: boolean };
type PublicProfile = { user: { id: number; name: string; username: string; image: string | null; bio: string; website: string | null }; posts: Array<{ id: number; title: string; createdAt: string }>; pieces: Array<{ id: number; title: string; engine?: string | null; description?: string }>; comments: Array<{ id: number; content: string; createdAt: string; itemType: string; itemId: number }> };
type ContentState = { site: SiteResponse | null; navigation: NavigationItem[]; pages: Page[]; posts: BlogPost[]; categories: BlogCategory[]; pieces: ArtPiece[]; collections: PortfolioCollection[]; nativeCollections: NativeCollection[]; exhibits: Exhibit[]; searchResults: SearchResult[]; comments: PublicComment[]; profile: PublicProfile | null; selectedPost: BlogPost | null; fullPostContent: string | null; selectedPiece: ArtPiece | null; selectedRender: ArtPieceRender | null; selectedCollection: PortfolioCollection | null; selectedNativeCollection: NativeCollection | null; selectedExhibit: Exhibit | null; loading: boolean; error: string | null };

const initialState: ContentState = { site: null, navigation: [], pages: [], categories: [], posts: [], pieces: [], collections: [], nativeCollections: [], exhibits: [], searchResults: [], comments: [], profile: null, selectedPost: null, fullPostContent: null, selectedPiece: null, selectedRender: null, selectedCollection: null, selectedNativeCollection: null, selectedExhibit: null, loading: true, error: null };

function pieceRenderDocument(render: ArtPieceRender): string {
  const css = render.cssCode.replace(/<\/style/gi, '<\\/style');
  const script = render.generatedCode.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"><style>${css}</style></head><body>${render.htmlCode}<script>${script}</script></body></html>`;
}

function RuntimePieceView({ render, immersive = false }: { render: ArtPieceRender | null; immersive?: boolean }) {
  if (!render) return <section className="content-panel" aria-labelledby="runtime-piece-heading"><h2 id="runtime-piece-heading">Piece unavailable</h2><p className="empty-state">This interactive piece is not available.</p></section>;
  return <main className={immersive ? 'runtime-piece immersive-piece' : 'runtime-piece'} aria-labelledby="runtime-piece-heading"><h1 id="runtime-piece-heading" className="sr-only">{render.title || 'Interactive piece'}</h1><iframe title={`${render.title || 'Interactive piece'} embed`} className="runtime-piece-frame" sandbox="allow-scripts" allow="fullscreen; camera; microphone; accelerometer; gyroscope; autoplay" srcDoc={pieceRenderDocument(render)} /><p className="runtime-piece-footer"><a href={`/pieces/${render.id}`}>View piece details</a></p></main>;
}

function RuntimeCollectionView({ collection, pieces }: { collection: PortfolioCollection | null; pieces: ArtPiece[] }) {
  if (!collection) return <section className="content-panel" aria-labelledby="runtime-collection-heading"><h1 id="runtime-collection-heading">Collection unavailable</h1><p className="empty-state">This collection is not available.</p></section>;
  return <main className="runtime-piece immersive-piece" aria-labelledby="runtime-collection-heading"><h1 id="runtime-collection-heading" className="sr-only">{collection.name || 'Interactive collection'}</h1><section className="runtime-collection-content"><p>{collection.description}</p><CollectionItems items={collection.items || []} pieces={pieces} /></section><p className="runtime-piece-footer"><a href={`/collections/${collection.slug}`}>View collection details</a></p></main>;
}

function decodeImmersiveImageReference(encoded: string): string | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=');
    const decoded = atob(normalized);
    const value = decodeURIComponent(Array.from(decoded, (character) => `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')).trim();
    if (!value || /^(?:javascript|data|vbscript):/i.test(value) || value.startsWith('//')) return null;
    if (value.startsWith('/')) return value;
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function RuntimeImageView({ source, title, alt, caption, description }: { source: string | null; title: string; alt: string; caption: string; description: string }) {
  if (!source) return <section className="content-panel" aria-labelledby="runtime-image-heading"><h1 id="runtime-image-heading">Image unavailable</h1><p className="empty-state">This image reference is invalid or unsafe.</p></section>;
  return <main className="runtime-piece immersive-piece runtime-image" aria-labelledby="runtime-image-heading"><h1 id="runtime-image-heading">{title || alt || 'Image'}</h1><figure><img src={source} alt={alt || title || 'Immersive image'} />{caption && <figcaption>{caption}</figcaption>}</figure>{description && <p>{description}</p>}</main>;
}

function EmbedPostView({ post, content }: { post: BlogPost | null; content: string | null }) {
  if (!post) return <article className="post-embed" aria-labelledby="embed-post-heading"><h1 id="embed-post-heading">Post unavailable</h1><p className="empty-state">This post is not available.</p></article>;
  const body = content || post.content;
  return <article className="post-embed" aria-labelledby="embed-post-heading"><p className="page-kind">{post.author.name}{post.createdAt ? ` · ${post.createdAt}` : ''}</p><h1 id="embed-post-heading">{post.title || 'Untitled post'}</h1>{post.contentFormat === 'html' || content ? <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(body) }} /> : <p className="section-content">{body}</p>}<footer><a href={`/blog/posts/${post.id}`}>View post</a></footer></article>;
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { headers: { accept: 'application/json' } });
  if (!response.ok) {
    let errorCode: string | null = null;
    try {
      const body = await response.json() as { error?: unknown };
      errorCode = typeof body.error === 'string' ? body.error : null;
    } catch {
      // Preserve the bounded status fallback when the response is not JSON.
    }
    throw new Error(errorCode || `Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function safeImageUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function safeHref(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : url.href;
  } catch {
    return null;
  }
}

function canonicalHref(base: string | null | undefined, path: string): string | null {
  try {
    const url = new URL(base || window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    url.pathname = path;
    url.search = '';
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}

function PortfolioView({
  path,
  piece,
  collection,
  nativeCollection,
  exhibit,
  pieces,
  collections,
  nativeCollections,
  exhibits,
  comments,
  render,
  categories,
}: {
  path: string;
  piece: ArtPiece | null;
  collection: PortfolioCollection | null;
  nativeCollection?: NativeCollection | null;
  exhibit: Exhibit | null;
  pieces: ArtPiece[];
  collections: PortfolioCollection[];
  nativeCollections: NativeCollection[];
  exhibits: Exhibit[];
  comments: PublicComment[];
  render: ArtPieceRender | null;
  categories: BlogCategory[];
}) {
  const pieceRoute = path.match(/^\/pieces\/(\d+)$/);
  const collectionRoute = path.match(/^\/collections\/([a-z0-9-]+)$/);
  const nativeCollectionRoute = path.match(/^\/portfolio\/collection\/([a-z0-9-]+)$/);
  const exhibitRoute = path.match(/^\/portfolio\/exhibit\/([a-z0-9-]+)$/);
  const artMediaRoute = path.match(/^\/portfolio\/art-media\/([a-z0-9-]+)$/);
  const artMediaCategory = artMediaRoute ? categories.find((category) => category.slug === artMediaRoute[1]) : null;
  const artMediaPieces = artMediaCategory ? pieces.filter((item) => item.categories.some((category) => category.slug === artMediaCategory.slug)) : [];
  const heading = pieceRoute ? piece?.title || 'Piece not found'
      : collectionRoute ? collection?.name || 'Collection not found'
      : nativeCollectionRoute ? nativeCollection?.name || 'Collection not found'
      : exhibitRoute ? exhibit?.title || 'Exhibit not found'
      : artMediaRoute ? artMediaCategory?.name || 'Art medium not found'
      : path === '/portfolio/pieces' || path === '/pieces' ? 'Art pieces'
      : path === '/portfolio/exhibit-collections' ? 'Exhibit Collections'
        : path === '/portfolio/platform-collections' || path === '/collections' ? 'Platform Collections'
          : path === '/portfolio/exhibits' ? 'Exhibits' : 'Portfolio';

  return (
    <section className="content-panel portfolio-panel" aria-labelledby="portfolio-heading">
      <div className="section-heading"><p className="eyebrow">Art platform</p><h2 id="portfolio-heading">{heading}</h2></div>
      {pieceRoute ? piece ? <article className="piece-detail"><p className="page-kind">{piece.engine || 'Art piece'} · {piece.versionCount} versions</p><p>{piece.description || 'No public description is available.'}</p>{piece.currentVersion && <p className="section-content">Current version {piece.currentVersion.versionNumber} · {piece.currentVersion.validationStatus || 'validated'}</p>}{render && <section className="piece-runtime" aria-labelledby="piece-runtime-heading"><h3 id="piece-runtime-heading">Interactive piece</h3><iframe title={`${piece.title || 'Artwork'} interactive preview`} className="piece-runtime-frame" sandbox="allow-scripts" srcDoc={pieceRenderDocument(render)} /></section>}<a className="button" href={`/pieces/${piece.id}/download`}>Download complete piece</a>{piece.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/pieces/${piece.id}/comments`} />}</article> : <p className="empty-state">That piece is not available.</p>
        : collectionRoute ? collection ? <article className="collection-detail"><p className="page-kind">{collection.itemCount} items</p><p>{collection.description || 'No public description is available.'}</p><CollectionItems items={collection.items || []} pieces={pieces} /><a className="button" href={`/collections/${collection.slug}/download`}>Download complete collection</a>{collection.commentsEnabled && <CommentsView comments={comments} />}</article> : <p className="empty-state">That collection is not available.</p>
          : nativeCollectionRoute ? nativeCollection ? <article className="collection-detail"><p className="page-kind">{nativeCollection.exhibitCount} exhibits</p><p>{nativeCollection.description || 'No public description is available.'}</p>{nativeCollection.exhibits?.map((item) => <p key={item.id}><a href={`/portfolio/exhibit/${item.slug}`}>{item.title}</a></p>)}{nativeCollection.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/exhibit-collections/${nativeCollection.slug}/comments`} />}<a href="/portfolio/exhibit-collections">Back to exhibit collections</a></article> : <p className="empty-state">That collection is not available.</p>
          : exhibitRoute ? exhibit ? <article className="exhibit-detail"><p className="page-kind">{[exhibit.year, exhibit.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p>{exhibit.artistName && <p>{exhibit.artistName}</p>}{exhibit.description && <p>{exhibit.description}</p>}{exhibit.placardNotes && <p className="section-content">{exhibit.placardNotes}</p>}<ExhibitMedia items={exhibit.items || []} />{exhibit.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/exhibits/${exhibit.slug}/comments`} />}<a href="/portfolio/exhibits">Back to exhibits</a></article> : <p className="empty-state">That exhibit is not available.</p>
            : artMediaRoute ? artMediaCategory ? artMediaPieces.length === 0 ? <p className="empty-state">No active pieces are available in this art medium yet.</p> : <div className="page-list">{artMediaPieces.map((item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{item.description}</p>}<a href={`/pieces/${item.id}/download`}>Download ZIP</a></article>)}</div> : <p className="empty-state">That art medium is not available.</p>
            : path === '/portfolio/pieces' || path === '/pieces' ? pieces.length === 0 ? <p className="empty-state">No active art pieces are available yet.</p> : <div className="page-list">{pieces.map((item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{item.description}</p>}<a href={`/pieces/${item.id}/download`}>Download ZIP</a></article>)}</div>
          : path === '/portfolio/exhibits' ? exhibits.length === 0 ? <p className="empty-state">No active exhibits are available yet.</p> : <div className="page-list">{exhibits.map((item) => <article className="page-card" key={item.id}>{item.items?.find((media) => media.mediaKind === 'image' && media.mediaFileId) && <img className="content-thumbnail" src={`/media/${item.items.find((media) => media.mediaKind === 'image' && media.mediaFileId)!.mediaFileId}`} alt={item.title || 'Exhibit'} loading="lazy" />}<p className="page-kind">{[item.year, item.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p><h3><a href={`/portfolio/exhibit/${item.slug}`}>{item.title || 'Untitled exhibit'}</a></h3>{item.artistName && <p>{item.artistName}</p>}{item.description && <p>{item.description}</p>}<p>{item.items?.length || 0} media items</p></article>)}</div>
                : path === '/portfolio/art-media' ? categories.length === 0 ? <p className="empty-state">No active art media categories are available yet.</p> : <div className="page-list">{categories.map((category) => <article className="page-card" key={category.id}><p className="page-kind">{category.publishedPostCount} pieces</p><h3><a href={`/portfolio/art-media/${category.slug}`}>{category.name}</a></h3>{category.description && <p>{category.description}</p>}</article>)}</div>
                : artMediaRoute ? artMediaCategory ? artMediaPieces.length === 0 ? <p className="empty-state">No active pieces are available in this art medium yet.</p> : <div className="page-list">{artMediaPieces.map((item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{item.description}</p>}<a href={`/pieces/${item.id}/download`}>Download ZIP</a></article>)}</div> : <p className="empty-state">That art medium is not available.</p>
                : path === '/portfolio/exhibit-collections' ? nativeCollections.length === 0 ? <p className="empty-state">No active exhibit collections are available yet.</p> : <div className="page-list">{nativeCollections.map((item) => <article className="page-card" key={item.id}><p className="page-kind">{item.exhibitCount} exhibits</p><h3>{item.name || 'Untitled collection'}</h3>{item.description && <p>{item.description}</p>}{item.exhibits?.map((exhibit) => <a key={exhibit.id} href={`/portfolio/exhibit/${exhibit.slug}`}>{exhibit.title}</a>)}</article>)}</div>
                : collections.length === 0 ? <p className="empty-state">No active platform collections are available yet.</p> : <div className="page-list">{collections.map((item) => <article className="page-card" key={item.id}><p className="page-kind">{item.itemCount} items</p><h3><a href={`/collections/${item.slug}`}>{item.name || 'Untitled collection'}</a></h3>{item.description && <p>{item.description}</p>}<a href={`/collections/${item.slug}/download`}>Download ZIP</a></article>)}</div>}
      {!pieceRoute && !collectionRoute && !nativeCollectionRoute && !exhibitRoute && !artMediaRoute && path !== '/portfolio/art-media' && path !== '/portfolio/exhibits' && <><section className="exhibit-list" aria-labelledby="exhibits-heading"><div className="section-heading"><p className="eyebrow">Curated presentations</p><h3 id="exhibits-heading">Exhibits</h3></div>{exhibits.length === 0 ? <p className="empty-state">No active exhibits are available yet.</p> : <div className="page-list">{exhibits.map((item) => <article className="page-card" key={item.id}><p className="page-kind">{[item.year, item.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p><h4><a href={`/portfolio/exhibit/${item.slug}`}>{item.title || 'Untitled exhibit'}</a></h4>{item.artistName && <p>{item.artistName}</p>}{item.description && <p>{item.description}</p>}<p>{item.items?.length || 0} media items</p></article>)}</div>}</section><p className="section-links"><a href="/portfolio">All portfolio</a> · <a href="/portfolio/pieces">Pieces</a> · <a href="/portfolio/exhibit-collections">Collections</a> · <a href="/portfolio/exhibits">Exhibits</a></p></>}
    </section>
  );
}

function CommentsView({ comments, endpoint }: { comments: PublicComment[]; endpoint?: string }) {
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');
  const [items, setItems] = useState(comments);

  useEffect(() => setItems(comments), [comments]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint || !content.trim()) return;
    setMessage('Posting…');
    try {
      const csrf = await getAdminCsrf();
      const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, credentials: 'same-origin', body: JSON.stringify({ content: content.trim(), hp_field: '' }) });
      const body = await response.json() as { comment?: PublicComment; error?: string };
      if (!response.ok) {
        setMessage(response.status === 401 ? 'Sign in to comment.' : body.error === 'invalid_comment' ? 'Comments must be between 1 and 500 characters.' : 'The comment could not be posted.');
        return;
      }
      if (body.comment) setItems((current) => [...current, body.comment!]);
      setContent('');
      setMessage('Comment posted.');
    } catch {
      setMessage('Sign in before posting a comment.');
    }
  }

  return <section className="comments-panel" aria-labelledby="comments-heading"><h3 id="comments-heading">Comments</h3>{items.length === 0 ? <p className="empty-state">No comments yet.</p> : <ol>{items.map((comment) => <li key={comment.id}><p><strong>{comment.author_name}</strong> <time dateTime={comment.created_at}>{comment.created_at}</time></p><p>{comment.content}</p></li>)}</ol>}{endpoint && <form className="comment-form" onSubmit={(event) => void submit(event)}><label htmlFor="comment-content">Add a comment</label><textarea id="comment-content" name="content" maxLength={500} required value={content} onChange={(event) => setContent(event.target.value)} /><button className="button" type="submit">Post comment</button>{message && <p className={message === 'Comment posted.' ? 'status' : 'error'} role="status">{message}</p>}</form>}</section>;
}

function ExhibitMedia({ items }: { items: NonNullable<Exhibit['items']> }) {
  if (items.length === 0) return <p className="empty-state">This exhibit has no media items.</p>;
  return <div className="exhibit-media" aria-label="Exhibit media">{items.map((item) => item.mediaKind === 'image' && item.mediaFileId ? <figure key={item.id}><img className="content-thumbnail" src={`/media/${item.mediaFileId}`} alt={item.altText || item.title || 'Exhibit media'} loading="lazy" />{(item.title || item.caption) && <figcaption>{item.title || item.caption}</figcaption>}</figure> : <p className="page-card" key={item.id}>{item.title || item.caption || `${item.mediaKind} media`}</p>)}</div>;
}

function CollectionItems({ items, pieces }: { items: CollectionItem[]; pieces: ArtPiece[] }) {
  if (items.length === 0) return <p className="empty-state">This collection has no items.</p>;
  return <ul className="item-list">{items.map((item) => {
    const piece = item.itemType === 'art_piece' ? pieces.find((candidate) => candidate.id === item.itemId) : null;
    const mediaAsset = item.itemType === 'media_asset' ? `/api/media-assets/${item.itemId}` : null;
    return <li key={`${item.itemType}-${item.itemId}`}>{piece ? <><a href={`/pieces/${piece.id}`}>{piece.title || 'Untitled piece'}</a>{safeImageUrl(piece.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(piece.thumbnailUrl)!} alt={piece.thumbnailAltText || piece.title || 'Art piece'} loading="lazy" />}</> : mediaAsset ? <><a href={mediaAsset}>Media asset #{item.itemId}</a><img className="content-thumbnail" src={mediaAsset} alt={`Collection media asset ${item.itemId}`} loading="lazy" /></> : `${item.itemType} #${item.itemId}`}</li>;
  })}</ul>;
}

function ProfileView({ profile }: { profile: PublicProfile | null }) {
  if (!profile) return <section className="content-panel" aria-labelledby="profile-heading"><h2 id="profile-heading">Profile not found</h2><p className="empty-state">That public profile is not available.</p></section>;
  const imageUrl = safeImageUrl(profile.user.image);
  return <section className="content-panel profile-panel" aria-labelledby="profile-heading"><div className="section-heading">{imageUrl && <img className="profile-photo" src={imageUrl} alt="" /> }<p className="eyebrow">Public profile</p><h2 id="profile-heading">{profile.user.name}</h2><p>@{profile.user.username}</p></div>{profile.user.bio && <p className="section-content">{profile.user.bio}</p>}{profile.user.website && <p><a href={profile.user.website} rel="noreferrer">Website</a></p>}<div className="page-list"><section className="page-card"><h3>Posts</h3>{profile.posts.length === 0 ? <p className="empty-state">No published posts.</p> : <ul>{profile.posts.map((post) => <li key={post.id}><a href={`/blog/posts/${post.id}`}>{post.title || 'Untitled post'}</a></li>)}</ul>}</section><section className="page-card"><h3>Art pieces</h3>{profile.pieces.length === 0 ? <p className="empty-state">No public pieces.</p> : <ul>{profile.pieces.map((piece) => <li key={piece.id}><a href={`/pieces/${piece.id}`}>{piece.title || 'Untitled piece'}</a></li>)}</ul>}</section></div>{profile.comments.length > 0 && <section className="comments-panel" aria-labelledby="profile-comments-heading"><h3 id="profile-comments-heading">Recent comments</h3><ol>{profile.comments.map((comment) => <li key={comment.id}><p>{comment.content}</p><time dateTime={comment.createdAt}>{comment.createdAt}</time></li>)}</ol></section>}</section>;
}

type PublicForm = { id: number; title: string; description: string | null; formType: string; submitLabel: string; successMessage: string | null; fields: Array<{ id: number; fieldKey: string; label: string; fieldType: string; helpText: string | null; placeholder: string | null; options: string[]; isRequired: boolean }> };

function FormSection({ formId }: { formId: number | null }) {
  const [form, setForm] = useState<PublicForm | null>(null);
  const [message, setMessage] = useState('Loading form…');
  const [submitMessage, setSubmitMessage] = useState('');
  useEffect(() => {
    if (!formId) { setMessage('This form is not configured.'); return; }
    void getJson<{ form: PublicForm }>(`/api/forms/${formId}`).then((body) => { setForm(body.form); setMessage(''); }).catch(() => setMessage('This form is currently unavailable.'));
  }, [formId]);
  if (message) return <p className={message === 'Loading form…' ? 'status' : 'error'} role={message === 'Loading form…' ? 'status' : 'alert'}>{message}</p>;
  if (!form) return null;
  const activeForm = form;
  const inputType = (fieldType: string) => fieldType === 'email' || fieldType === 'url' || fieldType === 'number' ? fieldType : 'text';
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitMessage('Sending…');
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch(`/api/forms/${activeForm.id}/submit`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ values }) });
    const body = await response.json() as { duplicate?: boolean; error?: string };
    if (!response.ok) { setSubmitMessage(body.error === 'submission_unavailable' ? 'This form is temporarily unavailable.' : 'Please check the form and try again.'); return; }
    setSubmitMessage(body.duplicate ? 'You are already subscribed.' : activeForm.successMessage || 'Thanks for signing up.');
    event.currentTarget.reset();
  }
  return <form className="managed-form" onSubmit={(event) => void submit(event)}><h3>{form.title}</h3>{form.description && <p>{form.description}</p>}{form.fields.map((field) => <label key={field.id}>{field.label}{field.fieldType === 'textarea' ? <textarea name={field.fieldKey} required={field.isRequired} placeholder={field.placeholder || undefined} /> : field.fieldType === 'select' ? <select name={field.fieldKey} required={field.isRequired} defaultValue=""><option value="" disabled>Select an option</option>{field.options.map((option) => <option key={option} value={option}>{option}</option>)}</select> : <input name={field.fieldKey} type={inputType(field.fieldType)} required={field.isRequired} placeholder={field.placeholder || undefined} />}{field.helpText && <small>{field.helpText}</small>}</label>)}<button className="button" type="submit">{form.submitLabel}</button>{submitMessage && <p className={submitMessage === 'Sending…' ? 'status' : 'status'} role="status">{submitMessage}</p>}</form>;
}

function ManagedPageSections({ sections }: { sections: PageSection[] }) {
  return <div className="section-list">{sections.map((section) => <section className={section.wrapperClass || 'managed-section'} key={section.id}>{section.heading && <h3>{section.heading}</h3>}{section.sectionKind === 'form' ? <FormSection formId={section.formId} /> : section.contentHtml ? <div className="section-content rich-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(section.contentHtml) }} /> : section.content && <p className="section-content">{section.content}</p>}</section>)}</div>;
}

type ModerationComment = { id: number; authorName: string; content: string; createdAt: string | null; postId: number | null; itemType: string | null; itemId: number | null; postTitle: string | null };

function AdminCommentsView() {
  const [comments, setComments] = useState<ModerationComment[]>([]);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading moderation queue…');

  const loadComments = useCallback(async () => {
    try {
      const csrfResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
      if (!csrfResponse.ok) throw new Error('authentication_required');
      const csrf = (await csrfResponse.json() as { csrfToken?: string }).csrfToken;
      if (!csrf) throw new Error('csrf_unavailable');
      setCsrfToken(csrf);
      const response = await fetch('/api/admin/comments?limit=100', { headers: { accept: 'application/json', 'x-csrf-token': csrf }, credentials: 'same-origin' });
      const body = await response.json() as { comments?: ModerationComment[]; error?: string };
      if (!response.ok) throw new Error(body.error || 'moderation_unavailable');
      setComments(body.comments || []);
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view this queue.' : 'The moderation queue could not be loaded.');
    }
  }, []);

  useEffect(() => { void loadComments(); }, [loadComments]);

  async function deleteComment(id: number) {
    if (!csrfToken) return;
    const response = await fetch(`/api/admin/comments/${id}/delete`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (response.ok) setComments((current) => current.filter((comment) => comment.id !== id));
    else setMessage('The comment could not be moved to trash.');
  }

  return <section className="content-panel moderation-panel" aria-labelledby="moderation-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="moderation-heading">Comment moderation</h2></div>{message && <p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p>}{!message && comments.length === 0 && <p className="empty-state">No active comments require moderation.</p>}{comments.length > 0 && <ol className="moderation-list">{comments.map((comment) => <li className="page-card" key={comment.id}><p className="page-kind">{comment.postTitle || comment.itemType || 'Content'} · {comment.createdAt || 'Unknown date'}</p><h3>{comment.authorName}</h3><p>{comment.content}</p><button className="button" type="button" onClick={() => void deleteComment(comment.id)}>Move to trash</button></li>)}</ol>}</section>;
}

function AdminSiteSettingsView() {
  const [draft, setDraft] = useState<AdminSiteSettings | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading site settings…');
  useEffect(() => {
    void Promise.all([getJson<{ settings: AdminSiteSettings }>('/api/admin/site-settings'), getAdminCsrf()]).then(([body, csrf]) => {
      setDraft(body.settings); setCsrfToken(csrf); setMessage('');
    }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit site settings.' : 'Site settings could not be loaded.'));
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!draft || !csrfToken) return; setMessage('Saving…');
    const response = await fetch('/api/admin/site-settings', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(draft) });
    setMessage(response.ok ? 'Saved.' : response.status === 422 ? 'Please check the site settings and try again.' : 'Site settings could not be saved.');
  }
  if (message && !draft) return <section className="content-panel" aria-labelledby="admin-site-settings-heading"><h2 id="admin-site-settings-heading">Site settings</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!draft || !csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-site-settings-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-site-settings-heading">Site settings</h2></div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Site title<input required maxLength={255} value={draft.siteTitle} onChange={(event) => setDraft({ ...draft, siteTitle: event.target.value })} /></label><label>Hero subheading<textarea required maxLength={5000} value={draft.heroSubheading} onChange={(event) => setDraft({ ...draft, heroSubheading: event.target.value })} /></label><label>Canonical public URL<input type="url" maxLength={2048} value={draft.canonicalPublicUrl || ''} onChange={(event) => setDraft({ ...draft, canonicalPublicUrl: event.target.value || null })} /></label><label>CTA label<input maxLength={255} value={draft.ctaLabel || ''} onChange={(event) => setDraft({ ...draft, ctaLabel: event.target.value || null })} /></label><label>CTA URL<input type="url" maxLength={2048} value={draft.ctaHref || ''} onChange={(event) => setDraft({ ...draft, ctaHref: event.target.value || null })} /></label><label>Light logo URL<input type="url" maxLength={2048} value={draft.logoUrl || ''} onChange={(event) => setDraft({ ...draft, logoUrl: event.target.value || null })} /></label><label>Dark logo URL<input type="url" maxLength={2048} value={draft.logoDarkUrl || ''} onChange={(event) => setDraft({ ...draft, logoDarkUrl: event.target.value || null })} /></label><label>Logo layout<select value={draft.logoLayout} onChange={(event) => setDraft({ ...draft, logoLayout: event.target.value })}><option value="text_only">Text only</option><option value="horizontal">Horizontal</option><option value="stacked">Stacked</option></select></label><label>Default theme mode<select value={draft.defaultThemeMode} onChange={(event) => setDraft({ ...draft, defaultThemeMode: event.target.value as AdminSiteSettings['defaultThemeMode'] })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><p className="muted">Theme labels and palette names are retained as metadata; executable theme code and provider-sensitive settings are not editable here.</p><button className="button" type="submit">Save site settings</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form><p><a href="/">Return to site</a></p></section>;
}

type AdminSiteAsset = { id: number; assetKey: string; filename: string | null; mimeType: string; byteSize: number };
function AdminSiteAssetsView() {
  const [assets, setAssets] = useState<AdminSiteAsset[]>([]);
  const [assetKey, setAssetKey] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [message, setMessage] = useState('Loading…');
  async function load() { try { const [body, csrf] = await Promise.all([getJson<{ assets: AdminSiteAsset[] }>('/api/admin/site-assets'), getAdminCsrf()]); setAssets(body.assets); setCsrfToken(csrf); setMessage(''); } catch { setMessage('Site assets are unavailable.'); } }
  useEffect(() => { void load(); }, []);
  async function upload(event: React.FormEvent) { event.preventDefault(); if (!assetKey.trim() || !file) { setMessage('Choose a key and file.'); return; } setMessage('Uploading…'); const response = await fetch('/admin/site-identity/assets', { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream', 'x-filename': file.name, 'x-asset-key': assetKey.trim(), 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: file }); if (!response.ok) { setMessage('The site asset could not be uploaded.'); return; } setAssetKey(''); setFile(null); setMessage('Uploaded.'); await load(); }
  async function remove(id: number) { if (!window.confirm('Permanently delete this site asset?')) return; const response = await fetch(`/admin/site-identity/assets/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); setMessage(response.ok ? 'Deleted.' : 'The site asset could not be deleted.'); if (response.ok) await load(); }
  return <section className="content-panel admin-pages" aria-labelledby="admin-site-assets-heading"><div className="section-heading"><h2 id="admin-site-assets-heading">Site assets</h2><p className="muted">Upload binary assets into the existing `site_assets` LONGBLOB table.</p></div><form className="admin-form page-card" onSubmit={(event) => void upload(event)}><label>Asset key<input required maxLength={191} pattern="[A-Za-z0-9._-]+" value={assetKey} onChange={(event) => setAssetKey(event.target.value)} /></label><label>File<input required type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label><button className="button" type="submit">Upload asset</button></form>{message && <p className={message === 'Loading…' || message === 'Uploading…' ? 'status' : message.endsWith('.') ? 'error' : 'status'} role="status">{message}</p>}<ul className="item-list">{assets.map((asset) => <li key={asset.id}><code>{asset.assetKey}</code> · {asset.filename || 'unnamed'} · {asset.mimeType} · {asset.byteSize} bytes <button className="button danger-button" type="button" onClick={() => void remove(asset.id)}>Delete</button></li>)}</ul></section>;
}

type AdminThemeCode = { themeName: string; label: string; css: string; js: string; html: string; hasDefaults: boolean; isBuiltin: boolean };
type AdminThemeSnapshot = { id: number; snapshotNumber: number; label: string | null; css: string; js: string; html: string; notes: string | null; createdAt: string };
function AdminThemeHistoryView() {
  const [theme, setTheme] = useState('');
  const [code, setCode] = useState<AdminThemeCode | null>(null);
  const [snapshots, setSnapshots] = useState<AdminThemeSnapshot[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [message, setMessage] = useState('Loading theme history…');
  async function load(nextTheme = theme) {
    try {
      const [body, csrf] = await Promise.all([
        getJson<{ snapshots: AdminThemeSnapshot[] }>('/api/admin/theme-snapshots?limit=20'),
        getAdminCsrf(),
      ]);
      setSnapshots(body.snapshots);
      setCsrfToken(csrf);
      if (nextTheme) setCode(await getJson<AdminThemeCode>(`/admin/site-identity/theme-code?theme=${encodeURIComponent(nextTheme)}`));
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view theme code.' : 'Theme history is unavailable.');
    }
  }
  useEffect(() => {
    void getJson<{ settings: AdminSiteSettings }>('/api/admin/site-settings').then((body) => { setTheme(body.settings.theme); return load(body.settings.theme); }).catch(() => setMessage('Theme history is unavailable.'));
  }, []);
  async function saveCurrent() {
    if (!code || !csrfToken) return;
    setMessage('Saving theme…');
    const response = await fetch('/admin/site-identity/theme-save', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ css: code.css, js: code.js, html: code.html }) });
    setMessage(response.ok ? 'Theme saved with a snapshot.' : 'Theme could not be saved.');
    if (response.ok) await load(theme);
  }
  async function resetDefaults() {
    if (!code || !csrfToken || !window.confirm('Reset this theme to its stored defaults?')) return;
    setMessage('Resetting theme…');
    const response = await fetch('/admin/site-identity/theme-reset-defaults', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ theme_name: theme }) });
    const body = await response.json() as { css?: string; js?: string; html?: string; error?: string };
    if (!response.ok) { setMessage(`Theme reset failed (${body.error || response.status}).`); return; }
    setCode({ ...code, css: body.css || '', js: body.js || '', html: body.html || '' }); setMessage('Theme reset to defaults. Save to apply it to the active site.');
  }
  async function revert(id: number) {
    if (!csrfToken || !window.confirm('Revert to this theme snapshot? The current code will be snapshotted first.')) return;
    setMessage('Reverting theme…');
    const response = await fetch(`/admin/site-identity/theme-revert/${id}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    setMessage(response.ok ? 'Theme reverted.' : 'Theme could not be reverted.');
    if (response.ok) await load(theme);
  }
  if (message && snapshots.length === 0 && !code) return <section className="content-panel" aria-labelledby="admin-theme-heading"><h2 id="admin-theme-heading">Theme code and history</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-theme-heading"><div className="section-heading"><h2 id="admin-theme-heading">Theme code and history</h2><p className="muted">Edit the active theme with an automatic rollback snapshot. Theme code is site-wide executable content.</p></div>{code && <article className="page-card"><h3>{code.label || code.themeName}</h3><p className="page-kind">{code.themeName} · {code.isBuiltin ? 'built-in' : 'custom'} · defaults {code.hasDefaults ? 'available' : 'not available'}</p><label>CSS<textarea rows={8} value={code.css} onChange={(event) => setCode({ ...code, css: event.target.value })} spellCheck={false} /></label><label>JavaScript<textarea rows={8} value={code.js} onChange={(event) => setCode({ ...code, js: event.target.value })} spellCheck={false} /></label><label>HTML body<textarea rows={8} value={code.html} onChange={(event) => setCode({ ...code, html: event.target.value })} spellCheck={false} /></label><button className="button" type="button" onClick={() => void saveCurrent()}>Save active theme</button> <button className="button secondary-button" type="button" disabled={!code.hasDefaults} onClick={() => void resetDefaults()}>Reset to defaults</button></article>}{snapshots.length === 0 ? <p className="empty-state">No permanent theme snapshots are available.</p> : <div className="page-list"><h3>Permanent snapshots</h3>{snapshots.map((snapshot) => <article className="page-card" key={snapshot.id}><h4>Snapshot #{snapshot.snapshotNumber}{snapshot.label ? ` — ${snapshot.label}` : ''}</h4><p className="page-kind">{snapshot.createdAt}{snapshot.notes ? ` · ${snapshot.notes}` : ''}</p><details><summary>Inspect snapshot code</summary><label>CSS<textarea rows={5} value={snapshot.css} readOnly spellCheck={false} /></label><label>JavaScript<textarea rows={5} value={snapshot.js} readOnly spellCheck={false} /></label><label>HTML body<textarea rows={5} value={snapshot.html} readOnly spellCheck={false} /></label></details><button className="button secondary-button" type="button" onClick={() => void revert(snapshot.id)}>Revert to this snapshot</button></article>)}</div>}{message && <p className={message.endsWith('…') ? 'status' : message.endsWith('.') ? 'status' : 'error'} role="status">{message}</p>}</section>;
}

type AdminFeature = { key: string; label: string; group: string; requires: string[]; enabled: boolean };
function AdminFeaturesView() {
  const [features, setFeatures] = useState<AdminFeature[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [message, setMessage] = useState('Loading…');
  async function load() {
    try { const [body, csrf] = await Promise.all([getJson<{ features: AdminFeature[] }>('/api/admin/features'), getAdminCsrf()]); setFeatures(body.features); setCsrfToken(csrf); setMessage(''); }
    catch { setMessage('Feature settings are unavailable.'); }
  }
  useEffect(() => { void load(); }, []);
  async function save(next: AdminFeature[]) {
    setMessage('Saving…');
    const response = await fetch('/api/admin/features/save', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ features: Object.fromEntries(next.map((feature) => [feature.key, feature.enabled])) }) });
    if (!response.ok) { setMessage('Feature settings could not be saved.'); return; }
    setFeatures(next); setMessage('Saved.');
  }
  if (message && features.length === 0) return <section className="content-panel" aria-labelledby="admin-features-heading"><h2 id="admin-features-heading">Feature flags</h2><p className={message === 'Loading…' ? 'status' : 'error'} role={message === 'Loading…' ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-features-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-features-heading">Feature flags</h2><p className="muted">Disabling a feature affects new workflows; existing published content remains available.</p></div><form className="page-list" onSubmit={(event) => { event.preventDefault(); void save(features); }}>{features.map((feature) => <label className="page-card checkbox-label" key={feature.key}><input type="checkbox" checked={feature.enabled} disabled={feature.requires.some((key) => features.find((item) => item.key === key)?.enabled === false)} onChange={(event) => setFeatures((current) => current.map((item) => item.key === feature.key ? { ...item, enabled: event.target.checked } : item))} /> <span><strong>{feature.label}</strong><small>{feature.key}{feature.requires.length ? ` · requires ${feature.requires.join(', ')}` : ''}</small></span></label>)}<button className="button" type="submit">Save feature flags</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form></section>;
}

function AdminPublicCopyView() {
  const [copy, setCopy] = useState('{}');
  const [csrfToken, setCsrfToken] = useState('');
  const [message, setMessage] = useState('Loading…');
  useEffect(() => { void Promise.all([getJson<{ copy: Record<string, unknown> }>('/api/admin/public-copy'), getAdminCsrf()]).then(([body, csrf]) => { setCopy(JSON.stringify(body.copy, null, 2)); setCsrfToken(csrf); setMessage(''); }).catch(() => setMessage('Public copy is unavailable.')); }, []);
  async function save(event: React.FormEvent) { event.preventDefault(); let parsed: unknown; try { parsed = JSON.parse(copy); } catch { setMessage('Enter valid JSON before saving.'); return; } if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) { setMessage('Public copy must be a JSON object.'); return; } setMessage('Saving…'); const response = await fetch('/api/admin/public-copy/save', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ copy: parsed }) }); setMessage(response.ok ? 'Saved.' : 'Public copy could not be saved.'); }
  return <section className="content-panel admin-pages" aria-labelledby="admin-public-copy-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-public-copy-heading">Public copy</h2><p className="muted">Edit the existing portfolio and public-art copy JSON without changing the database shape.</p></div>{message === 'Loading…' || (message !== '' && copy === '{}') ? <p className={message === 'Loading…' ? 'status' : 'error'} role={message === 'Loading…' ? 'status' : 'alert'}>{message}</p> : <form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Copy JSON<textarea required rows={24} value={copy} onChange={(event) => setCopy(event.target.value)} spellCheck={false} /></label><button className="button" type="submit">Save public copy</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form>}</section>;
}

type AdminUser = { id: string; name: string | null; username: string | null; email: string | null; bio: string; website: string | null; image: string | null; role: string; status: string };

function AdminUserProfilesView() {
  const [users, setUsers] = useState<AdminUser[]>([]); const [selectedId, setSelectedId] = useState<string | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [draft, setDraft] = useState({ name: '', username: '', email: '', bio: '', website: '' }); const [message, setMessage] = useState('Loading users…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ users: AdminUser[] }>('/api/admin/users?limit=100'), getAdminCsrf()]); setUsers(body.users); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && body.users.some((user) => user.id === current) ? current : body.users[0]?.id || null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage users.' : 'Users could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const selected = users.find((user) => user.id === selectedId) || null;
  useEffect(() => { if (selected) setDraft({ name: selected.name || '', username: selected.username || '', email: selected.email || '', bio: selected.bio || '', website: selected.website || '' }); }, [selected]);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken || !selectedId) return; setMessage('Saving…'); const response = await fetch(`/api/admin/users/${selectedId}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(draft) }); if (!response.ok) { setMessage(response.status === 422 ? 'Please check the user fields and try again.' : 'User profile could not be saved.'); return; } await load(); setMessage('Saved.'); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-users-heading"><h2 id="admin-users-heading">User profiles</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-users-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-users-heading">User profiles</h2></div><div className="admin-layout"><aside><ol className="item-list">{users.map((user) => <li key={user.id}><button className="text-button" type="button" onClick={() => setSelectedId(user.id)} aria-current={selectedId === user.id ? 'page' : undefined}>{user.name || user.username || user.id} <small>({user.role})</small></button></li>)}</ol></aside>{selected ? <form className="admin-form page-card" onSubmit={(event) => void save(event)}><p className="muted">ID: {selected.id} · {selected.status} · role: {selected.role}</p><label>Name<input maxLength={255} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label><label>Username<input maxLength={255} value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })} /></label><label>Email<input type="email" maxLength={320} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label><label>Bio<textarea maxLength={500} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} /></label><label>Website<input type="url" maxLength={2048} value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} /></label><button className="button" type="submit">Save user</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role="status">{message}</p>}</form> : <p className="empty-state">No users are available.</p>}</div></section>;
}

type AdminAiProfile = { id: number; userId: string; userName: string | null; vendor: string; profileName: string; endpointKind: string | null; enabled: boolean; capabilities: string; model: string | null };
type AdminAiKey = { id: number; userId: string; vendor: string; configured: boolean; createdAt: string | null; updatedAt: string | null };

function AdminAiKeysView() {
  const [keys, setKeys] = useState<AdminAiKey[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [userId, setUserId] = useState(''); const [vendor, setVendor] = useState(''); const [apiKey, setApiKey] = useState(''); const [selectedId, setSelectedId] = useState<number | null>(null); const [message, setMessage] = useState('Loading encrypted keys…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ keys: AdminAiKey[] }>('/api/admin/ai-keys?limit=100'), getAdminCsrf()]); setKeys(body.keys); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage AI keys.' : 'Encrypted keys could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving encrypted key…'); const endpoint = selectedId ? `/api/admin/ai-keys/${selectedId}/edit` : '/api/admin/ai-keys/create'; const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ userId, vendor, apiKey }) }); if (!response.ok) { setMessage(response.status === 409 ? 'Configure AI_SETTINGS_ENCRYPTION_KEY before storing keys.' : 'AI key could not be saved.'); return; } setApiKey(''); setSelectedId(null); await load(); setMessage('Encrypted key saved.'); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this encrypted key?')) return; const response = await fetch(`/api/admin/ai-keys/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('AI key could not be deleted.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-ai-keys-heading"><h2 id="admin-ai-keys-heading">AI keys</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-ai-keys-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-ai-keys-heading">Encrypted AI keys</h2><p className="muted">Stored keys are never displayed. Replacing a key requires entering it again.</p></div><div className="page-list">{keys.length === 0 ? <p className="empty-state">No encrypted keys are configured.</p> : keys.map((item) => <article className="page-card" key={item.id}><h3>{item.vendor}</h3><p>User: {item.userId} · {item.configured ? 'Configured' : 'Missing'}</p><button className="button secondary-button" type="button" onClick={() => { setSelectedId(item.id); setUserId(item.userId); setVendor(item.vendor); setApiKey(''); }}>Replace key</button> <button className="button danger-button" type="button" onClick={() => void remove(item.id)}>Delete key</button></article>)}</div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Replace key' : 'Add key'}</h3>{!selectedId && <label>User ID<input required maxLength={255} value={userId} onChange={(event) => setUserId(event.target.value)} /></label>}<label>Vendor<input required maxLength={64} value={vendor} onChange={(event) => setVendor(event.target.value)} /></label><label>API key<input required type="password" maxLength={4096} value={apiKey} onChange={(event) => setApiKey(event.target.value)} autoComplete="new-password" /></label><button className="button" type="submit">{selectedId ? 'Replace encrypted key' : 'Store encrypted key'}</button>{message && <p className={message.includes('saved') ? 'status' : 'error'} role="status">{message}</p>}</form></section>;
}

type AdminAiPersona = { id: number; userId: string | null; name: string; systemPrompt: string };

function AdminAiPersonasView() {
  const [personas, setPersonas] = useState<AdminAiPersona[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [name, setName] = useState(''); const [systemPrompt, setSystemPrompt] = useState(''); const [message, setMessage] = useState('Loading personas…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ personas: AdminAiPersona[] }>('/api/admin/ai-personas?limit=100'), getAdminCsrf()]); setPersonas(body.personas); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage personas.' : 'AI personas could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function select(persona: AdminAiPersona) { setSelectedId(persona.id); setName(persona.name); setSystemPrompt(persona.systemPrompt); }
  function clear() { setSelectedId(null); setName(''); setSystemPrompt(''); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const endpoint = selectedId ? `/api/admin/ai-personas/${selectedId}/edit` : '/api/admin/ai-personas/create'; const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, systemPrompt }) }); if (!response.ok) { setMessage('AI persona could not be saved.'); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this AI persona?')) return; const response = await fetch(`/api/admin/ai-personas/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('AI persona could not be deleted.'); return; } clear(); await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-ai-personas-heading"><h2 id="admin-ai-personas-heading">AI personas</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-ai-personas-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-ai-personas-heading">AI personas</h2></div><div className="admin-layout"><aside><ol className="item-list">{personas.map((persona) => <li key={persona.id}><button className="text-button" type="button" onClick={() => select(persona)} aria-current={selectedId === persona.id ? 'page' : undefined}>{persona.name}</button></li>)}</ol><button className="button" type="button" onClick={clear}>New persona</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Name<input required maxLength={128} value={name} onChange={(event) => setName(event.target.value)} /></label><label>System prompt<textarea required maxLength={4000} value={systemPrompt} onChange={(event) => setSystemPrompt(event.target.value)} /></label><button className="button" type="submit">{selectedId ? 'Save persona' : 'Create persona'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Delete persona</button>}{message && <p className={message === 'Saving…' ? 'status' : 'error'} role="status">{message}</p>}</form></div></section>;
}

type AdminPlatformConnection = { id: number; userId: string | null; userName: string | null; platform: string; accessTokenConfigured: boolean; refreshTokenConfigured: boolean; expiresAt: string | null; metadata: Record<string, unknown>; enabled: boolean };

function AdminPlatformConnectionsView() {
  const [connections, setConnections] = useState<AdminPlatformConnection[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [draft, setDraft] = useState({ userId: '', platform: '', metadata: '{}', enabled: true }); const [message, setMessage] = useState('Loading platform connections…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ connections: AdminPlatformConnection[] }>('/api/admin/platform-connections?limit=100'), getAdminCsrf()]); setConnections(body.connections); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage platform connections.' : 'Platform connections could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setDraft({ userId: '', platform: '', metadata: '{}', enabled: true }); }
  function select(connection: AdminPlatformConnection) { setSelectedId(connection.id); setDraft({ userId: connection.userId || '', platform: connection.platform, metadata: JSON.stringify(connection.metadata, null, 2), enabled: connection.enabled }); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const endpoint = selectedId ? `/api/admin/platform-connections/${selectedId}/edit` : '/api/admin/platform-connections/create'; const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ...draft, userId: draft.userId || null }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save connection (${body.error || response.status}).`); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this platform connection?')) return; const response = await fetch(`/api/admin/platform-connections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('Platform connection could not be deleted.'); return; } clear(); await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-platform-connections-heading"><h2 id="admin-platform-connections-heading">Platform connections</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-platform-connections-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-platform-connections-heading">Platform connections</h2><p className="muted">Local connection metadata only. OAuth authorization, token refresh, and syndication publishing remain separate operations.</p></div><div className="admin-layout"><aside><ol className="item-list">{connections.map((connection) => <li key={connection.id}><button className="text-button" type="button" onClick={() => select(connection)} aria-current={selectedId === connection.id ? 'page' : undefined}>{connection.platform} <small>({connection.enabled ? 'enabled' : 'disabled'})</small></button></li>)}</ol><button className="button" type="button" onClick={clear}>New connection</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Platform<input required maxLength={64} pattern="[a-z0-9][a-z0-9_-]*" value={draft.platform} onChange={(event) => setDraft({ ...draft, platform: event.target.value })} placeholder="bluesky" /></label><label>User ID<input maxLength={255} value={draft.userId} onChange={(event) => setDraft({ ...draft, userId: event.target.value })} /></label><label>Metadata JSON<textarea required maxLength={10000} value={draft.metadata} onChange={(event) => setDraft({ ...draft, metadata: event.target.value })} /></label><label className="checkbox-label"><input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} /> Enabled</label><button className="button" type="submit">{selectedId ? 'Save connection' : 'Create connection'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Delete connection</button>}{message && <p className={message === 'Saving…' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p><a href="/admin">Return to administration</a></p></section>;
}

type AdminOAuthApp = { id: number; platform: string; clientIdConfigured: boolean; clientSecretConfigured: boolean; blogUrl: string | null };
type AdminSyndication = { id: number; postId: number; postTitle: string | null; platformConnectionId: number; platform: string | null; status: string; externalUrl: string | null; errorMessage: string | null };

function AdminPlatformIntegrationsInventory() {
  const [apps, setApps] = useState<AdminOAuthApp[]>([]); const [syndications, setSyndications] = useState<AdminSyndication[]>([]); const [message, setMessage] = useState('Loading integration inventory…');
  useEffect(() => { void Promise.all([getJson<{ apps: AdminOAuthApp[] }>('/api/admin/platform-oauth-apps?limit=100'), getJson<{ syndications: AdminSyndication[] }>('/api/admin/post-syndications?limit=100')]).then(([oauth, syndication]) => { setApps(oauth.apps); setSyndications(syndication.syndications); setMessage(''); }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view integrations.' : 'Integration inventory could not be loaded.')); }, []);
  if (message) return <section className="content-panel"><h2>Integration inventory</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  return <><section className="content-panel admin-pages"><div className="section-heading"><p className="eyebrow">Administration</p><h2>OAuth application inventory</h2><p className="muted">Client credentials are never returned; only configuration status is shown.</p></div>{apps.length === 0 ? <p className="empty-state">No OAuth applications are configured.</p> : <div className="page-list">{apps.map((item) => <article className="page-card" key={item.id}><h3>{item.platform}</h3><p>{item.clientIdConfigured ? 'Client ID configured' : 'Client ID missing'} · {item.clientSecretConfigured ? 'Client secret configured' : 'Client secret missing'}</p>{item.blogUrl && <p>{item.blogUrl}</p>}</article>)}</div>}</section><section className="content-panel admin-pages"><div className="section-heading"><p className="eyebrow">Administration</p><h2>Syndication history</h2><p className="muted">Read-only local history. Publishing and provider calls remain separate.</p></div>{syndications.length === 0 ? <p className="empty-state">No syndication records are available.</p> : <div className="page-list">{syndications.map((item) => <article className="page-card" key={item.id}><h3>{item.postTitle || `Post #${item.id}`}</h3><p>{item.platform || 'Unknown platform'} · {item.status}</p>{item.externalUrl && <p><a href={item.externalUrl} rel="noreferrer">External record</a></p>}{item.errorMessage && <p className="error">{item.errorMessage}</p>}</article>)}</div>}</section></>;
}

function AdminSyndicationRecordForm() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null); const [postId, setPostId] = useState(''); const [platformConnectionId, setPlatformConnectionId] = useState(''); const [status, setStatus] = useState<'pending' | 'failed'>('pending'); const [message, setMessage] = useState('');
  useEffect(() => { void getAdminCsrf().then(setCsrfToken).catch(() => setMessage('An administrator session is required to manage syndication records.')); }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving local record…'); const response = await fetch('/api/admin/post-syndications/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ postId: Number(postId), platformConnectionId: Number(platformConnectionId), status }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Record could not be saved (${body.error || response.status}).`); return; } setMessage('Local syndication record created.'); setPostId(''); setPlatformConnectionId(''); }
  if (!csrfToken) return message ? <section className="content-panel"><p className="error" role="alert">{message}</p></section> : null;
  return <section className="content-panel"><div className="section-heading"><p className="eyebrow">Administration</p><h2>Create local syndication record</h2><p className="muted">This records local state only; it does not publish to a provider.</p></div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Post ID<input required type="number" min="1" value={postId} onChange={(event) => setPostId(event.target.value)} /></label><label>Platform connection ID<input required type="number" min="1" value={platformConnectionId} onChange={(event) => setPlatformConnectionId(event.target.value)} /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as 'pending' | 'failed')}><option value="pending">Pending</option><option value="failed">Failed</option></select></label><button className="button" type="submit">Create local record</button>{message && <p className={message.startsWith('Local') ? 'status' : 'error'} role="status">{message}</p>}</form></section>;
}

function AdminSyndicationDeleteList() {
  const [items, setItems] = useState<AdminSyndication[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading local records…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ syndications: AdminSyndication[] }>('/api/admin/post-syndications?limit=100'), getAdminCsrf()]); setItems(body.syndications); setCsrfToken(csrf); setMessage(''); } catch { setMessage('Local syndication records could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this local syndication record?')) return; const response = await fetch(`/api/admin/post-syndications/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The local record could not be deleted.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel"><p className="error" role="alert">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel"><h2>Manage local syndication records</h2>{items.length === 0 ? <p className="empty-state">No local syndication records.</p> : <ul className="item-list">{items.map((item) => <li key={item.id}>{item.postTitle || `Post #${item.postId}`} · {item.platform || `Connection #${item.platformConnectionId}`} · {item.status} <button className="button danger-button" type="button" onClick={() => void remove(item.id)}>Delete</button></li>)}</ul>}</section>;
}

function AdminReactionsInventory() {
  const [items, setItems] = useState<Array<{ id: number; postTitle: string | null; userName: string | null; type: string; createdAt: string | null }>>([]); const [message, setMessage] = useState('Loading reactions…');
  useEffect(() => { void getJson<{ reactions: typeof items }>('/api/admin/reactions?limit=100').then((body) => { setItems(body.reactions); setMessage(''); }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view reactions.' : 'Reactions could not be loaded.')); }, []);
  if (message) return <section className="content-panel"><h2>Reaction inventory</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  return <section className="content-panel"><h2>Reaction inventory</h2>{items.length === 0 ? <p className="empty-state">No reactions are available.</p> : <ul className="item-list">{items.map((item) => <li key={item.id}>{item.type} · {item.postTitle || 'Unknown post'} · {item.userName || 'Unknown user'}{item.createdAt ? ` · ${item.createdAt}` : ''}</li>)}</ul>}<p className="muted">The legacy reaction action is destructive deletion; this rewrite currently provides the read-side moderation inventory.</p></section>;
}

function AdminReactionModeration() {
  const [items, setItems] = useState<Array<{ id: number; postTitle: string | null; userName: string | null; type: string }>>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading reaction moderation…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ reactions: typeof items }>('/api/admin/reactions?limit=100'), getAdminCsrf()]); setItems(body.reactions); setCsrfToken(csrf); setMessage(''); } catch { setMessage('Reaction moderation could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this reaction permanently?')) return; const response = await fetch(`/admin/reactions/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('Reaction could not be deleted.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel"><p className="error" role="alert">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel"><h2>Moderate reactions</h2>{items.length === 0 ? <p className="empty-state">No reactions are available.</p> : <ul className="item-list">{items.map((item) => <li key={item.id}>{item.type} · {item.postTitle || 'Unknown post'} · {item.userName || 'Unknown user'} <button className="button danger-button" type="button" onClick={() => void remove(item.id)}>Delete</button></li>)}</ul>}</section>;
}

function AdminPlatformOAuthAppForm() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null); const [platform, setPlatform] = useState(''); const [clientId, setClientId] = useState(''); const [clientSecret, setClientSecret] = useState(''); const [blogUrl, setBlogUrl] = useState(''); const [message, setMessage] = useState('');
  useEffect(() => { void getAdminCsrf().then(setCsrfToken).catch(() => setMessage('An administrator session is required to manage OAuth applications.')); }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving encrypted credentials…'); const response = await fetch('/api/admin/platform-oauth-apps', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ platform, clientId, clientSecret, blogUrl: blogUrl || null }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`OAuth application could not be saved (${body.error || response.status}).`); return; } setClientId(''); setClientSecret(''); setMessage('OAuth application saved with encrypted credentials.'); }
  if (!csrfToken) return message ? <section className="content-panel"><p className="error" role="alert">{message}</p></section> : null;
  return <section className="content-panel"><div className="section-heading"><p className="eyebrow">Administration</p><h2>Configure OAuth application</h2><p className="muted">Credentials are encrypted before storage and are never returned to the browser.</p></div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Platform<input required maxLength={32} pattern="[a-z0-9][a-z0-9_-]*" value={platform} onChange={(event) => setPlatform(event.target.value)} /></label><label>Client ID<input required maxLength={4096} value={clientId} onChange={(event) => setClientId(event.target.value)} /></label><label>Client secret<input required type="password" maxLength={4096} value={clientSecret} onChange={(event) => setClientSecret(event.target.value)} autoComplete="new-password" /></label><label>Blog URL<input type="url" maxLength={500} value={blogUrl} onChange={(event) => setBlogUrl(event.target.value)} /></label><button className="button" type="submit">Save encrypted OAuth app</button>{message && <p className={message.startsWith('OAuth application saved') ? 'status' : 'error'} role="status">{message}</p>}</form></section>;
}

function AdminAiVendorPreferencesView() {
  const [profiles, setProfiles] = useState<AdminAiProfile[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [preferences, setPreferences] = useState({ artPieceProfileId: '', textImproveProfileId: '', altTextProfileId: '', themeDefaultProfileId: '' }); const [message, setMessage] = useState('Loading AI preferences…');
  const load = useCallback(async () => { try { const [profileBody, preferenceBody, csrf] = await Promise.all([getJson<{ profiles: AdminAiProfile[] }>('/api/admin/ai-profiles?limit=100'), getJson<{ preferences: { artPieceProfileId: number | null; textImproveProfileId: number | null; altTextProfileId: number | null; themeDefaultProfileId: number | null } }>('/api/admin/ai-vendor-preferences'), getAdminCsrf()]); setProfiles(profileBody.profiles); const value = preferenceBody.preferences; setPreferences({ artPieceProfileId: value.artPieceProfileId ? String(value.artPieceProfileId) : '', textImproveProfileId: value.textImproveProfileId ? String(value.textImproveProfileId) : '', altTextProfileId: value.altTextProfileId ? String(value.altTextProfileId) : '', themeDefaultProfileId: value.themeDefaultProfileId ? String(value.themeDefaultProfileId) : '' }); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage AI preferences.' : 'AI preferences could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch('/admin/ai-settings/vendor', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ preferredArtPieceProfileId: preferences.artPieceProfileId || null, preferredTextImproveProfileId: preferences.textImproveProfileId || null, preferredAltTextProfileId: preferences.altTextProfileId || null, aiThemeDefaultProfileId: preferences.themeDefaultProfileId || null }) }); const body = await response.json() as { error?: string }; setMessage(response.ok ? 'AI preferences saved.' : `Could not save AI preferences (${body.error || response.status}).`); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-ai-preferences-heading"><h2 id="admin-ai-preferences-heading">AI vendor preferences</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const options = <><option value="">Not selected</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.profileName} · {profile.vendor}</option>)}</>;
  return <section className="content-panel page-card" aria-labelledby="admin-ai-preferences-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-ai-preferences-heading">AI vendor preferences</h2><p className="muted">Choose local profile defaults. Provider calls remain separate from this configuration.</p></div><form className="admin-form" onSubmit={(event) => void save(event)}><label>Art piece generation<select value={preferences.artPieceProfileId} onChange={(event) => setPreferences({ ...preferences, artPieceProfileId: event.target.value })}>{options}</select></label><label>Text improvement<select value={preferences.textImproveProfileId} onChange={(event) => setPreferences({ ...preferences, textImproveProfileId: event.target.value })}>{options}</select></label><label>Alt text generation<select value={preferences.altTextProfileId} onChange={(event) => setPreferences({ ...preferences, altTextProfileId: event.target.value })}>{options}</select></label><label>Theme generation<select value={preferences.themeDefaultProfileId} onChange={(event) => setPreferences({ ...preferences, themeDefaultProfileId: event.target.value })}>{options}</select></label><button className="button" type="submit">Save AI preferences</button>{message && <p className={message === 'AI preferences saved.' ? 'status' : 'error'} role="status">{message}</p>}</form></section>;
}

function AdminAiSettingsView() {
  const [profiles, setProfiles] = useState<AdminAiProfile[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [draft, setDraft] = useState({ userId: '', vendor: '', profileName: 'Default', endpointKind: '', capabilities: 'text,code', model: '', enabled: true }); const [message, setMessage] = useState('Loading AI profiles…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ profiles: AdminAiProfile[]; available: boolean }>('/api/admin/ai-profiles?limit=100'), getAdminCsrf()]); setProfiles(body.profiles); setCsrfToken(csrf); setMessage(body.available ? '' : 'The AI profile table is not available in this database.'); setSelectedId((current) => current && body.profiles.some((profile) => profile.id === current) ? current : null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage AI profiles.' : 'AI profiles could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const selected = profiles.find((profile) => profile.id === selectedId) || null;
  useEffect(() => { if (selected) setDraft({ userId: selected.userId, vendor: selected.vendor, profileName: selected.profileName, endpointKind: selected.endpointKind || '', capabilities: selected.capabilities, model: selected.model || '', enabled: selected.enabled }); }, [selected]);
  function clear() { setSelectedId(null); setDraft({ userId: '', vendor: '', profileName: 'Default', endpointKind: '', capabilities: 'text,code', model: '', enabled: true }); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const endpoint = selectedId ? `/api/admin/ai-profiles/${selectedId}/edit` : '/api/admin/ai-profiles/create'; const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(draft) }); if (!response.ok) { setMessage('AI profile could not be saved.'); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this AI profile?')) return; const response = await fetch(`/api/admin/ai-profiles/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('AI profile could not be deleted.'); return; } clear(); await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-ai-heading"><h2 id="admin-ai-heading">AI settings</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-ai-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-ai-heading">AI settings</h2><p className="muted">Profile metadata only; API keys and provider calls are separate boundaries.</p></div><div className="admin-layout"><aside><ol className="item-list">{profiles.map((profile) => <li key={profile.id}><button className="text-button" type="button" onClick={() => setSelectedId(profile.id)} aria-current={selectedId === profile.id ? 'page' : undefined}>{profile.profileName} · {profile.vendor}</button></li>)}</ol><button className="button" type="button" onClick={clear}>New profile</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>User ID<input required maxLength={255} value={draft.userId} onChange={(event) => setDraft({ ...draft, userId: event.target.value })} /></label><label>Vendor<input required maxLength={64} value={draft.vendor} onChange={(event) => setDraft({ ...draft, vendor: event.target.value })} /></label><label>Profile name<input maxLength={255} value={draft.profileName} onChange={(event) => setDraft({ ...draft, profileName: event.target.value })} /></label><label>Endpoint kind<input maxLength={64} value={draft.endpointKind} onChange={(event) => setDraft({ ...draft, endpointKind: event.target.value })} /></label><label>Capabilities<input required maxLength={255} value={draft.capabilities} onChange={(event) => setDraft({ ...draft, capabilities: event.target.value })} placeholder="text,code,vision" /></label><label>Model<input maxLength={255} value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} /></label><label className="checkbox-label"><input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} /> Enabled</label><button className="button" type="submit">{selectedId ? 'Save profile' : 'Create profile'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Delete profile</button>}{message && <p className={message === 'Saving…' ? 'status' : 'error'} role="status">{message}</p>}</form></div></section>;
}

type AdminPageDraft = {
  title: string;
  slug: string;
  description: string;
  status: 'draft' | 'published';
  navLabel: string;
  showInNav: boolean;
  sortOrder: number;
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  expectedUpdatedAt: string | null;
};

function pageDraft(page?: Page | null): AdminPageDraft {
  return {
    title: page?.title || '',
    slug: page?.slug || '',
    description: page?.description || '',
    status: page?.status === 'published' ? 'published' : 'draft',
    navLabel: page?.navLabel || '',
    showInNav: page?.showInNav === true,
    sortOrder: 0,
    metaTitle: page?.meta?.title || '',
    metaDescription: page?.meta?.description || '',
    ogTitle: page?.meta?.ogTitle || '',
    ogDescription: page?.meta?.ogDescription || '',
    ogImage: page?.meta?.ogImage || '',
    expectedUpdatedAt: page?.updatedAt || null,
  };
}

async function getAdminCsrf(): Promise<string> {
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!response.ok) throw new Error('authentication_required');
  const body = await response.json() as { csrfToken?: string };
  if (!body.csrfToken) throw new Error('csrf_unavailable');
  return body.csrfToken;
}

function AdminPageForm({ page, csrfToken, onSaved }: { page: Page | null; csrfToken: string; onSaved: () => void }) {
  const [draft, setDraft] = useState<AdminPageDraft>(() => pageDraft(page));
  const [message, setMessage] = useState('');
  useEffect(() => { setDraft(pageDraft(page)); setMessage(''); }, [page?.id]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('Saving…');
    const endpoint = page ? `/api/admin/pages/${page.id}/edit` : '/api/admin/pages/create';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: JSON.stringify(draft),
    });
    const body = await response.json() as { error?: string };
    if (!response.ok) {
      setMessage(body.error === 'protected_page' ? 'This system page is protected.' : body.error === 'page_conflict' ? 'This page changed elsewhere. Reload it before saving.' : `Could not save page (${body.error || response.status}).`);
      return;
    }
    setMessage('Saved.');
    onSaved();
  }

  return <form className="admin-form page-card" onSubmit={(event) => void save(event)}>
    <h3>{page ? `Edit: ${page.title}` : 'Create page'}</h3>
    <label>Title<input required maxLength={255} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
    <label>Slug<input required maxLength={255} pattern="[A-Za-z0-9-]+" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} /></label>
    <label>Description<textarea maxLength={100000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
    <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminPageDraft['status'] })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
    <label>Navigation label<input maxLength={255} value={draft.navLabel} onChange={(event) => setDraft({ ...draft, navLabel: event.target.value })} /></label>
    <label className="checkbox-label"><input type="checkbox" checked={draft.showInNav} onChange={(event) => setDraft({ ...draft, showInNav: event.target.checked })} /> Show in navigation</label>
    <label>Sort order<input type="number" value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} /></label>
    <details><summary>Search and social metadata</summary><label>Meta title<input maxLength={255} value={draft.metaTitle} onChange={(event) => setDraft({ ...draft, metaTitle: event.target.value })} /></label><label>Meta description<textarea maxLength={320} value={draft.metaDescription} onChange={(event) => setDraft({ ...draft, metaDescription: event.target.value })} /></label><label>Open Graph title<input maxLength={255} value={draft.ogTitle} onChange={(event) => setDraft({ ...draft, ogTitle: event.target.value })} /></label><label>Open Graph description<textarea maxLength={320} value={draft.ogDescription} onChange={(event) => setDraft({ ...draft, ogDescription: event.target.value })} /></label><label>Open Graph image URL<input maxLength={500} type="url" value={draft.ogImage} onChange={(event) => setDraft({ ...draft, ogImage: event.target.value })} /></label></details>
    <button className="button" type="submit">{page ? 'Save page' : 'Create page'}</button>
    {message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}
  </form>;
}

function AdminPageSections({ page, csrfToken, forms, onChanged }: { page: Page; csrfToken: string; forms: AdminForm[]; onChanged: () => void }) {
  const [heading, setHeading] = useState('');
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');

  async function submitSection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('Saving…');
    const response = await fetch(`/api/admin/pages/${page.id}/sections/create`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: JSON.stringify({ heading, content, sectionKind: 'content', formId: null, sortOrder: page.sections.length }),
    });
    if (!response.ok) { setMessage('Could not add section.'); return; }
    setHeading(''); setContent(''); setMessage('Section added.'); onChanged();
  }

  async function removeSection(id: number) {
    const response = await fetch(`/api/admin/pages/sections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('Required sections cannot be removed.'); return; }
    setMessage('Section removed.'); onChanged();
  }

  async function editSection(event: React.FormEvent<HTMLFormElement>, section: PageSection) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const sectionKind = String(formData.get('sectionKind') || 'content') === 'form' ? 'form' : 'content';
    const formIdValue = String(formData.get('formId') || '');
    const response = await fetch(`/api/admin/pages/sections/${section.id}/edit`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ heading: String(formData.get('heading') || ''), content: String(formData.get('content') || ''), wrapperClass: section.wrapperClass, sectionKind, formId: sectionKind === 'form' ? formIdValue : null }) });
    setMessage(response.ok ? 'Section saved.' : 'Could not save section.');
    if (response.ok) onChanged();
  }

  async function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= page.sections.length) return;
    const ids = page.sections.map((section) => section.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const response = await fetch(`/api/admin/pages/${page.id}/sections/reorder`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) });
    setMessage(response.ok ? 'Sections reordered.' : 'Could not reorder sections.');
    if (response.ok) onChanged();
  }

  return <section className="page-card admin-sections" aria-labelledby={`sections-${page.id}`}>
    <h3 id={`sections-${page.id}`}>Sections</h3>
    {page.sections.map((section, index) => <article className="managed-section" key={section.id}><form className="admin-form" onSubmit={(event) => void editSection(event, section)}><label>Heading<input name="heading" maxLength={255} defaultValue={section.heading || ''} /></label><label>Section type<select name="sectionKind" defaultValue={section.sectionKind || 'content'}><option value="content">Content</option><option value="form">Managed form</option></select></label><label>Managed form<select name="formId" defaultValue={section.formId ? String(section.formId) : ''}><option value="">Select a form</option>{forms.map((form) => <option key={form.id} value={form.id}>{form.title}</option>)}</select></label><label>Content<textarea name="content" maxLength={500000} required defaultValue={section.contentHtml ?? section.content} /></label><button className="button" type="submit">Save section</button></form><button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void moveSection(index, -1)}>Move up</button><button className="button secondary-button" type="button" disabled={index === page.sections.length - 1} onClick={() => void moveSection(index, 1)}>Move down</button><button className="button secondary-button" type="button" onClick={() => void removeSection(section.id)}>Remove section</button></article>)}
    <form className="admin-form" onSubmit={(event) => void submitSection(event)}><h4>Add section</h4><label>Heading<input maxLength={255} value={heading} onChange={(event) => setHeading(event.target.value)} /></label><label>Content<textarea maxLength={500000} required value={content} onChange={(event) => setContent(event.target.value)} /></label><p className="muted">New sections start as content sections. Save a section as a managed form after adding it.</p><button className="button" type="submit">Add section</button></form>
    {message && <p className="status" role="status">{message}</p>}
  </section>;
}

function AdminNavigationManager({ items, csrfToken, onChanged }: { items: NavigationItem[]; csrfToken: string; onChanged: () => void }) {
  const [message, setMessage] = useState('');
  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const ids = items.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const response = await fetch('/api/admin/navigation/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) });
    setMessage(response.ok ? 'Navigation reordered.' : 'Could not reorder navigation.');
    if (response.ok) onChanged();
  }
  async function toggle(item: NavigationItem) {
    const response = await fetch(`/api/admin/navigation/${item.id}/toggle`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    setMessage(response.ok ? 'Navigation visibility updated.' : 'Could not update navigation visibility.');
    if (response.ok) onChanged();
  }
  return <section className="page-card admin-sections" aria-labelledby="admin-navigation-heading"><h3 id="admin-navigation-heading">Navigation order</h3>{items.length === 0 ? <p className="empty-state">No navigation items are configured.</p> : <ol className="item-list">{items.map((item, index) => <li key={item.id}><strong>{item.label || item.url}</strong> <small>{item.isVisible === false ? '(hidden)' : item.url}</small> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === items.length - 1} onClick={() => void move(index, 1)}>Down</button> <button className="button secondary-button" type="button" onClick={() => void toggle(item)}>{item.isVisible === false ? 'Show' : 'Hide'}</button></li>)}</ol>}{message && <p className="status" role="status">{message}</p>}</section>;
}

function AdminPagesView() {
  const [pages, setPages] = useState<Page[]>([]);
  const [navigation, setNavigation] = useState<NavigationItem[]>([]);
  const [forms, setForms] = useState<AdminForm[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading page editor…');

  const load = useCallback(async () => {
    try {
      const [pageBody, navigationBody, formBody, csrf] = await Promise.all([getJson<{ pages: Page[] }>('/api/admin/pages'), getJson<{ navigation: NavigationItem[] }>('/api/admin/navigation'), getJson<{ forms: AdminForm[] }>('/api/admin/forms'), getAdminCsrf()]);
      setPages(pageBody.pages); setNavigation(navigationBody.navigation); setForms(formBody.forms); setCsrfToken(csrf); setMessage('');
      setSelectedId((current) => current && pageBody.pages.some((page) => page.id === current) ? current : pageBody.pages[0]?.id || null);
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit pages.' : 'The page editor could not be loaded.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function deletePage(id: number) {
    if (!csrfToken || !window.confirm('Move this page to trash?')) return;
    const response = await fetch(`/api/admin/pages/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('This page is protected or could not be deleted.'); return; }
    await load();
  }

  if (message) return <section className="content-panel" aria-labelledby="admin-pages-heading"><h2 id="admin-pages-heading">Page editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const selected = pages.find((page) => page.id === selectedId) || null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-pages-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-pages-heading">Page editor</h2></div><AdminSiteSettingsView /><AdminNavigationManager items={navigation} csrfToken={csrfToken} onChanged={() => void load()} /><div className="admin-layout"><aside><h3>Pages</h3><ul className="item-list">{pages.map((page) => <li key={page.id}><button className="text-button" type="button" onClick={() => setSelectedId(page.id)} aria-current={selected?.id === page.id ? 'page' : undefined}>{page.title} <small>({page.slug})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New page</button></aside><div><AdminPageForm page={selected} csrfToken={csrfToken} onSaved={() => void load()} />{selected && <><AdminPageSections page={selected} forms={forms} csrfToken={csrfToken} onChanged={() => void load()} /><button className="button danger-button" type="button" onClick={() => void deletePage(selected.id)}>Move page to trash</button></>}</div></div><p><a href="/">Return to site</a></p></section>;
}

type AdminPostDraft = { title: string; content: string; contentFormat: 'plain' | 'html'; status: 'draft' | 'published' | 'scheduled'; scheduledAt: string; featuredImageUrl: string; categoryIds: number[] };

function postDraft(post?: BlogPost | null): AdminPostDraft {
  return { title: post?.title || '', content: post?.content || '', contentFormat: post?.contentFormat || 'plain', status: post?.status === 'published' || post?.status === 'scheduled' ? post.status : 'draft', scheduledAt: post?.scheduledAt || '', featuredImageUrl: post?.featuredImageUrl || '', categoryIds: post?.categories.flatMap((category) => category.id ? [category.id] : []) || [] };
}

function AdminPostForm({ post, csrfToken, categories, media, onSaved }: { post: BlogPost | null; csrfToken: string; categories: BlogCategory[]; media: AdminMedia[]; onSaved: () => void }) {
  const [draft, setDraft] = useState<AdminPostDraft>(() => postDraft(post));
  const [message, setMessage] = useState('');
  useEffect(() => { setDraft(postDraft(post)); setMessage(''); }, [post?.id]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('Saving…');
    const response = await fetch(post ? `/api/admin/posts/${post.id}/edit` : '/api/admin/posts/create', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ...draft, scheduledAt: draft.scheduledAt || null, featuredImageUrl: draft.featuredImageUrl || null }),
    });
    const body = await response.json() as { error?: string; post?: { id?: number } };
    if (!response.ok) { setMessage(`Could not save post (${body.error || response.status}).`); return; }
    const postId = post?.id || body.post?.id;
    if (postId) {
      const categoryResponse = await fetch(`/api/admin/posts/${postId}/categories`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ categoryIds: draft.categoryIds }) });
      if (!categoryResponse.ok) { setMessage('Post saved, but categories could not be assigned.'); return; }
    }
    setMessage('Saved.'); onSaved();
  }

  return <form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{post ? `Edit: ${post.title}` : 'Create post'}</h3><label>Title<input required maxLength={500} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label>Content<textarea required maxLength={500000} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><label>Format<select value={draft.contentFormat} onChange={(event) => setDraft({ ...draft, contentFormat: event.target.value as AdminPostDraft['contentFormat'] })}><option value="plain">Plain text</option><option value="html">HTML (sanitized on public display)</option></select></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminPostDraft['status'] })}><option value="draft">Draft</option><option value="published">Published</option><option value="scheduled">Scheduled</option></select></label>{draft.status === 'scheduled' && <label>Publish at<input required type="datetime-local" value={draft.scheduledAt} onChange={(event) => setDraft({ ...draft, scheduledAt: event.target.value })} /></label>}<label>Featured image URL<input maxLength={2048} type="url" value={draft.featuredImageUrl} onChange={(event) => setDraft({ ...draft, featuredImageUrl: event.target.value })} /></label><label>Or choose confirmed image<select value={draft.featuredImageUrl.startsWith('/media/') ? draft.featuredImageUrl : ''} onChange={(event) => setDraft({ ...draft, featuredImageUrl: event.target.value })}><option value="">Keep URL above</option>{media.filter((file) => file.status === 'ready' && file.mimeType.startsWith('image/')).map((file) => <option key={file.id} value={`/media/${file.id}`}>{file.title || file.filename || `Image #${file.id}`}</option>)}</select></label><fieldset><legend>Blog categories</legend>{categories.length === 0 ? <p className="empty-state">No blog categories available.</p> : categories.map((category) => <label className="checkbox-label" key={category.id}><input type="checkbox" checked={draft.categoryIds.includes(category.id)} onChange={(event) => setDraft({ ...draft, categoryIds: event.target.checked ? [...draft.categoryIds, category.id] : draft.categoryIds.filter((id) => id !== category.id) })} /> {category.name}</label>)}</fieldset><button className="button" type="submit">{post ? 'Save post' : 'Create post'}</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form>;
}

function AdminPostsView() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading post editor…');
  const load = useCallback(async () => {
    try {
      const [postBody, categoryBody, mediaBody, csrf] = await Promise.all([getJson<{ posts: BlogPost[] }>('/api/admin/posts?limit=100'), getJson<{ categories: BlogCategory[] }>('/api/categories'), getJson<{ media: AdminMedia[] }>('/api/admin/media?limit=100'), getAdminCsrf()]);
      setPosts(postBody.posts); setCategories(categoryBody.categories); setMedia(mediaBody.media); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && postBody.posts.some((post) => post.id === current) ? current : postBody.posts[0]?.id || null);
    } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit posts.' : 'The post editor could not be loaded.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function deletePost(id: number) {
    if (!csrfToken || !window.confirm('Move this post to trash?')) return;
    const response = await fetch(`/api/admin/posts/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('The post could not be moved to trash.'); return; }
    await load();
  }
  if (message) return <section className="content-panel" aria-labelledby="admin-posts-heading"><h2 id="admin-posts-heading">Post editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const selected = posts.find((post) => post.id === selectedId) || null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-posts-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-posts-heading">Post editor</h2></div><div className="admin-layout"><aside><h3>Active posts</h3><ul className="item-list">{posts.map((post) => <li key={post.id}><button className="text-button" type="button" onClick={() => setSelectedId(post.id)} aria-current={selected?.id === post.id ? 'page' : undefined}>{post.title} <small>({post.status || 'active'})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New post</button></aside><div><AdminPostForm post={selected} csrfToken={csrfToken} categories={categories} media={media} onSaved={() => void load()} />{selected && <button className="button danger-button" type="button" onClick={() => void deletePost(selected.id)}>Move post to trash</button>}</div></div><p><a href="/blog">Return to blog</a></p></section>;
}

type AdminPiece = { id: number; title: string; description: string; engine: string | null; status: string; thumbnailUrl: string | null; commentsEnabled?: boolean; sortOrder?: number; categories?: Array<{ id: number; name: string; slug: string }> };
type AdminPieceVersion = { id: number; artPieceId: number; versionNumber: number; engine: string | null; generationMode: string | null; validationStatus: string | null; isDraftAttempt: boolean; notes: string | null; createdAt: string | null };
type AdminStarterTemplate = { id: number; templateKey: string; engine: string; generationMode: string; label: string; description: string | null; htmlCode: string; cssCode: string; jsCode: string; isDefault: boolean; isActive: boolean };
type AdminPieceDraft = { title: string; prompt: string; engine: string; status: 'draft' | 'active' | 'archived'; description: string; thumbnailUrl: string; commentsEnabled: boolean; sortOrder: number; htmlCode: string; cssCode: string; generatedCode: string; categoryIds: number[]; mediaIds: number[] };
function pieceDraft(piece?: AdminPiece | null): AdminPieceDraft {
  return { title: piece?.title || '', prompt: '', engine: piece?.engine || 'p5', status: piece?.status === 'active' ? 'active' : piece?.status === 'archived' ? 'archived' : 'draft', description: piece?.description || '', thumbnailUrl: piece?.thumbnailUrl || '', commentsEnabled: piece?.commentsEnabled === true, sortOrder: piece?.sortOrder || 0, htmlCode: '', cssCode: '', generatedCode: '', categoryIds: piece?.categories?.map((category) => category.id) || [], mediaIds: [] };
}
function AdminPieceForm({ piece, csrfToken, categories, media, onSaved }: { piece: AdminPiece | null; csrfToken: string; categories: BlogCategory[]; media: Array<{ id: number; filename: string | null; mimeType: string; altText: string | null }>; onSaved: () => void }) {
  const [draft, setDraft] = useState<AdminPieceDraft>(() => pieceDraft(piece));
  const [message, setMessage] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  useEffect(() => { setDraft(pieceDraft(piece)); setMessage(''); }, [piece?.id]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Saving…');
    const response = await fetch(piece ? `/api/admin/pieces/${piece.id}/edit` : '/api/admin/pieces/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ...draft, prompt: draft.prompt || null, description: draft.description || null, thumbnailUrl: draft.thumbnailUrl || null, htmlCode: draft.htmlCode || undefined, cssCode: draft.cssCode || undefined, generatedCode: draft.generatedCode || undefined, mediaRefs: draft.mediaIds.map((mediaFileId, sortOrder) => ({ mediaFileId, intentText: null, sortOrder })) }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`Could not save piece (${body.error || response.status}).`); return; }
    const pieceId = piece?.id || (body as { piece?: { id?: number } }).piece?.id;
    if (pieceId) { const categoryResponse = await fetch(`/api/admin/pieces/${pieceId}/categories`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ categoryIds: draft.categoryIds }) }); if (!categoryResponse.ok) { setMessage('Artwork saved, but categories could not be assigned.'); return; } }
    setMessage('Saved.'); onSaved();
  }
  async function captureThumbnail() {
    if (!piece || !thumbnailFile) { setMessage('Save the artwork before capturing a thumbnail, then choose a PNG file.'); return; }
    if (thumbnailFile.type !== 'image/png' || thumbnailFile.size > 8_000_000) { setMessage('Thumbnail capture requires a PNG no larger than 8 MB.'); return; }
    setMessage('Uploading thumbnail…');
    const reader = new FileReader();
    reader.onload = async () => {
      const imageData = typeof reader.result === 'string' ? reader.result : '';
      const response = await fetch(`/api/admin/pieces/${piece.id}/capture-thumbnail`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ imageData }) });
      const body = await response.json() as { error?: string };
      setMessage(response.ok ? 'Thumbnail captured.' : `Thumbnail capture failed (${body.error || response.status}).`);
      if (response.ok) { setThumbnailFile(null); onSaved(); }
    };
    reader.onerror = () => setMessage('The thumbnail file could not be read.');
    reader.readAsDataURL(thumbnailFile);
  }
  async function generateDraft() {
    if (!draft.prompt.trim()) { setMessage('Enter a prompt before asking the AI provider.'); return; }
    setMessage('Generating draft…');
    const response = await fetch('/admin/pieces/generate', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ prompt: draft.prompt }) });
    const body = await response.json() as { result?: string; error?: string };
    if (!response.ok || !body.result) { setMessage(`AI generation failed (${body.error || response.status}).`); return; }
    setDraft((current) => ({ ...current, generatedCode: body.result || current.generatedCode }));
    setMessage('AI draft received. Review it before saving.');
  }
  return <form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{piece ? `Edit: ${piece.title}` : 'Create artwork'}</h3><label>Title<input required maxLength={255} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label>Prompt<textarea maxLength={20000} value={draft.prompt} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} /></label><button className="button secondary-button" type="button" onClick={() => void generateDraft()}>Generate draft with AI</button><label>Engine<input required maxLength={16} pattern="[A-Za-z0-9_-]+" value={draft.engine} onChange={(event) => setDraft({ ...draft, engine: event.target.value })} /></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminPieceDraft['status'] })}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Description<textarea maxLength={100000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label>Thumbnail URL<input type="url" maxLength={2048} value={draft.thumbnailUrl} onChange={(event) => setDraft({ ...draft, thumbnailUrl: event.target.value })} /></label>{piece && <fieldset><legend>Thumbnail capture</legend><label>PNG file<input type="file" accept="image/png" onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} /></label><button className="button secondary-button" type="button" onClick={() => void captureThumbnail()}>Capture thumbnail</button></fieldset>}<label><input type="checkbox" checked={draft.commentsEnabled} onChange={(event) => setDraft({ ...draft, commentsEnabled: event.target.checked })} /> Enable comments</label><fieldset><legend>Portfolio categories</legend>{categories.length === 0 ? <p className="empty-state">No portfolio categories available.</p> : categories.map((category) => <label className="checkbox-label" key={category.id}><input type="checkbox" checked={draft.categoryIds.includes(category.id)} onChange={(event) => setDraft({ ...draft, categoryIds: event.target.checked ? [...draft.categoryIds, category.id] : draft.categoryIds.filter((id) => id !== category.id) })} /> {category.name}</label>)}</fieldset><fieldset><legend>Version media references</legend>{media.filter((file) => file.mimeType.startsWith('image/') || file.mimeType === 'model/gltf-binary' || file.mimeType === 'model/gltf+json').map((file) => <label className="checkbox-label" key={file.id}><input type="checkbox" checked={draft.mediaIds.includes(file.id)} onChange={(event) => setDraft({ ...draft, mediaIds: event.target.checked ? [...draft.mediaIds, file.id] : draft.mediaIds.filter((id) => id !== file.id) })} /> {file.filename || `Media #${file.id}`}</label>)}</fieldset><label>Order<input type="number" value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} /></label><details><summary>Optional source version</summary><label>HTML<textarea maxLength={500000} value={draft.htmlCode} onChange={(event) => setDraft({ ...draft, htmlCode: event.target.value })} /></label><label>CSS<textarea maxLength={500000} value={draft.cssCode} onChange={(event) => setDraft({ ...draft, cssCode: event.target.value })} /></label><label>JavaScript<textarea maxLength={500000} value={draft.generatedCode} onChange={(event) => setDraft({ ...draft, generatedCode: event.target.value })} /></label></details><button className="button" type="submit">{piece ? 'Save artwork' : 'Create artwork'}</button>{message && <p className={message === 'Saved.' || message === 'Thumbnail captured.' ? 'status' : 'error'} role={message === 'Saved.' || message === 'Thumbnail captured.' ? 'status' : 'alert'}>{message}</p>}</form>;
}
function AdminPiecesView() {
  const [pieces, setPieces] = useState<AdminPiece[]>([]); const [categories, setCategories] = useState<BlogCategory[]>([]); const [media, setMedia] = useState<Array<{ id: number; filename: string | null; mimeType: string; altText: string | null }>>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [versions, setVersions] = useState<AdminPieceVersion[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading artwork editor…');
  const load = useCallback(async () => { try { const [body, categoryBody, mediaBody, csrf] = await Promise.all([getJson<{ pieces: AdminPiece[] }>('/api/admin/pieces?limit=100'), getJson<{ categories: BlogCategory[] }>('/api/admin/categories?scope=portfolio'), getJson<{ media: Array<{ id: number; filename: string | null; mimeType: string; altText: string | null }> }>('/api/admin/media?limit=100'), getAdminCsrf()]); setPieces(body.pieces); setCategories(categoryBody.categories); setMedia(mediaBody.media); setCsrfToken(csrf); setMessage(''); const routeId = Number(window.location.pathname.match(/^\/admin\/pieces\/(\d+)\/edit$/)?.[1] || 0); setSelectedId(routeId && body.pieces.some((piece) => piece.id === routeId) ? routeId : (current) => current && body.pieces.some((piece) => piece.id === current) ? current : body.pieces[0]?.id || null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit artwork.' : 'The artwork editor could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!selectedId || !csrfToken) { setVersions([]); return; } void fetch(`/api/admin/pieces/${selectedId}/versions`, { headers: { accept: 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin' }).then(async (response) => response.ok ? response.json() as Promise<{ versions: AdminPieceVersion[] }> : Promise.reject(new Error('version_history_unavailable'))).then((body) => setVersions(body.versions)).catch(() => setVersions([])); }, [selectedId, csrfToken]);
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this artwork to trash?')) return; const response = await fetch(`/api/admin/pieces/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The artwork could not be moved to trash.'); return; } await load(); }
  if (message) return <section className="content-panel" aria-labelledby="admin-pieces-heading"><h2 id="admin-pieces-heading">Artwork editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null; const selected = pieces.find((piece) => piece.id === selectedId) || null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-pieces-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-pieces-heading">Artwork editor</h2></div><div className="admin-layout"><aside><h3>Artwork</h3><ul className="item-list">{pieces.map((piece) => <li key={piece.id}><button className="text-button" type="button" onClick={() => setSelectedId(piece.id)} aria-current={selected?.id === piece.id ? 'page' : undefined}>{piece.title} <small>({piece.status})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New artwork</button></aside><div><AdminPieceForm piece={selected} categories={categories} media={media} csrfToken={csrfToken} onSaved={() => void load()} />{selected && <><section className="page-card" aria-labelledby="piece-version-history"><h3 id="piece-version-history">Version history</h3>{versions.length === 0 ? <p className="empty-state">No versions found.</p> : <ul className="item-list">{versions.map((version) => <li key={version.id}><strong>Version {version.versionNumber}</strong> · {version.engine || 'unknown engine'} · {version.validationStatus || 'unvalidated'} {version.isDraftAttempt && <small>(draft attempt)</small>}{version.notes && <p>{version.notes}</p>}</li>)}</ul>}</section><button className="button danger-button" type="button" onClick={() => void remove(selected.id)}>Move artwork to trash</button></>}</div></div><p><a href="/portfolio">Return to portfolio</a></p></section>;
}

function AdminPieceTemplatesView() {
  const [templates, setTemplates] = useState<AdminStarterTemplate[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading starter templates…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ templates: AdminStarterTemplate[] }>('/api/admin/pieces/templates?limit=100'), getAdminCsrf()]); setTemplates(body.templates); setCsrfToken(csrf); setSelectedId((current) => current && body.templates.some((template) => template.id === current) ? current : body.templates[0]?.id || null); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage starter templates.' : 'Starter templates could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const selected = templates.find((template) => template.id === selectedId) || null;
  if (message) return <section className="content-panel" aria-labelledby="admin-templates-heading"><h2 id="admin-templates-heading">Starter templates</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!selected || !csrfToken) return; const form = new FormData(event.currentTarget); setMessage('Saving…'); const response = await fetch(`/api/admin/pieces/templates/${selected.id}/edit`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ label: form.get('label'), description: form.get('description') || null, htmlCode: form.get('htmlCode'), cssCode: form.get('cssCode'), jsCode: form.get('jsCode'), isDefault: form.get('isDefault') === 'on', isActive: form.get('isActive') === 'on' }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save template (${body.error || response.status}).`); return; } await load(); setMessage('Saved.'); }
  return <section className="content-panel admin-pages" aria-labelledby="admin-templates-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-templates-heading">Starter templates</h2></div><div className="admin-layout"><aside><h3>Templates</h3><ul className="item-list">{templates.map((template) => <li key={template.id}><button className="text-button" type="button" onClick={() => setSelectedId(template.id)} aria-current={selected?.id === template.id ? 'page' : undefined}>{template.label} <small>({template.generationMode})</small></button></li>)}</ul></aside><div>{selected ? <form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selected.label}</h3><p className="muted">{selected.templateKey} · {selected.engine} · {selected.generationMode}</p><label>Label<input name="label" required maxLength={255} defaultValue={selected.label} /></label><label>Description<textarea name="description" maxLength={10000} defaultValue={selected.description || ''} /></label><label>HTML<textarea name="htmlCode" maxLength={500000} defaultValue={selected.htmlCode} /></label><label>CSS<textarea name="cssCode" maxLength={500000} defaultValue={selected.cssCode} /></label><label>JavaScript<textarea name="jsCode" maxLength={500000} defaultValue={selected.jsCode} /></label><label className="checkbox-label"><input name="isDefault" type="checkbox" defaultChecked={selected.isDefault} /> Default for this mode</label><label className="checkbox-label"><input name="isActive" type="checkbox" defaultChecked={selected.isActive} /> Active</label><button className="button" type="submit">Save template</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form> : <p className="empty-state">No starter templates found.</p>}</div></div><p><a href="/admin/pieces">Return to artwork</a></p></section>;
}

type AdminForm = { id: number; formKey: string; title: string; description: string | null; formType: 'email' | 'newsletter'; status: 'active' | 'inactive'; recipientEmail: string | null; submitLabel: string; successMessage: string | null };
type AdminFormField = { id: number; formId: number; fieldKey: string; label: string; fieldType: 'text' | 'email' | 'textarea' | 'select' | 'checkbox'; helpText: string | null; placeholder: string | null; options: string[]; isRequired: boolean; sortOrder: number };

function AdminFormEditor({ form, csrfToken, onSaved }: { form: AdminForm | null; csrfToken: string; onSaved: () => void }) {
  const [draft, setDraft] = useState<AdminForm>(() => form || { id: 0, formKey: '', title: '', description: null, formType: 'email', status: 'active', recipientEmail: null, submitLabel: 'Submit', successMessage: null });
  const [message, setMessage] = useState('');
  useEffect(() => { setDraft(form || { id: 0, formKey: '', title: '', description: null, formType: 'email', status: 'active', recipientEmail: null, submitLabel: 'Submit', successMessage: null }); setMessage(''); }, [form?.id]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Saving…');
    const response = await fetch(form ? `/api/admin/forms/${form.id}/edit` : '/api/admin/forms/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ formKey: draft.formKey, title: draft.title, description: draft.description || null, formType: draft.formType, status: draft.status, recipientEmail: draft.recipientEmail || null, submitLabel: draft.submitLabel, successMessage: draft.successMessage || null }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`Could not save form (${body.error || response.status}).`); return; }
    setMessage('Saved.'); onSaved();
  }
  return <form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{form ? `Edit: ${form.title}` : 'Create form'}</h3><label>Key<input required maxLength={100} pattern="[A-Za-z0-9_-]+" value={draft.formKey} onChange={(event) => setDraft({ ...draft, formKey: event.target.value })} /></label><label>Title<input required maxLength={255} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label>Description<textarea maxLength={5000} value={draft.description || ''} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label>Type<select value={draft.formType} onChange={(event) => setDraft({ ...draft, formType: event.target.value as AdminForm['formType'] })}><option value="email">Email</option><option value="newsletter">Newsletter</option></select></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminForm['status'] })}><option value="active">Active</option><option value="inactive">Inactive</option></select></label><label>Recipient email (admin-only)<input type="email" maxLength={255} value={draft.recipientEmail || ''} onChange={(event) => setDraft({ ...draft, recipientEmail: event.target.value })} /><small>Contact delivery remains disabled until SMTP is configured.</small></label><label>Submit label<input required maxLength={100} value={draft.submitLabel} onChange={(event) => setDraft({ ...draft, submitLabel: event.target.value })} /></label><label>Success message<textarea maxLength={1000} value={draft.successMessage || ''} onChange={(event) => setDraft({ ...draft, successMessage: event.target.value })} /></label><button className="button" type="submit">{form ? 'Save form' : 'Create form'}</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form>;
}

function AdminFieldsManager({ formId, csrfToken }: { formId: number | null; csrfToken: string }) {
  const [fields, setFields] = useState<AdminFormField[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<AdminFormField>({ id: 0, formId: 0, fieldKey: '', label: '', fieldType: 'text', helpText: null, placeholder: null, options: [], isRequired: false, sortOrder: 0 });
  const [message, setMessage] = useState('');
  const load = useCallback(async () => {
    if (!formId) { setFields([]); setSelectedId(null); return; }
    try { const body = await getJson<{ fields: AdminFormField[] }>(`/api/admin/forms/${formId}/fields`); setFields(body.fields); setSelectedId((current) => current && body.fields.some((field) => field.id === current) ? current : null); } catch { setMessage('The form fields could not be loaded.'); }
  }, [formId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const field = fields.find((item) => item.id === selectedId); setDraft(field || { id: 0, formId: formId || 0, fieldKey: '', label: '', fieldType: 'text', helpText: null, placeholder: null, options: [], isRequired: false, sortOrder: fields.length }); setMessage(''); }, [selectedId, formId, fields]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Saving…');
    const path = draft.id ? `/api/admin/forms/fields/${draft.id}/edit` : `/api/admin/forms/${formId}/fields/create`;
    const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ fieldKey: draft.fieldKey, label: draft.label, fieldType: draft.fieldType, helpText: draft.helpText || null, placeholder: draft.placeholder || null, options: draft.options, isRequired: draft.isRequired, sortOrder: draft.sortOrder }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`Could not save field (${body.error || response.status}).`); return; }
    setMessage('Saved.'); await load();
  }
  async function remove() {
    if (!draft.id || !window.confirm('Delete this form field?')) return;
    const response = await fetch(`/api/admin/forms/fields/${draft.id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('The field could not be deleted.'); return; }
    setSelectedId(null); await load();
  }
  if (!formId) return <p className="muted">Save the form before adding fields.</p>;
  return <section className="page-card"><h3>Fields</h3><ul className="item-list">{fields.map((field) => <li key={field.id}><button className="text-button" type="button" onClick={() => setSelectedId(field.id)} aria-current={selectedId === field.id ? 'page' : undefined}>{field.label} <small>({field.fieldType})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New field</button><form className="admin-form" onSubmit={(event) => void save(event)}><label>Key<input required maxLength={100} value={draft.fieldKey} onChange={(event) => setDraft({ ...draft, fieldKey: event.target.value })} /></label><label>Label<input required maxLength={255} value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} /></label><label>Type<select value={draft.fieldType} onChange={(event) => setDraft({ ...draft, fieldType: event.target.value as AdminFormField['fieldType'] })}>{['text', 'email', 'textarea', 'select', 'checkbox'].map((type) => <option key={type} value={type}>{type}</option>)}</select></label><label>Placeholder<input maxLength={255} value={draft.placeholder || ''} onChange={(event) => setDraft({ ...draft, placeholder: event.target.value })} /></label><label>Help text<textarea maxLength={5000} value={draft.helpText || ''} onChange={(event) => setDraft({ ...draft, helpText: event.target.value })} /></label><label>Options (one per line)<textarea maxLength={25500} value={draft.options.join('\n')} onChange={(event) => setDraft({ ...draft, options: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean) })} /></label><label><input type="checkbox" checked={draft.isRequired} onChange={(event) => setDraft({ ...draft, isRequired: event.target.checked })} /> Required</label><label>Order<input type="number" min={0} max={1000} value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} /></label><button className="button" type="submit">{draft.id ? 'Save field' : 'Create field'}</button>{draft.id && <button className="button danger-button" type="button" onClick={() => void remove()}>Delete field</button>}{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form></section>;
}

function AdminFormsView() {
  const [forms, setForms] = useState<AdminForm[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading form manager…');
  const load = useCallback(async () => {
    try { const [body, csrf] = await Promise.all([getJson<{ forms: AdminForm[] }>('/api/admin/forms'), getAdminCsrf()]); setForms(body.forms); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && body.forms.some((form) => form.id === current) ? current : body.forms[0]?.id || null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage forms.' : 'The form manager could not be loaded.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  if (message) return <section className="content-panel" aria-labelledby="admin-forms-heading"><h2 id="admin-forms-heading">Form manager</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const selected = forms.find((form) => form.id === selectedId) || null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-forms-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-forms-heading">Form manager</h2></div><div className="admin-layout"><aside><h3>Forms</h3><ul className="item-list">{forms.map((form) => <li key={form.id}><button className="text-button" type="button" onClick={() => setSelectedId(form.id)} aria-current={selected?.id === form.id ? 'page' : undefined}>{form.title} <small>({form.status})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New form</button></aside><div><AdminFormEditor form={selected} csrfToken={csrfToken} onSaved={() => void load()} />{selected && <AdminFieldsManager formId={selected.id} csrfToken={csrfToken} />}</div></div><p><a href="/">Return to site</a></p></section>;
}

type AdminMedia = { id: number; mimeType: string; byteSize: number; filename: string | null; title: string | null; altText: string | null; status: string; createdAt: string | null };

function AdminMediaView() {
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [importUrl, setImportUrl] = useState('');
  const [message, setMessage] = useState('Loading media manager…');
  const load = useCallback(async () => {
    try {
      const [mediaBody, csrf] = await Promise.all([getJson<{ media: AdminMedia[] }>('/api/admin/media?limit=100'), getAdminCsrf()]);
      setMedia(mediaBody.media); setCsrfToken(csrf); setMessage('');
    } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage media.' : 'The media manager could not be loaded.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!csrfToken) return;
    const input = event.currentTarget.elements.namedItem('media-file');
    if (!(input instanceof HTMLInputElement) || !input.files?.[0]) { setMessage('Choose a file first.'); return; }
    const file = input.files[0]; setMessage('Uploading…');
    const response = await fetch('/api/admin/media/upload', { method: 'POST', headers: { 'x-csrf-token': csrfToken, 'x-filename': file.name, 'content-type': file.type || 'application/octet-stream' }, credentials: 'same-origin', body: file });
    const body = await response.json() as { media?: { id: number }; error?: string };
    if (!response.ok || !body.media) { setMessage(`Upload failed (${body.error || response.status}).`); return; }
    setPendingId(body.media.id); setTitle(file.name.replace(/\.[^.]+$/, '')); setAltText(''); setMessage('Upload staged. Add accessible metadata and confirm it.'); await load();
  }

  async function confirmUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken || !pendingId) return;
    const response = await fetch(`/api/admin/media/${pendingId}/confirm`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ title, altText }) });
    if (!response.ok) { setMessage('Media metadata is invalid or the upload no longer exists.'); return; }
    setPendingId(null); setMessage('Media confirmed.'); await load();
  }

  async function importRemote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken || !importUrl.trim()) return; setMessage('Importing…');
    const response = await fetch('/api/admin/media/import', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ url: importUrl.trim() }) });
    const body = await response.json() as { asset?: { id: number }; error?: string };
    if (!response.ok || !body.asset) { setMessage(`Import failed (${body.error || response.status}).`); return; }
    setPendingId(body.asset.id); setTitle(importUrl.trim().split('/').pop()?.split('?')[0] || 'Imported image'); setAltText(''); setImportUrl(''); setMessage('Import staged. Add accessible metadata and confirm it.'); await load();
  }

  async function replace(event: React.FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault(); if (!csrfToken) return;
    const input = event.currentTarget.elements.namedItem('replace-file');
    if (!(input instanceof HTMLInputElement) || !input.files?.[0]) { setMessage('Choose a replacement file first.'); return; }
    const file = input.files[0]; setMessage('Replacing…');
    const response = await fetch(`/api/admin/media/${id}/replace`, { method: 'POST', headers: { 'x-csrf-token': csrfToken, 'x-filename': file.name, 'content-type': file.type || 'application/octet-stream' }, credentials: 'same-origin', body: file });
    const body = await response.json() as { media?: { id: number }; error?: string };
    if (!response.ok || !body.media) { setMessage(`Replacement failed (${body.error || response.status}).`); return; }
    setPendingId(id); setTitle(file.name.replace(/\.[^.]+$/, '')); setAltText(''); setMessage('Replacement staged. Add accessible metadata and confirm it.'); await load();
  }

  async function remove(id: number, permanent: boolean) {
    if (!csrfToken || !window.confirm(permanent ? 'Permanently delete this file?' : 'Move this file to trash?')) return;
    const response = await fetch(`/api/admin/media/${id}/${permanent ? 'destroy' : 'delete'}`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('The media file could not be deleted.'); return; }
    setMessage(permanent ? 'Media permanently deleted.' : 'Media moved to trash.'); await load();
  }

  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-media-heading"><h2 id="admin-media-heading">Media manager</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-media-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-media-heading">Media manager</h2></div><form className="admin-form page-card" onSubmit={(event) => void upload(event)}><h3>Upload media</h3><label>File<input required name="media-file" type="file" /></label><button className="button" type="submit">Upload and inspect</button></form><form className="admin-form page-card" onSubmit={(event) => void importRemote(event)}><h3>Import remote image</h3><label>Image URL<input required type="url" maxLength={2048} value={importUrl} onChange={(event) => setImportUrl(event.target.value)} placeholder="https://example.com/image.png" /></label><button className="button secondary-button" type="submit">Fetch and stage image</button><small>Safe HTTP(S) images are staged as drafts until accessible metadata is confirmed.</small></form>{pendingId && <form className="admin-form page-card" onSubmit={(event) => void confirmUpload(event)}><h3>Confirm upload #{pendingId}</h3><label>Title<input maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Alt text<input required maxLength={500} value={altText} onChange={(event) => setAltText(event.target.value)} /></label><button className="button" type="submit">Confirm media</button></form>}<div className="page-list">{media.length === 0 ? <p className="empty-state">No active media files are available.</p> : media.map((file) => <article className="page-card" key={file.id}>{file.mimeType.startsWith('image/') && <img className="content-thumbnail" src={`/media/${file.id}`} alt={file.altText || file.filename || 'Media file'} loading="lazy" />}<p className="page-kind">{file.status} · {file.mimeType} · {file.byteSize} bytes</p><h3>{file.title || file.filename || `Media #${file.id}`}</h3><p>{file.altText || 'No alt text'}</p><form className="admin-form" onSubmit={(event) => void replace(event, file.id)}><label>Replacement file<input required name="replace-file" type="file" /></label><button className="button secondary-button" type="submit">Replace and inspect</button></form><button className="button secondary-button" type="button" onClick={() => void remove(file.id, false)}>Move to trash</button><button className="button danger-button" type="button" onClick={() => void remove(file.id, true)}>Delete permanently</button></article>)}</div><p><a href="/">Return to site</a></p>{message && <p className="status" role="status">{message}</p>}</section>;
}

function LocalLoginView() {
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [developmentToken, setDevelopmentToken] = useState<string | null>(null);
  const isAdmin = window.location.pathname.startsWith('/admin');
  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Signing in…');
    const response = await fetch('/api/auth/dev-login', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage(response.status === 404 ? 'The local development login is disabled.' : 'Local sign-in failed. Check DEV_AUTH_USER_ID and the local database.'); return; }
    window.location.href = '/admin/pages';
  }
  async function requestMagicLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Requesting sign-in link…'); setDevelopmentToken(null);
    const response = await fetch(isAdmin ? '/admin/auth/email' : '/user/auth/email', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ email }) });
    const body = await response.json() as { error?: string; developmentToken?: string };
    if (!response.ok) { setMessage(body.error === 'invalid_email' ? 'Enter a valid email address.' : 'The sign-in link could not be created.'); return; }
    setDevelopmentToken(body.developmentToken || null); setMessage('If eligible, a sign-in link has been issued.');
  }
  const context = isAdmin ? 'admin' : 'member';
  return <section className="content-panel" aria-labelledby="local-login-heading"><div className="section-heading"><p className="eyebrow">Local development</p><h2 id="local-login-heading">Sign in</h2></div><p>This local MVP supports the configured development user and passwordless email verification.</p><form className="admin-form page-card" onSubmit={(event) => void login(event)}><button className="button" type="submit">Sign in locally</button></form><form className="admin-form page-card" onSubmit={(event) => void requestMagicLink(event)}><h3>Email sign-in</h3><label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><button className="button" type="submit">Request sign-in link</button>{developmentToken && <p className="status">Local verification link: <a href={`/auth/email/verify?token=${encodeURIComponent(developmentToken)}&context=${context}`}>verify email</a></p>}{message && <p className={message.endsWith('…') ? 'status' : 'status'} role="status">{message}</p>}</form><nav aria-label="OAuth providers"><p>OAuth</p><a className="button secondary-button" href={`${isAdmin ? '/admin' : '/user'}/auth/github/start`}>GitHub</a> <a className="button secondary-button" href={`${isAdmin ? '/admin' : '/user'}/auth/google/start`}>Google</a> <a className="button secondary-button" href={`${isAdmin ? '/admin' : '/user'}/auth/microsoft/start`}>Microsoft</a> <a className="button secondary-button" href={`${isAdmin ? '/admin' : '/user'}/auth/facebook/start`}>Facebook</a></nav></section>;
}

type UserSettingsProfile = { id: string; name: string | null; username: string | null; image: string | null; bio: string; website: string | null };
const userStyleKeys = ['theme', 'palette', 'color_background', 'color_foreground', 'color_background_dark', 'color_foreground_dark', 'color_primary', 'color_primary_foreground', 'color_secondary', 'color_secondary_foreground', 'color_accent', 'color_accent_foreground', 'color_muted', 'color_muted_foreground', 'color_destructive', 'color_destructive_foreground'];

function UserSettingsView() {
  const [profile, setProfile] = useState<UserSettingsProfile | null>(null);
  const [style, setStyle] = useState<Record<string, string>>({});
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading profile settings…');
  const [name, setName] = useState(''); const [bio, setBio] = useState(''); const [website, setWebsite] = useState('');
  useEffect(() => {
    void Promise.all([getJson<{ profile: UserSettingsProfile; style: Record<string, string | null> }>('/api/auth/profile-settings'), getAdminCsrf()]).then(([body, csrf]) => {
      setProfile(body.profile); setName(body.profile.name || ''); setBio(body.profile.bio || ''); setWebsite(body.profile.website || ''); setStyle(Object.fromEntries(Object.entries(body.style || {}).map(([key, value]) => [key, value || '']))); setCsrfToken(csrf); setMessage('');
    }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'Sign in to edit your profile.' : 'Profile settings could not be loaded.'));
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken) return; setMessage('Saving…');
    const response = await fetch('/api/auth/profile', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, bio, website: website || null }) });
    if (!response.ok) { setMessage(response.status === 422 ? 'Please check the profile fields and try again.' : 'Profile could not be saved.'); return; }
    const body = await response.json() as { profile: UserSettingsProfile | null }; setProfile(body.profile); setMessage('Saved.');
  }
  async function saveStyle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken) return; setMessage('Saving style…');
    const response = await fetch('/api/auth/profile/style', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(style) });
    if (!response.ok) { setMessage(response.status === 409 ? 'Profile style preferences are not available in this database.' : 'Profile style could not be saved.'); return; }
    const body = await response.json() as { style?: Record<string, string | null> }; setStyle(Object.fromEntries(Object.entries(body.style || style).map(([key, value]) => [key, value || '']))); setMessage('Style saved.');
  }
  async function uploadPhoto(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken) return;
    const input = event.currentTarget.elements.namedItem('profile-photo') as HTMLInputElement | null;
    const file = input?.files?.[0]; if (!file) { setMessage('Choose an image first.'); return; }
    setMessage('Uploading photo…');
    const response = await fetch('/api/auth/profile/photo', { method: 'POST', headers: { 'x-csrf-token': csrfToken, 'x-filename': file.name, 'content-type': file.type || 'application/octet-stream' }, credentials: 'same-origin', body: file });
    if (!response.ok) { setMessage('Profile photo could not be uploaded.'); return; }
    const body = await response.json() as { imageUrl?: string }; setProfile((current) => current ? { ...current, image: body.imageUrl || current.image } : current); setMessage('Photo saved.');
  }
  if (message && !profile) return <section className="content-panel" aria-labelledby="user-settings-heading"><h2 id="user-settings-heading">Profile settings</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!profile || !csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="user-settings-heading"><div className="section-heading"><p className="eyebrow">Account</p><h2 id="user-settings-heading">Profile settings</h2><p>@{profile.username || 'member'}</p></div>{safeImageUrl(profile.image) && <img className="profile-photo" src={safeImageUrl(profile.image)!} alt="Current profile" /> }<form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Name<input maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Bio<textarea maxLength={500} value={bio} onChange={(event) => setBio(event.target.value)} /></label><label>Website<input type="url" maxLength={2048} value={website} onChange={(event) => setWebsite(event.target.value)} /></label><button className="button" type="submit">Save profile</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role="status">{message}</p>}</form><form className="admin-form page-card" onSubmit={(event) => void uploadPhoto(event)}><label>Profile photo<input required name="profile-photo" type="file" accept="image/jpeg,image/png,image/gif,image/webp" /></label><button className="button" type="submit">Upload photo</button></form><form className="admin-form page-card" onSubmit={(event) => void saveStyle(event)}><h3>Profile style</h3>{userStyleKeys.map((key) => <label key={key}>{key.replaceAll('_', ' ')}<input maxLength={64} value={style[key] || ''} onChange={(event) => setStyle({ ...style, [key]: event.target.value })} placeholder={key.startsWith('color_') ? 'H S% L%' : undefined} /></label>)}<button className="button" type="submit">Save style</button></form><p><a href={`/user/${profile.username || profile.id}`}>View public profile</a></p></section>;
}

type AdminCategory = { id: number; name: string; slug: string; description: string | null };

function AdminCategoriesView() {
  const [scope, setScope] = useState<'blog' | 'portfolio'>(/^\/admin\/art-media(?:\/create|\/[0-9]+\/edit)?$/.test(window.location.pathname) ? 'portfolio' : 'blog');
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading category editor…');

  const load = useCallback(async () => {
    try {
      const [body, csrf] = await Promise.all([
        getJson<{ categories: AdminCategory[] }>(`/api/admin/categories?scope=${scope}`),
        getAdminCsrf(),
      ]);
      setCategories(body.categories); setCsrfToken(csrf); setMessage('');
      setSelectedId((current) => current && body.categories.some((category) => category.id === current) ? current : null);
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit categories.' : 'The category editor could not be loaded.');
    }
  }, [scope]);
  useEffect(() => { void load(); }, [load]);

  function select(category: AdminCategory) {
    setSelectedId(category.id); setName(category.name); setSlug(category.slug); setDescription(category.description || '');
  }
  function clearForm() { setSelectedId(null); setName(''); setSlug(''); setDescription(''); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!csrfToken) return; setMessage('Saving…');
    const response = await fetch(selectedId ? `/api/admin/categories/${selectedId}/edit` : '/api/admin/categories/create', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin',
      body: JSON.stringify({ scope, name, slug: slug || null, description: description || null }),
    });
    if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save category (${body.error || response.status}).`); return; }
    clearForm(); await load();
  }
  async function remove(id: number) {
    if (!csrfToken || !window.confirm('Move this category to trash?')) return;
    const response = await fetch(`/api/admin/categories/${id}/delete`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ scope }) });
    if (!response.ok) { setMessage('The category could not be moved to trash.'); return; }
    clearForm(); await load();
  }
  async function move(index: number, direction: -1 | 1) {
    if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= categories.length) return;
    const ids = categories.map((category) => category.id); [ids[index], ids[target]] = [ids[target], ids[index]];
    const response = await fetch('/api/admin/categories/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ scope, ids }) });
    if (!response.ok) { setMessage('Category order could not be saved.'); return; }
    await load();
  }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-categories-heading"><h2 id="admin-categories-heading">Category editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-categories-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-categories-heading">Category editor</h2></div><label>Scope<select value={scope} onChange={(event) => { setScope(event.target.value as 'blog' | 'portfolio'); clearForm(); }}><option value="blog">Blog categories</option><option value="portfolio">Portfolio categories</option></select></label><div className="admin-layout"><aside><h3>{scope === 'blog' ? 'Blog' : 'Portfolio'} categories</h3>{categories.length === 0 ? <p className="empty-state">No categories are available.</p> : <ol className="item-list">{categories.map((category, index) => <li key={category.id}><button className="text-button" type="button" onClick={() => select(category)} aria-current={selectedId === category.id ? 'page' : undefined}>{category.name}</button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === categories.length - 1} onClick={() => void move(index, 1)}>Down</button></li>)}</ol>}<button className="button" type="button" onClick={clearForm}>New category</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit category' : 'Create category'}</h3><label>Name<input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Slug<input maxLength={160} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from name when blank" /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><button className="button" type="submit">{selectedId ? 'Save category' : 'Create category'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Move to trash</button>}{message && <p className={message === 'Saving…' ? 'status' : message.includes('could not') || message.includes('Could not') ? 'error' : 'status'} role="status">{message}</p>}</form></div><p><a href={scope === 'blog' ? '/blog' : '/portfolio'}>Return to site</a></p></section>;
}

type AdminTrashItem = { type: string; id: number; label: string; deletedAt: string | null };

function AdminTrashView() {
  const [items, setItems] = useState<AdminTrashItem[]>([]);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading recycle bin…');
  const load = useCallback(async () => {
    try {
      const [body, csrf] = await Promise.all([getJson<{ items: AdminTrashItem[] }>('/api/admin/trash'), getAdminCsrf()]);
      setItems(body.items); setCsrfToken(csrf); setMessage('');
    } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view the recycle bin.' : 'The recycle bin could not be loaded.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function restore(item: AdminTrashItem) {
    if (!csrfToken) return;
    const response = await fetch('/api/admin/trash/restore', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ type: item.type, id: item.id }) });
    if (!response.ok) { setMessage('The item could not be restored.'); return; }
    await load();
  }
  async function hardDeletePage(item: AdminTrashItem) {
    if (item.type !== 'page' || !csrfToken || !window.confirm('Permanently delete this page?')) return;
    const response = await fetch(`/admin/pages/${item.id}/hard-delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('The page could not be permanently deleted.'); return; }
    await load();
  }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-trash-heading"><h2 id="admin-trash-heading">Recycle bin</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-trash-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-trash-heading">Recycle bin</h2></div>{items.length === 0 ? <p className="empty-state">The recycle bin is empty.</p> : <ul className="item-list">{items.map((item) => <li className="page-card" key={`${item.type}-${item.id}`}><strong>{item.label}</strong><small> · {item.type} · {item.deletedAt || 'deleted'}</small><button className="button secondary-button" type="button" onClick={() => void restore(item)}>Restore</button>{item.type === 'page' && <button className="button danger-button" type="button" onClick={() => void hardDeletePage(item)}>Delete permanently</button>}</li>)}</ul>}<p className="muted">Bulk empty-trash operations remain disabled in this local slice.</p><p><a href="/">Return to site</a></p>{message && <p className="status" role="status">{message}</p>}</section>;
}

type AdminFeedSource = { id: number; name: string; authorName: string | null; feedUrl: string; cadence: string; enabled: boolean; lastFetchedAt: string | null; nextFetchAt: string | null; lastStatus: string | null; lastError: string | null; itemsImported: number };

function AdminFeedSourcesView() {
  const [sources, setSources] = useState<AdminFeedSource[]>([]);
  const [message, setMessage] = useState('Loading feed sources…');
  useEffect(() => { void getJson<{ sources: AdminFeedSource[] }>('/api/admin/feed-sources').then((body) => { setSources(body.sources); setMessage(''); }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view feed sources.' : 'Feed sources could not be loaded.')); }, []);
  if (message) return <section className="content-panel" aria-labelledby="admin-feed-sources-heading"><h2 id="admin-feed-sources-heading">Feed sources</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-feed-sources-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-feed-sources-heading">Feed sources</h2></div>{sources.length === 0 ? <p className="empty-state">No feed sources are configured.</p> : <div className="page-list">{sources.map((source) => <article className="page-card" key={source.id}><p className="page-kind">{source.enabled ? 'Enabled' : 'Disabled'} · {source.cadence} · {source.itemsImported} imported</p><h3>{source.name || `Feed source #${source.id}`}</h3><p>{source.authorName || 'Unknown author'}</p><p><a href={source.feedUrl} rel="noreferrer">Feed URL</a></p><p>Last fetch: {source.lastFetchedAt || 'Not fetched'} · Next: {source.nextFetchAt || 'Not scheduled'}</p>{source.lastError && <p className="error">Last error: {source.lastError}</p>}</article>)}</div>}<p className="muted">This local slice reads configuration only; it does not fetch remote feeds or approve imports.</p><p><a href="/">Return to site</a></p></section>;
}

function AdminFeedSourcesEditor() {
  const [sources, setSources] = useState<AdminFeedSource[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [name, setName] = useState(''); const [feedUrl, setFeedUrl] = useState(''); const [cadence, setCadence] = useState('daily'); const [enabled, setEnabled] = useState(true); const [message, setMessage] = useState('Loading feed sources…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ sources: AdminFeedSource[] }>('/api/admin/feed-sources'), getAdminCsrf()]); setSources(body.sources); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage feed sources.' : 'Feed sources could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setName(''); setFeedUrl(''); setCadence('daily'); setEnabled(true); }
  function select(source: AdminFeedSource) { setSelectedId(source.id); setName(source.name); setFeedUrl(source.feedUrl); setCadence(source.cadence); setEnabled(source.enabled); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/feed-sources/${selectedId}/edit` : '/api/admin/feed-sources/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, feedUrl, cadence, enabled }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save feed source (${body.error || response.status}).`); return; } clear(); await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-feed-sources-heading"><h2 id="admin-feed-sources-heading">Feed sources</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  async function remove() {
    if (!selectedId || !csrfToken || !window.confirm('Permanently delete this feed source?')) return;
    setMessage('Deleting…');
    const response = await fetch(`/api/admin/feed-sources/${selectedId}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('The feed source could not be deleted.'); return; }
    clear(); await load(); setMessage('Deleted.');
  }
  async function ingest() {
    if (!selectedId || !csrfToken || !window.confirm('Fetch this feed and stage new items for review?')) return;
    setMessage('Fetching…');
    const response = await fetch(`/api/admin/feed-sources/${selectedId}/ingest`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    const body = await response.json() as { itemsImported?: number; error?: string };
    if (!response.ok) { setMessage(`Feed fetch failed (${body.error || response.status}).`); return; }
    await load(); setMessage(`${body.itemsImported || 0} new item(s) staged for review.`);
  }
  return <section className="content-panel admin-pages" aria-labelledby="admin-feed-sources-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-feed-sources-heading">Feed sources</h2></div><div className="admin-layout"><aside><h3>Configured sources</h3>{sources.length === 0 ? <p className="empty-state">No feed sources are configured.</p> : <ul className="item-list">{sources.map((source) => <li key={source.id}><button className="text-button" type="button" onClick={() => select(source)} aria-current={selectedId === source.id ? 'page' : undefined}>{source.name || `Source #${source.id}`} <small>({source.enabled ? 'enabled' : 'disabled'})</small></button></li>)}</ul>}<button className="button" type="button" onClick={clear}>New source</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit feed source' : 'Create feed source'}</h3><label>Name<input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Feed URL<input required type="url" maxLength={2048} value={feedUrl} onChange={(event) => setFeedUrl(event.target.value)} /></label><label>Cadence<select value={cadence} onChange={(event) => setCadence(event.target.value)}><option value="hourly">Hourly</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><label className="checkbox-label"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} /> Enabled</label><button className="button" type="submit">{selectedId ? 'Save source' : 'Create source'}</button>{selectedId && <><button className="button secondary-button" type="button" onClick={() => void ingest()}>Fetch and stage new items</button><button className="button danger-button" type="button" onClick={() => void remove()}>Permanently delete source</button></>}{message && <p className={message === 'Saving…' || message === 'Fetching…' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p className="muted">Fetching uses the server-side SSRF-safe importer and stages new items for review; it does not auto-publish. Deletion is permanent and applies only to the selected source.</p><p><a href="/">Return to site</a></p></section>;
}

type AdminFeedImport = { seenId: number; sourceId: number; sourceName: string; title: string; contentText: string; sourceUrl: string | null; authorName: string | null; publishedAt: string | null };

function AdminFeedImportsView() {
  const [items, setItems] = useState<AdminFeedImport[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading pending imports…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ imports: AdminFeedImport[] }>('/api/admin/feed-imports?limit=100'), getAdminCsrf()]); setItems(body.imports); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to moderate imports.' : 'Pending imports could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function reject(seenId: number) { if (!csrfToken || !window.confirm('Reject this imported item?')) return; const response = await fetch(`/api/admin/feed-imports/${seenId}/reject`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The import could not be rejected.'); return; } await load(); }
  async function approve(seenId: number) { if (!csrfToken || !window.confirm('Create a draft post from this import?')) return; const response = await fetch(`/api/admin/feed-imports/${seenId}/approve`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The import could not be approved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-feed-imports-heading"><h2 id="admin-feed-imports-heading">Pending imports</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-feed-imports-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-feed-imports-heading">Pending imports</h2></div>{items.length === 0 ? <p className="empty-state">No pending feed imports.</p> : <div className="page-list">{items.map((item) => <article className="page-card" key={item.seenId}><p className="page-kind">{item.sourceName || `Source #${item.sourceId}`} · {item.publishedAt || 'Unknown date'}</p><h3>{item.title || 'Untitled import'}</h3>{item.authorName && <p>{item.authorName}</p>}<p>{item.contentText.slice(0, 600)}{item.contentText.length > 600 ? '…' : ''}</p>{item.sourceUrl && <p><a href={item.sourceUrl} rel="noreferrer">Source</a></p>}<button className="button" type="button" onClick={() => void approve(item.seenId)}>Approve as draft</button> <button className="button danger-button" type="button" onClick={() => void reject(item.seenId)}>Reject import</button></article>)}</div>}<p className="muted">Fetching is separate; approval creates a local draft with source provenance and does not contact remote feeds.</p><p><a href="/admin/feed-sources">Back to feed sources</a></p></section>;
}

type AdminExhibit = { id: number; slug: string; title: string; artistName: string | null; year: string | null; medium: string | null; description: string; status: string; items?: Array<{ id: number; mediaKind: string; mediaFileId: number | null; posterMediaFileId: number | null; altText: string | null; title: string | null; caption: string | null; sortOrder: number }> };

function AdminExhibitsView() {
  const [exhibits, setExhibits] = useState<AdminExhibit[]>([]); const [message, setMessage] = useState('Loading exhibits…');
  useEffect(() => { void getJson<{ exhibits: AdminExhibit[] }>('/api/admin/exhibits?limit=100').then((body) => { setExhibits(body.exhibits); setMessage(''); }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view exhibits.' : 'Exhibits could not be loaded.')); }, []);
  if (message) return <section className="content-panel" aria-labelledby="admin-exhibits-heading"><h2 id="admin-exhibits-heading">Exhibit inventory</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-exhibits-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-exhibits-heading">Exhibit inventory</h2></div>{exhibits.length === 0 ? <p className="empty-state">No exhibits are available.</p> : <div className="page-list">{exhibits.map((exhibit) => <article className="page-card" key={exhibit.id}><p className="page-kind">{exhibit.status} · {exhibit.year || 'No year'} · {exhibit.medium || 'No medium'}</p><h3>{exhibit.title || `Exhibit #${exhibit.id}`}</h3>{exhibit.artistName && <p>{exhibit.artistName}</p>}{exhibit.description && <p>{exhibit.description}</p>}<p>{exhibit.items?.length || 0} media items · <a href={`/portfolio/exhibit/${exhibit.slug}`}>View public exhibit</a></p></article>)}</div>}<p className="muted">This inventory is read-only; exhibit mutations remain a separate parity increment.</p><p><a href="/">Return to site</a></p></section>;
}

function AdminExhibitsEditor() {
  const [exhibits, setExhibits] = useState<AdminExhibit[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [title, setTitle] = useState(''); const [slug, setSlug] = useState(''); const [artistName, setArtistName] = useState(''); const [year, setYear] = useState(''); const [medium, setMedium] = useState(''); const [description, setDescription] = useState(''); const [mediaItemsJson, setMediaItemsJson] = useState('[]'); const [status, setStatus] = useState<'active' | 'draft'>('draft'); const [sortOrder, setSortOrder] = useState(0); const [message, setMessage] = useState('Loading exhibits…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ exhibits: AdminExhibit[] }>('/api/admin/exhibits?limit=100'), getAdminCsrf()]); setExhibits(body.exhibits); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && body.exhibits.some((item) => item.id === current) ? current : null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage exhibits.' : 'Exhibits could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setTitle(''); setSlug(''); setArtistName(''); setYear(''); setMedium(''); setDescription(''); setMediaItemsJson('[]'); setStatus('draft'); setSortOrder(0); }
  function select(item: AdminExhibit) { setSelectedId(item.id); setTitle(item.title); setSlug(item.slug); setArtistName(item.artistName || ''); setYear(item.year || ''); setMedium(item.medium || ''); setDescription(item.description || ''); setMediaItemsJson(JSON.stringify((item.items || []).map((media) => ({ mediaKind: media.mediaKind, mediaFileId: media.mediaFileId, posterMediaFileId: media.posterMediaFileId, altText: media.altText, title: media.title, caption: media.caption, iframeHtml: null, contentHtml: null, contentWrapperClass: null })), null, 2)); setStatus(item.status === 'active' ? 'active' : 'draft'); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; let mediaItems: unknown; try { mediaItems = JSON.parse(mediaItemsJson); } catch { setMessage('Media items must be valid JSON.'); return; } setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/exhibits/${selectedId}/edit` : '/api/admin/exhibits/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ title, slug: slug || null, artistName: artistName || null, year: year || null, medium: medium || null, dimensions: null, description: description || null, placardNotes: null, thumbnailType: null, thumbnailValue: null, commentsEnabled: false, status, sortOrder, mediaItems }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save exhibit (${body.error || response.status}).`); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this exhibit to the trash?')) return; const response = await fetch(`/admin/exhibits/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The exhibit could not be deleted.'); return; } if (selectedId === id) clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= exhibits.length) return; const ids = exhibits.map((item) => item.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch('/api/admin/exhibits/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Exhibit order could not be saved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-exhibits-heading"><h2 id="admin-exhibits-heading">Exhibit editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-exhibits-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-exhibits-heading">Exhibit editor</h2></div><div className="admin-layout"><aside><h3>Exhibits</h3><ol className="item-list">{exhibits.map((item, index) => <li key={item.id}><button className="text-button" type="button" onClick={() => select(item)} aria-current={selectedId === item.id ? 'page' : undefined}>{item.title} <small>({item.status})</small></button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === exhibits.length - 1} onClick={() => void move(index, 1)}>Down</button> <button className="button danger-button" type="button" onClick={() => void remove(item.id)}>Trash</button></li>)}</ol><button className="button" type="button" onClick={clear}>New exhibit</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit exhibit' : 'Create exhibit'}</h3><label>Title<input required maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Slug<input maxLength={255} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from title when blank" /></label><label>Artist<input maxLength={255} value={artistName} onChange={(event) => setArtistName(event.target.value)} /></label><label>Year<input maxLength={10} value={year} onChange={(event) => setYear(event.target.value)} /></label><label>Medium<input maxLength={255} value={medium} onChange={(event) => setMedium(event.target.value)} /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Ordered media items (JSON)<textarea maxLength={500000} value={mediaItemsJson} onChange={(event) => setMediaItemsJson(event.target.value)} aria-describedby="exhibit-media-help" /><small id="exhibit-media-help">Each item uses mediaKind, mediaFileId, posterMediaFileId, altText, title, caption, iframeHtml, contentHtml, and contentWrapperClass. Media files must already be confirmed.</small></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as 'active' | 'draft')}><option value="draft">Draft</option><option value="active">Active</option></select></label><label>Order<input type="number" min="0" max="100000" value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} /></label><button className="button" type="submit">{selectedId ? 'Save exhibit' : 'Create exhibit'}</button>{message && <p className={message === 'Saving…' ? 'status' : 'error'} role={message === 'Saving…' ? 'status' : 'alert'}>{message}</p>}</form></div><p className="muted">Exhibit media items are replaced as one ordered set, matching the legacy save behavior; referenced media must be confirmed first.</p><p><a href="/portfolio/exhibits">Return to exhibits</a></p></section>;
}

type AdminExhibitCollection = { id: number; name: string; slug: string; description: string; status: string; sortOrder: number; exhibitIds: number[]; exhibitCount: number };

function AdminExhibitCollectionsEditor() {
  const [collections, setCollections] = useState<AdminExhibitCollection[]>([]); const [exhibits, setExhibits] = useState<AdminExhibit[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [description, setDescription] = useState(''); const [status, setStatus] = useState<'active' | 'draft' | 'archived'>('draft'); const [sortOrder, setSortOrder] = useState(0); const [exhibitIds, setExhibitIds] = useState<number[]>([]); const [message, setMessage] = useState('Loading exhibit collections…');
  const load = useCallback(async () => { try { const [collectionBody, exhibitBody, csrf] = await Promise.all([getJson<{ collections: AdminExhibitCollection[] }>('/api/admin/exhibit-collections?limit=100'), getJson<{ exhibits: AdminExhibit[] }>('/api/admin/exhibits?limit=100'), getAdminCsrf()]); setCollections(collectionBody.collections); setExhibits(exhibitBody.exhibits); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage collections.' : 'Exhibit collections could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setName(''); setSlug(''); setDescription(''); setStatus('draft'); setSortOrder(0); setExhibitIds([]); }
  function select(item: AdminExhibitCollection) { setSelectedId(item.id); setName(item.name); setSlug(item.slug); setDescription(item.description); setStatus(item.status === 'active' || item.status === 'archived' ? item.status : 'draft'); setSortOrder(item.sortOrder); setExhibitIds(item.exhibitIds); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/exhibit-collections/${selectedId}/edit` : '/api/admin/exhibit-collections/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, slug: slug || null, description: description || null, thumbnailType: null, thumbnailValue: null, commentsEnabled: false, status, sortOrder, exhibitIds }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save collection (${body.error || response.status}).`); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this collection to trash?')) return; const response = await fetch(`/api/admin/exhibit-collections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The collection could not be moved to trash.'); return; } clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= collections.length) return; const ids = collections.map((item) => item.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch('/api/admin/exhibit-collections/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Collection order could not be saved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-exhibit-collections-heading"><h2 id="admin-exhibit-collections-heading">Exhibit collections</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-exhibit-collections-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-exhibit-collections-heading">Exhibit collections</h2></div><div className="admin-layout"><aside><h3>Collections</h3><ol className="item-list">{collections.map((item, index) => <li key={item.id}><button className="text-button" type="button" onClick={() => select(item)} aria-current={selectedId === item.id ? 'page' : undefined}>{item.name} <small>({item.status})</small></button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === collections.length - 1} onClick={() => void move(index, 1)}>Down</button></li>)}</ol><button className="button" type="button" onClick={clear}>New collection</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit collection' : 'Create collection'}</h3><label>Name<input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Slug<input maxLength={255} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Order<input type="number" min="0" max="100000" value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} /></label><fieldset><legend>Exhibits</legend>{exhibits.map((item) => <label className="checkbox-label" key={item.id}><input type="checkbox" checked={exhibitIds.includes(item.id)} onChange={(event) => setExhibitIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} /> {item.title}</label>)}</fieldset><button className="button" type="submit">{selectedId ? 'Save collection' : 'Create collection'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Move to trash</button>}{message && <p className={message === 'Saving…' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p><a href="/portfolio/exhibit-collections">Return to collections</a></p></section>;
}

type AdminPlatformCollection = { id: number; name: string; slug: string; description: string; artistStatement: string; biography: string; rows: number | null; cols: number | null; iframeCode: string | null; status: string; sortOrder: number; items: Array<{ itemType: string; itemId: number; sortOrder: number }> };

function AdminPlatformCollectionsEditor() {
  const [collections, setCollections] = useState<AdminPlatformCollection[]>([]); const [pieces, setPieces] = useState<Array<{ id: number; title: string }>>([]); const [media, setMedia] = useState<AdminMedia[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [description, setDescription] = useState(''); const [artistStatement, setArtistStatement] = useState(''); const [biography, setBiography] = useState(''); const [iframeCode, setIframeCode] = useState(''); const [thumbnailUrl, setThumbnailUrl] = useState(''); const [thumbnailFile, setThumbnailFile] = useState<File | null>(null); const [rows, setRows] = useState(1); const [cols, setCols] = useState(1); const [status, setStatus] = useState<'active' | 'draft' | 'archived'>('draft'); const [sortOrder, setSortOrder] = useState(0); const [items, setItems] = useState<Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number }>>([]); const [message, setMessage] = useState('Loading platform collections…');
  const load = useCallback(async () => { try { const [collectionBody, pieceBody, mediaBody, csrf] = await Promise.all([getJson<{ collections: AdminPlatformCollection[] }>('/api/admin/platform-collections?limit=100'), getJson<{ pieces: Array<{ id: number; title: string }> }>('/api/admin/pieces?limit=100'), getJson<{ media: AdminMedia[] }>('/api/admin/media?limit=100'), getAdminCsrf()]); setCollections(collectionBody.collections); setPieces(pieceBody.pieces); setMedia(mediaBody.media); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage platform collections.' : 'Platform collections could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setName(''); setSlug(''); setDescription(''); setArtistStatement(''); setBiography(''); setIframeCode(''); setThumbnailUrl(''); setThumbnailFile(null); setRows(1); setCols(1); setStatus('draft'); setSortOrder(0); setItems([]); }
  function select(item: AdminPlatformCollection) { setSelectedId(item.id); setName(item.name); setSlug(item.slug); setDescription(item.description); setArtistStatement(item.artistStatement); setBiography(item.biography); setIframeCode(item.iframeCode || ''); setThumbnailUrl((item as AdminPlatformCollection & { thumbnailUrl?: string | null }).thumbnailUrl || ''); setThumbnailFile(null); setRows(item.rows || 1); setCols(item.cols || 1); setStatus(item.status === 'active' || item.status === 'archived' ? item.status : 'draft'); setSortOrder(item.sortOrder); setItems(item.items.filter((entry) => entry.itemType === 'art_piece' || entry.itemType === 'media_asset').map((entry) => ({ itemType: entry.itemType, itemId: entry.itemId })) as Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number }>); }
  function toggleItem(itemType: 'art_piece' | 'media_asset', itemId: number, checked: boolean) { setItems((current) => checked ? [...current, { itemType, itemId }] : current.filter((item) => item.itemType !== itemType || item.itemId !== itemId)); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/platform-collections/${selectedId}/edit` : '/api/admin/platform-collections/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, slug: slug || null, description: description || null, artistStatement: artistStatement || null, biography: biography || null, rows, cols, iframeCode: iframeCode || null, thumbnailUrl: thumbnailUrl || null, commentsEnabled: false, status, sortOrder, items }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save platform collection (${body.error || response.status}).`); return; } clear(); await load(); }
  async function captureThumbnail() { if (!selectedId || !thumbnailFile || !csrfToken) { setMessage('Save the collection before capturing a thumbnail, then choose a PNG file.'); return; } if (thumbnailFile.type !== 'image/png' || thumbnailFile.size > 8_000_000) { setMessage('Thumbnail capture requires a PNG no larger than 8 MB.'); return; } setMessage('Uploading thumbnail…'); const reader = new FileReader(); reader.onload = async () => { const imageData = typeof reader.result === 'string' ? reader.result : ''; const response = await fetch(`/api/admin/platform-collections/${selectedId}/capture-thumbnail`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ imageData }) }); const body = await response.json() as { error?: string; url?: string }; setMessage(response.ok ? 'Thumbnail captured.' : `Thumbnail capture failed (${body.error || response.status}).`); if (response.ok) { setThumbnailUrl(body.url || ''); setThumbnailFile(null); await load(); } }; reader.onerror = () => setMessage('The thumbnail file could not be read.'); reader.readAsDataURL(thumbnailFile); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this platform collection to trash?')) return; const response = await fetch(`/api/admin/platform-collections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The platform collection could not be moved to trash.'); return; } clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= collections.length) return; const ids = collections.map((item) => item.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch('/api/admin/platform-collections/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Platform collection order could not be saved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-platform-collections-heading"><h2 id="admin-platform-collections-heading">Platform collections</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-platform-collections-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-platform-collections-heading">Platform collections</h2></div><div className="admin-layout"><aside><h3>Collections</h3><ol className="item-list">{collections.map((item, index) => <li key={item.id}><button className="text-button" type="button" onClick={() => select(item)} aria-current={selectedId === item.id ? 'page' : undefined}>{item.name} <small>({item.status})</small></button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === collections.length - 1} onClick={() => void move(index, 1)}>Down</button></li>)}</ol><button className="button" type="button" onClick={clear}>New collection</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit platform collection' : 'Create platform collection'}</h3><label>Name<input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Slug<input maxLength={255} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Artist statement<textarea maxLength={100000} value={artistStatement} onChange={(event) => setArtistStatement(event.target.value)} /></label><label>Biography<textarea maxLength={100000} value={biography} onChange={(event) => setBiography(event.target.value)} /></label><label>Iframe HTML<textarea maxLength={100000} value={iframeCode} onChange={(event) => setIframeCode(event.target.value)} /></label><label>Thumbnail URL<input type="url" maxLength={2048} value={thumbnailUrl} onChange={(event) => setThumbnailUrl(event.target.value)} /></label>{selectedId && <fieldset><legend>Thumbnail capture</legend><label>PNG file<input type="file" accept="image/png" onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} /></label><button className="button secondary-button" type="button" onClick={() => void captureThumbnail()}>Capture thumbnail</button></fieldset>}<label>Rows<input type="number" min="1" max="20" value={rows} onChange={(event) => setRows(Number(event.target.value))} /></label><label>Columns<input type="number" min="1" max="20" value={cols} onChange={(event) => setCols(Number(event.target.value))} /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Order<input type="number" min="0" max="100000" value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} /></label><fieldset><legend>Art pieces</legend>{pieces.map((item) => <label className="checkbox-label" key={item.id}><input type="checkbox" checked={items.some((entry) => entry.itemType === 'art_piece' && entry.itemId === item.id)} onChange={(event) => toggleItem('art_piece', item.id, event.target.checked)} /> {item.title}</label>)}</fieldset><fieldset><legend>Media assets</legend>{media.filter((item) => item.status === 'ready').map((item) => <label className="checkbox-label" key={item.id}><input type="checkbox" checked={items.some((entry) => entry.itemType === 'media_asset' && entry.itemId === item.id)} onChange={(event) => toggleItem('media_asset', item.id, event.target.checked)} /> {item.title || item.filename || `Media #${item.id}`}</label>)}</fieldset><button className="button" type="submit">{selectedId ? 'Save collection' : 'Create collection'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Move to trash</button>}{message && <p className={message === 'Saving…' || message === 'Thumbnail captured.' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p><a href="/portfolio/platform-collections">Return to platform collections</a></p></section>;
}

function App() {
  const [state, setState] = useState<ContentState>(initialState);
  const requestedPath = window.location.pathname.replace(/\/$/, '') || '/';
  const blogPostMatch = requestedPath.match(/^\/blog\/posts\/(\d+)$/);
  const blogCategoryMatch = requestedPath.match(/^\/blog\/category\/([a-z0-9-]+)$/);
  const isSearchRoute = requestedPath === '/search';
  const searchParams = new URLSearchParams(window.location.search);
  const searchQuery = searchParams.get('q') || '';
  const searchType = searchParams.get('type') || '';
  const searchSort = searchParams.get('sort') === 'relevance' ? 'relevance' : 'newest';
  const contentFixture = import.meta.env.DEV ? searchParams.get('__fixture') : null;
  const pieceMatch = requestedPath.match(/^\/pieces\/(\d+)$/);
  const runtimePieceMatch = requestedPath.match(/^\/(?:embed|immersive)\/pieces\/(\d+)$/);
  const runtimePieceId = runtimePieceMatch?.[1] || null;
  const runtimePostMatch = requestedPath.match(/^\/embed\/posts\/(\d+)$/);
  const runtimePostId = runtimePostMatch?.[1] || null;
  const immersiveImageMatch = requestedPath.match(/^\/immersive\/images\/([A-Za-z0-9_-]+)$/);
  const isImmersiveImageRoute = Boolean(immersiveImageMatch);
  const collectionMatch = requestedPath.match(/^\/collections\/([a-z0-9-]+)$/);
  const nativeCollectionMatch = requestedPath.match(/^\/portfolio\/collection\/([a-z0-9-]+)$/);
  const nativeCollectionSlug = nativeCollectionMatch?.[1] || null;
  const immersiveCollectionMatch = requestedPath.match(/^\/immersive\/collections\/([a-z0-9-]+)$/);
  const immersiveCollectionSlug = immersiveCollectionMatch?.[1] || null;
  const exhibitMatch = requestedPath.match(/^\/portfolio\/exhibit\/([a-z0-9-]+)$/);
  const portfolioCategoryMatch = requestedPath.match(/^\/portfolio\/art-media\/([a-z0-9-]+)$/);
  const portfolioCategorySlug = portfolioCategoryMatch?.[1] || null;
  const profileMatch = requestedPath.match(/^\/user\/([a-z0-9_-]+)$/i);
  const pageAliasMatch = requestedPath.match(/^\/p\/([a-z0-9-]+)$/);
  const isProfileRoute = Boolean(profileMatch && !['login', 'settings'].includes(profileMatch[1].toLowerCase()));
  const isLoginRoute = requestedPath === '/login' || requestedPath === '/user/login' || requestedPath === '/user/auth/email' || requestedPath === '/admin/login' || requestedPath === '/admin/auth/email' || requestedPath === '/admin/setup';
  const isUserSettingsRoute = requestedPath === '/user/settings';
  const isRuntimePieceRoute = Boolean(runtimePieceMatch);
  const isAdminCommentsRoute = requestedPath === '/admin/comments';
  const isAdminSiteSettingsRoute = requestedPath === '/admin/site-identity';
  const isAdminPublicCopyRoute = requestedPath === '/admin/public-copy';
  const isAdminNavigationRoute = requestedPath === '/admin/navigation';
  const isAdminUserProfilesRoute = requestedPath === '/admin/user-profiles' || /^\/admin\/user-profiles\/[a-zA-Z0-9_-]+\/edit$/.test(requestedPath);
  const isAdminAiSettingsRoute = requestedPath === '/admin/ai-settings' || requestedPath === '/admin/ai/profiles' || requestedPath === '/admin/ai-settings/personas' || requestedPath === '/admin/user-profiles/keys' || requestedPath === '/admin/user-profiles/keys/create' || /^\/admin\/user-profiles\/keys\/[0-9]+\/edit$/.test(requestedPath) || requestedPath === '/admin/user-profiles/settings/create' || /^\/admin\/user-profiles\/settings\/[0-9]+\/edit$/.test(requestedPath) || requestedPath === '/admin/ai-settings/personas/create' || /^\/admin\/ai-settings\/personas\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminFeaturesRoute = requestedPath === '/admin/features';
  const isAdminPlatformConnectionsRoute = requestedPath === '/admin/platform-connections' || requestedPath === '/admin/platform-connections/create' || /^\/admin\/platform-connections\/[0-9]+\/edit$/.test(requestedPath) || requestedPath === '/admin/platform-connections/syndications/create' || requestedPath === '/admin/platform-connections/diagnostics' || /^\/admin\/platform-connections\/oauth-apps\/[a-z0-9-]+\/edit$/.test(requestedPath);
  const isAdminPagesRoute = requestedPath === '/admin' || requestedPath === '/admin/pages' || requestedPath === '/admin/pages/create' || /^\/admin\/pages\/[0-9]+\/edit$/.test(requestedPath) || /^\/admin\/pages\/[0-9]+\/sections\/create$/.test(requestedPath) || /^\/admin\/pages\/sections\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminPostsRoute = requestedPath === '/admin/posts' || requestedPath === '/admin/posts/create' || requestedPath === '/admin/posts/calendar' || /^\/admin\/posts\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminMediaRoute = requestedPath === '/admin/media' || requestedPath === '/admin/media/library';
  const isAdminFormsRoute = requestedPath === '/admin/forms' || requestedPath === '/admin/forms/create' || /^\/admin\/forms\/[0-9]+\/edit$/.test(requestedPath) || /^\/admin\/forms\/[0-9]+\/fields\/create$/.test(requestedPath) || /^\/admin\/forms\/fields\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminPiecesRoute = requestedPath === '/admin/pieces' || requestedPath === '/admin/pieces/library' || requestedPath === '/admin/pieces/create' || requestedPath === '/admin/pieces/generate' || requestedPath === '/admin/pieces/generate/preview' || requestedPath === '/admin/pieces/templates' || /^\/admin\/pieces\/templates\/[0-9]+\/edit$/.test(requestedPath) || /^\/admin\/pieces\/[0-9]+\/edit$/.test(requestedPath) || /^\/admin\/pieces\/[0-9]+\/versions(?:\/create|\/[0-9]+\/edit)?$/.test(requestedPath);
  const isAdminCategoriesRoute = requestedPath === '/admin/categories' || requestedPath === '/admin/categories/create' || /^\/admin\/categories\/[0-9]+\/edit$/.test(requestedPath) || /^\/admin\/art-media(?:\/create|\/[0-9]+\/edit)?$/.test(requestedPath);
  const isAdminTrashRoute = requestedPath === '/admin/trash' || requestedPath === '/admin/pages/trash';
  const isAdminFeedSourcesRoute = requestedPath === '/admin/feed-sources' || requestedPath === '/admin/feed-sources/create' || /^\/admin\/feed-sources\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminFeedImportsRoute = requestedPath === '/admin/feed-imports';
  const isAdminExhibitsRoute = requestedPath === '/admin/exhibits' || requestedPath === '/admin/exhibits/create' || /^\/admin\/exhibits\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminExhibitCollectionsRoute = requestedPath === '/admin/exhibit-collections' || requestedPath === '/admin/exhibit-collections/create' || /^\/admin\/exhibit-collections\/[0-9]+\/edit$/.test(requestedPath) || requestedPath === '/admin/collections' || requestedPath === '/admin/collections/create' || /^\/admin\/collections\/[0-9]+\/edit$/.test(requestedPath);
  const isAdminPlatformCollectionsRoute = requestedPath === '/admin/platform-collections' || requestedPath === '/admin/platform-collections/create' || requestedPath === '/admin/platform-collections/library' || /^\/admin\/platform-collections\/[0-9]+\/edit$/.test(requestedPath);
  const isPortfolioRoute = requestedPath === '/portfolio' || requestedPath === '/portfolio/pieces' || requestedPath === '/portfolio/art-media' || requestedPath === '/portfolio/exhibit-collections' || requestedPath === '/portfolio/platform-collections' || requestedPath === '/portfolio/exhibits' || requestedPath === '/pieces' || requestedPath === '/collections' || Boolean(pieceMatch || collectionMatch || exhibitMatch || portfolioCategorySlug || nativeCollectionSlug || immersiveCollectionSlug);
  const isBlogRoute = requestedPath === '/blog' || requestedPath === '/blog/categories' || requestedPath === '/blog/feeds' || Boolean(blogPostMatch || blogCategoryMatch);
  const loadContent = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    if (isLoginRoute || isUserSettingsRoute || isAdminSiteSettingsRoute || isAdminPublicCopyRoute || isAdminNavigationRoute || isAdminUserProfilesRoute || isAdminAiSettingsRoute || isAdminFeaturesRoute || isAdminPlatformConnectionsRoute || isImmersiveImageRoute || isAdminCommentsRoute || isAdminPagesRoute || isAdminPostsRoute || isAdminMediaRoute || isAdminFormsRoute || isAdminPiecesRoute || isAdminCategoriesRoute || isAdminTrashRoute || isAdminFeedSourcesRoute || isAdminFeedImportsRoute || isAdminExhibitsRoute || isAdminExhibitCollectionsRoute || isAdminPlatformCollectionsRoute) {
      setState((current) => ({ ...current, loading: false, error: null }));
      return;
    }
    if (contentFixture === 'loading') {
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
    }
    if (contentFixture === 'empty') {
      setState({
        ...initialState,
        site: { site: { title: 'Empty fixture', description: 'A successful empty-content fixture.', cta: { label: null, href: null } } },
        loading: false,
      });
      return;
    }
    try {
      const blogPostsPath = blogCategoryMatch ? `/api/categories/${blogCategoryMatch[1]}/posts?limit=25` : '/api/posts?limit=25';
      const categoriesPath = isPortfolioRoute ? '/api/categories?scope=portfolio' : '/api/categories';
      const [site, navigation, pages, postsResponse, categories, piecesResponse, collectionsResponse, nativeCollectionsResponse, exhibitsResponse, selectedPost, fullPost, selectedPiece, selectedRender, selectedCollection, selectedNativeCollection, selectedExhibit, searchResponse, commentsResponse, profileResponse] = await Promise.all([
        getJson<SiteResponse>('/api/site'),
        getJson<{ navigation: NavigationItem[] }>('/api/navigation'),
        getJson<{ pages: Page[] }>('/api/pages'),
        getJson<{ posts: BlogPost[] }>(blogPostsPath),
        getJson<{ categories: BlogCategory[] }>(categoriesPath),
        isPortfolioRoute ? getJson<{ pieces: ArtPiece[] }>('/api/art-pieces?limit=100') : Promise.resolve({ pieces: [] as ArtPiece[] }),
        isPortfolioRoute ? getJson<{ collections: PortfolioCollection[] }>('/api/collections?limit=100') : Promise.resolve({ collections: [] as PortfolioCollection[] }),
        isPortfolioRoute ? getJson<{ collections: NativeCollection[] }>('/api/exhibit-collections?limit=100') : Promise.resolve({ collections: [] as NativeCollection[] }),
        isPortfolioRoute ? getJson<{ exhibits: Exhibit[] }>('/api/exhibits?limit=100') : Promise.resolve({ exhibits: [] as Exhibit[] }),
        (blogPostMatch || runtimePostId) ? getJson<{ post: BlogPost }>(`/api/posts/${blogPostMatch?.[1] || runtimePostId}`) : Promise.resolve(null),
        (blogPostMatch || runtimePostId) ? getJson<{ content: string }>(`/api/posts/${blogPostMatch?.[1] || runtimePostId}/full`) : Promise.resolve(null),
        pieceMatch ? getJson<{ piece: ArtPiece }>(`/api/art-pieces/${pieceMatch[1]}`) : Promise.resolve(null),
        (pieceMatch || runtimePieceId) ? getJson<{ render: ArtPieceRender }>(`/api/art-pieces/${pieceMatch?.[1] || runtimePieceId}/render`) : Promise.resolve(null),
        (collectionMatch || immersiveCollectionSlug) ? getJson<{ collection: PortfolioCollection }>(`/api/collections/${collectionMatch?.[1] || immersiveCollectionSlug}`) : Promise.resolve(null),
        nativeCollectionSlug ? getJson<{ collection: NativeCollection }>(`/api/exhibit-collections/${nativeCollectionSlug}`) : Promise.resolve(null),
        exhibitMatch ? getJson<{ exhibit: Exhibit }>(`/api/exhibits/${exhibitMatch[1]}`) : Promise.resolve(null),
        isSearchRoute ? getJson<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(searchQuery)}&type=${encodeURIComponent(searchType)}&sort=${searchSort}`) : Promise.resolve({ results: [] as SearchResult[] }),
        blogPostMatch ? getJson<PublicComment[]>(`/api/posts/${blogPostMatch[1]}/comments`) : pieceMatch ? getJson<PublicComment[]>(`/api/pieces/${pieceMatch[1]}/comments`) : exhibitMatch ? getJson<PublicComment[]>(`/api/exhibits/${exhibitMatch[1]}/comments`) : nativeCollectionSlug ? getJson<PublicComment[]>(`/api/exhibit-collections/${nativeCollectionSlug}/comments`) : Promise.resolve([] as PublicComment[]),
        isProfileRoute ? getJson<PublicProfile>(`/api/users/${encodeURIComponent(profileMatch![1])}`) : Promise.resolve(null),
      ]);
      setState({ site, navigation: navigation.navigation, pages: pages.pages, posts: postsResponse.posts, categories: categories.categories, pieces: piecesResponse.pieces, collections: collectionsResponse.collections, nativeCollections: nativeCollectionsResponse.collections, exhibits: exhibitsResponse.exhibits, searchResults: searchResponse.results, comments: commentsResponse, profile: profileResponse, selectedPost: selectedPost?.post || null, fullPostContent: fullPost?.content || null, selectedPiece: selectedPiece?.piece || null, selectedRender: selectedRender?.render || null, selectedCollection: selectedCollection?.collection || null, selectedNativeCollection: selectedNativeCollection?.collection || null, selectedExhibit: selectedExhibit?.exhibit || null, loading: false, error: null });
    } catch {
      setState((current) => ({ ...current, loading: false, error: 'Published content could not be loaded.' }));
    }
  }, [contentFixture, isAdminAiSettingsRoute, isAdminCategoriesRoute, isAdminCommentsRoute, isAdminExhibitCollectionsRoute, isAdminExhibitsRoute, isAdminFeaturesRoute, isAdminFeedImportsRoute, isAdminFeedSourcesRoute, isAdminFormsRoute, isAdminMediaRoute, isAdminNavigationRoute, isAdminPagesRoute, isAdminPiecesRoute, isAdminPlatformCollectionsRoute, isAdminPlatformConnectionsRoute, isAdminPostsRoute, isAdminPublicCopyRoute, isAdminSiteSettingsRoute, isAdminTrashRoute, isAdminUserProfilesRoute, isLoginRoute, isUserSettingsRoute, nativeCollectionSlug, runtimePieceId, runtimePostId]);

  useEffect(() => { void loadContent(); }, [loadContent]);
  const title = state.site?.site.title || 'Augment Humankind';
  const description = state.site?.site.description || 'A local-first content system.';
  const currentPage = state.pages.find((page) => page.url === requestedPath || (pageAliasMatch ? page.slug === pageAliasMatch[1] : false) || (requestedPath === '/' && page.systemKey === 'home'));
  const isNotFound = !state.loading && !state.error && requestedPath !== '/' && !currentPage && !isBlogRoute && !isPortfolioRoute && !isSearchRoute && !isProfileRoute && !isLoginRoute && !isUserSettingsRoute && !isRuntimePieceRoute && !isImmersiveImageRoute && !runtimePostId && !isAdminCommentsRoute && !isAdminSiteSettingsRoute && !isAdminPublicCopyRoute && !isAdminNavigationRoute && !isAdminUserProfilesRoute && !isAdminAiSettingsRoute && !isAdminFeaturesRoute && !isAdminPlatformConnectionsRoute && !isAdminPagesRoute && !isAdminPostsRoute && !isAdminMediaRoute && !isAdminFormsRoute && !isAdminPiecesRoute && !isAdminCategoriesRoute && !isAdminTrashRoute && !isAdminFeedSourcesRoute && !isAdminFeedImportsRoute && !isAdminExhibitsRoute && !isAdminExhibitCollectionsRoute && !isAdminPlatformCollectionsRoute;
  const hasBlogNavigation = state.navigation.some((item) => item.url === '/blog');
  const isAdminRoute = isAdminCommentsRoute || isAdminSiteSettingsRoute || isAdminPublicCopyRoute || isAdminNavigationRoute || isAdminUserProfilesRoute || isAdminAiSettingsRoute || isAdminFeaturesRoute || isAdminPlatformConnectionsRoute || isAdminPagesRoute || isAdminPostsRoute || isAdminMediaRoute || isAdminFormsRoute || isAdminPiecesRoute || isAdminCategoriesRoute || isAdminTrashRoute || isAdminFeedSourcesRoute || isAdminFeedImportsRoute || isAdminExhibitsRoute || isAdminExhibitCollectionsRoute || isAdminPlatformCollectionsRoute || isUserSettingsRoute;

  useEffect(() => {
    const routeTitle = blogPostMatch && state.selectedPost?.title
      ? `${state.selectedPost.title} · ${title}`
      : pieceMatch && state.selectedPiece?.title
        ? `${state.selectedPiece.title} · ${title}`
      : collectionMatch && state.selectedCollection?.name
          ? `${state.selectedCollection.name} · ${title}`
      : exhibitMatch && state.selectedExhibit?.title
        ? `${state.selectedExhibit.title} · ${title}`
      : requestedPath === '/blog' || blogCategoryMatch || requestedPath === '/blog/feeds'
        ? `Blog · ${title}`
        : isSearchRoute
          ? `Search · ${title}`
        : isProfileRoute && state.profile?.user.name
          ? `${state.profile.user.name} · ${title}`
        : isPortfolioRoute
          ? `Portfolio · ${title}`
        : title;
    document.title = routeTitle;
  }, [blogCategoryMatch, blogPostMatch, collectionMatch, exhibitMatch, immersiveCollectionSlug, isPortfolioRoute, isProfileRoute, isSearchRoute, nativeCollectionSlug, pieceMatch, requestedPath, state.profile?.user.name, state.selectedCollection?.name, state.selectedExhibit?.title, state.selectedPiece?.title, state.selectedPost?.title, title]);

  useEffect(() => {
    const existing = document.head.querySelector('link[rel="canonical"]');
    const canonicalPath = pageAliasMatch && currentPage?.url ? currentPage.url : requestedPath;
    const href = !isAdminRoute && !isNotFound && !state.error
      ? canonicalHref(state.site?.site.canonicalPublicUrl, canonicalPath)
      : null;
    if (!href) {
      existing?.remove();
      return;
    }
    const link = existing || document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', href);
    if (!existing) document.head.appendChild(link);
    return () => { if (link.isConnected) link.remove(); };
  }, [currentPage?.url, isAdminRoute, isNotFound, requestedPath, state.error, state.site?.site.canonicalPublicUrl]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="site-header">
        <a className="brand" href="/" aria-label={`${title} home`}>
          {safeImageUrl(state.site?.site.logo?.light || null) && <picture>
            {safeImageUrl(state.site?.site.logo?.dark || null) && <source media="(prefers-color-scheme: dark)" srcSet={safeImageUrl(state.site!.site.logo!.dark)!} />}
            <img src={safeImageUrl(state.site!.site.logo!.light)!} alt="" aria-hidden="true" />
          </picture>}
          <span>{title}</span>
        </a>
        <nav aria-label="Primary navigation">
          {state.navigation.map((item) => (
            safeHref(item.url) && <a key={item.id} href={safeHref(item.url)!} target={item.target || undefined} rel={item.target === '_blank' ? 'noreferrer noopener' : undefined}>{item.label}</a>
          ))}
          {!hasBlogNavigation && <a href="/blog">Blog</a>}
        </nav>
      </header>
      <main id="main-content">
        <section className="hero" aria-labelledby="page-title">
          <p className="eyebrow">Local-first rewrite</p>
          <h1 id="page-title">{title}</h1>
          <p className="lede">{description}</p>
          {state.site?.site.cta.label && safeHref(state.site.site.cta.href) && <a className="button" href={safeHref(state.site.site.cta.href)!}>{state.site.site.cta.label}</a>}
        </section>
        {state.loading && <p className="status" role="status">Loading public content…</p>}
        {state.error && <div className="error" role="alert"><p>{state.error}</p><button type="button" onClick={() => void loadContent()}>Try again</button></div>}
        {!state.loading && !state.error && isRuntimePieceRoute && <RuntimePieceView render={state.selectedRender} immersive={requestedPath.startsWith('/immersive/')} />}
        {!state.loading && !state.error && immersiveCollectionSlug && <RuntimeCollectionView collection={state.selectedCollection} pieces={state.pieces} />}
        {!state.loading && !state.error && isImmersiveImageRoute && <RuntimeImageView source={decodeImmersiveImageReference(immersiveImageMatch![1])} title={searchParams.get('title') || ''} alt={searchParams.get('alt') || ''} caption={searchParams.get('caption') || ''} description={searchParams.get('description') || ''} />}
        {!state.loading && !state.error && runtimePostId && <EmbedPostView post={state.selectedPost} content={state.fullPostContent} />}
        {!state.loading && !state.error && isSearchRoute && (
          <section className="content-panel search-panel" aria-labelledby="search-heading">
            <div className="section-heading"><p className="eyebrow">Site search</p><h2 id="search-heading">Search</h2></div>
            <form className="search-form" action="/search" method="get" role="search">
              <label htmlFor="search-query">Search published content</label>
              <input id="search-query" name="q" type="search" defaultValue={searchQuery} maxLength={200} />
              <button className="button" type="submit">Search</button>
            </form>
            {searchQuery.trim() === '' ? <p className="empty-state">Enter a search term above.</p> : state.searchResults.length === 0 ? <p className="empty-state">No published content matched that search.</p> : <div className="page-list">{state.searchResults.map((result) => <article className="page-card" key={`${result.type}-${result.id}`}><p className="page-kind">{result.type}{result.engine ? ` · ${result.engine}` : ''}</p><h3>{result.url ? <a href={result.url}>{result.title || 'Untitled result'}</a> : result.title || 'Untitled result'}</h3><p>{result.snippet.replace(/<\/?mark>/gu, '')}</p></article>)}</div>}
          </section>
        )}
        {!state.loading && !state.error && isProfileRoute && <ProfileView profile={state.profile} />}
        {!state.loading && !state.error && isLoginRoute && <LocalLoginView />}
        {!state.loading && !state.error && isUserSettingsRoute && <UserSettingsView />}
        {!state.loading && !state.error && isAdminSiteSettingsRoute && <><AdminSiteSettingsView /><AdminSiteAssetsView /><AdminThemeHistoryView /></>}
        {!state.loading && !state.error && isAdminPublicCopyRoute && <AdminPublicCopyView />}
        {!state.loading && !state.error && isAdminNavigationRoute && <AdminPagesView />}
        {!state.loading && !state.error && isAdminUserProfilesRoute && <AdminUserProfilesView />}
        {!state.loading && !state.error && isAdminAiSettingsRoute && <><AdminAiSettingsView /><AdminAiVendorPreferencesView /><AdminAiKeysView /><AdminAiPersonasView /></>}
        {!state.loading && !state.error && isAdminFeaturesRoute && <AdminFeaturesView />}
        {!state.loading && !state.error && isAdminPlatformConnectionsRoute && <><AdminPlatformConnectionsView /><AdminPlatformIntegrationsInventory /><AdminPlatformOAuthAppForm /><AdminSyndicationRecordForm /><AdminSyndicationDeleteList /></>}
        {!state.loading && !state.error && isAdminCommentsRoute && <><AdminCommentsView /><AdminReactionsInventory /><AdminReactionModeration /></>}
        {!state.loading && !state.error && isAdminPagesRoute && <AdminPagesView />}
        {!state.loading && !state.error && isAdminPostsRoute && <AdminPostsView />}
        {!state.loading && !state.error && isAdminMediaRoute && <AdminMediaView />}
        {!state.loading && !state.error && isAdminFormsRoute && <AdminFormsView />}
        {!state.loading && !state.error && isAdminPiecesRoute && (requestedPath === '/admin/pieces/templates' || /^\/admin\/pieces\/templates\/[0-9]+\/edit$/.test(requestedPath) ? <AdminPieceTemplatesView /> : <AdminPiecesView />)}
        {!state.loading && !state.error && isAdminCategoriesRoute && <AdminCategoriesView />}
        {!state.loading && !state.error && isAdminTrashRoute && <AdminTrashView />}
        {!state.loading && !state.error && isAdminFeedSourcesRoute && <AdminFeedSourcesEditor />}
        {!state.loading && !state.error && isAdminFeedImportsRoute && <AdminFeedImportsView />}
        {!state.loading && !state.error && isAdminExhibitsRoute && <AdminExhibitsEditor />}
        {!state.loading && !state.error && isAdminExhibitCollectionsRoute && <AdminExhibitCollectionsEditor />}
        {!state.loading && !state.error && isAdminPlatformCollectionsRoute && <AdminPlatformCollectionsEditor />}
        {!state.loading && !state.error && isBlogRoute && (
          <section className="content-panel blog-panel" aria-labelledby="blog-heading">
            <div className="section-heading"><p className="eyebrow">Published writing</p><h2 id="blog-heading">{blogPostMatch ? state.selectedPost?.title || 'Post not found' : blogCategoryMatch ? `Category: ${blogCategoryMatch[1]}` : requestedPath === '/blog/categories' ? 'Blog categories' : requestedPath === '/blog/feeds' ? 'Feeds' : 'Blog'}</h2></div>
            {requestedPath === '/blog/feeds' ? <div className="category-list"><article className="page-card"><h3>All posts</h3><p>Subscribe to the complete published-post feed.</p><p><a href="/feed.xml">Atom</a> · <a href="/feed.json">JSON Feed</a> · <a href="/feeds/mf2">h-feed JSON</a></p></article>{state.categories.map((category) => <article className="page-card" key={category.id}><h3>{category.name}</h3><p>{category.publishedPostCount} published posts</p><p><a href={`/blog/category/${category.slug}/feed.xml`}>Atom</a> · <a href={`/blog/category/${category.slug}/feed.json`}>JSON Feed</a></p></article>)}</div> : blogPostMatch ? state.selectedPost ? <article className="post-detail">{safeImageUrl(state.selectedPost.featuredImageUrl) && <img className="content-thumbnail" src={safeImageUrl(state.selectedPost.featuredImageUrl)!} alt={state.selectedPost.title || 'Post'} />}<p className="page-kind">{state.selectedPost.author.name}</p>{state.fullPostContent ? <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(state.fullPostContent) }} /> : <p className="section-content">{state.selectedPost.content}</p>}{state.selectedPost.commentsEnabled && <CommentsView comments={state.comments} endpoint={`/api/posts/${state.selectedPost.id}/comments`} />}<a href="/blog">Back to blog</a></article> : <p className="empty-state">That post is not available.</p> : requestedPath === '/blog/categories' ? <div className="category-list">{state.categories.map((category) => <article className="page-card" key={category.id}><h3><a href={`/blog/category/${category.slug}`}>{category.name}</a></h3><p>{category.publishedPostCount} published posts</p>{category.description && <p>{category.description}</p>}</article>)}</div> : state.posts.length === 0 ? <p className="empty-state">No published posts are available yet.</p> : <div className="page-list">{state.posts.map((post) => <article className="page-card" key={post.id}>{safeImageUrl(post.featuredImageUrl) && <img className="content-thumbnail" src={safeImageUrl(post.featuredImageUrl)!} alt={post.title || 'Post'} loading="lazy" />}<p className="page-kind">{post.categories[0]?.name || 'Post'}</p><h3><a href={`/blog/posts/${post.id}`}>{post.title || 'Untitled post'}</a></h3><p>{post.content.slice(0, 220)}{post.content.length > 220 ? '…' : ''}</p></article>)}</div>}
            {!blogPostMatch && <p className="section-links"><a href="/blog">All posts</a> · <a href="/blog/categories">Categories</a></p>}
          </section>
        )}
        {!state.loading && !state.error && isPortfolioRoute && <PortfolioView path={requestedPath} piece={state.selectedPiece} render={state.selectedRender} collection={state.selectedCollection} nativeCollection={state.selectedNativeCollection} exhibit={state.selectedExhibit} pieces={state.pieces} collections={state.collections} nativeCollections={state.nativeCollections} exhibits={state.exhibits} comments={state.comments} categories={state.categories} />}
        {!state.loading && !state.error && isNotFound && (
          <section className="content-panel" aria-labelledby="not-found-heading">
            <div className="section-heading"><p className="eyebrow">404</p><h2 id="not-found-heading">Page not found</h2></div>
            <p className="empty-state">That public URL does not match a published page.</p>
            <a className="button" href="/">Return home</a>
          </section>
        )}
        {!state.loading && !state.error && !isNotFound && !isBlogRoute && !isPortfolioRoute && !isSearchRoute && !isProfileRoute && !isLoginRoute && !isUserSettingsRoute && !isAdminSiteSettingsRoute && !isAdminNavigationRoute && !isAdminUserProfilesRoute && !isAdminAiSettingsRoute && !isAdminPlatformConnectionsRoute && !isAdminCommentsRoute && !isAdminPagesRoute && !isAdminPostsRoute && !isAdminMediaRoute && !isAdminFormsRoute && !isAdminPiecesRoute && !isAdminCategoriesRoute && !isAdminTrashRoute && !isAdminFeedSourcesRoute && !isAdminFeedImportsRoute && !isAdminExhibitsRoute && !isAdminExhibitCollectionsRoute && !isAdminPlatformCollectionsRoute && (
          <section className="content-panel" aria-labelledby="pages-heading">
            <div className="section-heading"><p className="eyebrow">Published pages</p><h2 id="pages-heading">Site content</h2></div>
            {currentPage ? <article className="page-detail"><p className="page-kind">{currentPage.navLabel || currentPage.systemKey || 'Page'}</p><h2>{currentPage.title}</h2>{currentPage.description && <p>{currentPage.description}</p>}{currentPage.sections.length === 0 ? <p className="empty-state">This page has no published sections yet.</p> : <ManagedPageSections sections={currentPage.sections} />}<a href="/">Back to all pages</a></article> : state.pages.length === 0 ? <p className="empty-state">No published pages are available yet.</p> : (
              <div className="page-list">
                {state.pages.map((page) => <article className="page-card" key={page.id}><p className="page-kind">{page.navLabel || page.systemKey || 'Page'}</p><h3><a href={page.url}>{page.title}</a></h3>{page.description && <p>{page.description}</p>}</article>)}
              </div>
            )}
          </section>
        )}
      </main>
      <footer className="site-footer"><p>Content is served from the configured CMS database.</p></footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
