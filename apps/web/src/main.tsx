import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { sanitizePublicRichHtml, sanitizeRichHtml } from './rich-content.js';
import { excerptText as boundedText } from './artwork-utils.js';
import { bindStreamLifecycle, deviceAvailability, permissionFailure } from './immersive-device.js';
import { resolveApiUrl, resolveSafeImageUrl } from './origin.js';
import { computePageMetadata } from './public-metadata.js';
import { computeDiffLines } from './artwork-utils.js';
import { effectiveThemeMode, readStoredThemePreference, type ThemePreference, writeStoredThemePreference } from './theme.js';
import { CollectionRequestError, loadRuntimeCollection } from './runtime-collection-loading.js';

const configuredApiOrigin = (import.meta.env.VITE_API_ORIGIN || '').trim().replace(/\/$/u, '');
const apiOriginUrl = (path: string): string => resolveApiUrl(path, configuredApiOrigin);
// Public gallery cards and supporting portfolio surfaces should expose a
// useful summary, not the entire CMS description. Explicit longer limits are
// still available for version prompts where the extra context is intentional.
const excerptText = (value: string | null | undefined, maxLength = 140): string => boundedText(value, maxLength);
const fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (!configuredApiOrigin) return window.fetch(input, init);
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const resolved = new URL(rawUrl, window.location.origin);
  const target = resolved.origin === window.location.origin
    ? `${configuredApiOrigin}${resolved.pathname}${resolved.search}${resolved.hash}`
    : resolved.href;
  const credentials = target.startsWith(`${configuredApiOrigin}/`) && init?.credentials === 'same-origin' ? 'include' : init?.credentials;
  return window.fetch(target, credentials ? { ...init, credentials } : init);
};

type SiteResponse = {
  site: {
    title: string;
    description: string;
    canonicalPublicUrl?: string | null;
    logo?: { light: string | null; dark: string | null; layout: string };
    cta: { label: string | null; href: string | null };
    theme?: string;
    palette?: string;
    defaultThemeMode?: 'system' | 'light' | 'dark';
    colors?: { light: Record<string, string>; dark: Record<string, string> };
    publicCopy?: { portfolio: Record<string, unknown>; publicArt: Record<string, unknown> };
    themeRuntime?: { status: 'ready'; css: string; js: string; html: string } | { status: 'rejected'; error: string };
  };
};
type NavigationItem = { id: number; label: string; url: string; target: string | null; isVisible?: boolean; sortOrder?: number };
type PageSection = { id: number; sectionKind: string; formId: number | null; heading: string | null; content: string; contentHtml?: string; wrapperClass: string | null; isRequired?: boolean };
type AdminSiteSettings = { siteTitle: string; heroSubheading: string; canonicalPublicUrl: string | null; ctaLabel: string | null; ctaHref: string | null; logoUrl: string | null; logoDarkUrl: string | null; logoLayout: string; theme: string; palette: string; defaultThemeMode: 'system' | 'light' | 'dark' };
type Page = { id: number; systemKey: string | null; title: string; slug: string; url: string; navLabel: string | null; description: string | null; status?: 'draft' | 'published'; showInNav?: boolean; updatedAt?: string | null; meta?: { title: string | null; description: string | null; ogTitle: string | null; ogDescription: string | null; ogImage: string | null }; sections: PageSection[] };
type BlogPost = { id: number; author: { name: string; imageUrl: string | null }; title: string; content: string; sourceUrl: string | null; featuredImageUrl: string | null; createdAt: string | null; categories: Array<{ id?: number; name: string; slug: string }>; commentCount: number; reactionCount: number; commentsEnabled?: boolean; status?: string; contentFormat?: 'plain' | 'html'; scheduledAt?: string | null };
type BlogCategory = { id: number; name: string; slug: string; description: string | null; publishedPostCount: number };
type ArtPieceVersion = { id: number; versionNumber: number; prompt?: string | null; engine: string | null; generationMode?: string | null; generationVendor?: string | null; generationModel?: string | null; aiProfileName?: string | null; aiPersonaName?: string | null; sonicParams?: { enabled?: boolean; feel?: string | null; [key: string]: unknown } | null; cameraOverlay?: boolean | null; validationStatus?: string | null };

function hasSoundCapability(sonicParams: ArtPieceVersion['sonicParams']): boolean {
  return Boolean(sonicParams && sonicParams.enabled !== false);
}
type ArtPiece = { id: number; title: string; description: string; engine: string | null; status: string; thumbnailUrl: string | null; thumbnailAltText?: string | null; commentsEnabled?: boolean; categories: Array<{ id: number; name: string; slug: string }>; versionCount: number; currentVersion: ArtPieceVersion | null };
type ArtPieceRender = { id: number; title: string; versionNumber: number; engine: string | null; cameraOverlay?: boolean; handControl?: boolean; cameraPlacement?: 'background' | 'overlay'; htmlCode: string; cssCode: string; generatedCode: string; media: Array<{ id: number; filename: string; mimeType: string; url: string }> };
type CollectionItem = { itemType: string; itemId: number; sortOrder: number };
type PortfolioCollection = { id: number; slug: string; name: string; description: string; artistStatement: string; biography: string; thumbnailUrl?: string | null; commentsEnabled?: boolean; itemCount: number; rows?: number | null; cols?: number | null; items?: CollectionItem[] };
type NativeCollection = { id: number; slug: string; name: string; description: string; descriptionHtml?: string | null; thumbnailType?: string | null; thumbnailValue?: string | null; firstActiveExhibitThumbnailType?: string | null; firstActiveExhibitThumbnailValue?: string | null; commentsEnabled?: boolean; exhibitCount: number; exhibits?: Exhibit[] };
type Exhibit = { id: number; slug: string; title: string; artistName: string | null; year: string | null; medium: string | null; dimensions: string | null; description: string; descriptionHtml?: string | null; placardNotes: string; placardNotesHtml?: string | null; thumbnailType: string | null; thumbnailValue: string | null; commentsEnabled?: boolean; items?: Array<{ id: number; mediaKind: string; mediaFileId: number | null; posterMediaFileId: number | null; altText: string | null; title: string | null; caption: string | null; iframeHtml?: string | null; contentHtml?: string | null; contentWrapperClass?: string | null; sortOrder: number }> };
type SearchResult = { id: number; type: string; title: string; url: string | null; snippet: string; engine?: string; createdAt: string | null };
type PublicComment = { id: number; author_name: string; content: string; created_at: string; can_manage: boolean };
type PublicProfile = { user: { id: number; name: string; username: string; image: string | null; bio: string; website: string | null }; posts: Array<{ id: number; title: string; createdAt: string }>; pieces: Array<{ id: number; title: string; engine?: string | null; description?: string }>; comments: Array<{ id: number; content: string; createdAt: string; itemType: string; itemId: number }> };
type ContentState = { site: SiteResponse | null; navigation: NavigationItem[]; pages: Page[]; posts: BlogPost[]; categories: BlogCategory[]; pieces: ArtPiece[]; collections: PortfolioCollection[]; nativeCollections: NativeCollection[]; exhibits: Exhibit[]; searchResults: SearchResult[]; comments: PublicComment[]; profile: PublicProfile | null; selectedPost: BlogPost | null; fullPostContent: string | null; selectedPiece: ArtPiece | null; selectedRender: ArtPieceRender | null; selectedCollection: PortfolioCollection | null; selectedNativeCollection: NativeCollection | null; selectedExhibit: Exhibit | null; runtimeCollectionUnavailable: string | null; loading: boolean; error: string | null };

const initialState: ContentState = { site: null, navigation: [], pages: [], categories: [], posts: [], pieces: [], collections: [], nativeCollections: [], exhibits: [], searchResults: [], comments: [], profile: null, selectedPost: null, fullPostContent: null, selectedPiece: null, selectedRender: null, selectedCollection: null, selectedNativeCollection: null, selectedExhibit: null, runtimeCollectionUnavailable: null, loading: true, error: null };

function publicCopyText(copy: Record<string, unknown> | undefined, keys: string[], fallback: string): string {
  let value: unknown = copy;
  for (const key of keys) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
    value = (value as Record<string, unknown>)[key];
  }
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function safeThemeToken(value: string): string | null {
  const normalized = value.trim();
  if (!normalized || normalized.length > 200 || /[;{}]/u.test(normalized)) return null;
  return /^-?\d+(?:\.\d+)?\s+(?:\d+(?:\.\d+)?%?)\s+(?:\d+(?:\.\d+)?%?)$/u.test(normalized) ? `hsl(${normalized})` : normalized;
}

function ThemeControl({ value, onChange }: { value: ThemePreference; onChange: (value: ThemePreference) => void }) {
  const toggle = () => {
    const isDark = value === 'dark' || (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    onChange(isDark ? 'light' : 'dark');
  };
  const isDark = value === 'dark' || (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  return <button className="theme-toggle" id="theme-toggle" type="button" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}><svg className="theme-icon" aria-hidden="true" viewBox="0 0 24 24" focusable="false"><title>{isDark ? 'Light mode' : 'Dark mode'}</title>{isDark ? <path d="M12 3v2m0 14v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M3 12h2m14 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" /> : <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />}</svg></button>;
}

type AccountSession = { authenticated: boolean; user: { id: string; name: string | null; username: string | null; role: string } | null };

// Public header account surface. Session state comes from the anonymous-safe
// session endpoint; the profile photo is fetched only for authenticated
// visitors through the existing profile-settings boundary and rendered only
// when it resolves to a safe same-origin image.
function AccountControl() {
  const [session, setSession] = useState<AccountSession | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    void getJson<AccountSession>('/api/auth/session').then((body) => {
      if (cancelled) return;
      setSession(body);
      if (body.authenticated) {
        void getJson<{ profile: { image: string | null } }>('/api/auth/profile-settings').then((profile) => { if (!cancelled) setPhotoUrl(safeImageUrl(profile.profile?.image || null)); }).catch(() => { /* icon fallback remains */ });
      }
    }).catch(() => { /* anonymous header affordance remains */ });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!containerRef.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('click', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  async function signOut() {
    try {
      const csrfToken = await getAdminCsrf();
      const response = await fetch('/api/auth/logout', { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
      if (response.ok) { window.location.href = '/'; return; }
    } catch { /* keep the menu open with a truthful state */ }
    setOpen(false);
  }
  const account = session?.user || null;
  const displayName = account?.name || account?.username || 'your account';
  return <div className="account-control" ref={containerRef}>
    {session === null ? null : session.authenticated && account ? (
      <>
        <button className="account-toggle" type="button" aria-expanded={open} aria-haspopup="menu" aria-label={`Account menu for ${displayName}`} onClick={() => setOpen((current) => !current)}>
          {photoUrl ? <img className="account-photo" src={photoUrl} alt="" /> : <PieceToolbarIcon name="user" />}
        </button>
        {open && <div className="account-menu" role="menu" aria-label="Account actions">
          <a role="menuitem" href={account.username ? `/user/${encodeURIComponent(account.username)}` : '/user/settings'}>Profile</a>
          <a role="menuitem" href="/user/settings">Account settings</a>
          <button role="menuitem" type="button" onClick={() => void signOut()}>Sign out</button>
        </div>}
      </>
    ) : (
      <>
        <button className="account-toggle" type="button" aria-expanded={open} aria-haspopup="menu" aria-label="Open sign-in menu" onClick={() => setOpen((current) => !current)}>
          <PieceToolbarIcon name="user" />
        </button>
        {open && <div className="account-menu" role="menu" aria-label="Sign-in choices">
          <a role="menuitem" href="/login">Sign in</a>
        </div>}
      </>
    )}
  </div>;
}

function themeRuntimeDocument(runtime: { css: string; js: string; html: string }, theme: string): string {
  const css = runtime.css.replace(/<\/style/giu, '<\\/style');
  const js = runtime.js.replace(/<\/script/giu, '<\\/script');
  const html = runtime.html.replace(/<\/script/giu, '<\\/script');
  const safeTheme = theme.trim().replace(/[^a-z0-9_-]/giu, '').slice(0, 64) || 'default';
  return `<!doctype html><html data-layout-theme="${safeTheme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><style>:root{--paper:0 0% 0%;}${css}</style></head><body>${html}<script>window.addEventListener('error',()=>parent.postMessage({type:'theme-runtime-error'},'*'));try{${js}}catch{parent.postMessage({type:'theme-runtime-error'},'*')}</script></body></html>`;
}

function ThemeRuntimeFrame({ runtime, theme }: { runtime: SiteResponse['site']['themeRuntime']; theme?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => { if (event.data?.type === 'theme-runtime-error') setFailed(true); };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  if (!runtime || runtime.status === 'rejected' || (!runtime.css && !runtime.js && !runtime.html) || failed) return null;
  return <iframe className="theme-runtime" title="Custom site theme" aria-hidden="true" tabIndex={-1} sandbox="allow-scripts" srcDoc={themeRuntimeDocument(runtime, theme || '')} />;
}

function AdminNavigation({ path }: { path: string }) {
  const groups = [
    { label: 'Content', links: [['/admin', 'Dashboard'], ['/admin/pages', 'Pages'], ['/admin/posts', 'Posts'], ['/admin/posts/calendar', 'Calendar'], ['/admin/media', 'Media'], ['/admin/forms', 'Forms'], ['/admin/categories', 'Categories']] },
    { label: 'Portfolio', links: [['/admin/pieces', 'Pieces'], ['/admin/pieces/generate', 'Generate with AI'], ['/admin/platform-collections', 'Platform collections'], ['/admin/exhibit-collections', 'Exhibit collections'], ['/admin/exhibits', 'Exhibits']] },
    { label: 'Operations', links: [['/admin/comments', 'Moderation'], ['/admin/trash', 'Trash'], ['/admin/feed-sources', 'Feed sources'], ['/admin/feed-imports', 'Feed imports']] },
    { label: 'Settings', links: [['/admin/site-identity', 'Site identity'], ['/admin/public-copy', 'Public copy'], ['/admin/navigation', 'Navigation'], ['/admin/features', 'Features'], ['/admin/ai-settings', 'AI settings'], ['/admin/user-profiles', 'Users'], ['/admin/platform-connections', 'Integrations']] },
  ];
  return <aside className="admin-shell-nav" aria-label="Administration navigation">
    <div className="admin-shell-nav-heading"><p className="eyebrow">Operator console</p><h2>Administration</h2></div>
    {groups.map((group) => <section key={group.label} aria-labelledby={`admin-nav-${group.label.toLowerCase()}`}><h3 id={`admin-nav-${group.label.toLowerCase()}`}>{group.label}</h3><nav aria-label={`${group.label} administration`}>
      {group.links.map(([href, label]) => <a key={href} href={href} aria-current={path === href || (href !== '/admin' && path.startsWith(`${href}/`)) ? 'page' : undefined}>{label}</a>)}
    </nav></section>)}
    <div className="admin-shell-nav-footer"><a href="/user/settings">Account settings</a><a href="/admin/logout">Sign out</a><a href="/">View public site</a></div>
  </aside>;
}

function pieceRenderDocument(render: ArtPieceRender, context: Record<string, unknown> = {}): string {
  const resolveAssets = (source: string) => render.media.reduce((value, media) => {
    return value.replace(new RegExp(`(?:/image|/media|/api/media-assets)/${media.id}(?=[/?#"')\\s]|$)`, 'g'), () => media.url);
  }, source);
  const css = resolveAssets(render.cssCode).replace(/<\/style/gi, '<\\/style');
  const html = resolveAssets(render.htmlCode);
  const script = resolveAssets(render.generatedCode).replace(/<\/script/gi, '<\\/script');
  const engine = render.engine || (/<a-scene\b/i.test(html) ? 'aframe' : /\b(?:p5|createCanvas|setup\s*\()/i.test(script) ? 'p5' : 'custom');
  const c2Interactive = engine === 'c2_interactive' || (engine === 'c2' && /addEventListener|pointer|touch|mouse/i.test(`${html}\n${script}`));
  const runtimeOrigin = window.location.origin;
  const runtimeContext = JSON.stringify({ ...context, pieceId: render.id, c2Interactive, cameraOverlay: render.cameraOverlay !== false, handControl: render.handControl !== false, cameraPlacement: render.cameraPlacement === 'background' ? 'background' : 'overlay' }).replace(/</g, '\\u003c');
  const runtimeConfig = JSON.stringify({ id: render.id, engine, code: script });
  const stageCss = 'html,body{height:100%;width:100%;margin:0;overflow:hidden;background:#000}body{display:block}a-scene{display:block!important;height:100%!important;width:100%!important;position:relative!important}a-scene canvas,.a-canvas,canvas{display:block!important;width:100%!important;height:100%!important;max-height:none;max-width:none;}';
  const aframeBootstrap = engine === 'aframe' ? `<script src="${runtimeOrigin}/piece-runtime/aframe.min.js"></script>` : '';
  // The sandbox may be opaque, so MediaPipe's local WASM/model fetches need
  // the same runtime origin explicitly allowed by CSP. CORS remains limited
  // to the public vendor directory; this does not grant parent-frame access.
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' ${runtimeOrigin} data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval' ${runtimeOrigin}; worker-src data: blob:; media-src 'self' ${runtimeOrigin} data: blob:; font-src 'self' ${runtimeOrigin} data:; connect-src ${runtimeOrigin} data: blob:; frame-src 'none'; base-uri 'none'; form-action 'none'"><style>${css}${stageCss}</style></head><body><div id="piece-error" role="alert" hidden></div>${html}${aframeBootstrap}<script>window.CREATR_PIECE_CONTEXT=${runtimeContext};window.PIECE_ENGINE=${JSON.stringify(engine)};window.PIECE_CODE=${JSON.stringify(script)};window.PIECE_ID=${JSON.stringify(render.id)};window.__CREATR_RUNTIME_CONFIG=${runtimeConfig};</script><script src="${runtimeOrigin}/piece-runtime/piece-runtime.js"></script><script>window.setTimeout(()=>{if(!window.__CREATR_RUNTIME_STARTED){const error=document.getElementById('piece-error');if(error){error.hidden=false;error.textContent='The interactive runtime could not be started.';}try{postToParent({type:'creatr-runtime-error',message:'The interactive runtime could not be started.'});}catch(_){} }},10000);</script></body></html>`;
}

function blobDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('invalid_media_data'));
    reader.onerror = () => reject(reader.error || new Error('media_read_failed'));
    reader.readAsDataURL(blob);
  });
}

async function prepareRuntimeRender(render: ArtPieceRender): Promise<{ render: ArtPieceRender; failedAssets: number }> {
  let remainingBytes = 128 * 1024 * 1024;
  let failedAssets = 0;
  const media = await Promise.all(render.media.map(async (asset) => {
    try {
      const response = await fetch(asset.url, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('media_fetch_failed');
      const contentLength = Number(response.headers.get('content-length') || 0);
      if (contentLength > 64 * 1024 * 1024 || contentLength > remainingBytes) throw new Error('media_too_large');
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > 64 * 1024 * 1024 || bytes.byteLength > remainingBytes) throw new Error('media_too_large');
      remainingBytes -= bytes.byteLength;
      const mimeType = response.headers.get('content-type')?.split(';', 1)[0] || asset.mimeType || 'application/octet-stream';
      return { ...asset, url: await blobDataUrl(new Blob([bytes], { type: mimeType })) };
    } catch {
      failedAssets += 1;
      return asset;
    }
  }));
  return { render: { ...render, media }, failedAssets };
}

type WallGalleryItem = { key: string; label: string; alt: string; source: string | null; engine?: string | null; renderId?: number };

function RuntimeWallGallery({ title, items }: { title: string; items: WallGalleryItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveBudget, setLiveBudget] = useState(3);
  const [renders, setRenders] = useState<Record<number, ArtPieceRender>>({});
  const [failedRenders, setFailedRenders] = useState<Record<number, boolean>>({});
  const [wallState, setWallState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ordered = items;
  const active = Math.min(activeIndex, Math.max(ordered.length - 1, 0));
  const liveIds = ordered
    .map((item, index) => ({ item, index, distance: Math.abs(index - active) }))
    .filter(({ item }) => item.renderId)
    .sort((left, right) => left.distance - right.distance)
    .slice(0, liveBudget)
    .map(({ item }) => item.renderId!);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 44rem)');
    const update = () => setLiveBudget(media.matches ? 1 : 3);
    update(); media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    let cancelled = false;
    for (const id of liveIds) {
      if (renders[id] || failedRenders[id]) continue;
      void getOptionalJson<{ render: ArtPieceRender } | null>(`/api/art-pieces/${id}/render`, null).then((body) => {
        if (cancelled) return;
        if (!body?.render) { setFailedRenders((current) => ({ ...current, [id]: true })); return; }
        void prepareRuntimeRender(body.render).then((prepared) => { if (!cancelled) setRenders((current) => ({ ...current, [id]: prepared.render })); }).catch(() => { if (!cancelled) setFailedRenders((current) => ({ ...current, [id]: true })); });
      }).catch(() => { if (!cancelled) setFailedRenders((current) => ({ ...current, [id]: true })); });
    }
    return () => { cancelled = true; };
  }, [liveBudget, active, liveIds.join(','), Object.keys(failedRenders).join(',')]);
  useEffect(() => {
    if (ordered.length === 0) { setWallState('ready'); return; }
    let disposed = false;
    let dispose = () => {};
    async function mountWall() {
      try {
        const runtimeOrigin = window.location.origin;
        const THREE = await import(/* @vite-ignore */ new URL('/piece-runtime/three.module.js', runtimeOrigin).href);
        const { OrbitControls } = await import(/* @vite-ignore */ new URL('/piece-runtime/OrbitControls.js', runtimeOrigin).href);
        const canvas = canvasRef.current;
        if (disposed || !canvas) return;
        const host = canvas.parentElement;
        if (!host) return;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor('#f1ece2', 1);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
        const controls = new OrbitControls(camera, canvas);
        controls.enableDamping = true;
        controls.enablePan = true;
        controls.minPolarAngle = 0.01;
        controls.maxPolarAngle = Math.PI - 0.01;
        scene.add(new THREE.AmbientLight(0xffffff, 1.38));
        const keyLight = new THREE.DirectionalLight(0xfffcf6, 0.9);
        keyLight.position.set(0.8, 4.8, 5.2);
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xf3ede2, 0.35);
        fillLight.position.set(-3.1, 2.4, 1.8);
        scene.add(fillLight);
        const columns = Math.max(1, Math.min(4, ordered.length));
        const rows = Math.max(1, Math.ceil(ordered.length / columns));
        const slotWidth = 3.2;
        const slotHeight = 2.4;
        const artWidth = 2.2;
        const artHeight = 1.65;
        const centerY = Math.max(1.35, ((rows - 1) * slotHeight) / 2 + 1.55);
        const wallWidth = Math.max(22, columns * slotWidth + 2);
        const wallHeight = Math.max(11, rows * slotHeight + 5);
        const backWall = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth + 4, wallHeight), new THREE.MeshStandardMaterial({ color: '#f8f5ee', roughness: 1 }));
        backWall.position.set(0, centerY, -1.35);
        scene.add(backWall);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth + 8, 18), new THREE.MeshStandardMaterial({ color: '#d7d0c4', roughness: 0.98 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, 0, 1.9);
        scene.add(floor);
        const textureLoader = new THREE.TextureLoader();
        const meshes: Array<{ mesh: any; index: number }> = [];
        const materials: any[] = [];
        ordered.forEach((item, index) => {
          const row = Math.floor(index / columns);
          const col = index % columns;
          const x = (col - (columns - 1) / 2) * slotWidth;
          const y = centerY + ((rows - 1) / 2 - row) * slotHeight;
          const panel = new THREE.Mesh(new THREE.BoxGeometry(artWidth + 0.3, artHeight + 0.3, 0.05), new THREE.MeshStandardMaterial({ color: '#fcfaf6', roughness: 0.96 }));
          panel.position.set(x, y, -1.16);
          scene.add(panel);
          const material = new THREE.MeshBasicMaterial({ color: '#e8e4de' });
          materials.push(material);
          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(artWidth, artHeight), material);
          mesh.position.set(x, y, -1.08);
          mesh.userData.index = index;
          scene.add(mesh);
          const frame = new THREE.Mesh(new THREE.BoxGeometry(artWidth + 0.12, artHeight + 0.12, 0.03), new THREE.MeshStandardMaterial({ color: '#d8d1c7', roughness: 0.92 }));
          frame.position.set(x, y, -1.12);
          scene.add(frame);
          meshes.push({ mesh, index });
          if (item.source) textureLoader.load(item.source, (texture: any) => { if (!disposed) { texture.colorSpace = THREE.SRGBColorSpace; material.map = texture; material.color.set('#ffffff'); material.needsUpdate = true; } }, undefined, () => {});
        });
        const target = new THREE.Vector3(0, centerY - 0.16, -1.08);
        camera.position.set(0, centerY + 0.2, -1.08 + Math.max(8, columns * 2.1));
        camera.lookAt(target);
        controls.target.copy(target);
        controls.minDistance = 1.2;
        controls.maxDistance = Math.max(20, columns * 8);
        controls.update();
        const resize = () => { const width = Math.max(host.clientWidth, 320); const height = Math.max(host.clientHeight, 320); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); };
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const select = (event: PointerEvent) => { const rect = canvas.getBoundingClientRect(); pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1); raycaster.setFromCamera(pointer, camera); const hit = raycaster.intersectObjects(meshes.map((entry) => entry.mesh), false)[0]; if (hit?.object?.userData?.index !== undefined) setActiveIndex(Number(hit.object.userData.index)); };
        let frame = 0;
        const animate = () => { if (disposed) return; controls.update(); renderer.render(scene, camera); frame = requestAnimationFrame(animate); };
        canvas.addEventListener('pointerup', select);
        window.addEventListener('resize', resize);
        resize();
        animate();
        if (!disposed) setWallState('ready');
        dispose = () => { cancelAnimationFrame(frame); canvas.removeEventListener('pointerup', select); window.removeEventListener('resize', resize); controls.dispose(); meshes.forEach(({ mesh }) => { mesh.geometry.dispose(); }); materials.forEach((material) => { material.map?.dispose(); material.dispose(); }); renderer.dispose(); };
      } catch { if (!disposed) setWallState('failed'); }
    }
    void mountWall();
    return () => { disposed = true; dispose(); };
  }, [ordered.map((item) => `${item.key}:${item.source || ''}`).join('|')]);
  if (ordered.length === 0) return <section className="collection-wall" aria-label={`${title} wall gallery`}><div className="media-placeholder">This gallery has no staged items.</div></section>;
  const move = (offset: number) => setActiveIndex((current) => Math.min(ordered.length - 1, Math.max(0, current + offset)));
  const selected = ordered[active];
  const selectedRender = selected?.renderId ? renders[selected.renderId] : null;
  const selectedFailed = selected?.renderId ? failedRenders[selected.renderId] : false;
  const retrySelected = () => { if (!selected?.renderId) return; setRenders((current) => { const next = { ...current }; delete next[selected.renderId!]; return next; }); setFailedRenders((current) => { const next = { ...current }; delete next[selected.renderId!]; return next; }); };
  return <section className="collection-wall" aria-label={`${title} wall gallery`} tabIndex={0} onKeyDown={(event) => { if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return; if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); move(1); } }}>
    <div className="collection-wall-toolbar" role="toolbar" aria-label={`${title} gallery controls`}><button className="button secondary-button" type="button" aria-label="Show previous collection item" disabled={active === 0} onClick={() => move(-1)}>←</button><span aria-live="polite">{active + 1} / {ordered.length}</span><button className="button secondary-button" type="button" aria-label="Show next collection item" disabled={active === ordered.length - 1} onClick={() => move(1)}>→</button></div>
    <div className="collection-wall-scene" data-wall-state={wallState} data-live-budget={liveBudget}><canvas ref={canvasRef} aria-label={`${title} Three.js gallery wall`} />{wallState === 'failed' && <p className="collection-wall-status" role="status">The 3D wall is unavailable; use the item controls below to browse the collection.</p>}</div>
    <section className="collection-wall-selected" aria-live="polite" aria-label={`Selected item: ${selected?.label || title}`}><p className="collection-wall-selected-title">{selected?.label}</p>{selectedFailed ? <><span className="media-placeholder">Interactive artwork unavailable.</span><button className="button secondary-button" type="button" onClick={retrySelected}>Retry artwork</button></> : selectedRender ? <iframe className="collection-wall-runtime" title={`${selected.label} interactive artwork`} sandbox="allow-scripts" allow="fullscreen; autoplay" srcDoc={pieceRenderDocument(selectedRender)} /> : selected?.source ? <img src={selected.source} alt={selected.alt} /> : <span className="media-placeholder">Preview unavailable.</span>}</section>
    <ol className="collection-wall-items" aria-label={`${title} gallery items`}>{ordered.map((item, index) => <li key={item.key} data-wall-slot={liveIds.includes(item.renderId || -1) ? 'live' : 'still'} data-wall-engine={item.engine || 'media'}><button type="button" aria-label={`Show ${item.label}`} aria-pressed={index === active} onClick={() => setActiveIndex(index)}>{item.label}<span className="collection-wall-item-engine">{item.engine || 'image'}</span></button></li>)}</ol>
  </section>;
}

function RuntimePieceView({ render, immersive = false, isolatedRoute = false, context = {}, soundAvailable = false }: { render: ArtPieceRender | null; immersive?: boolean; isolatedRoute?: boolean; context?: Record<string, unknown>; soundAvailable?: boolean }) {
  if (!render) return <section className="content-panel" aria-labelledby="runtime-piece-heading"><h2 id="runtime-piece-heading">Piece unavailable</h2><p className="empty-state">This interactive piece is not available.</p></section>;
  const contextSoundParams = context.sonic as ArtPieceVersion['sonicParams'] | null | undefined;
  return <RuntimePieceFrame key={`${render.id}-${render.versionNumber}`} render={render} immersive={immersive} isolatedRoute={isolatedRoute} context={context} soundAvailable={contextSoundParams !== undefined ? hasSoundCapability(contextSoundParams) : soundAvailable} />;
}

function PieceToolbarIcon({ name }: { name: 'screenshot' | 'download' | 'fullscreen' | 'sound-off' | 'sound-on' | 'chevron-down' | 'hand' | 'camera' | 'microphone' | 'motion' | 'exit' | 'user' | 'embed' }) {
  const common = { viewBox: '0 0 24 24', width: 19, height: 19, fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (name === 'screenshot') return <svg {...common} fill="currentColor" stroke="none"><path d="M9 4.5 7.8 6H5.5A2.5 2.5 0 0 0 3 8.5v9A2.5 2.5 0 0 0 5.5 20h13a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 18.5 6h-2.3L15 4.5H9Zm3 4a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 1 1 0-9.5Zm0 1.75a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" /></svg>;
  if (name === 'download') return <svg {...common}><path d="M12 3v11" /><path d="m7 10 5 5 5-5" /><path d="M5 20h14" /></svg>;
  if (name === 'embed') return <svg {...common} width={14} height={14} strokeWidth={2}><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>;
  if (name === 'fullscreen') return <svg {...common} strokeWidth={2}><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>;
  if (name === 'sound-off') return <svg {...common}><path d="M11 5 6 9H3v6h3l5 4z" /><path d="m22 9-6 6m0-6 6 6" /></svg>;
  if (name === 'sound-on') return <svg {...common}><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" /></svg>;
  if (name === 'hand') return <svg {...common} width={20} height={20} strokeWidth={1.8}><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 10V3.5a1.5 1.5 0 0 1 3 0V10M13 10V4.5a1.5 1.5 0 0 1 3 0V11M16 11V7.5a1.5 1.5 0 0 1 3 0V14c0 4.4-2.6 7-7 7h-1.2a6 6 0 0 1-5.1-2.9L3.4 14a1.6 1.6 0 0 1 2.7-1.7L7 13.5V11Z" /></svg>;
  if (name === 'camera') return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="m8 7 1.5-2.5h5L16 7" /><circle cx="12" cy="13" r="3.5" /></svg>;
  if (name === 'microphone') return <svg {...common}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></svg>;
  if (name === 'motion') return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m12 7.5 2.4 5.2-2.4 3.8-2.4-3.8z" /></svg>;
  if (name === 'exit') return <svg {...common} strokeWidth={2}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></svg>;
  if (name === 'user') return <svg {...common}><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>;
  return <svg {...common} width={12} height={12} strokeWidth={2.4}><path d="m6 9 6 6 6-6" /></svg>;
}

type CameraState = 'off' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'insecure';
type HandControlState = 'off' | 'requesting' | 'active' | 'lost-hand' | 'denied' | 'unavailable';
type HandPoseSnapshot = { engine: string; phase: string; position?: number[]; rotation?: number[]; quaternion?: number[] };
type PieceGestureBridge = {
  toggleHandControl?: (enabled: boolean) => void;
  toggleCameraBackground?: (enabled: boolean) => void;
  resetView?: () => unknown;
};

type VisitorPoint = { x: number; y: number };
type VisitorTool = 'pencil' | 'brush' | 'eraser';
type VisitorStroke = { points: VisitorPoint[]; tool: VisitorTool; size: number; color: string };
type VisitorHistory = { past: VisitorStroke[][]; present: VisitorStroke[]; future: VisitorStroke[][] };
const VISITOR_SWATCHES = [
  ['Black', '#000000'], ['White', '#ffffff'], ['Red', '#ef4444'], ['Orange', '#f97316'],
  ['Yellow', '#facc15'], ['Green', '#22c55e'], ['Blue', '#3b82f6'], ['Purple', '#a855f7'],
] as const;
function visitorHistory(): VisitorHistory { return { past: [], present: [], future: [] }; }
function visitorIntersects(stroke: VisitorStroke, point: VisitorPoint, radius: number): boolean {
  return stroke.points.some((start, index) => {
    const end = stroke.points[index + 1] || start;
    const dx = end.x - start.x; const dy = end.y - start.y; const length = dx * dx + dy * dy;
    const projection = length ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length)) : 0;
    return Math.hypot(point.x - (start.x + projection * dx), point.y - (start.y + projection * dy)) <= radius;
  });
}

function PieceStageControls({ frameRef, surfaceRef, pieceId, soundAvailable, cameraAvailable, handControlAllowed, drawingAvailable, cameraPlacement = 'overlay', immersive = false, backHref = null }: { frameRef: RefObject<HTMLIFrameElement | null>; surfaceRef: RefObject<HTMLDivElement | null>; pieceId: number; soundAvailable: boolean; cameraAvailable: boolean; handControlAllowed: boolean; drawingAvailable: boolean; cameraPlacement?: 'background' | 'overlay'; immersive?: boolean; backHref?: string | null }) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [device, setDevice] = useState<'camera' | 'microphone' | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>('off');
  const [cameraMessage, setCameraMessage] = useState('');
  const [cameraOpacity, setCameraOpacity] = useState(0.35);
  const [cameraMirrored, setCameraMirrored] = useState(false);
  const [handControlSupported, setHandControlSupported] = useState(false);
  const [handControlState, setHandControlState] = useState<HandControlState>('off');
  const [handControlMode, setHandControlMode] = useState<'hand' | 'device_tilt'>('hand');
  const [handPose, setHandPose] = useState<HandPoseSnapshot | null>(null);
  const [drawingEnabled, setDrawingEnabled] = useState(false);
  const [drawingTool, setDrawingTool] = useState<VisitorTool>('pencil');
  const [drawingSize, setDrawingSize] = useState(4);
  const [drawingColor, setDrawingColor] = useState('#ffffff');
  const [drawingStrokes, setDrawingStrokes] = useState<VisitorStroke[]>([]);
  const [drawingHistory, setDrawingHistory] = useState<VisitorHistory>(visitorHistory);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingPointerRef = useRef<number | null>(null);
  const drawingStrokesRef = useRef<VisitorStroke[]>([]);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraReleaseRef = useRef<(() => void) | null>(null);
  const cameraRequestRef = useRef(0);
  const streamReleaseRef = useRef<(() => void) | null>(null);
  const handOwnedCameraRef = useRef(false);
  drawingStrokesRef.current = drawingStrokes;
  const redrawDrawing = useCallback(() => {
    const canvas = drawingCanvasRef.current; const stage = surfaceRef.current;
    if (!canvas || !stage) return;
    const scale = window.devicePixelRatio || 1; const width = Math.max(1, Math.floor(stage.clientWidth * scale)); const height = Math.max(1, Math.floor(stage.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const context = canvas.getContext('2d'); if (!context) return; context.clearRect(0, 0, width, height);
    for (const stroke of drawingStrokesRef.current) {
      const lineWidth = stroke.size * scale * (stroke.tool === 'brush' ? 1.75 : 1); context.strokeStyle = stroke.color; context.fillStyle = stroke.color; context.lineWidth = lineWidth; context.lineCap = stroke.tool === 'brush' ? 'round' : 'butt'; context.lineJoin = stroke.tool === 'brush' ? 'round' : 'miter';
      const first = stroke.points[0]; if (!first) continue; context.beginPath(); context.moveTo(first.x * width, first.y * height); for (const point of stroke.points.slice(1)) context.lineTo(point.x * width, point.y * height); if (stroke.points.length === 1) context.fillRect(first.x * width - lineWidth / 2, first.y * height - lineWidth / 2, lineWidth, lineWidth); else context.stroke();
    }
  }, [surfaceRef, drawingStrokes]);
  useEffect(() => {
    if (!drawingAvailable) return;
    redrawDrawing(); const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(redrawDrawing); if (surfaceRef.current) observer?.observe(surfaceRef.current);
    return () => observer?.disconnect();
  }, [drawingAvailable, redrawDrawing, surfaceRef]);
  function drawingPoint(event: React.PointerEvent<HTMLCanvasElement>): VisitorPoint { const rect = event.currentTarget.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }; }
  function commitDrawing(next: VisitorStroke[]) { setDrawingHistory((history) => ({ past: [...history.past, history.present], present: next, future: [] })); drawingStrokesRef.current = next; setDrawingStrokes([...next]); }
  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) { if (!drawingEnabled || drawingPointerRef.current !== null) return; event.currentTarget.setPointerCapture(event.pointerId); drawingPointerRef.current = event.pointerId; const point = drawingPoint(event); if (drawingTool === 'eraser') { commitDrawing(drawingStrokesRef.current.filter((stroke) => !visitorIntersects(stroke, point, drawingSize / Math.max(1, surfaceRef.current?.clientWidth || 320)))); return; } commitDrawing([...drawingStrokesRef.current, { points: [point], tool: drawingTool, size: drawingSize, color: drawingColor }]); }
  function continueDrawing(event: React.PointerEvent<HTMLCanvasElement>) { if (!drawingEnabled || drawingPointerRef.current !== event.pointerId) return; const point = drawingPoint(event); if (drawingTool === 'eraser') { const radius = drawingSize / Math.max(1, surfaceRef.current?.clientWidth || 320); commitDrawing(drawingStrokesRef.current.filter((stroke) => !visitorIntersects(stroke, point, radius))); return; } const next = drawingStrokesRef.current.map((stroke, index) => index === drawingStrokesRef.current.length - 1 ? { ...stroke, points: [...stroke.points, point] } : stroke); drawingStrokesRef.current = next; setDrawingStrokes(next); }
  function endDrawing(event: React.PointerEvent<HTMLCanvasElement>) { if (drawingPointerRef.current === event.pointerId) { drawingPointerRef.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); } }
  function undoDrawing() { const previous = drawingHistory.past.at(-1); if (!previous) return; const next = { past: drawingHistory.past.slice(0, -1), present: previous, future: [drawingHistory.present, ...drawingHistory.future] }; setDrawingHistory(next); drawingStrokesRef.current = next.present; setDrawingStrokes([...next.present]); }
  function redoDrawing() { const future = drawingHistory.future[0]; if (!future) return; const next = { past: [...drawingHistory.past, drawingHistory.present], present: future, future: drawingHistory.future.slice(1) }; setDrawingHistory(next); drawingStrokesRef.current = next.present; setDrawingStrokes([...next.present]); }
  function clearDrawing() { if (drawingStrokesRef.current.length) commitDrawing([]); }
  useEffect(() => () => {
    cameraRequestRef.current += 1;
    cameraReleaseRef.current?.();
    streamReleaseRef.current?.();
  }, []);
  function send(data: Record<string, unknown>, transfer: Transferable[] = []) {
    frameRef.current?.contentWindow?.postMessage(data, immersive ? '*' : window.location.origin, transfer);
  }
  function requestRuntimeCapabilities() {
    send({ type: 'creatr-sound-capabilities-request' });
  }
  function callFrameGesture(method: keyof PieceGestureBridge, arg?: boolean): boolean {
    if (immersive) return false;
    try {
      const bridge = (frameRef.current?.contentWindow as (Window & { __creatrSonicGesture?: PieceGestureBridge }) | null)?.__creatrSonicGesture;
      const action = bridge?.[method];
      if (typeof action !== 'function') return false;
      if (method === 'toggleHandControl' || method === 'toggleCameraBackground') (action as (enabled: boolean) => unknown)(Boolean(arg));
      else (action as () => unknown)();
      return true;
    } catch { return false; }
  }
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || (!immersive && event.origin !== window.location.origin)) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'creatr-sound-voices') {
        setHandControlSupported(handControlAllowed && data.voices?.handControlSupported === true);
        return;
      }
      if (data.type === 'creatr-runtime-capabilities') {
        setHandControlSupported(handControlAllowed && data.handControlSupported === true);
        return;
      }
      if (data.type === 'creatr-sound-hand-control-state') {
        setHandControlMode(data.mode === 'device_tilt' ? 'device_tilt' : 'hand');
        setHandControlState((current) => data.enabled ? 'active' : current === 'denied' ? 'denied' : 'off');
        return;
      }
      if (data.type === 'creatr-hand-control-presence') {
        setHandControlState(data.state === 'lost-hand' ? 'lost-hand' : 'active');
        return;
      }
      if (data.type === 'creatr-hand-control-pose' && data.pose && typeof data.pose === 'object') {
        const pose = data.pose as Record<string, unknown>;
        const vector = (value: unknown) => Array.isArray(value) && value.every((item) => typeof item === 'number' && Number.isFinite(item)) ? value as number[] : undefined;
        setHandPose({ engine: typeof data.engine === 'string' ? data.engine : 'unknown', phase: typeof data.phase === 'string' ? data.phase : 'unknown', position: vector(pose.position), rotation: vector(pose.rotation), quaternion: vector(pose.quaternion) });
        return;
      }
      if (data.type === 'creatr-sonic-capability-state' && data.detail?.capability === 'hand_control') {
        const state = data.detail.state;
        if (state === 'loading') setHandControlState('requesting');
        else if (state === 'unavailable') setHandControlState(/denied|permission/i.test(String(data.detail.reason || '')) ? 'denied' : 'unavailable');
        else if (state === 'inactive') setHandControlState('off');
        else if (state === 'active') setHandControlState('active');
        return;
      }
      if (data.type === 'creatr-sound-camera-bg-state') {
        setCameraState(data.enabled ? 'active' : 'off');
        setCameraMessage(data.enabled ? 'Camera view is active.' : 'Camera access is off until you choose Show camera.');
        if (typeof data.opacity === 'number' && Number.isFinite(data.opacity)) setCameraOpacity(Math.max(0, Math.min(1, data.opacity)));
        return;
      }
      if (data.type === 'creatr-camera-frame-ack') {
        setCameraMessage('Camera relay is active.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [cameraPlacement, frameRef, handControlAllowed, immersive]);
  useEffect(() => {
    if (cameraPlacement !== 'overlay' || !cameraStreamRef.current) return;
    let stopped = false;
    let timer = 0;
    const relay = async () => {
      if (stopped) return;
      const video = cameraVideoRef.current || document.querySelector<HTMLVideoElement>('.piece-camera-overlay');
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 256; canvas.height = 256;
          canvas.getContext('2d')?.drawImage(video, 0, 0, 256, 256);
          const bitmap = await createImageBitmap(canvas);
          send({ type: 'creatr-camera-frame', bitmap });
        } catch { setCameraMessage('Camera relay is unavailable in this browser.'); }
      }
      timer = window.setTimeout(() => void relay(), 66);
    };
    void relay();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [cameraPlacement, cameraState, immersive, frameRef]);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onLoad = () => requestRuntimeCapabilities();
    frame.addEventListener('load', onLoad);
    requestRuntimeCapabilities();
    const retryTimers = [0, 100, 500].map((delay) => window.setTimeout(requestRuntimeCapabilities, delay));
    return () => {
      frame.removeEventListener('load', onLoad);
      retryTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [frameRef, immersive]);
  async function screenshot() {
    setMessage('Preparing screenshot…');
    const frame = frameRef.current;
    if (!frame?.contentWindow) { setMessage('Screenshot is unavailable until the piece loads.'); return; }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.contentWindow || event.data?.type !== 'creatr-screenshot') return;
      window.removeEventListener('message', onMessage);
      if (typeof event.data.dataUrl !== 'string' || !event.data.dataUrl.startsWith('data:image/')) { setMessage('This piece does not expose a screenshot yet.'); return; }
      const overlay = drawingCanvasRef.current;
      if (!overlay || !drawingStrokesRef.current.length) { const link = document.createElement('a'); link.href = event.data.dataUrl; link.download = 'piece-screenshot.png'; link.click(); setMessage('Screenshot downloaded.'); return; }
      const artwork = new Image(); artwork.onload = () => { const composite = document.createElement('canvas'); composite.width = artwork.naturalWidth; composite.height = artwork.naturalHeight; const context = composite.getContext('2d'); if (!context) return; context.drawImage(artwork, 0, 0, composite.width, composite.height); context.drawImage(overlay, 0, 0, composite.width, composite.height); const link = document.createElement('a'); link.href = composite.toDataURL('image/png'); link.download = 'piece-screenshot.png'; link.click(); setMessage('Screenshot downloaded.'); }; artwork.src = event.data.dataUrl;
    };
    window.addEventListener('message', onMessage);
    send({ type: 'creatr-screenshot' });
    window.setTimeout(() => { window.removeEventListener('message', onMessage); setMessage((current) => current === 'Preparing screenshot…' ? 'Screenshot is unavailable until the piece renders.' : current); }, 4000);
  }
  async function fullscreen() {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await surfaceRef.current?.requestFullscreen?.(); } catch { setMessage('Fullscreen is unavailable in this browser.'); }
  }
  async function requestDevice(next: 'camera' | 'microphone') {
    const availability = deviceAvailability(window.isSecureContext, Boolean(navigator.mediaDevices?.getUserMedia));
    if (availability !== 'available') { setMessage(availability === 'insecure' ? 'Camera and microphone require a secure browser context.' : 'This browser or device cannot provide that capability.'); return; }
    setMessage('Waiting for browser permission…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: next === 'camera', audio: next === 'microphone' });
      streamReleaseRef.current?.();
      streamReleaseRef.current = bindStreamLifecycle(stream, () => { streamReleaseRef.current = null; setDevice(null); setMessage(''); });
      setDevice(next);
      setMessage(next === 'camera' ? 'Camera access is active.' : 'Microphone access is active.');
    } catch (error) {
      const failure = permissionFailure(error instanceof DOMException ? error.name : undefined);
      setMessage(failure === 'denied' ? 'Permission was denied. You can try again from a user gesture.' : 'That capability is unavailable in this browser or context.');
    }
  }
  function releaseDevice() {
    streamReleaseRef.current?.();
    streamReleaseRef.current = null;
    setDevice(null);
    setMessage('');
  }
  function releaseCamera(nextMessage = '') {
    cameraRequestRef.current += 1;
    if (cameraPlacement === 'background') {
      if (!callFrameGesture('toggleCameraBackground', false)) send({ type: 'creatr-sound-camera-bg-toggle', enabled: false });
      setCameraState('off');
      setCameraMessage(nextMessage);
      return;
    }
    cameraReleaseRef.current?.();
    cameraReleaseRef.current = null;
    cameraStreamRef.current = null;
    send({ type: 'creatr-camera-stream', stream: null });
    setCameraState('off');
    setCameraMessage(nextMessage);
  }
  async function showCamera() {
    if (!cameraAvailable) return;
    if (cameraState === 'active' || cameraState === 'requesting') { releaseCamera(); return; }
    if (cameraPlacement === 'background') {
      setCameraState('requesting');
      setCameraMessage('Waiting for camera permission…');
      if (!callFrameGesture('toggleCameraBackground', true)) send({ type: 'creatr-sound-camera-bg-toggle', enabled: true });
      return;
    }
    const availability = deviceAvailability(window.isSecureContext, Boolean(navigator.mediaDevices?.getUserMedia));
    if (availability !== 'available') {
      setCameraState(availability);
      setCameraMessage(availability === 'insecure' ? 'Camera view requires a secure browser context.' : 'Camera view is unavailable in this browser or device.');
      return;
    }
    const requestId = ++cameraRequestRef.current;
    setCameraState('requesting');
    setCameraMessage('Waiting for camera permission…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (requestId !== cameraRequestRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      cameraReleaseRef.current?.();
      cameraStreamRef.current = stream;
      try { send({ type: 'creatr-camera-stream', stream }); } catch { /* The runtime will report unavailable if this browser cannot clone MediaStream. */ }
      cameraReleaseRef.current = bindStreamLifecycle(stream, () => {
        if (cameraStreamRef.current !== stream) return;
        cameraStreamRef.current = null;
        cameraReleaseRef.current = null;
        setCameraState('off');
        setCameraMessage('Camera stream ended. Show camera to try again.');
      });
      setCameraState('active');
      setCameraMessage('Camera view is active.');
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;
      const failure = permissionFailure(error instanceof DOMException ? error.name : undefined);
      setCameraState(failure === 'denied' ? 'denied' : 'unavailable');
      setCameraMessage(failure === 'denied' ? 'Camera permission was denied. You can try again from this control.' : 'Camera view is unavailable in this browser or device.');
    }
  }
  function toggleHandControl(enabled: boolean) {
    if (!handControlSupported) return;
    if (enabled) {
      setHandControlState('requesting');
      if (cameraAvailable && cameraState === 'off') {
        handOwnedCameraRef.current = true;
        void showCamera();
      } else {
        handOwnedCameraRef.current = false;
      }
      if (!callFrameGesture('toggleHandControl', true)) send({ type: 'creatr-sound-hand-control-toggle', enabled: true });
      return;
    }
    if (!callFrameGesture('toggleHandControl', false)) send({ type: 'creatr-sound-hand-control-toggle', enabled: false });
    setHandControlState('off');
    if (handOwnedCameraRef.current) {
      handOwnedCameraRef.current = false;
      releaseCamera('Camera access is off until you choose Show camera.');
    }
  }
  function resetView() {
    if (!callFrameGesture('resetView')) send({ type: 'creatr-reset-view' });
  }
  const poseData = handPose ? JSON.stringify(handPose) : '';
  useEffect(() => {
    const controls = surfaceRef.current?.querySelector<HTMLElement>('.piece-stage-controls');
    if (controls) {
      if (poseData) controls.setAttribute('data-hand-pose', poseData);
      else controls.removeAttribute('data-hand-pose');
    }
  }, [poseData, surfaceRef]);
  async function requestMotion() {
    const orientationEvent = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
    if (!orientationEvent) { setMessage('Device orientation is unavailable in this browser or context.'); return; }
    try {
      const result = typeof orientationEvent.requestPermission === 'function' ? await orientationEvent.requestPermission() : 'granted';
      setMessage(result === 'granted' ? 'Device orientation is available to the artwork.' : 'Device orientation was denied. You can try again from a user gesture.');
    } catch { setMessage('Device orientation was denied. You can try again from a user gesture.'); }
  }
  const cameraActive = cameraState === 'active'; const handActive = handControlState === 'active' || handControlState === 'lost-hand'; const pieceControlsAvailable = soundAvailable || cameraAvailable || handControlAllowed || drawingAvailable; const handStatus = handControlState === 'active' ? `Hand steering is active${handControlMode === 'device_tilt' ? ' with device tilt.' : '.'}` : handControlState === 'lost-hand' ? 'No hand detected. Show your hand to continue steering.' : handControlState === 'denied' ? 'Camera permission was denied. You can try again from this control.' : handControlState === 'unavailable' ? 'Hand steering is unavailable in this browser or device.' : handControlState === 'requesting' ? 'Waiting for camera permission…' : 'Hand steering is off';
  const downloadControl = <div className="piece-download-control"><button className="piece-stage-icon-button" data-tooltip="Download artwork" type="button" aria-expanded={downloadOpen} aria-label="Open download menu" onClick={() => setDownloadOpen((open) => !open)}><PieceToolbarIcon name="download" /></button>{downloadOpen && <div className="piece-download-menu" role="menu" aria-label="ZIP download options"><a role="menuitem" href={apiOriginUrl(`/pieces/${pieceId}/download`)}><PieceToolbarIcon name="download" /><span>Full ZIP</span></a><a role="menuitem" href={apiOriginUrl(`/pieces/${pieceId}/download?dl_camera=none`)}><PieceToolbarIcon name="download" /><span>Non-camera ZIP</span></a></div>}</div>;
  return <section className="piece-stage-controls" aria-label="Piece controls"><div className="piece-stage-toolbar" role="toolbar" aria-label="Piece actions">{immersive && backHref && <a className="piece-stage-icon-button piece-stage-vr-button" data-tooltip="Exit immersive view" href={backHref} aria-label="Exit immersive view"><PieceToolbarIcon name="exit" /></a>}<button className="piece-stage-icon-button" data-tooltip="Take screenshot" type="button" onClick={() => void screenshot()} aria-label="Take screenshot"><PieceToolbarIcon name="screenshot" /></button>{downloadControl}{!immersive && <a className="piece-stage-icon-button piece-stage-vr-button" data-tooltip="Open immersive / VR view" href={`/immersive/pieces/${pieceId}?returnTo=${encodeURIComponent(window.location.pathname)}`} aria-label="Immersive / VR">VR</a>}{soundAvailable && <button className="piece-stage-icon-button" data-tooltip={soundEnabled ? 'Mute sound' : 'Enable sound'} type="button" onClick={() => { const next = !soundEnabled; setSoundEnabled(next); send({ type: 'creatr-sound-toggle', enabled: next }); }} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}><PieceToolbarIcon name={soundEnabled ? 'sound-on' : 'sound-off'} /></button>}{pieceControlsAvailable && <button className="piece-stage-icon-button piece-controls-toggle" data-tooltip={controlsOpen ? 'Close camera and piece controls' : 'Open camera and piece controls'} type="button" onClick={() => setControlsOpen((open) => !open)} aria-expanded={controlsOpen} aria-controls="piece-camera-controls" aria-label={controlsOpen ? 'Close camera and piece controls' : 'Open camera and piece controls'}><PieceToolbarIcon name={cameraAvailable ? 'camera' : 'hand'} /></button>}{immersive && cameraAvailable && <><button className="piece-stage-icon-button" data-tooltip={cameraActive ? 'Stop camera access' : 'Enable camera'} type="button" onClick={() => cameraActive ? releaseCamera() : void showCamera()} aria-pressed={cameraActive} aria-label={cameraActive ? 'Stop camera access' : 'Enable camera'}><PieceToolbarIcon name="camera" /></button><button className="piece-stage-icon-button" data-tooltip={device === 'microphone' ? 'Stop microphone access' : 'Enable microphone'} type="button" onClick={() => device === 'microphone' ? releaseDevice() : void requestDevice('microphone')} aria-pressed={device === 'microphone'} aria-label={device === 'microphone' ? 'Stop microphone access' : 'Enable microphone'}><PieceToolbarIcon name="microphone" /></button><button className="piece-stage-icon-button" data-tooltip="Enable device orientation" type="button" onClick={() => void requestMotion()} aria-label="Enable device orientation"><PieceToolbarIcon name="motion" /></button></>}{handControlAllowed && <button className="piece-stage-icon-button" data-tooltip="Show interaction guide" type="button" onClick={() => setGuideOpen((open) => !open)} aria-expanded={guideOpen} aria-label="Show hand gesture guide"><PieceToolbarIcon name="hand" /></button>}<button className="piece-stage-icon-button" data-tooltip="Expand piece to fullscreen" type="button" onClick={() => void fullscreen()} aria-label="Expand piece to fullscreen"><PieceToolbarIcon name="fullscreen" /></button></div>{controlsOpen && <div className="piece-controls-panel" id="piece-camera-controls" role="region" aria-label="Piece controls">{cameraAvailable && <><div className="piece-control-row"><span>Camera view</span><button className="piece-controls-button" type="button" onClick={() => void showCamera()} aria-pressed={cameraActive}>{cameraActive ? 'Hide camera' : 'Show camera'}</button></div><label className="piece-control-row piece-control-range" htmlFor="piece-camera-opacity"><span>Camera opacity <output htmlFor="piece-camera-opacity">{Math.round(cameraOpacity * 100)}%</output></span><input id="piece-camera-opacity" type="range" min="0" max="100" step="1" value={Math.round(cameraOpacity * 100)} onChange={(event) => { const opacity = Number(event.target.value) / 100; setCameraOpacity(opacity); if (cameraPlacement === 'background') send({ type: 'creatr-sound-camera-bg-opacity', opacity }); }} /></label><div className="piece-control-row"><span>Mirror</span><button className="piece-controls-button" type="button" onClick={() => setCameraMirrored((mirrored) => !mirrored)} aria-pressed={cameraMirrored}>{cameraMirrored ? 'Mirrored' : 'Mirror'}</button></div><p className="piece-camera-status" role="status" aria-live="polite">{cameraMessage || 'Camera access is off until you choose Show camera.'}</p></>}{handControlSupported && <><div className="piece-control-row"><span>Hand steering</span><button className="piece-controls-button" type="button" onClick={() => void toggleHandControl(!handActive)} aria-pressed={handActive}>{handActive ? 'Stop steering' : 'Steer the piece'}</button></div><p className="piece-camera-status" role="status" aria-live="polite">{handStatus}</p><div className="piece-control-row"><span>View pose</span><button className="piece-controls-button" type="button" onClick={resetView}>Reset view</button></div></>}{drawingAvailable && <><div className="piece-control-row"><span>Visitor drawing</span><button className="piece-controls-button" type="button" onClick={() => setDrawingEnabled((enabled) => !enabled)} aria-pressed={drawingEnabled}>{drawingEnabled ? 'Stop drawing' : 'Draw'}</button></div><div className="piece-drawing-tools" role="radiogroup" aria-label="Drawing tool">{(['pencil', 'brush', 'eraser'] as const).map((tool) => <button key={tool} type="button" role="radio" aria-checked={drawingTool === tool} className="piece-controls-button" onClick={() => setDrawingTool(tool)}>{tool[0].toUpperCase() + tool.slice(1)}</button>)}</div><div className="piece-drawing-colors" role="radiogroup" aria-label="Stroke color">{VISITOR_SWATCHES.map(([name, color]) => <button key={color} type="button" role="radio" aria-label={name} aria-checked={drawingColor === color} className="piece-drawing-swatch" style={{ backgroundColor: color }} onClick={() => setDrawingColor(color)} />)}<label className="piece-drawing-custom">Custom color<input type="color" value={drawingColor} onChange={(event) => setDrawingColor(event.target.value)} /></label></div><label className="piece-control-row">Size <output>{drawingSize}px</output><input type="range" min="1" max="40" value={drawingSize} onChange={(event) => setDrawingSize(Number(event.target.value))} aria-label="Drawing size" /></label><div className="piece-drawing-actions"><button type="button" className="piece-controls-button" onClick={undoDrawing} disabled={!drawingHistory.past.length}>Undo</button><button type="button" className="piece-controls-button" onClick={redoDrawing} disabled={!drawingHistory.future.length}>Redo</button><button type="button" className="piece-controls-button" onClick={clearDrawing} disabled={!drawingStrokes.length}>Clear</button></div></>}</div>}{guideOpen && <p className="piece-stage-guide" role="note">Drag or swipe inside the artwork to explore it. Use the sound control only when you choose to enable audio. Camera and microphone access are requested only by explicit controls and may be unavailable.</p>}{message && <p className="status" role="status" aria-live="polite">{message}</p>}{cameraActive && cameraStreamRef.current && cameraPlacement === 'overlay' && <video className={`piece-camera-overlay${cameraMirrored ? ' is-mirrored' : ''}`} aria-label="Live camera view" autoPlay muted playsInline ref={(video) => { if (video && video.srcObject !== cameraStreamRef.current) { video.srcObject = cameraStreamRef.current; void video.play().catch(() => {}); } }} style={{ opacity: cameraOpacity }} />}{drawingAvailable && <canvas ref={drawingCanvasRef} aria-label="Visitor drawing overlay" onPointerDown={startDrawing} onPointerMove={continueDrawing} onPointerUp={endDrawing} onPointerCancel={endDrawing} style={{ position: 'absolute', inset: 0, zIndex: 12, width: '100%', height: '100%', pointerEvents: drawingEnabled ? 'auto' : 'none', touchAction: drawingEnabled ? 'none' : 'auto' }} />}</section>;
}

function RuntimePieceFrame({ render, immersive, isolatedRoute, context, soundAvailable }: { render: ArtPieceRender; immersive: boolean; isolatedRoute: boolean; context: Record<string, unknown>; soundAvailable: boolean }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [runtimeError, setRuntimeError] = useState('');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [runtimeRender, setRuntimeRender] = useState<ArtPieceRender | null>(null);
  const [failedAssets, setFailedAssets] = useState(0);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    let cancelled = false;
    setRuntimeRender(null); setFailedAssets(0); setState('loading');
    void prepareRuntimeRender(render).then((prepared) => {
      if (!cancelled) { setRuntimeRender(prepared.render); setFailedAssets(prepared.failedAssets); }
    }).catch(() => { if (!cancelled) { setRuntimeRender(render); setFailedAssets(render.media.length); } });
    return () => { cancelled = true; };
  }, [render]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || (!immersive && event.origin !== window.location.origin)) return;
      if (event.data?.type === 'creatr-runtime-error' || (event.data?.type === 'sketch-status' && event.data?.valid === false)) {
        const message = typeof event.data?.message === 'string' ? event.data.message : typeof event.data?.error === 'string' ? event.data.error : '';
        setRuntimeError(message.split('\n', 1)[0].slice(0, 240));
        setState('failed');
      }
      if (event.data?.type === 'creatr-runtime-started') setState('ready');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [immersive, runtimeRender]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update(); media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  const returnToParam = new URLSearchParams(window.location.search).get('returnTo') || '';
  const backHref = immersive ? (returnToParam.startsWith('/') && !returnToParam.startsWith('//') ? returnToParam : `/pieces/${render.id}`) : null;
  return <main className={immersive ? 'runtime-piece immersive-piece' : 'runtime-piece'} aria-label={`${render.title || 'Interactive piece'} artwork runtime`}>{reducedMotion && <p className="runtime-piece-status" role="status">Reduced motion is enabled; the artwork may limit animation.</p>}{failedAssets > 0 && <p className="runtime-piece-status" role="status">Some artwork assets could not be loaded; the runtime may be incomplete.</p>}<div ref={surfaceRef} className="runtime-piece-surface"><PieceStageControls frameRef={frameRef} surfaceRef={surfaceRef} pieceId={render.id} soundAvailable={soundAvailable} cameraAvailable={runtimeRender?.cameraOverlay !== false} handControlAllowed={runtimeRender?.handControl !== false} drawingAvailable={Boolean(runtimeRender && (runtimeRender.engine === 'c2_interactive' || (runtimeRender.engine === 'c2' && /addEventListener|pointer|touch|mouse/i.test(`${runtimeRender.htmlCode}\n${runtimeRender.generatedCode}`))))} cameraPlacement={runtimeRender?.cameraPlacement} immersive={immersive} backHref={backHref} />{state === 'failed' ? <section className="runtime-piece-fallback" role="alert"><h2>Interactive artwork unavailable</h2><p>{runtimeError ? `Runtime error: ${runtimeError}` : 'The isolated runtime could not be loaded. Try the detail page or another compatible browser.'}</p>{!isolatedRoute && <a className="button" href={`/pieces/${render.id}`}>View piece details</a>}</section> : runtimeRender && <iframe ref={frameRef} title={`${render.title || 'Interactive piece'} embed`} className="runtime-piece-frame" sandbox={immersive ? 'allow-scripts' : 'allow-scripts allow-same-origin'} allow={immersive ? 'fullscreen; camera; microphone; accelerometer; gyroscope; autoplay' : runtimeRender.cameraOverlay !== false ? 'fullscreen; camera; accelerometer; gyroscope; autoplay' : runtimeRender.handControl !== false ? 'fullscreen; camera; accelerometer; gyroscope; autoplay' : 'fullscreen; accelerometer; gyroscope; autoplay'} onLoad={() => { setState('ready'); frameRef.current?.contentWindow?.postMessage({ type: 'creatr-sound-capabilities-request' }, immersive ? '*' : window.location.origin); }} onError={() => { setRuntimeError('The isolated artwork frame failed to load.'); setState('failed'); }} srcDoc={pieceRenderDocument(runtimeRender, context)} />}</div>{state === 'loading' && <p className="runtime-piece-status" role="status">Loading isolated artwork…</p>}</main>;
}

function RuntimeCollectionView({ collection, pieces, isolated = false }: { collection: PortfolioCollection | null; pieces: ArtPiece[]; isolated?: boolean }) {
  if (!collection) return <section className="content-panel" aria-labelledby="runtime-collection-heading"><h1 id="runtime-collection-heading">Collection unavailable</h1><p className="empty-state">This collection is not available.</p></section>;
  return <main className="runtime-piece immersive-piece" aria-labelledby="runtime-collection-heading"><h1 id="runtime-collection-heading" className="sr-only">{collection.name || 'Interactive collection'}</h1><section className="runtime-collection-content"><p>{collection.description}</p><CollectionStage items={collection.items || []} pieces={pieces} title={collection.name || 'Collection'} />{!isolated && <SurfaceActions title={collection.name || 'Collection'} kind="collection" slugOrId={collection.slug} embedPath={`/immersive/collections/${encodeURIComponent(collection.slug)}?embed=1`} />}<CollectionItems items={collection.items || []} pieces={pieces} /></section>{!isolated && <p className="runtime-piece-footer"><a href={`/collections/${collection.slug}`}>View collection details</a></p>}</main>;
}

// Isolated stage view for native/exhibit collections, which resolve through a
// different repository than platform collections but share the runtime route.
function RuntimeNativeCollectionView({ collection, isolated = false }: { collection: NativeCollection | null; isolated?: boolean }) {
  if (!collection) return <section className="content-panel" aria-labelledby="runtime-native-collection-heading"><h1 id="runtime-native-collection-heading">Collection unavailable</h1><p className="empty-state">This collection is not available.</p></section>;
  return <main className="runtime-piece immersive-piece" aria-labelledby="runtime-native-collection-heading"><h1 id="runtime-native-collection-heading" className="sr-only">{collection.name || 'Exhibit collection'}</h1><section className="runtime-collection-content"><RichContent html={collection.descriptionHtml} fallback={collection.description} /><ExhibitCollectionStage exhibits={collection.exhibits || []} title={collection.name || 'Exhibit collection'} />{!isolated && <SurfaceActions title={collection.name || 'Exhibit collection'} kind="collection" slugOrId={collection.slug} embedPath={null} />}</section>{!isolated && <p className="runtime-piece-footer"><a href={`/portfolio/collection/${collection.slug}`}>View collection details</a></p>}</main>;
}

function RuntimeCollectionUnavailable({ name, onRetry }: { name: string; onRetry: () => void }) {
  return <main className="runtime-piece immersive-piece" aria-labelledby="runtime-collection-unavailable-heading"><h1 id="runtime-collection-unavailable-heading">{name}</h1><section className="runtime-collection-content error" role="alert"><p>{name} is currently unavailable.</p><button type="button" onClick={onRetry}>Try again</button></section></main>;
}

function RuntimeExhibitView({ exhibit, isolated = false }: { exhibit: Exhibit | null; isolated?: boolean }) {
  if (!exhibit) return <section className="content-panel" aria-labelledby="runtime-exhibit-heading"><h1 id="runtime-exhibit-heading">Exhibit unavailable</h1><p className="empty-state">This exhibit is not available.</p></section>;
  const preview = exhibitThumbnailUrl(exhibit);
  const items = (exhibit.items || []).sort((left, right) => left.sortOrder - right.sortOrder).map((item, index) => ({ key: String(item.id), label: item.title || `${item.mediaKind} media`, alt: item.altText || item.title || `${item.mediaKind} media`, source: item.mediaFileId ? `/media/${item.mediaFileId}` : index === 0 ? preview : null }));
  const stagedItems = items.length > 0 ? items : preview ? [{ key: `exhibit-preview-${exhibit.id}`, label: exhibit.title || 'Exhibit preview', alt: exhibit.title || 'Exhibit preview', source: preview }] : [];
  return <main className="runtime-piece immersive-piece" aria-labelledby="runtime-exhibit-heading"><h1 id="runtime-exhibit-heading" className={isolated ? 'sr-only' : undefined}>{exhibit.title || 'Exhibit'}</h1>{!isolated && <RichContent html={exhibit.descriptionHtml} fallback={exhibit.description ? excerptText(exhibit.description) : null} />}<RuntimeWallGallery title={exhibit.title || 'Exhibit'} items={stagedItems} />{!isolated && <p className="runtime-piece-footer"><a href={`/portfolio/exhibit/${exhibit.slug}`}>View exhibit details</a></p>}</main>;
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
  return <article className="post-embed" aria-labelledby="embed-post-heading"><p className="page-kind">{post.author.name}{post.createdAt ? ` · ${post.createdAt}` : ''}</p><h1 id="embed-post-heading">{post.title || 'Untitled post'}</h1>{post.contentFormat === 'html' || content ? <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizePublicRichHtml(body) }} /> : <p className="section-content">{body}</p>}<footer><a href={`/blog/posts/${post.id}`}>View post</a></footer></article>;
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
    throw new CollectionRequestError(errorCode || `Request failed: ${response.status}`, response.status);
  }
  return response.json() as Promise<T>;
}

async function getOptionalJson<T>(path: string, fallback: T, timeoutMs = 8000): Promise<T> {
  try {
    return await Promise.race([
      getJson<T>(path),
      new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), timeoutMs)),
    ]);
  } catch { return fallback; }
}

function safeImageUrl(value: string | null): string | null {
  return resolveSafeImageUrl(value, window.location.origin, configuredApiOrigin);
}

function exhibitThumbnailUrl(exhibit: Exhibit): string | null {
  const stored = exhibit.thumbnailValue ? safeImageUrl(exhibit.thumbnailValue) : null;
  if (stored) return stored;
  const image = exhibit.items?.find((item) => item.mediaKind === 'image' && item.mediaFileId)?.mediaFileId;
  if (image) return safeImageUrl(`/media/${image}`);
  const poster = exhibit.items?.find((item) => item.mediaKind === 'video' && item.posterMediaFileId)?.posterMediaFileId;
  return poster ? safeImageUrl(`/media/${poster}`) : null;
}

function nativeCollectionThumbnailUrl(collection: NativeCollection): string | null {
  return collection.thumbnailValue
    ? safeImageUrl(collection.thumbnailValue)
    : collection.firstActiveExhibitThumbnailValue
      ? safeImageUrl(collection.firstActiveExhibitThumbnailValue)
      : collection.exhibits?.[0] ? exhibitThumbnailUrl(collection.exhibits[0]) : null;
}

function RichContent({ html, fallback, className = 'section-content' }: { html?: string | null; fallback?: string | null; className?: string }) {
  return html ? <div className={`rich-content ${className}`} dangerouslySetInnerHTML={{ __html: sanitizePublicRichHtml(html) }} /> : fallback ? <p className={className}>{fallback}</p> : null;
}

function GalleryThumbnail({ url, alt }: { url: string | null; alt: string }) {
  return url
    ? <img className="content-thumbnail" src={url} alt={alt} loading="lazy" />
    : <div className="content-thumbnail thumbnail-placeholder" aria-hidden="true" />;
}

function CatalogFilters({ query, onQueryChange, sort, onSortChange, resultLabel }: { query: string; onQueryChange: (value: string) => void; sort: 'default' | 'title'; onSortChange: (value: 'default' | 'title') => void; resultLabel: string }) {
  return <form className="catalog-filters" role="search" aria-label={`Filter ${resultLabel}`} onSubmit={(event) => event.preventDefault()}>
    <label htmlFor="catalog-query">Search {resultLabel.toLowerCase()}</label>
    <input id="catalog-query" type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} />
    <label htmlFor="catalog-sort">Sort</label>
    <select id="catalog-sort" value={sort} onChange={(event) => onSortChange(event.target.value as 'default' | 'title')}><option value="default">Default order</option><option value="title">Title</option></select>
  </form>;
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

function publicHref(value: string | null): string | null {
  return safeHref(value);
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
  copy,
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
  copy?: Record<string, unknown>;
}) {
  const pieceRoute = path.match(/^\/pieces\/(\d+)$/);
  const collectionRoute = path.match(/^\/collections\/([a-z0-9-]+)$/);
  const nativeCollectionRoute = path.match(/^\/portfolio\/collection\/([a-z0-9-]+)$/);
  const exhibitRoute = path.match(/^\/portfolio\/exhibit\/([a-z0-9-]+)$/);
  const artMediaRoute = path.match(/^\/portfolio\/art-media\/([a-z0-9-]+)$/);
  const artMediaCategory = artMediaRoute ? categories.find((category) => category.slug === artMediaRoute[1]) : null;
  const artMediaPieces = artMediaCategory ? pieces.filter((item) => item.categories.some((category) => category.slug === artMediaCategory.slug)) : [];
  const catalogListing = path === '/portfolio/exhibits' || path === '/portfolio/exhibit-collections';
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogSort, setCatalogSort] = useState<'default' | 'title'>('default');
  const normalizedCatalogQuery = catalogQuery.trim().toLocaleLowerCase();
  const filteredExhibits = exhibits.filter((item) => !normalizedCatalogQuery || [item.title, item.artistName, item.medium, item.description].filter(Boolean).join(' ').toLocaleLowerCase().includes(normalizedCatalogQuery));
  const filteredNativeCollections = nativeCollections.filter((item) => !normalizedCatalogQuery || [item.name, item.description, ...(item.exhibits || []).map((entry) => entry.title)].filter(Boolean).join(' ').toLocaleLowerCase().includes(normalizedCatalogQuery));
  if (catalogSort === 'title') {
    filteredExhibits.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    filteredNativeCollections.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }
  const heading = pieceRoute ? piece?.title || publicCopyText(copy, ['piece_not_found'], 'Piece not found')
      : collectionRoute ? collection?.name || 'Collection not found'
      : nativeCollectionRoute ? nativeCollection?.name || 'Collection not found'
      : exhibitRoute ? exhibit?.title || 'Exhibit not found'
      : artMediaRoute ? artMediaCategory?.name || 'Art medium not found'
      : path === '/portfolio/pieces' || path === '/pieces' ? publicCopyText(copy, ['pieces_heading'], 'Art pieces')
      : path === '/portfolio/exhibit-collections' ? publicCopyText(copy, ['exhibit_collections_heading'], 'Exhibit Collections')
        : path === '/portfolio/platform-collections' || path === '/collections' ? publicCopyText(copy, ['platform_collections_heading'], 'Platform Collections')
          : path === '/portfolio/exhibits' ? publicCopyText(copy, ['exhibits_heading'], 'Exhibits') : publicCopyText(copy, ['heading'], 'Portfolio');

  if (pieceRoute) {
    return <section className="content-panel portfolio-panel" aria-labelledby="portfolio-heading">
      <div className="section-heading"><p className="eyebrow">{publicCopyText(copy, ['eyebrow'], 'Art piece')}</p><h2 id="portfolio-heading" className="piece-detail-heading">{heading}</h2></div>
      {piece ? <article className="piece-detail"><p className="page-kind">{piece.engine || 'Art piece'} · {piece.versionCount} versions</p><p>{piece.description || 'No public description is available.'}</p>{render ? <RuntimePieceView render={render} context={{ sonic: piece.currentVersion?.sonicParams || null }} soundAvailable={Boolean(piece.currentVersion?.sonicParams)} /> : <section className="piece-runtime-fallback" role="status"><h3>Interactive preview unavailable</h3><p>The artwork data loaded, but its isolated preview could not be retrieved. The piece remains available for download.</p></section>}<SurfaceActions title={piece.title || 'Art piece'} kind="piece" slugOrId={piece.id} />{piece.currentVersion && <section className="piece-context" aria-labelledby="piece-context-heading"><h3 id="piece-context-heading">Current version context</h3><dl>{piece.currentVersion.engine && <><dt>Engine</dt><dd>{piece.currentVersion.engine}</dd></>}{(piece.currentVersion.aiProfileName || piece.currentVersion.generationVendor || piece.currentVersion.generationModel) && <><dt>AI profile</dt><dd>{[piece.currentVersion.aiProfileName, piece.currentVersion.generationVendor, piece.currentVersion.generationModel].filter(Boolean).join(' · ')}</dd></>}{piece.currentVersion.aiPersonaName && <><dt>AI persona</dt><dd>{piece.currentVersion.aiPersonaName}</dd></>}{piece.currentVersion.prompt && <><dt>Prompt</dt><dd>{piece.currentVersion.prompt}</dd></>}{piece.currentVersion.sonicParams?.feel && <><dt>Sound feel</dt><dd>{piece.currentVersion.sonicParams.feel}</dd></>}</dl></section>}<p className="section-content">Current version {piece.currentVersion?.versionNumber || 'unknown'} · {piece.currentVersion?.validationStatus || 'validated'}</p><PublicPieceVersions pieceId={piece.id} currentVersionNumber={piece.currentVersion?.versionNumber || null} />{piece.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/pieces/${piece.id}/comments`} />}</article> : <p className="empty-state">That piece is not available.</p>}
    </section>;
  }

  return (
    <section className="content-panel portfolio-panel" aria-labelledby="portfolio-heading">
      {(collectionRoute || nativeCollectionRoute || exhibitRoute) && <nav className="section-links" aria-label="Return navigation">{collectionRoute && <a href="/collections">Back to collections</a>}{nativeCollectionRoute && <a href="/portfolio/exhibit-collections">Back to exhibit collections</a>}{exhibitRoute && <a href="/portfolio/exhibits">Back to exhibits</a>}</nav>}
      <div className="section-heading"><p className="eyebrow">{publicCopyText(copy, ['eyebrow'], 'Art platform')}</p><h2 id="portfolio-heading" className={pieceRoute ? 'piece-detail-heading' : undefined}>{heading}</h2></div>
      {catalogListing && <CatalogFilters query={catalogQuery} onQueryChange={setCatalogQuery} sort={catalogSort} onSortChange={setCatalogSort} resultLabel={path === '/portfolio/exhibits' ? 'Exhibits' : 'Exhibit collections'} />}
      {pieceRoute ? piece ? <article className="piece-detail"><p className="page-kind">{piece.engine || 'Art piece'} · {piece.versionCount} versions</p><p>{piece.description || 'No public description is available.'}</p>{render ? <RuntimePieceView render={render} context={{ sonic: piece.currentVersion?.sonicParams || null }} soundAvailable={Boolean(piece.currentVersion?.sonicParams)} /> : <section className="piece-runtime-fallback" role="status"><h3>Interactive preview unavailable</h3><p>The artwork data loaded, but its isolated preview could not be retrieved. The piece remains available for download.</p></section>}<SurfaceActions title={piece.title || 'Art piece'} kind="piece" slugOrId={piece.id} />{piece.currentVersion && <section className="piece-context" aria-labelledby="piece-context-heading"><h3 id="piece-context-heading">Current version context</h3><dl>{piece.currentVersion.engine && <><dt>Engine</dt><dd>{piece.currentVersion.engine}</dd></>}{(piece.currentVersion.aiProfileName || piece.currentVersion.generationVendor || piece.currentVersion.generationModel) && <><dt>AI profile</dt><dd>{[piece.currentVersion.aiProfileName, piece.currentVersion.generationVendor, piece.currentVersion.generationModel].filter(Boolean).join(' · ')}</dd></>}{piece.currentVersion.aiPersonaName && <><dt>AI persona</dt><dd>{piece.currentVersion.aiPersonaName}</dd></>}{piece.currentVersion.prompt && <><dt>Prompt</dt><dd>{piece.currentVersion.prompt}</dd></>}{piece.currentVersion.sonicParams?.feel && <><dt>Sound feel</dt><dd>{piece.currentVersion.sonicParams.feel}</dd></>}</dl></section>}<p className="section-content">Current version {piece.currentVersion?.versionNumber || 'unknown'} · {piece.currentVersion?.validationStatus || 'validated'}</p><PublicPieceVersions pieceId={piece.id} currentVersionNumber={piece.currentVersion?.versionNumber || null} />{piece.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/pieces/${piece.id}/comments`} />}</article> : <p className="empty-state">That piece is not available.</p>
          : collectionRoute ? collection ? <article className="collection-detail"><p className="page-kind">{collection.itemCount} items</p><section className="collection-surface"><CollectionStage items={collection.items || []} pieces={pieces} title={collection.name || 'Collection'} /><SurfaceActions title={collection.name || 'Collection'} kind="collection" slugOrId={collection.slug} embedPath={`/immersive/collections/${encodeURIComponent(collection.slug)}?embed=1`} /></section><p>{collection.description || 'No public description is available.'}</p><CollectionItems items={collection.items || []} pieces={pieces} /><a className="button" href={apiOriginUrl(`/collections/${collection.slug}/download`)}>Download complete collection</a>{collection.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/collections/${collection.slug}/comments`} />}</article> : <p className="empty-state">That collection is not available.</p>
          : nativeCollectionRoute ? nativeCollection ? <article className="collection-detail"><p className="page-kind">{nativeCollection.exhibitCount} exhibits</p><section className="collection-surface"><ExhibitCollectionStage exhibits={nativeCollection.exhibits || []} title={nativeCollection.name || 'Exhibit collection'} /><SurfaceActions title={nativeCollection.name || 'Exhibit collection'} kind="collection" slugOrId={nativeCollection.slug} embedPath={null} /></section><RichContent html={nativeCollection.descriptionHtml} fallback={nativeCollection.description || 'No public description is available.'} /><NativeCollectionItems items={nativeCollection.exhibits || []} />{nativeCollection.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/exhibit-collections/${nativeCollection.slug}/comments`} />}</article> : <p className="empty-state">That collection is not available.</p>
          : exhibitRoute ? exhibit ? <article className="exhibit-detail"><p className="page-kind">{[exhibit.year, exhibit.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p>{exhibit.artistName && <p>{exhibit.artistName}</p>}<ExhibitMedia items={exhibit.items || []} /><SurfaceActions title={exhibit.title || 'Exhibit'} kind="exhibit" slugOrId={exhibit.slug} embedPath={`/immersive/exhibits/${encodeURIComponent(exhibit.slug)}`} /><RichContent html={exhibit.descriptionHtml} fallback={exhibit.description} />{exhibit.placardNotesHtml || exhibit.placardNotes ? <RichContent className="section-content" html={exhibit.placardNotesHtml} fallback={exhibit.placardNotes} /> : null}{exhibit.commentsEnabled && <CommentsView comments={comments} endpoint={`/api/exhibits/${exhibit.slug}/comments`} />}</article> : <p className="empty-state">That exhibit is not available.</p>
            : artMediaRoute ? artMediaCategory ? artMediaPieces.length === 0 ? <p className="empty-state">No active pieces are available in this art medium yet.</p> : <ProgressiveGrid items={artMediaPieces} label="Art pieces" className="catalog-grid art-media-grid" render={(item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}<a href={apiOriginUrl(`/pieces/${item.id}/download`)}>Download ZIP</a></article>} /> : <p className="empty-state">That art medium is not available.</p>
            : path === '/portfolio/pieces' || path === '/pieces' ? pieces.length === 0 ? <p className="empty-state">No active art pieces are available yet.</p> : <ProgressiveGrid items={pieces} label="Art pieces" className="catalog-grid pieces-grid" render={(item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}<a href={apiOriginUrl(`/pieces/${item.id}/download`)}>Download ZIP</a></article>} />
            : path === '/portfolio/exhibits' ? filteredExhibits.length === 0 ? <p className="empty-state">{exhibits.length === 0 ? 'No active exhibits are available yet.' : 'No exhibits match your search.'}</p> : <ProgressiveGrid items={filteredExhibits} label="Exhibits" className="catalog-grid exhibit-list" render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={exhibitThumbnailUrl(item)} alt={item.title || 'Exhibit'} /><p className="page-kind">{[item.year, item.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p><h3><a href={`/portfolio/exhibit/${item.slug}`}>{item.title || 'Untitled exhibit'}</a></h3>{item.artistName && <p>{item.artistName}</p>}{item.description && <p>{excerptText(item.description)}</p>}<p>{item.items?.length || 0} media items</p></article>} />
                : path === '/portfolio/art-media' ? categories.length === 0 ? <p className="empty-state">No active art media categories are available yet.</p> : <ProgressiveGrid items={categories} label="Art media categories" className="catalog-grid art-category-grid" render={(category) => <article className="page-card" key={category.id}><p className="page-kind">{category.publishedPostCount} pieces</p><h3><a href={`/portfolio/art-media/${category.slug}`}>{category.name}</a></h3>{category.description && <p>{excerptText(category.description)}</p>}</article>} />
            : artMediaRoute ? artMediaCategory ? artMediaPieces.length === 0 ? <p className="empty-state">No active pieces are available in this art medium yet.</p> : <div className="page-list">{artMediaPieces.map((item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl)!} alt={item.title || 'Art piece'} loading="lazy" />}<p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h3><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}<a href={apiOriginUrl(`/pieces/${item.id}/download`)}>Download ZIP</a></article>)}</div> : <p className="empty-state">That art medium is not available.</p>
                : path === '/portfolio' ? <div className="portfolio-gallery-sections">
                  <section className="gallery-section" aria-labelledby="gallery-exhibit-collections-heading"><div className="section-heading"><p className="eyebrow">Native collections</p><h3 id="gallery-exhibit-collections-heading">Exhibit collections</h3><p className="muted">Curated groups of related exhibits.</p></div>{nativeCollections.length === 0 ? <p className="empty-state">No active exhibit collections are available yet.</p> : <ProgressiveGrid items={nativeCollections} label="Exhibit collections" className="catalog-grid exhibit-collection-grid" render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={nativeCollectionThumbnailUrl(item)} alt={item.name || 'Exhibit collection'} /><p className="page-kind">{item.exhibitCount} exhibits</p><h4><a href={`/portfolio/collection/${item.slug}`}>{item.name || 'Untitled collection'}</a></h4>{item.description && <p>{excerptText(item.description)}</p>}</article>} />}<p><a className="gallery-section-link" href="/portfolio/exhibit-collections">Browse all exhibit collections</a></p></section>
                  <section className="gallery-section" aria-labelledby="gallery-exhibits-heading"><div className="section-heading"><p className="eyebrow">Curated presentations</p><h3 id="gallery-exhibits-heading">Exhibits</h3><p className="muted">Individual exhibits with their own media presentation.</p></div>{exhibits.length === 0 ? <p className="empty-state">No active exhibits are available yet.</p> : <ProgressiveGrid items={exhibits} label="Exhibits" className="catalog-grid exhibit-list" render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={exhibitThumbnailUrl(item)} alt={item.title || 'Exhibit'} /><p className="page-kind">{[item.year, item.medium].filter(Boolean).join(' · ') || 'Exhibit'}</p><h4><a href={`/portfolio/exhibit/${item.slug}`}>{item.title || 'Untitled exhibit'}</a></h4>{item.artistName && <p>{item.artistName}</p>}{item.description && <p>{excerptText(item.description)}</p>}<p>{item.items?.length || 0} media items</p></article>} />}<p><a className="gallery-section-link" href="/portfolio/exhibits">Browse all exhibits</a></p></section>
                  <section className="gallery-section" aria-labelledby="gallery-platform-collections-heading"><div className="section-heading"><p className="eyebrow">Platform collections</p><h3 id="gallery-platform-collections-heading">Platform collections</h3><p className="muted">Migrated collections of generative art.</p></div>{collections.length === 0 ? <p className="empty-state">No active platform collections are available yet.</p> : <ProgressiveGrid items={collections} label="Platform collections" className="catalog-grid collection-list" render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={safeImageUrl(item.thumbnailUrl || null)} alt={item.name || 'Platform collection'} /><p className="page-kind">{item.itemCount} items</p><h4><a href={`/collections/${item.slug}`}>{item.name || 'Untitled collection'}</a></h4>{item.description && <p>{excerptText(item.description)}</p>}<a href={apiOriginUrl(`/collections/${item.slug}/download`)}>Download ZIP</a></article>} />}<p><a className="gallery-section-link" href="/portfolio/platform-collections">Browse all platform collections</a></p></section>
                  <section className="gallery-section" aria-labelledby="gallery-pieces-heading"><div className="section-heading"><p className="eyebrow">Platform pieces</p><h3 id="gallery-pieces-heading">Art pieces</h3><p className="muted">Generative art experiments and runtime sketches.</p></div>{pieces.length === 0 ? <p className="empty-state">No active art pieces are available yet.</p> : <ProgressiveGrid items={pieces} label="Art pieces" className="catalog-grid pieces-grid" batchSize={3} render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={safeImageUrl(item.thumbnailUrl)} alt={item.thumbnailAltText || item.title || 'Art piece'} /><p className="page-kind">{item.engine || 'Art piece'} · {item.versionCount} versions</p><h4><a href={`/pieces/${item.id}`}>{item.title || 'Untitled piece'}</a></h4>{item.description && <p>{excerptText(item.description)}</p>}</article>} />}<p><a className="gallery-section-link" href="/portfolio/pieces">Browse all art pieces</a></p></section>
                </div>
                : path === '/portfolio/exhibit-collections' ? filteredNativeCollections.length === 0 ? <p className="empty-state">{nativeCollections.length === 0 ? 'No active exhibit collections are available yet.' : 'No exhibit collections match your search.'}</p> : <ProgressiveGrid items={filteredNativeCollections} label="Exhibit collections" className="catalog-grid exhibit-collection-grid" render={(item) => <article className="page-card" key={item.id}><GalleryThumbnail url={nativeCollectionThumbnailUrl(item)} alt={item.name || 'Exhibit collection'} /><p className="page-kind">{item.exhibitCount} exhibits</p><h3><a href={`/portfolio/collection/${item.slug}`}>{item.name || 'Untitled collection'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}<div className="section-links">{item.exhibits?.map((exhibit) => <a key={exhibit.id} href={`/portfolio/exhibit/${exhibit.slug}`}>{exhibit.title}</a>)}</div></article>} />
                : collections.length === 0 ? <p className="empty-state">No active platform collections are available yet.</p> : <ProgressiveGrid items={collections} label="Platform collections" className="catalog-grid collection-list" render={(item) => <article className="page-card" key={item.id}>{safeImageUrl(item.thumbnailUrl || null) && <img className="content-thumbnail" src={safeImageUrl(item.thumbnailUrl || null)!} alt={item.name || 'Platform collection'} loading="lazy" />}<p className="page-kind">{item.itemCount} items</p><h3><a href={`/collections/${item.slug}`}>{item.name || 'Untitled collection'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}<a href={apiOriginUrl(`/collections/${item.slug}/download`)}>Download ZIP</a></article>} />}
    </section>
  );
}

function CommentsView({ comments, endpoint }: { comments: PublicComment[]; endpoint?: string }) {
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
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

  async function updateComment(id: number) {
    if (!editingContent.trim()) return;
    try {
      const csrf = await getAdminCsrf();
      const response = await fetch(`/api/comments/${id}/edit`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, credentials: 'same-origin', body: JSON.stringify({ content: editingContent.trim(), hp_field: '' }) });
      const body = await response.json() as { comment?: PublicComment };
      if (!response.ok || !body.comment) { setMessage(response.status === 403 ? 'You can only manage your own comments.' : 'The comment could not be updated.'); return; }
      setItems((current) => current.map((comment) => comment.id === id ? body.comment! : comment));
      setEditingId(null); setEditingContent(''); setMessage('Comment updated.');
    } catch { setMessage('The comment could not be updated.'); }
  }

  async function deleteComment(id: number) {
    try {
      const csrf = await getAdminCsrf();
      const response = await fetch(`/api/comments/${id}/delete`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, credentials: 'same-origin', body: JSON.stringify({ hp_field: '' }) });
      if (!response.ok) { setMessage(response.status === 403 ? 'You can only manage your own comments.' : 'The comment could not be deleted.'); return; }
      setItems((current) => current.filter((comment) => comment.id !== id)); setMessage('Comment deleted.');
    } catch { setMessage('The comment could not be deleted.'); }
  }

  return <section className="comments-panel" aria-labelledby="comments-heading"><h3 id="comments-heading">Comments</h3>{items.length === 0 ? <p className="empty-state">No comments yet.</p> : <ol>{items.map((comment) => <li key={comment.id}><p><strong>{comment.author_name}</strong> <time dateTime={comment.created_at}>{comment.created_at}</time></p>{editingId === comment.id ? <form className="comment-form" onSubmit={(event) => { event.preventDefault(); void updateComment(comment.id); }}><label htmlFor={`comment-edit-${comment.id}`}>Edit comment</label><textarea id={`comment-edit-${comment.id}`} maxLength={500} required value={editingContent} onChange={(event) => setEditingContent(event.target.value)} /><input className="comment-honeypot" name="hp_field" tabIndex={-1} autoComplete="off" aria-hidden="true" /><button className="button" type="submit">Save comment</button> <button className="button secondary-button" type="button" onClick={() => setEditingId(null)}>Cancel</button></form> : <><p>{comment.content}</p>{comment.can_manage && <p><button className="button secondary-button" type="button" onClick={() => { setEditingId(comment.id); setEditingContent(comment.content); }}>Edit</button> <button className="button danger-button" type="button" onClick={() => void deleteComment(comment.id)}>Delete</button></p>}</>}</li>)}</ol>}{endpoint && <form className="comment-form" onSubmit={(event) => void submit(event)}><label htmlFor="comment-content">Add a comment</label><textarea id="comment-content" name="content" maxLength={500} required value={content} onChange={(event) => setContent(event.target.value)} /><input className="comment-honeypot" name="hp_field" tabIndex={-1} autoComplete="off" aria-hidden="true" /><button className="button" type="submit">Post comment</button>{message && <p className={message === 'Comment posted.' || message === 'Comment updated.' || message === 'Comment deleted.' ? 'status' : 'error'} role="status">{message}</p>}</form>}</section>;
}

function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
  const input = document.createElement('textarea');
  input.value = value; input.setAttribute('readonly', ''); input.style.position = 'fixed'; input.style.opacity = '0';
  document.body.appendChild(input); input.select(); document.execCommand('copy'); input.remove();
  return Promise.resolve();
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function SurfaceActions({ title, kind, slugOrId, embedPath: requestedEmbedPath }: { title: string; kind: 'piece' | 'collection' | 'exhibit'; slugOrId: string | number; embedPath?: string | null }) {
  const [message, setMessage] = useState('');
  const [embedOpen, setEmbedOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const shareTriggerRef = useRef<HTMLButtonElement>(null);
  const shareDialogRef = useRef<HTMLDialogElement>(null);
  const path = kind === 'piece' ? `/immersive/pieces/${slugOrId}?returnTo=${encodeURIComponent(window.location.pathname)}` : kind === 'collection' ? `/immersive/collections/${encodeURIComponent(String(slugOrId))}` : `/immersive/exhibits/${encodeURIComponent(String(slugOrId))}`;
  const embedPath = requestedEmbedPath === undefined ? `/embed/pieces/${slugOrId}` : requestedEmbedPath;
  const canonical = canonicalHref(window.location.origin, kind === 'piece' ? `/pieces/${slugOrId}` : kind === 'collection' ? `/collections/${slugOrId}` : `/portfolio/exhibit/${slugOrId}`) || window.location.href;
  const safeTitle = escapeHtmlAttribute(title) || 'Art piece';
  const embedSrc = embedPath ? new URL(embedPath, window.location.origin).href : null;
  const embed = embedSrc ? `<iframe src="${embedSrc}" width="100%" style="width:100%;aspect-ratio:16/9;display:block;" title="${safeTitle}" frameborder="0" loading="lazy" allow="fullscreen; camera; microphone" allowfullscreen sandbox="allow-scripts"></iframe>` : '';
  async function copyEmbed() { try { await copyText(embed); setMessage('Embed code copied.'); } catch { setMessage('Copy was blocked; select the embed code from the page source.'); } }
  useEffect(() => {
    if (!shareOpen) return undefined;
    const dialog = shareDialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    const focusable = () => [...dialog.querySelectorAll<HTMLElement>('button, a, textarea, [tabindex]:not([tabindex="-1"])')].filter((element) => !element.hasAttribute('disabled'));
    const first = () => focusable()[0];
    const close = () => { if (dialog.open) dialog.close(); setShareOpen(false); window.setTimeout(() => shareTriggerRef.current?.focus(), 0); };
    const onCancel = (event: Event) => { event.preventDefault(); close(); };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key !== 'Tab') return;
      const elements = focusable();
      if (!elements.length) return;
      const current = document.activeElement;
      if (event.shiftKey && current === elements[0]) { event.preventDefault(); elements[elements.length - 1].focus(); }
      else if (!event.shiftKey && current === elements[elements.length - 1]) { event.preventDefault(); elements[0].focus(); }
    };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => first()?.focus(), 0);
    return () => { window.clearTimeout(timer); dialog.removeEventListener('cancel', onCancel); dialog.removeEventListener('keydown', onKeyDown); };
  }, [shareOpen]);
  function closeShare() { shareDialogRef.current?.close(); setShareOpen(false); window.setTimeout(() => shareTriggerRef.current?.focus(), 0); }
  async function copyLink() { try { await copyText(canonical); setMessage('Link copied.'); } catch { setMessage('Copy failed.'); } }
  const shareLinks = [
    ['X', `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(canonical)}`],
    ['Bluesky', `https://bsky.app/intent/compose?text=${encodeURIComponent(`${title} ${canonical}`)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}`],
  ] as const;
  const actions = <div className="surface-actions" aria-label={`${title} actions`}>
    <a className="button secondary-button" href={path} target="_blank" rel="noopener">Open immersive view</a>
    <button ref={shareTriggerRef} className="button secondary-button" type="button" onClick={() => setShareOpen(true)} aria-haspopup="dialog" aria-expanded={shareOpen}><span>Share</span></button>
    <button className="button secondary-button" type="button" onClick={() => setEmbedOpen((open) => !open)} aria-expanded={embedOpen} disabled={!embedPath} aria-label={embedPath ? 'Embed' : 'Embed unavailable'}><PieceToolbarIcon name="embed" /><span>{embedPath ? 'Embed' : 'Embed unavailable'}</span></button>
    {message && <span className="status" role="status" aria-live="polite">{message}</span>}
  </div>;
  const embedPanel = embedPath && embedOpen && <section className="embed-code-panel" aria-labelledby="embed-code-heading"><h3 id="embed-code-heading">Embed this {kind}</h3><label htmlFor={`embed-code-${kind}-${slugOrId}`}>Copy this code into an external web page.</label><textarea id={`embed-code-${kind}-${slugOrId}`} readOnly value={embed} rows={4} onFocus={(event) => event.currentTarget.select()} /><button className="button secondary-button" type="button" onClick={() => void copyEmbed()}>Copy embed code</button></section>;
  const shareDialog = <dialog ref={shareDialogRef} className="share-dialog" aria-labelledby={`share-heading-${kind}-${slugOrId}`} onClick={(event) => { if (event.target === event.currentTarget) closeShare(); }}><div className="share-dialog-card"><button className="share-dialog-close" type="button" onClick={closeShare} aria-label="Close Share">×</button><h2 id={`share-heading-${kind}-${slugOrId}`}>Share {title}</h2><p className="share-canonical"><strong>{title}</strong><br /><a href={canonical}>{canonical}</a></p><div className="share-options" aria-label="Share options">{shareLinks.map(([label, href]) => <a key={label} className="button secondary-button" href={href} target="_blank" rel="noopener">{label}</a>)}<button className="button secondary-button" type="button" onClick={() => void copyLink()}>Copy link</button></div><button className="button secondary-button" type="button" onClick={closeShare}>Close</button>{message && <span className="status" role="status" aria-live="polite">{message}</span>}</div></dialog>;
  return <>{actions}{embedPanel}{shareDialog}</>;
}

function ProgressiveGrid<T>({ items, label, render, batchSize = 6, className = '' }: { items: T[]; label: string; render: (item: T) => React.ReactNode; batchSize?: number; className?: string }) {
  const [visibleCount, setVisibleCount] = useState(batchSize);
  useEffect(() => setVisibleCount(batchSize), [items.length, batchSize]);
  const visibleItems = items.slice(0, visibleCount);
  return <><div className={`page-list ${className}`.trim()} aria-label={label}>{visibleItems.map(render)}</div>{visibleCount < items.length && <div className="progressive-controls"><p className="status" aria-live="polite">Showing {visibleItems.length} of {items.length} {label.toLowerCase()}.</p><button className="button secondary-button" type="button" onClick={() => setVisibleCount((current) => Math.min(items.length, current + batchSize))}>See more {label.toLowerCase()}</button></div>}</>;
}

function safeExternalIframeSource(value: string): string | null {
  try {
    const documentFragment = new DOMParser().parseFromString(value, 'text/html');
    const source = documentFragment.querySelector('iframe')?.getAttribute('src')?.trim() || '';
    const url = new URL(source.startsWith('//') ? `https:${source}` : source, window.location.origin);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function mediaFrame(item: NonNullable<Exhibit['items']>[number]) {
  const mediaUrl = item.mediaFileId ? `/media/${item.mediaFileId}` : null;
  const posterUrl = item.posterMediaFileId ? `/media/${item.posterMediaFileId}` : undefined;
  const label = item.title || `${item.mediaKind} media`;
  if (item.mediaKind === 'image' && mediaUrl) return <img className="content-thumbnail" src={mediaUrl} alt={item.altText || label} decoding="async" />;
  if (item.mediaKind === 'video' && mediaUrl) return <video controls preload="metadata" poster={posterUrl} aria-label={label} src={mediaUrl} />;
  if (item.mediaKind === 'audio' && mediaUrl) return <audio controls preload="metadata" aria-label={label} src={mediaUrl} />;
  if (item.mediaKind === 'iframe' && item.iframeHtml) {
    const source = safeExternalIframeSource(item.iframeHtml);
    return source ? <iframe className="exhibit-embed-frame" title={label} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" allow="fullscreen; autoplay; clipboard-read; clipboard-write" src={source} /> : <span className="media-placeholder">Embedded artwork is unavailable.</span>;
  }
  if (item.mediaKind === 'content' && item.contentHtml) return <div className={item.contentWrapperClass || 'rich-content'} dangerouslySetInnerHTML={{ __html: sanitizePublicRichHtml(item.contentHtml) }} />;
  if (mediaUrl) return <a href={mediaUrl}>{label}</a>;
  return <span>{label}</span>;
}

function ExhibitMedia({ items }: { items: NonNullable<Exhibit['items']> }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<HTMLElement>(null);
  if (items.length === 0) return <p className="empty-state">This exhibit has no media items.</p>;
  const active = Math.min(activeIndex, items.length - 1);
  const item = items[active];
  const move = (offset: number) => setActiveIndex((current) => Math.min(items.length - 1, Math.max(0, current + offset)));
  return <section ref={carouselRef} className="exhibit-carousel" aria-label="Exhibit media carousel" tabIndex={0} onKeyDown={(event) => { if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); move(1); } }}><div className="exhibit-carousel-title" aria-live="polite">{item.title || `Slide ${active + 1} of ${items.length}`}</div><div className="exhibit-carousel-stage"><button className="button secondary-button" type="button" aria-label="Show previous artwork slide" disabled={active === 0} onClick={() => move(-1)}>←</button><figure className="exhibit-media-item">{mediaFrame(item)}{item.caption && <figcaption>{item.caption}</figcaption>}</figure><button className="button secondary-button" type="button" aria-label="Show next artwork slide" disabled={active === items.length - 1} onClick={() => move(1)}>→</button></div><div className="exhibit-carousel-actions"><button className="button secondary-button" type="button" onClick={() => void carouselRef.current?.requestFullscreen?.()}>Fullscreen</button></div><div className="exhibit-carousel-dots" role="tablist" aria-label="Artwork slide chooser">{items.map((candidate, index) => <button key={candidate.id} type="button" role="tab" aria-selected={index === active} aria-label={`Show slide ${index + 1}`} className={index === active ? 'is-active' : ''} onClick={() => setActiveIndex(index)} />)}</div></section>;
}

function CollectionItems({ items, pieces }: { items: CollectionItem[]; pieces: ArtPiece[] }) {
  if (items.length === 0) return <p className="empty-state">This collection has no items.</p>;
  return <div className="page-list collection-items">{items.map((item) => {
    const piece = item.itemType === 'art_piece' ? pieces.find((candidate) => candidate.id === item.itemId) : null;
    const mediaAsset = item.itemType === 'media_asset' ? apiOriginUrl(`/api/media-assets/${item.itemId}`) : null;
    return <article className="page-card" key={`${item.itemType}-${item.itemId}`}>{piece ? <><GalleryThumbnail url={safeImageUrl(piece.thumbnailUrl)} alt={piece.thumbnailAltText || piece.title || 'Art piece'} /><p className="page-kind">{piece.engine || 'Art piece'} · {piece.versionCount} versions</p><h3><a href={`/pieces/${piece.id}`}>{piece.title || 'Untitled piece'}</a></h3>{piece.description && <p>{excerptText(piece.description)}</p>}</> : mediaAsset ? <><GalleryThumbnail url={mediaAsset} alt={`Collection media asset ${item.itemId}`} /><h3><a href={mediaAsset}>Media asset #{item.itemId}</a></h3></> : <p>{item.itemType} #{item.itemId}</p>}</article>;
  })}</div>;
}

function CollectionStage({ items, pieces, title }: { items: CollectionItem[]; pieces: ArtPiece[]; title: string }) {
  const ordered = [...items].sort((left, right) => left.sortOrder - right.sortOrder);
  return <RuntimeWallGallery title={title} items={ordered.map((candidate) => { const piece = candidate.itemType === 'art_piece' ? pieces.find((entry) => entry.id === candidate.itemId) : null; return { key: `${candidate.itemType}-${candidate.itemId}`, label: piece?.title || `${candidate.itemType} ${candidate.itemId}`, alt: piece?.thumbnailAltText || piece?.title || `${candidate.itemType} ${candidate.itemId}`, source: piece ? safeImageUrl(piece.thumbnailUrl) : apiOriginUrl(`/api/media-assets/${candidate.itemId}`), engine: piece?.engine || null, renderId: piece?.id }; })} />;
}

function ExhibitCollectionStage({ exhibits, title }: { exhibits: NonNullable<NativeCollection['exhibits']>; title: string }) {
  return <RuntimeWallGallery title={title} items={exhibits.map((exhibit) => ({ key: String(exhibit.id), label: exhibit.title || 'Untitled exhibit', alt: exhibit.title || 'Exhibit', source: exhibitThumbnailUrl(exhibit) }))} />;
}

function PublicPieceVersions({ pieceId, currentVersionNumber }: { pieceId: number; currentVersionNumber: number | null }) {
  const [versions, setVersions] = useState<ArtPieceVersion[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    void getOptionalJson<{ versions: ArtPieceVersion[] }>(`/api/art-pieces/${pieceId}/versions`, { versions: [] }).then((body) => {
      if (active) { setVersions(body.versions || []); setLoaded(true); }
    });
    return () => { active = false; };
  }, [pieceId]);
  if (!loaded || versions.length === 0) return null;
  const current = currentVersionNumber || versions[0]?.versionNumber || null;
  return <section className="piece-versions" aria-labelledby="piece-versions-heading"><h3 id="piece-versions-heading">Versions</h3><ol>{versions.map((version) => <li key={version.id} className={version.versionNumber === current ? 'is-current' : undefined}><span>Version {version.versionNumber}</span><span>{version.engine || 'Art piece'} · {version.validationStatus || 'validated'}</span>{version.aiProfileName && <span>AI profile: {version.aiProfileName}</span>}{version.aiPersonaName && <span>AI persona: {version.aiPersonaName}</span>}{version.prompt && <span>Prompt: {excerptText(version.prompt, 180)}</span>}{version.versionNumber === current && <strong>Current</strong>}</li>)}</ol></section>;
}

function NativeCollectionItems({ items }: { items: NonNullable<NativeCollection['exhibits']> }) {
  if (items.length === 0) return <p className="empty-state">This collection has no exhibits.</p>;
  return <div className="page-list exhibit-collection-items">{items.map((item) => <article className="page-card" key={item.id}><GalleryThumbnail url={exhibitThumbnailUrl(item)} alt={item.title || 'Exhibit'} /><p className="page-kind">Exhibit</p><h3><a href={`/portfolio/exhibit/${item.slug}`}>{item.title || 'Untitled exhibit'}</a></h3>{item.description && <p>{excerptText(item.description)}</p>}</article>)}</div>;
}

function ProfileView({ profile }: { profile: PublicProfile | null }) {
  if (!profile) return <section className="content-panel" aria-labelledby="profile-heading"><h2 id="profile-heading">Profile not found</h2><p className="empty-state">That public profile is not available.</p></section>;
  const imageUrl = safeImageUrl(profile.user.image);
  return <section className="content-panel profile-panel" aria-labelledby="profile-heading"><div className="section-heading">{imageUrl && <img className="profile-photo" src={imageUrl} alt="" /> }<p className="eyebrow">Public profile</p><h2 id="profile-heading">{profile.user.name}</h2><p>@{profile.user.username}</p></div>{profile.user.bio && <p className="section-content">{profile.user.bio}</p>}{profile.user.website && <p><a href={profile.user.website} rel="noreferrer">Website</a></p>}<div className="page-list"><section className="page-card"><h3>Posts</h3>{profile.posts.length === 0 ? <p className="empty-state">No published posts.</p> : <ul>{profile.posts.map((post) => <li key={post.id}><a href={`/blog/posts/${post.id}`}>{post.title || 'Untitled post'}</a></li>)}</ul>}</section><section className="page-card"><h3>Art pieces</h3>{profile.pieces.length === 0 ? <p className="empty-state">No public pieces.</p> : <ul>{profile.pieces.map((piece) => <li key={piece.id}><a href={`/pieces/${piece.id}`}>{piece.title || 'Untitled piece'}</a></li>)}</ul>}</section></div>{profile.comments.length > 0 && <section className="comments-panel" aria-labelledby="profile-comments-heading"><h3 id="profile-comments-heading">Recent comments</h3><ol>{profile.comments.map((comment) => <li key={comment.id}><p>{comment.content}</p><time dateTime={comment.createdAt}>{comment.createdAt}</time></li>)}</ol></section>}</section>;
}

function ManagedPageSections({ sections }: { sections: PageSection[] }) {
  return <div className="section-list">{sections.filter((section) => section.sectionKind !== 'form').map((section) => <section className={section.wrapperClass || 'managed-section'} key={section.id}>{section.heading && <h3>{section.heading}</h3>}{section.contentHtml ? <div className="section-content rich-content" dangerouslySetInnerHTML={{ __html: sanitizePublicRichHtml(section.contentHtml) }} /> : section.content && <p className="section-content">{section.content}</p>}</section>)}</div>;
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
  return <section className="content-panel admin-pages" aria-labelledby="admin-site-settings-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-site-settings-heading">Site settings</h2></div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Site title<input required maxLength={255} value={draft.siteTitle} onChange={(event) => setDraft({ ...draft, siteTitle: event.target.value })} /></label><label>Hero subheading<textarea required maxLength={5000} value={draft.heroSubheading} onChange={(event) => setDraft({ ...draft, heroSubheading: event.target.value })} /></label><label>Canonical public URL<input type="url" maxLength={2048} value={draft.canonicalPublicUrl || ''} onChange={(event) => setDraft({ ...draft, canonicalPublicUrl: event.target.value || null })} /></label><label>CTA label<input maxLength={255} value={draft.ctaLabel || ''} onChange={(event) => setDraft({ ...draft, ctaLabel: event.target.value || null })} /></label><label>CTA URL<input type="url" maxLength={2048} value={draft.ctaHref || ''} onChange={(event) => setDraft({ ...draft, ctaHref: event.target.value || null })} /></label><label>Light logo URL<input type="url" maxLength={2048} value={draft.logoUrl || ''} onChange={(event) => setDraft({ ...draft, logoUrl: event.target.value || null })} /></label><label>Dark logo URL<input type="url" maxLength={2048} value={draft.logoDarkUrl || ''} onChange={(event) => setDraft({ ...draft, logoDarkUrl: event.target.value || null })} /></label><label>Logo layout<select value={draft.logoLayout} onChange={(event) => setDraft({ ...draft, logoLayout: event.target.value })}><option value="text_only">Text only</option><option value="horizontal">Horizontal</option><option value="stacked">Stacked</option></select></label><label>Theme name<input maxLength={100} value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value })} /></label><label>Palette name<input maxLength={100} value={draft.palette} onChange={(event) => setDraft({ ...draft, palette: event.target.value })} /></label><label>Default theme mode<select value={draft.defaultThemeMode} onChange={(event) => setDraft({ ...draft, defaultThemeMode: event.target.value as AdminSiteSettings['defaultThemeMode'] })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><p className="muted">Theme name and palette are stored metadata used by the public shell. Edit executable theme code and rollback snapshots in Theme code and history below.</p><button className="button" type="submit">Save site settings</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form><p><a href="/">Return to site</a></p></section>;
}

type AdminSiteAsset = { id: number; assetKey: string; filename: string | null; mimeType: string; byteSize: number; url?: string };
function SiteAssetPreview({ asset }: { asset: AdminSiteAsset }) {
  const [failed, setFailed] = useState(false);
  const [replacement, setReplacement] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [cacheBust, setCacheBust] = useState(0);
  const replacementInputRef = useRef<HTMLInputElement>(null);
  const url = `${asset.url || `/api/site-assets/${asset.id}`}${cacheBust ? `?v=${cacheBust}` : ''}`;
  async function replace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!replacement) { setMessage('Choose a replacement file.'); return; }
    setMessage('Replacing…');
    try {
      const csrf = await getAdminCsrf();
      const response = await fetch(`/admin/site-identity/assets/${asset.id}/replace`, { method: 'POST', headers: { 'content-type': replacement.type || 'application/octet-stream', 'x-filename': replacement.name, 'x-csrf-token': csrf }, credentials: 'same-origin', body: replacement });
      if (!response.ok) { setMessage(response.status === 404 ? 'This site asset no longer exists.' : 'The site asset could not be replaced.'); return; }
      setReplacement(null); if (replacementInputRef.current) replacementInputRef.current.value = ''; setCacheBust(Date.now()); setFailed(false); setMessage('Replaced.');
    } catch { setMessage('The site asset could not be replaced.'); }
  }
  const preview = failed
    ? <p className="error" role="alert">Preview unavailable for this asset. The stored file may be missing or invalid.</p>
    : asset.mimeType.startsWith('image/')
      ? <img className="content-thumbnail" src={url} alt={asset.filename || asset.assetKey} loading="lazy" onError={() => setFailed(true)} />
      : asset.mimeType.startsWith('audio/')
        ? <audio controls src={url} onError={() => setFailed(true)}><span>Audio preview unavailable.</span></audio>
        : asset.mimeType.startsWith('video/')
          ? <video className="content-thumbnail" controls src={url} onError={() => setFailed(true)}><span>Video preview unavailable.</span></video>
          : <a href={url}>Open stored asset</a>;
  return <div>{preview}<form className="inline-form" onSubmit={(event) => void replace(event)}><label>Replacement file<input ref={replacementInputRef} required type="file" onChange={(event) => setReplacement(event.target.files?.[0] || null)} /></label><button className="button secondary-button" type="submit" disabled={message === 'Replacing…'}>Replace asset</button></form>{message && <p className={message === 'Replacing…' || message === 'Replaced.' ? 'status' : 'error'} role={message === 'Replacing…' || message === 'Replaced.' ? 'status' : 'alert'}>{message}</p>}</div>;
}
function AdminSiteAssetsView() {
  const [assets, setAssets] = useState<AdminSiteAsset[]>([]);
  const [assetKey, setAssetKey] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [message, setMessage] = useState('Loading…');
  async function load() { try { const [body, csrf] = await Promise.all([getJson<{ assets: AdminSiteAsset[] }>('/api/admin/site-assets'), getAdminCsrf()]); setAssets(body.assets.map((asset) => ({ ...asset, url: `/api/site-assets/${asset.id}` }))); setCsrfToken(csrf); setMessage(''); } catch { setMessage('Site assets are unavailable.'); } }
  useEffect(() => { void load(); }, []);
  async function upload(event: React.FormEvent) { event.preventDefault(); if (!assetKey.trim() || !file) { setMessage('Choose a key and file.'); return; } setMessage('Uploading…'); const response = await fetch('/admin/site-identity/assets', { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream', 'x-filename': file.name, 'x-asset-key': assetKey.trim(), 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: file }); if (!response.ok) { setMessage('The site asset could not be uploaded.'); return; } setAssetKey(''); setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; setMessage('Uploaded.'); await load(); }
  async function remove(id: number) { if (!window.confirm('Permanently delete this site asset?')) return; const response = await fetch(`/admin/site-identity/assets/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); setMessage(response.ok ? 'Deleted.' : 'The site asset could not be deleted.'); if (response.ok) await load(); }
  const isBusy = message === 'Loading…' || message === 'Uploading…';
  const isError = !isBusy && (message.endsWith('.') || message.startsWith('Choose'));
  return <section className="content-panel admin-pages" aria-labelledby="admin-site-assets-heading"><div className="section-heading"><h2 id="admin-site-assets-heading">Site assets</h2><p className="muted">Upload binary assets into the existing `site_assets` LONGBLOB table. Stored previews use the same-origin delivery endpoint.</p></div><form className="admin-form page-card" onSubmit={(event) => void upload(event)}><label>Asset key<input required maxLength={191} pattern="[A-Za-z0-9._-]+" value={assetKey} onChange={(event) => setAssetKey(event.target.value)} /></label><label>File<input ref={fileInputRef} required type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label><button className="button" type="submit" disabled={isBusy}>Upload asset</button></form>{message && <p className={isBusy ? 'status' : isError ? 'error' : 'status'} role={isError ? 'alert' : isBusy ? 'status' : 'status'}>{message}</p>}{assets.length === 0 && !isBusy ? <p className="empty-state">No site assets uploaded.</p> : <ul className="item-list">{assets.map((asset) => <li className="page-card" key={asset.id}><div><code>{asset.assetKey}</code> · {asset.filename || 'unnamed'} · {asset.mimeType} · {asset.byteSize} bytes</div><SiteAssetPreview asset={asset} /><button className="button danger-button" type="button" onClick={() => void remove(asset.id)}>Delete permanently</button></li>)}</ul>}</section>;
}

type AdminThemeCode = { themeName: string; label: string; css: string; js: string; html: string; hasDefaults: boolean; isBuiltin: boolean };
type AdminThemeSnapshot = { id: number; snapshotNumber: number; label: string | null; css: string; js: string; html: string; notes: string | null; createdAt: string };
type AdminAiThemeDraft = { css: string; js: string; html: string; model: string };
function AdminThemeHistoryView() {
  const [theme, setTheme] = useState('');
  const [code, setCode] = useState<AdminThemeCode | null>(null);
  const [snapshots, setSnapshots] = useState<AdminThemeSnapshot[]>([]);
  const [csrfToken, setCsrfToken] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiThemeDraft, setAiThemeDraft] = useState<AdminAiThemeDraft | null>(null);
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
  async function runThemeAi(path: '/admin/site-identity/theme-generate' | '/admin/site-identity/theme-refine') {
    if (!csrfToken || !aiPrompt.trim()) { setMessage('Enter instructions for the theme assistant.'); return; }
    setMessage(path.endsWith('refine') ? 'Refining theme draft…' : 'Generating theme draft…');
    const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ prompt: path.endsWith('refine') && code ? `${aiPrompt.trim()}\n\nCurrent CSS:\n${code.css}\n\nCurrent JavaScript:\n${code.js}\n\nCurrent HTML:\n${code.html}` : aiPrompt.trim() }) });
    const body = await response.json() as { result?: string; error?: string; model?: string; structuredThemeResult?: { css?: string; js?: string; html?: string } };
    if (!response.ok) { setMessage(body.error === 'ai_provider_not_configured' ? 'Configure the AI provider before generating a theme.' : 'The theme assistant could not complete the request.'); return; }
    setAiResult(body.result || '');
    const structured = body.structuredThemeResult;
    setAiThemeDraft(structured && typeof structured.css === 'string' && typeof structured.js === 'string' && typeof structured.html === 'string' ? { css: structured.css, js: structured.js, html: structured.html, model: body.model || 'unknown' } : null);
    setMessage('Draft returned. Review it before accepting.');
  }
  async function acceptAiTheme() {
    if (!aiThemeDraft || !csrfToken || !aiPrompt.trim()) return;
    setMessage('Accepting theme draft…');
    const response = await fetch('/api/admin/site-identity/theme-accept-ai', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ...aiThemeDraft, prompt: aiPrompt.trim(), vendor: 'configured-provider', model: aiThemeDraft.model }) });
    setMessage(response.ok ? 'Accepted theme draft and saved a snapshot.' : 'Theme draft could not be accepted.');
    if (response.ok) { setAiThemeDraft(null); await load(theme); }
  }
  if (message && snapshots.length === 0 && !code) return <section className="content-panel" aria-labelledby="admin-theme-heading"><h2 id="admin-theme-heading">Theme code and history</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-theme-heading"><div className="section-heading"><h2 id="admin-theme-heading">Theme code and history</h2><p className="muted">Edit the active theme with an automatic rollback snapshot. Theme code is site-wide executable content.</p></div>{code && <article className="page-card"><h3>{code.label || code.themeName}</h3><p className="page-kind">{code.themeName} · {code.isBuiltin ? 'built-in' : 'custom'} · defaults {code.hasDefaults ? 'available' : 'not available'}</p><label>CSS<textarea rows={8} value={code.css} onChange={(event) => setCode({ ...code, css: event.target.value })} spellCheck={false} /></label><label>JavaScript<textarea rows={8} value={code.js} onChange={(event) => setCode({ ...code, js: event.target.value })} spellCheck={false} /></label><label>HTML body<textarea rows={8} value={code.html} onChange={(event) => setCode({ ...code, html: event.target.value })} spellCheck={false} /></label><button className="button" type="button" onClick={() => void saveCurrent()}>Save active theme</button> <button className="button secondary-button" type="button" disabled={!code.hasDefaults} onClick={() => void resetDefaults()}>Reset to defaults</button></article>}{aiThemeDraft && <article className="page-card"><h3>Review AI theme draft</h3><p className="muted">Model: {aiThemeDraft.model}. Review all three fields before accepting.</p><label>Draft CSS<textarea rows={6} value={aiThemeDraft.css} readOnly spellCheck={false} /></label><label>Draft JavaScript<textarea rows={6} value={aiThemeDraft.js} readOnly spellCheck={false} /></label><label>Draft HTML<textarea rows={6} value={aiThemeDraft.html} readOnly spellCheck={false} /></label><button className="button" type="button" onClick={() => void acceptAiTheme()}>Accept draft</button></article>}<form className="admin-form page-card" onSubmit={(event) => { event.preventDefault(); void runThemeAi('/admin/site-identity/theme-generate'); }}><h3>Theme assistant</h3><p className="muted">Generate or refine a draft for review. AI output is never saved automatically.</p><label>Instructions<textarea rows={4} maxLength={100000} required value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="Describe the visual changes you want" /></label><button className="button" type="submit">Generate draft</button> <button className="button secondary-button" type="button" onClick={() => void runThemeAi('/admin/site-identity/theme-refine')}>Refine current draft</button>{aiResult && <label>Assistant result<textarea rows={12} value={aiResult} readOnly spellCheck={false} /></label>}</form>{snapshots.length === 0 ? <p className="empty-state">No permanent theme snapshots are available.</p> : <div className="page-list"><h3>Permanent snapshots</h3>{snapshots.map((snapshot) => <article className="page-card" key={snapshot.id}><h4>Snapshot #{snapshot.snapshotNumber}{snapshot.label ? ` — ${snapshot.label}` : ''}</h4><p className="page-kind">{snapshot.createdAt}{snapshot.notes ? ` · ${snapshot.notes}` : ''}</p><details><summary>Inspect snapshot code</summary><label>CSS<textarea rows={5} value={snapshot.css} readOnly spellCheck={false} /></label><label>JavaScript<textarea rows={5} value={snapshot.js} readOnly spellCheck={false} /></label><label>HTML body<textarea rows={5} value={snapshot.html} readOnly spellCheck={false} /></label></details><button className="button secondary-button" type="button" onClick={() => void revert(snapshot.id)}>Revert to this snapshot</button></article>)}</div>}{message && <p className={message.endsWith('…') ? 'status' : message.endsWith('.') ? 'status' : 'error'} role="status">{message}</p>}</section>;
}

type AdminFeature = { key: string; label: string; description: string; group: string; requires: string[]; enabled: boolean };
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
  function toggleFeature(key: string, enabled: boolean) {
    setFeatures((current) => current.map((feature) => feature.key === key || (!enabled && feature.requires.includes(key)) ? { ...feature, enabled } : feature));
  }
  if (message && features.length === 0) return <section className="content-panel" aria-labelledby="admin-features-heading"><h2 id="admin-features-heading">Feature flags</h2><p className={message === 'Loading…' ? 'status' : 'error'} role={message === 'Loading…' ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-features-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-features-heading">Feature flags</h2><p className="muted">Disabling a feature affects new workflows; existing published content remains available. Dependent features are disabled automatically when a parent is disabled.</p></div><form className="page-list" onSubmit={(event) => { event.preventDefault(); void save(features); }}>{features.map((feature) => <label className="page-card checkbox-label" key={feature.key}><input type="checkbox" checked={feature.enabled} disabled={feature.requires.some((key) => features.find((item) => item.key === key)?.enabled === false)} onChange={(event) => toggleFeature(feature.key, event.target.checked)} /> <span><strong>{feature.label}</strong><small>{feature.description}</small><small>{feature.key}{feature.requires.length ? ` · requires ${feature.requires.join(', ')}` : ''}</small></span></label>)}<button className="button" type="submit">Save feature flags</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form></section>;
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
  const [users, setUsers] = useState<AdminUser[]>([]); const [selectedId, setSelectedId] = useState<string | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [photoFile, setPhotoFile] = useState<File | null>(null); const photoInputRef = useRef<HTMLInputElement>(null); const [style, setStyle] = useState<Record<string, string>>({}); const [draft, setDraft] = useState({ name: '', username: '', email: '', bio: '', website: '' }); const [message, setMessage] = useState('Loading users…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ users: AdminUser[] }>('/api/admin/users?limit=100'), getAdminCsrf()]); setUsers(body.users); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && body.users.some((user) => user.id === current) ? current : body.users[0]?.id || null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage users.' : 'Users could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const selected = users.find((user) => user.id === selectedId) || null;
  useEffect(() => { if (selected) setDraft({ name: selected.name || '', username: selected.username || '', email: selected.email || '', bio: selected.bio || '', website: selected.website || '' }); }, [selected]);
  useEffect(() => { if (!selectedId) return; void getJson<{ style: Record<string, string | null> }>(`/api/admin/users/${selectedId}/style`).then((body) => setStyle(Object.fromEntries(Object.entries(body.style).map(([key, value]) => [key, value || ''])))).catch(() => setStyle({})); }, [selectedId]);
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken || !selectedId) return; setMessage('Saving…'); const response = await fetch(`/api/admin/users/${selectedId}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(draft) }); if (!response.ok) { setMessage(response.status === 422 ? 'Please check the user fields and try again.' : 'User profile could not be saved.'); return; } await load(); setMessage('Saved.'); }
  async function uploadPhoto(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken || !selectedId || !photoFile) return; setMessage('Uploading photo…'); const response = await fetch(`/admin/user-profiles/${selectedId}/photo`, { method: 'POST', headers: { 'x-csrf-token': csrfToken, 'x-filename': photoFile.name, 'content-type': photoFile.type || 'application/octet-stream' }, credentials: 'same-origin', body: photoFile }); if (!response.ok) { setMessage(response.status === 422 ? 'The profile photo must be a supported image.' : 'Profile photo could not be uploaded.'); return; } setPhotoFile(null); if (photoInputRef.current) photoInputRef.current.value = ''; await load(); setMessage('Photo uploaded.'); }
  async function removePhoto() { if (!csrfToken || !selectedId || !window.confirm('Remove this profile photo?')) return; setMessage('Removing photo…'); const response = await fetch(`/admin/user-profiles/${selectedId}/photo/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('Profile photo could not be removed.'); return; } await load(); setMessage('Photo removed.'); }
  async function saveStyle(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken || !selectedId) return; setMessage('Saving style…'); const response = await fetch(`/api/admin/users/${selectedId}/style`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify(style) }); setMessage(response.ok ? 'Style saved.' : response.status === 422 ? 'Please use valid HSL style values.' : 'Profile style could not be saved.'); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-users-heading"><h2 id="admin-users-heading">User profiles</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const messageIsSuccess = message === 'Saved.' || message === 'Photo uploaded.' || message === 'Style saved.';
  const messageIsBusy = message === 'Saving…' || message === 'Uploading photo…' || message === 'Saving style…';
  return <section className="content-panel admin-pages" aria-labelledby="admin-users-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-users-heading">User profiles</h2><p className="muted">Identity fields, profile photos, and allowlisted style settings are managed locally; role and status remain read-only safety controls.</p></div><div className="admin-layout"><aside><ol className="item-list">{users.map((user) => <li key={user.id}><button className="text-button" type="button" onClick={() => setSelectedId(user.id)} aria-current={selectedId === user.id ? 'page' : undefined}>{user.name || user.username || user.id} <small>({user.role})</small></button></li>)}</ol></aside>{selected ? <div><form className="admin-form page-card" onSubmit={(event) => void save(event)}><p className="muted">ID: {selected.id} · {selected.status} · role: {selected.role}</p>{safeImageUrl(selected.image) && <img className="profile-photo" src={safeImageUrl(selected.image)!} alt={`${selected.name || selected.username || 'User'} profile`} />}<label>Name<input maxLength={255} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label><label>Username<input maxLength={255} value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })} /></label><label>Email<input type="email" maxLength={320} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label><label>Bio<textarea maxLength={500} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} /></label><label>Website<input type="url" maxLength={2048} value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} /></label><button className="button" type="submit" disabled={messageIsBusy}>Save user</button>{message && <p className={messageIsSuccess || messageIsBusy ? 'status' : 'error'} role={messageIsSuccess || messageIsBusy ? 'status' : 'alert'}>{message}</p>}</form><form className="admin-form page-card" onSubmit={(event) => void uploadPhoto(event)}><h3>Profile photo</h3><label>Image file<input ref={photoInputRef} required type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(event) => setPhotoFile(event.target.files?.[0] || null)} /></label><button className="button" type="submit" disabled={!photoFile || messageIsBusy}>Upload photo</button>{selected.image && <button className="button danger-button" type="button" onClick={() => void removePhoto()} disabled={messageIsBusy}>Remove photo</button>}</form><form className="admin-form page-card" onSubmit={(event) => void saveStyle(event)}><h3>Profile style</h3>{['theme', 'palette', ...userStyleKeys].map((key) => <label key={key}>{key.replaceAll('_', ' ')}<input maxLength={64} value={style[key] || ''} onChange={(event) => setStyle({ ...style, [key]: event.target.value })} placeholder={key.startsWith('color_') ? 'H S% L%' : undefined} /></label>)}<button className="button" type="submit" disabled={messageIsBusy}>Save style</button></form></div> : <p className="empty-state">No users are available.</p>}</div></section>;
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
const platformOAuthProviders = ['google', 'microsoft', 'github', 'wordpress_com', 'blogger', 'linkedin', 'instagram', 'facebook'] as const;

function AdminPlatformConnectionsView() {
  const [connections, setConnections] = useState<AdminPlatformConnection[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [draft, setDraft] = useState({ userId: '', platform: '', metadata: '{}', enabled: true }); const [message, setMessage] = useState('Loading platform connections…');
  const load = useCallback(async () => { try { const [body, csrf] = await Promise.all([getJson<{ connections: AdminPlatformConnection[] }>('/api/admin/platform-connections?limit=100'), getAdminCsrf()]); setConnections(body.connections); setCsrfToken(csrf); const params = new URLSearchParams(window.location.search); setMessage(params.get('connected') ? `${params.get('connected')} connected.` : params.get('error') ? `Connection failed (${params.get('error')}).` : ''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage platform connections.' : 'Platform connections could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setDraft({ userId: '', platform: '', metadata: '{}', enabled: true }); }
  function select(connection: AdminPlatformConnection) { setSelectedId(connection.id); setDraft({ userId: connection.userId || '', platform: connection.platform, metadata: JSON.stringify(connection.metadata, null, 2), enabled: connection.enabled }); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const endpoint = selectedId ? `/api/admin/platform-connections/${selectedId}/edit` : '/api/admin/platform-connections/create'; const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ...draft, userId: draft.userId || null }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save connection (${body.error || response.status}).`); return; } clear(); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Delete this platform connection?')) return; const response = await fetch(`/api/admin/platform-connections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('Platform connection could not be deleted.'); return; } clear(); await load(); }
  async function tokenOperation(id: number, operation: 'refresh' | 'revoke') { if (!csrfToken || (operation === 'revoke' && !window.confirm('Revoke this connection credential?'))) return; setMessage(operation === 'refresh' ? 'Refreshing credential…' : 'Revoking credential…'); const response = await fetch(`/api/admin/platform-connections/${id}/${operation}`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); const body = await response.json() as { error?: string }; if (!response.ok) { setMessage(`Credential ${operation} failed (${body.error || response.status}).`); return; } await load(); setMessage(operation === 'refresh' ? 'Credential refreshed.' : 'Credential revoked.'); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-platform-connections-heading"><h2 id="admin-platform-connections-heading">Platform connections</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-platform-connections-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-platform-connections-heading">Platform connections</h2><p className="muted">Credentials remain server-side and encrypted. Refresh and revoke operations never expose token values.</p></div><div className="page-card"><h3>Connect a provider</h3><p className="muted">Each button starts an explicit OAuth authorization flow. No provider is contacted while saving a post.</p><div className="button-row">{platformOAuthProviders.map((provider) => <a className="button secondary-button" key={provider} href={apiOriginUrl(`/admin/platform-connections/auth/${provider}/start`)}>Connect {provider}</a>)}</div></div><div className="admin-layout"><aside><ol className="item-list">{connections.map((connection) => <li key={connection.id}><button className="text-button" type="button" onClick={() => select(connection)} aria-current={selectedId === connection.id ? 'page' : undefined}>{connection.platform} <small>({connection.enabled ? 'enabled' : 'disabled'})</small></button><small>{connection.accessTokenConfigured ? ' credential configured' : ' no credential'}</small>{connection.refreshTokenConfigured && <button className="button secondary-button" type="button" onClick={() => void tokenOperation(connection.id, 'refresh')}>Refresh</button>}{connection.accessTokenConfigured && <button className="button danger-button" type="button" onClick={() => void tokenOperation(connection.id, 'revoke')}>Revoke</button>}</li>)}</ol><button className="button" type="button" onClick={clear}>New connection</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Platform<input required maxLength={64} pattern="[a-z0-9][a-z0-9_-]*" value={draft.platform} onChange={(event) => setDraft({ ...draft, platform: event.target.value })} placeholder="bluesky" /></label><label>User ID<input maxLength={255} value={draft.userId} onChange={(event) => setDraft({ ...draft, userId: event.target.value })} /></label><label>Metadata JSON<textarea required maxLength={10000} value={draft.metadata} onChange={(event) => setDraft({ ...draft, metadata: event.target.value })} /></label><label className="checkbox-label"><input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} /> Enabled</label><button className="button" type="submit">{selectedId ? 'Save connection' : 'Create connection'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Delete connection</button>}{message && <p className={message === 'Saving…' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p><a href="/admin">Return to administration</a></p></section>;
}

type AdminOAuthApp = { id: number; platform: string; clientIdConfigured: boolean; clientSecretConfigured: boolean; blogUrl: string | null };
type AdminSyndication = { id: number; postId: number; postTitle: string | null; platformConnectionId: number; platform: string | null; status: string; externalUrl: string | null; errorMessage: string | null };

function AdminPlatformIntegrationsInventory() {
  const [apps, setApps] = useState<AdminOAuthApp[]>([]); const [syndications, setSyndications] = useState<AdminSyndication[]>([]); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [message, setMessage] = useState('Loading integration inventory…');
  const load = useCallback(async () => { try { const [oauth, syndication, csrf] = await Promise.all([getJson<{ apps: AdminOAuthApp[] }>('/api/admin/platform-oauth-apps?limit=100'), getJson<{ syndications: AdminSyndication[] }>('/api/admin/post-syndications?limit=100'), getAdminCsrf()]); setApps(oauth.apps); setSyndications(syndication.syndications); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view integrations.' : 'Integration inventory could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function publish(item: AdminSyndication) { if (!csrfToken || !window.confirm(`Publish “${item.postTitle || `Post #${item.postId}`}” to ${item.platform || 'this connection'} now?`)) return; setMessage('Publishing…'); const response = await fetch(`/api/admin/post-syndications/${item.id}/publish`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ canonicalUrl: `${window.location.origin}/blog/posts/${item.postId}` }) }); const body = await response.json() as { error?: string; status?: string; idempotent?: boolean }; if (!response.ok) { setMessage(`Publishing failed (${body.error || response.status}).`); return; } await load(); setMessage(body.status === 'synced' ? (body.idempotent ? 'Already synchronized.' : 'Published and synchronized.') : 'Provider accepted the request.'); }
  if (message) return <section className="content-panel"><h2>Integration inventory</h2><p className={message.endsWith('…') ? 'status' : 'error'} role="status">{message}</p></section>;
  return <><section className="content-panel admin-pages"><div className="section-heading"><p className="eyebrow">Administration</p><h2>OAuth application inventory</h2><p className="muted">Client credentials are never returned; only configuration status is shown.</p></div>{apps.length === 0 ? <p className="empty-state">No OAuth applications are configured.</p> : <div className="page-list">{apps.map((item) => <article className="page-card" key={item.id}><h3>{item.platform}</h3><p>{item.clientIdConfigured ? 'Client ID configured' : 'Client ID missing'} · {item.clientSecretConfigured ? 'Client secret configured' : 'Client secret missing'}</p>{item.blogUrl && <p>{item.blogUrl}</p>}</article>)}</div>}</section><section className="content-panel admin-pages"><div className="section-heading"><p className="eyebrow">Administration</p><h2>Syndication history</h2><p className="muted">Publishing is always a deliberate administrator action; saving a post and scheduled jobs never contact providers.</p></div>{syndications.length === 0 ? <p className="empty-state">No syndication records are available.</p> : <div className="page-list">{syndications.map((item) => <article className="page-card" key={item.id}><h3>{item.postTitle || `Post #${item.postId}`}</h3><p>{item.platform || 'Unknown platform'} · {item.status}</p>{item.externalUrl && <p><a href={item.externalUrl} rel="noreferrer">External record</a></p>}{item.errorMessage && <p className="error">{item.errorMessage}</p>}{item.status !== 'synced' && <button className="button" type="button" onClick={() => void publish(item)}>Publish now</button>}</article>)}</div>}</section>{message && <p className={message === 'Publishing…' ? 'status' : 'error'} role="status">{message}</p>}</>;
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

function AdminPageForm({ page, csrfToken, media, onSaved }: { page: Page | null; csrfToken: string; media: AdminMedia[]; onSaved: () => void }) {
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
    <details><summary>Search and social metadata</summary><label>Meta title<input maxLength={255} value={draft.metaTitle} onChange={(event) => setDraft({ ...draft, metaTitle: event.target.value })} /></label><label>Meta description<textarea maxLength={320} value={draft.metaDescription} onChange={(event) => setDraft({ ...draft, metaDescription: event.target.value })} /></label><label>Open Graph title<input maxLength={255} value={draft.ogTitle} onChange={(event) => setDraft({ ...draft, ogTitle: event.target.value })} /></label><label>Open Graph description<textarea maxLength={320} value={draft.ogDescription} onChange={(event) => setDraft({ ...draft, ogDescription: event.target.value })} /></label><label>Open Graph image URL<input maxLength={500} type="url" value={draft.ogImage} onChange={(event) => setDraft({ ...draft, ogImage: event.target.value })} /></label><label>Or choose confirmed image<select value={draft.ogImage.startsWith('/media/') ? draft.ogImage : ''} onChange={(event) => setDraft({ ...draft, ogImage: event.target.value })}><option value="">Keep URL above</option>{media.filter((file) => file.status === 'ready' && file.mimeType.startsWith('image/')).map((file) => <option key={file.id} value={`/media/${file.id}`}>{file.title || file.filename || `Image #${file.id}`}</option>)}</select></label></details>
    <button className="button" type="submit">{page ? 'Save page' : 'Create page'}</button>
    {message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}
  </form>;
}

function AdminPageSectionEditor({ section, forms, csrfToken, onChanged, onRemove, onMove, index, count }: { section: PageSection; forms: AdminForm[]; csrfToken: string; onChanged: () => void; onRemove: (id: number) => void; onMove: (index: number, direction: -1 | 1) => void; index: number; count: number }) {
  const [sectionKind, setSectionKind] = useState<'content' | 'form'>(section.sectionKind === 'form' ? 'form' : 'content');
  const [formId, setFormId] = useState(section.formId ? String(section.formId) : '');
  const [heading, setHeading] = useState(section.heading || '');
  const [content, setContent] = useState(section.contentHtml ?? section.content);
  const [wrapperClass, setWrapperClass] = useState(section.wrapperClass || '');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDraft, setAiDraft] = useState<{ content: string; model: string; prompt: string } | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => { setSectionKind(section.sectionKind === 'form' ? 'form' : 'content'); setFormId(section.formId ? String(section.formId) : ''); setHeading(section.heading || ''); setContent(section.contentHtml ?? section.content); setWrapperClass(section.wrapperClass || ''); setAiPrompt(''); setAiDraft(null); setMessage(''); }, [section]);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Saving…');
    const response = await fetch(`/api/admin/pages/sections/${section.id}/edit`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ heading: heading || null, content: sectionKind === 'form' ? '' : content, wrapperClass: wrapperClass || null, sectionKind, formId: sectionKind === 'form' ? Number(formId) : null }) });
    const body = await response.json() as { error?: string };
    setMessage(response.ok ? 'Section saved.' : `Could not save section (${body.error || response.status}).`);
    if (response.ok) onChanged();
  }
  async function generateAiDraft() {
    if (sectionKind !== 'content' || !aiPrompt.trim()) { setMessage('Enter instructions for the page text assistant.'); return; }
    setMessage('Generating text draft…');
    const response = await fetch('/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'pages', prompt: `${aiPrompt.trim()}\n\nCurrent section content:\n${content}` }) });
    const body = await response.json() as { result?: string; model?: string; error?: string };
    if (!response.ok || !body.result) { setMessage(`AI text generation failed (${body.error || response.status}).`); return; }
    setAiDraft({ content: body.result, model: body.model || 'unknown', prompt: aiPrompt.trim() }); setMessage('AI text draft ready for review.');
  }
  async function acceptAiDraft() {
    if (!aiDraft) return;
    setMessage('Accepting AI text…');
    const response = await fetch(`/api/admin/pages/sections/${section.id}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ content: aiDraft.content, prompt: aiDraft.prompt, vendor: 'configured-provider', model: aiDraft.model }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; }
    setContent(aiDraft.content); setAiDraft(null); setMessage('AI text accepted and saved.'); onChanged();
  }
  return <article className="managed-section"><form className="admin-form" onSubmit={(event) => void save(event)}><label>Heading<input value={heading} maxLength={255} onChange={(event) => setHeading(event.target.value)} /></label><label>Section type<select value={sectionKind} disabled={section.isRequired} onChange={(event) => { const next = event.target.value as 'content' | 'form'; setSectionKind(next); if (next === 'content') setFormId(''); }}>{section.isRequired && <option value={sectionKind}>{sectionKind === 'form' ? 'Form' : 'Content'} (required)</option>} {!section.isRequired && <><option value="content">Content</option><option value="form">Managed form</option></>}</select></label>{sectionKind === 'form' && <label>Managed form<select required value={formId} onChange={(event) => setFormId(event.target.value)}><option value="">Select a form</option>{forms.map((form) => <option key={form.id} value={form.id}>{form.title}</option>)}</select></label>}<label>Section style<input value={wrapperClass} maxLength={100} pattern="[A-Za-z][A-Za-z0-9_-]*" onChange={(event) => setWrapperClass(event.target.value)} /></label>{sectionKind === 'content' && <label>Content<textarea required value={content} maxLength={500000} onChange={(event) => setContent(event.target.value)} /></label>}{sectionKind === 'content' && <fieldset><legend>Text assistant</legend><label>Instructions<textarea maxLength={100000} value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="Describe how to improve this section" /></label><button className="button secondary-button" type="button" onClick={() => void generateAiDraft()}>Generate draft</button>{aiDraft && <><p className="muted">Model: {aiDraft.model}. Review and edit before accepting.</p><label>Draft text<textarea required maxLength={500000} value={aiDraft.content} onChange={(event) => setAiDraft({ ...aiDraft, content: event.target.value })} /></label><button className="button" type="button" onClick={() => void acceptAiDraft()}>Accept AI text</button></>}</fieldset>}<button className="button" type="submit">Save section</button>{message && <p className={message.includes('AI') && !message.includes('failed') ? 'status' : message === 'Saving…' || message === 'Section saved.' ? 'status' : 'error'} role="status">{message}</p>}</form><button className="button secondary-button" type="button" disabled={index === 0} onClick={() => onMove(index, -1)}>Move up</button><button className="button secondary-button" type="button" disabled={index === count - 1} onClick={() => onMove(index, 1)}>Move down</button><button className="button secondary-button" type="button" disabled={section.isRequired} onClick={() => onRemove(section.id)}>Remove section</button></article>;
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
    {page.sections.map((section, index) => <AdminPageSectionEditor key={section.id} section={section} forms={forms} csrfToken={csrfToken} onChanged={onChanged} onRemove={(id) => void removeSection(id)} onMove={(itemIndex, direction) => void moveSection(itemIndex, direction)} index={index} count={page.sections.length} />)}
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
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading page editor…');

  const load = useCallback(async () => {
    try {
      const [pageBody, navigationBody, formBody, mediaBody, csrf] = await Promise.all([getJson<{ pages: Page[] }>('/api/admin/pages'), getJson<{ navigation: NavigationItem[] }>('/api/admin/navigation'), getJson<{ forms: AdminForm[] }>('/api/admin/forms'), getJson<{ media: AdminMedia[] }>('/api/admin/media?limit=100'), getAdminCsrf()]);
      setPages(pageBody.pages); setNavigation(navigationBody.navigation); setForms(formBody.forms); setMedia(mediaBody.media); setCsrfToken(csrf); setMessage('');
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
  return <section className="content-panel admin-pages" aria-labelledby="admin-pages-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-pages-heading">Page editor</h2></div><AdminSiteSettingsView /><AdminNavigationManager items={navigation} csrfToken={csrfToken} onChanged={() => void load()} /><div className="admin-layout"><aside><h3>Pages</h3><ul className="item-list">{pages.map((page) => <li key={page.id}><button className="text-button" type="button" onClick={() => setSelectedId(page.id)} aria-current={selected?.id === page.id ? 'page' : undefined}>{page.title} <small>({page.slug})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New page</button></aside><div><AdminPageForm page={selected} csrfToken={csrfToken} media={media} onSaved={() => void load()} />{selected && <><AdminPageSections page={selected} forms={forms} csrfToken={csrfToken} onChanged={() => void load()} /><button className="button danger-button" type="button" onClick={() => void deletePage(selected.id)}>Move page to trash</button></>}</div></div><p><a href="/">Return to site</a></p></section>;
}

type AdminPostDraft = { title: string; content: string; contentFormat: 'plain' | 'html'; status: 'draft' | 'published' | 'scheduled'; scheduledAt: string; featuredImageUrl: string; categoryIds: number[] };
type AdminPostSection = { id: number; postId: number; heading: string | null; content: string; wrapperClass: string | null; sortOrder: number };

function postDraft(post?: BlogPost | null): AdminPostDraft {
  return { title: post?.title || '', content: post?.content || '', contentFormat: post?.contentFormat || 'plain', status: post?.status === 'published' || post?.status === 'scheduled' ? post.status : 'draft', scheduledAt: post?.scheduledAt || '', featuredImageUrl: post?.featuredImageUrl || '', categoryIds: post?.categories.flatMap((category) => category.id ? [category.id] : []) || [] };
}

function AdminPostForm({ post, csrfToken, categories, media, onSaved }: { post: BlogPost | null; csrfToken: string; categories: BlogCategory[]; media: AdminMedia[]; onSaved: () => void }) {
  const [draft, setDraft] = useState<AdminPostDraft>(() => postDraft(post));
  const [categoryOptions, setCategoryOptions] = useState<BlogCategory[]>(categories);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => { setDraft(postDraft(post)); setCategoryOptions(categories); setNewCategoryName(''); setMessage(''); }, [post?.id, categories]);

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

  async function createInlineCategory() {
    const name = newCategoryName.trim();
    if (!name) { setMessage('Enter a category name first.'); return; }
    const response = await fetch('/admin/blog/categories/create-inline', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name }) });
    const body = await response.json() as { category?: BlogCategory & { id: number }; error?: string };
    if (!response.ok || !body.category) { setMessage(`Could not create category (${body.error || response.status}).`); return; }
    setCategoryOptions((current) => [...current, body.category!]);
    setDraft((current) => ({ ...current, categoryIds: [...new Set([...current.categoryIds, body.category!.id])] }));
    setNewCategoryName(''); setMessage(`Category “${body.category.name}” created and selected.`);
  }

  return <form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{post ? `Edit: ${post.title}` : 'Create post'}</h3><label>Title<input required maxLength={500} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label>Content<textarea required maxLength={500000} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><label>Format<select value={draft.contentFormat} onChange={(event) => setDraft({ ...draft, contentFormat: event.target.value as AdminPostDraft['contentFormat'] })}><option value="plain">Plain text</option><option value="html">HTML (sanitized on public display)</option></select></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminPostDraft['status'] })}><option value="draft">Draft</option><option value="published">Published</option><option value="scheduled">Scheduled</option></select></label>{draft.status === 'scheduled' && <label>Publish at<input required type="datetime-local" value={draft.scheduledAt} onChange={(event) => setDraft({ ...draft, scheduledAt: event.target.value })} /></label>}<label>Featured image URL<input maxLength={2048} type="url" value={draft.featuredImageUrl} onChange={(event) => setDraft({ ...draft, featuredImageUrl: event.target.value })} /></label><label>Or choose confirmed image<select value={draft.featuredImageUrl.startsWith('/media/') ? draft.featuredImageUrl : ''} onChange={(event) => setDraft({ ...draft, featuredImageUrl: event.target.value })}><option value="">Keep URL above</option>{media.filter((file) => file.status === 'ready' && file.mimeType.startsWith('image/')).map((file) => <option key={file.id} value={`/media/${file.id}`}>{file.title || file.filename || `Image #${file.id}`}</option>)}</select></label><fieldset><legend>Blog categories</legend>{categoryOptions.length === 0 ? <p className="empty-state">No blog categories available.</p> : categoryOptions.map((category) => <label className="checkbox-label" key={category.id}><input type="checkbox" checked={draft.categoryIds.includes(category.id)} onChange={(event) => setDraft({ ...draft, categoryIds: event.target.checked ? [...draft.categoryIds, category.id] : draft.categoryIds.filter((id) => id !== category.id) })} /> {category.name}</label>)}<div className="inline-form"><label>New category<input maxLength={255} value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} /></label><button className="button secondary-button" type="button" onClick={() => void createInlineCategory()}>Create and select</button></div></fieldset><button className="button" type="submit">{post ? 'Save post' : 'Create post'}</button>{message && <p className={message === 'Saved.' || message.includes('created and selected') ? 'status' : 'error'} role={message === 'Saved.' || message.includes('created and selected') ? 'status' : 'alert'}>{message}</p>}</form>;
}

function AdminPostSections({ postId, csrfToken }: { postId: number; csrfToken: string }) {
  const [sections, setSections] = useState<AdminPostSection[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [heading, setHeading] = useState(''); const [content, setContent] = useState(''); const [wrapperClass, setWrapperClass] = useState('');
  const [aiPrompt, setAiPrompt] = useState(''); const [aiDraft, setAiDraft] = useState<{ content: string; model: string; prompt: string } | null>(null);
  const [message, setMessage] = useState('Loading sections…');
  const load = useCallback(async () => { try { const body = await getJson<{ sections: AdminPostSection[] }>(`/api/admin/posts/${postId}/sections`); setSections(body.sections); setMessage(''); } catch { setMessage('Post sections could not be loaded.'); } }, [postId]);
  useEffect(() => { void load(); }, [load]);
  function select(section: AdminPostSection) { setSelectedId(section.id); setHeading(section.heading || ''); setContent(section.content); setWrapperClass(section.wrapperClass || ''); setAiDraft(null); setAiPrompt(''); }
  function clear() { setSelectedId(null); setHeading(''); setContent(''); setWrapperClass(''); setAiDraft(null); setAiPrompt(''); }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Saving…');
    const response = await fetch(selectedId ? `/api/admin/posts/sections/${selectedId}/edit` : `/api/admin/posts/${postId}/sections/create`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ heading: heading || null, content, wrapperClass: wrapperClass || null, sortOrder: selectedId ? sections.find((section) => section.id === selectedId)?.sortOrder || 0 : sections.length }) });
    if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save section (${body.error || response.status}).`); return; }
    clear(); await load();
  }
  async function generateAiDraft() {
    if (!selectedId || !aiPrompt.trim()) { setMessage('Select a section and enter AI instructions first.'); return; }
    setMessage('Generating draft…');
    const prompt = `${aiPrompt.trim()}\n\nCurrent section text:\n${content}`;
    const response = await fetch('/api/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'blog', prompt }) });
    const body = await response.json() as { result?: string; model?: string; error?: string };
    if (!response.ok || !body.result) { setMessage(`AI draft failed (${body.error || response.status}).`); return; }
    setAiDraft({ content: body.result, model: body.model || 'configured provider', prompt }); setMessage('AI draft received. Review it before accepting.');
  }
  async function acceptAiDraft() {
    if (!selectedId || !aiDraft) return;
    setMessage('Accepting AI text…');
    const response = await fetch(`/api/admin/posts/sections/${selectedId}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ content: aiDraft.content, prompt: aiDraft.prompt, vendor: 'configured-provider', model: aiDraft.model }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; }
    setContent(aiDraft.content); setAiDraft(null); setMessage('AI text accepted. Save the section to retain other edits.'); await load();
  }
  async function remove(id: number) { if (!window.confirm('Delete this post section?')) return; const response = await fetch(`/api/admin/posts/sections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The section could not be deleted.'); return; } clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { const target = index + direction; if (target < 0 || target >= sections.length) return; const ids = sections.map((section) => section.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch(`/api/admin/posts/${postId}/sections/reorder`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Section order could not be saved.'); return; } await load(); }
  if (message === 'Loading sections…') return <section className="page-card"><h3>Post sections</h3><p className="status" role="status">{message}</p></section>;
  return <section className="page-card" aria-labelledby="post-sections-heading"><h3 id="post-sections-heading">Post sections</h3><p className="muted">Sections preserve the legacy blog structure and appear in this order on the full post view.</p>{message && <p className={message.endsWith('…') ? 'status' : message.includes('accepted') || message.includes('received') ? 'status' : 'error'} role="status">{message}</p>}<ol className="item-list">{sections.map((section, index) => <li key={section.id}><button className="text-button" type="button" onClick={() => select(section)}>{section.heading || `Section ${index + 1}`}</button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === sections.length - 1} onClick={() => void move(index, 1)}>Down</button> <button className="button danger-button" type="button" onClick={() => void remove(section.id)}>Delete</button></li>)}</ol><form className="admin-form" onSubmit={(event) => void save(event)}><h4>{selectedId ? 'Edit section' : 'Add section'}</h4><label>Heading<input maxLength={255} value={heading} onChange={(event) => setHeading(event.target.value)} /></label><label>Content<textarea required maxLength={500000} value={content} onChange={(event) => setContent(event.target.value)} /></label><label>Wrapper class<input maxLength={100} pattern="[A-Za-z][A-Za-z0-9_-]*" value={wrapperClass} onChange={(event) => setWrapperClass(event.target.value)} /></label>{selectedId && <fieldset><legend>Text assistant</legend><label>Instructions<textarea maxLength={100000} value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="Describe how to improve this section" /></label><button className="button secondary-button" type="button" onClick={() => void generateAiDraft()}>Generate draft</button>{aiDraft && <><p className="muted">Model: {aiDraft.model}. Review and edit before accepting.</p><label>Draft text<textarea required maxLength={500000} value={aiDraft.content} onChange={(event) => setAiDraft({ ...aiDraft, content: event.target.value })} /></label><button className="button" type="button" onClick={() => void acceptAiDraft()}>Accept AI text</button></>}</fieldset>}<button className="button" type="submit">{selectedId ? 'Save section' : 'Add section'}</button>{selectedId && <button className="button secondary-button" type="button" onClick={clear}>New section</button>}</form></section>;
}

function AdminPostsView() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading post editor…');
  const [calendarWeekStart, setCalendarWeekStart] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('week');
    const parsed = requested ? new Date(`${requested}T00:00:00`) : new Date();
    const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const day = date.getDay();
    date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));
    date.setHours(0, 0, 0, 0);
    return date;
  });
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
  const calendar = window.location.pathname === '/admin/posts/calendar';
  const calendarDays = Array.from({ length: 7 }, (_, index) => { const day = new Date(calendarWeekStart); day.setDate(day.getDate() + index); return day; });
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const effectiveDate = (post: BlogPost) => (post.scheduledAt || post.createdAt || '').slice(0, 10);
  const calendarPosts = posts.filter((post) => calendarDays.some((day) => dateKey(day) === effectiveDate(post)));
  const changeCalendarWeek = (offset: number) => {
    const next = new Date(calendarWeekStart);
    next.setDate(next.getDate() + offset * 7);
    setCalendarWeekStart(next);
    const url = new URL(window.location.href);
    url.searchParams.set('week', dateKey(next));
    window.history.replaceState({}, '', url);
  };
  const calendarView = <section className="page-card" aria-labelledby="post-calendar-heading"><div className="section-heading"><h3 id="post-calendar-heading">Publication calendar</h3><p className="muted">{calendarDays[0].toLocaleDateString()} – {calendarDays[6].toLocaleDateString()}</p></div><p><button className="button secondary-button" type="button" onClick={() => changeCalendarWeek(-1)}>← Previous week</button> <button className="button secondary-button" type="button" onClick={() => changeCalendarWeek(1)}>Next week →</button> <button className="button secondary-button" type="button" onClick={() => { const today = new Date(); const day = today.getDay(); today.setDate(today.getDate() - (day === 0 ? 6 : day - 1)); today.setHours(0, 0, 0, 0); setCalendarWeekStart(today); const url = new URL(window.location.href); url.searchParams.set('week', dateKey(today)); window.history.replaceState({}, '', url); }}>This week</button></p><div className="post-calendar-grid">{calendarDays.map((day) => { const key = dateKey(day); const dayPosts = calendarPosts.filter((post) => effectiveDate(post) === key); return <div className="post-calendar-col" key={key}><div className="post-calendar-col-head"><strong>{day.toLocaleDateString(undefined, { weekday: 'short' })}</strong><span>{day.getDate()}</span></div><div className="post-calendar-col-body">{dayPosts.length === 0 ? <small className="muted">No posts</small> : dayPosts.map((post) => <article className="post-cal-card" key={post.id}><button className="text-button" type="button" onClick={() => setSelectedId(post.id)}>{post.title || 'Untitled post'}</button><small>{post.status || 'draft'}{post.scheduledAt ? ` · ${new Date(post.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</small></article>)}</div></div>; })}</div>{calendarPosts.length === 0 && posts.length > 0 && <p className="empty-state">No posts fall within this week.</p>}</section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-posts-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-posts-heading">{calendar ? 'Post calendar' : 'Post editor'}</h2><p className="muted">{calendar ? 'Review draft, published, and scheduled posts by their effective publication date.' : 'Manage content, taxonomy, media, and ordered sections.'}</p></div>{calendar && calendarView}<div className="admin-layout"><aside><h3>{calendar ? 'Posts' : 'Active posts'}</h3><ul className="item-list">{posts.map((post) => <li key={post.id}><button className="text-button" type="button" onClick={() => setSelectedId(post.id)} aria-current={selected?.id === post.id ? 'page' : undefined}>{post.title} <small>({post.status || 'active'})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New post</button></aside><div><AdminPostForm post={selected} csrfToken={csrfToken} categories={categories} media={media} onSaved={() => void load()} />{selected && <><AdminPostSections postId={selected.id} csrfToken={csrfToken} /><button className="button danger-button" type="button" onClick={() => void deletePost(selected.id)}>Move post to trash</button></>}</div></div><p><a href="/blog">Return to blog</a></p></section>;
}

type AdminPiece = {
  id: number;
  title: string;
  description: string;
  engine: string | null;
  status: string;
  thumbnailUrl: string | null;
  commentsEnabled?: boolean;
  sortOrder?: number;
  mediaIds?: number[];
  categories?: Array<{ id: number; name: string; slug: string }>;
  currentVersionNumber?: number;
  htmlCode?: string;
  cssCode?: string;
  generatedCode?: string;
};
type AdminPieceVersion = {
  id: number;
  artPieceId: number;
  versionNumber: number;
  engine: string | null;
  generationMode: string | null;
  validationStatus: string | null;
  isDraftAttempt: boolean;
  notes: string | null;
  createdAt: string | null;
  htmlCode?: string;
  cssCode?: string;
  generatedCode?: string;
};
type AdminStarterTemplate = {
  id: number;
  templateKey: string;
  engine: string;
  generationMode: string;
  label: string;
  description: string | null;
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  isDefault: boolean;
  isActive: boolean;
};
type AdminPieceDraft = {
  title: string;
  prompt: string;
  engine: string;
  status: 'draft' | 'active' | 'archived';
  description: string;
  thumbnailUrl: string;
  commentsEnabled: boolean;
  sortOrder: number;
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
  categoryIds: number[];
  mediaIds: number[];
  currentVersionNumber: number;
  soundEnabled: boolean;
  soundFeel: string;
  refineScope: 'visual' | 'audio' | 'combined';
  profileId: number | null;
  personaId: number | null;
};

function pieceDraft(piece?: AdminPiece | null): AdminPieceDraft {
  return {
    title: piece?.title || '',
    prompt: '',
    engine: piece?.engine || 'p5',
    status: piece?.status === 'active' ? 'active' : piece?.status === 'archived' ? 'archived' : 'draft',
    description: piece?.description || '',
    thumbnailUrl: piece?.thumbnailUrl || '',
    commentsEnabled: piece?.commentsEnabled === true,
    sortOrder: piece?.sortOrder || 0,
    htmlCode: piece?.htmlCode || '',
    cssCode: piece?.cssCode || '',
    generatedCode: piece?.generatedCode || '',
    categoryIds: piece?.categories?.map((category) => category.id) || [],
    mediaIds: piece?.mediaIds || [],
    currentVersionNumber: piece?.currentVersionNumber || 1,
    soundEnabled: false,
    soundFeel: '',
    refineScope: 'combined',
    profileId: null,
    personaId: null,
  };
}

function AdminPieceForm({
  piece,
  csrfToken,
  categories,
  media,
  loadedVersionId,
  onSaved,
}: {
  piece: AdminPiece | null;
  csrfToken: string;
  categories: BlogCategory[];
  media: Array<{ id: number; filename: string | null; mimeType: string; altText: string | null; status: string }>;
  loadedVersionId?: number | null;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<AdminPieceDraft>(() => pieceDraft(piece));
  const [message, setMessage] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [templates, setTemplates] = useState<AdminStarterTemplate[]>([]);
  const [profiles, setProfiles] = useState<AdminAiProfile[]>([]);
  const [personas, setPersonas] = useState<AdminAiPersona[]>([]);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState('');
  const [agentInstruction, setAgentInstruction] = useState('');
  const [agentTarget, setAgentTarget] = useState('auto');
  const [agentClarification, setAgentClarification] = useState<string | null>(null);
  const [isAgentOrchestrating, setIsAgentOrchestrating] = useState(false);
  const [proposal, setProposal] = useState<{
    plan: string;
    targets?: string[];
    htmlCode: string;
    cssCode: string;
    generatedCode: string;
    sonicParams: unknown;
    draftVersionId: number | null;
    baseVersionNumber: number;
    structuredSpec?: unknown;
    prompt: string;
  } | null>(null);
  const [activeDiffTab, setActiveDiffTab] = useState<'js' | 'css' | 'html'>('js');
  const runtimeFrameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    fetch('/api/admin/pieces/templates', { headers: { accept: 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin' })
      .then(async (res) => (res.ok ? (res.json() as Promise<{ templates: AdminStarterTemplate[] }>) : Promise.reject()))
      .then((data) => setTemplates(data.templates || []))
      .catch(() => {});
    void Promise.all([
      getJson<{ profiles: AdminAiProfile[] }>('/api/admin/ai-profiles?limit=100'),
      getJson<{ personas: AdminAiPersona[] }>('/api/admin/ai-personas?limit=100'),
    ]).then(([profileBody, personaBody]) => {
      setProfiles(profileBody.profiles || []);
      setPersonas(personaBody.personas || []);
    }).catch(() => {
      setProfiles([]);
      setPersonas([]);
    });
  }, [csrfToken]);

  // Reset transient review state only when the edited piece identity
  // changes. A CSRF token rotation (which happens whenever a draft save
  // refetches the token) must not wipe an in-flight AI proposal review.
  useEffect(() => {
    setMessage('');
    setProposal(null);
    setActiveDiffTab('js');
    setSelectedTemplateKey('');
    if (!piece) setDraft(pieceDraft(null));
  }, [piece?.id]);

  useEffect(() => {
    if (!piece) return;
    fetch(`/api/admin/pieces/${piece.id}`, { headers: { accept: 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin' })
      .then(async (res) => (res.ok ? (res.json() as Promise<{ ok: boolean; piece: Record<string, any> }>) : Promise.reject()))
      .then((data) => {
        const p = data.piece;
        const curVer = p.currentVersion;
        setDraft({
          title: p.title || '',
          prompt: curVer?.prompt || '',
          engine: curVer?.engine || p.engine || 'p5',
          status: p.status === 'active' ? 'active' : p.status === 'archived' ? 'archived' : 'draft',
          description: p.description || '',
          thumbnailUrl: p.thumbnailUrl || '',
          commentsEnabled: p.commentsEnabled === true,
          sortOrder: p.sortOrder || 0,
          htmlCode: curVer?.htmlCode || '',
          cssCode: curVer?.cssCode || '',
          generatedCode: curVer?.generatedCode || '',
          categoryIds: p.categories?.map((c: { id: number }) => c.id) || [],
          mediaIds: p.mediaIds || curVer?.mediaRefs?.map((m: { mediaFileId: number }) => m.mediaFileId) || [],
          currentVersionNumber: curVer?.versionNumber || 1,
          soundEnabled: Boolean(curVer?.sonicParams),
          soundFeel: typeof curVer?.sonicParams === 'object' && curVer?.sonicParams?.feel ? String(curVer.sonicParams.feel) : '',
          refineScope: 'combined',
          profileId: curVer?.aiProfileId || null,
          personaId: curVer?.aiPersonaId || null,
        });
      })
      .catch(() => {
        setDraft(pieceDraft(piece));
      });
  }, [piece?.id, csrfToken]);

  useEffect(() => {
    if (!piece || !loadedVersionId) return;
    fetch(`/api/admin/pieces/${piece.id}/versions/${loadedVersionId}`, { headers: { accept: 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin' })
      .then(async (res) => (res.ok ? (res.json() as Promise<{ ok: boolean; version: Record<string, any> }>) : Promise.reject()))
      .then((data) => {
        const v = data.version;
        setDraft((cur) => ({
          ...cur,
          engine: v.engine || cur.engine,
          htmlCode: v.htmlCode || '',
          cssCode: v.cssCode || '',
          generatedCode: v.generatedCode || '',
          soundEnabled: Boolean(v.sonicParams),
          soundFeel: typeof v.sonicParams === 'object' && v.sonicParams?.feel ? String(v.sonicParams.feel) : cur.soundFeel,
        }));
        setMessage(`Loaded version ${v.versionNumber} ${v.isDraftAttempt ? '(draft attempt)' : ''} into editor.`);
      })
      .catch(() => {
        setMessage('Could not load version details.');
      });
  }, [piece?.id, loadedVersionId, csrfToken]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('Saving…');
    const response = await fetch(piece ? `/api/admin/pieces/${piece.id}/edit` : '/api/admin/pieces/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: JSON.stringify({
        ...draft,
        prompt: draft.prompt || null,
        description: draft.description || null,
        thumbnailUrl: draft.thumbnailUrl || null,
        htmlCode: draft.htmlCode || undefined,
        cssCode: draft.cssCode || undefined,
        generatedCode: draft.generatedCode || undefined,
        mediaRefs: draft.mediaIds.map((mediaFileId, sortOrder) => ({ mediaFileId, intentText: null, sortOrder })),
      }),
    });
    const body = (await response.json()) as { error?: string; piece?: { id?: number } };
    if (!response.ok) {
      setMessage(`Could not save piece (${body.error || response.status}).`);
      return;
    }
    const pieceId = piece?.id || body.piece?.id;
    if (pieceId) {
      const categoryResponse = await fetch(`/api/admin/pieces/${pieceId}/categories`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'same-origin',
        body: JSON.stringify({ categoryIds: draft.categoryIds }),
      });
      if (!categoryResponse.ok) {
        setMessage('Artwork saved, but categories could not be assigned.');
        return;
      }
    }
    setMessage('Saved.');
    onSaved();
  }

  async function persistThumbnail(imageData: string) {
    if (!piece) return;
    const response = await fetch(`/api/admin/pieces/${piece.id}/capture-thumbnail`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: JSON.stringify({ imageData }),
    });
    const body = (await response.json()) as { error?: string };
    setMessage(response.ok ? 'Thumbnail captured.' : `Thumbnail capture failed (${body.error || response.status}).`);
    if (response.ok) {
      setThumbnailFile(null);
      onSaved();
    }
  }

  async function captureRuntimeThumbnail() {
    if (!piece) {
      setMessage('Save the artwork before capturing a runtime thumbnail.');
      return;
    }
    const canvas = runtimeFrameRef.current?.contentDocument?.querySelector('canvas');
    if (!canvas) {
      setMessage('Runtime capture unavailable: this artwork does not expose a canvas.');
      return;
    }
    try {
      const imageData = canvas.toDataURL('image/png');
      if (!imageData.startsWith('data:image/png;base64,')) throw new Error('unsupported_canvas');
      setMessage('Capturing runtime thumbnail…');
      await persistThumbnail(imageData);
    } catch {
      setMessage('Runtime capture unavailable: the browser could not export this canvas.');
    }
  }

  async function captureThumbnail() {
    if (!piece || !thumbnailFile) {
      setMessage('Save the artwork before capturing a thumbnail, then choose a PNG file.');
      return;
    }
    if (thumbnailFile.type !== 'image/png' || thumbnailFile.size > 8_000_000) {
      setMessage('Thumbnail capture requires a PNG no larger than 8 MB.');
      return;
    }
    setMessage('Uploading thumbnail…');
    const reader = new FileReader();
    reader.onload = async () => {
      const imageData = typeof reader.result === 'string' ? reader.result : '';
      await persistThumbnail(imageData);
    };
    reader.onerror = () => setMessage('The thumbnail file could not be read.');
    reader.readAsDataURL(thumbnailFile);
  }

  function applyTemplate(key: string) {
    setSelectedTemplateKey(key);
    const template = templates.find((t) => t.templateKey === key);
    if (template) {
      setDraft((cur) => ({
        ...cur,
        engine: template.engine,
        htmlCode: template.htmlCode,
        cssCode: template.cssCode,
        generatedCode: template.jsCode,
      }));
      setMessage(`Applied starter template: ${template.label}`);
    }
  }

  async function generateOrRefine() {
    if (!draft.prompt.trim()) {
      setMessage('Enter a prompt before generating or refining with AI.');
      return;
    }
    setMessage('Generating proposal with AI…');
    try {
      const response = await fetch('/api/admin/pieces/refine-ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'same-origin',
        body: JSON.stringify({
          prompt: draft.prompt,
          engine: draft.engine,
          scope: draft.refineScope,
          htmlCode: draft.htmlCode,
          cssCode: draft.cssCode,
          generatedCode: draft.generatedCode,
          pieceId: piece?.id || null,
          soundEnabled: draft.soundEnabled,
          soundFeel: draft.soundFeel,
          profileId: draft.profileId,
          personaId: draft.personaId,
        }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        plan?: string;
        htmlCode?: string;
        cssCode?: string;
        generatedCode?: string;
        sonicParams?: unknown;
        draftVersionId?: number | null;
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setMessage(`AI proposal generation failed (${body.message || body.error || response.status}).`);
        return;
      }
      setProposal({
        plan: body.plan || 'Proposal generated.',
        htmlCode: body.htmlCode ?? draft.htmlCode,
        cssCode: body.cssCode ?? draft.cssCode,
        generatedCode: body.generatedCode ?? draft.generatedCode,
        sonicParams: body.sonicParams,
        draftVersionId: body.draftVersionId || null,
        baseVersionNumber: draft.currentVersionNumber,
        prompt: draft.prompt,
      });
      setMessage('AI proposal received. Review plan, editable code, diff, and preview below before accepting or rejecting.');
      if (body.draftVersionId) onSaved();
    } catch {
      setMessage('Could not connect to AI refinement service.');
    }
  }

  async function runAgentOrchestration() {
    if (!agentInstruction.trim()) {
      setMessage('Please enter an instruction for the Agentic Assistant.');
      return;
    }
    setIsAgentOrchestrating(true);
    setMessage('Orchestrating agentic plan & targeted changes…');
    setAgentClarification(null);

    const targets = agentTarget !== 'auto' ? [agentTarget] : undefined;
    const url = piece?.id ? `/api/admin/pieces/${piece.id}/agent/plan-and-prepare` : '/api/admin/pieces/agent/plan-and-prepare';

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'same-origin',
        body: JSON.stringify({
          instruction: agentInstruction,
          requestedTargets: targets,
          pieceId: piece?.id || null,
          title: draft.title,
          engine: draft.engine,
          templateKey: selectedTemplateKey || undefined,
        }),
      });

      const body = (await response.json()) as any;
      setIsAgentOrchestrating(false);

      if (response.status === 403) {
        setMessage(`Security Policy: ${body.message || 'Operation disallowed.'}`);
        return;
      }
      if (body.status === 'needs_clarification') {
        setAgentClarification(body.message);
        setMessage('The agent requires clarification on your instruction before proceeding.');
        return;
      }
      if (!response.ok || body.status !== 'proposal_ready') {
        setMessage(`Agentic orchestration failed (${body.message || body.error || response.status}).`);
        return;
      }

      setProposal({
        plan: body.plan,
        targets: body.targets,
        htmlCode: body.proposedCode.htmlCode,
        cssCode: body.proposedCode.cssCode,
        generatedCode: body.proposedCode.generatedCode,
        sonicParams: body.proposedSettings?.sonicParams,
        draftVersionId: body.proposalId || null,
        baseVersionNumber: body.baseVersionNumber ?? draft.currentVersionNumber,
        structuredSpec: {
          orchestration: 'agentic_v1',
          plan: body.plan,
          targets: body.targets,
          baseVersionNumber: body.baseVersionNumber,
          sequenceToken: body.sequenceToken,
        },
        prompt: agentInstruction,
      });
      setMessage('Agentic proposal ready! Review the plan, target diff, and isolated preview below.');
      if (body.proposalId) onSaved();
    } catch {
      setIsAgentOrchestrating(false);
      setMessage('Network error communicating with agentic orchestrator.');
    }
  }

  async function acceptProposal() {
    if (!proposal) return;
    setMessage('Accepting proposal…');
    if (piece?.id) {
      try {
        const endpoint = proposal.structuredSpec ? `/api/admin/pieces/${piece.id}/agent/approve` : `/api/admin/pieces/${piece.id}/refine-save`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'same-origin',
          body: JSON.stringify({
            proposalId: proposal.draftVersionId,
            draftVersionId: proposal.draftVersionId,
            expectedVersionNumber: proposal.baseVersionNumber,
            prompt: proposal.prompt || draft.prompt || agentInstruction || 'Agentic edit',
            code: {
              htmlCode: proposal.htmlCode,
              cssCode: proposal.cssCode,
              generatedCode: proposal.generatedCode,
            },
            htmlCode: proposal.htmlCode,
            cssCode: proposal.cssCode,
            generatedCode: proposal.generatedCode,
            sonicParams: proposal.sonicParams,
            structuredSpec: proposal.structuredSpec,
          }),
        });
        if (response.status === 409) {
          setMessage('Stale base version conflict: the artwork has been modified since this proposal was created. Please reload and re-apply.');
          return;
        }
        if (!response.ok) {
          const body = (await response.json()) as { error?: string };
          setMessage(`Could not accept proposal (${body.error || response.status}).`);
          return;
        }
        const body = (await response.json()) as { versionNumber?: number };
        setDraft((cur) => ({
          ...cur,
          htmlCode: proposal.htmlCode,
          cssCode: proposal.cssCode,
          generatedCode: proposal.generatedCode,
          currentVersionNumber: body.versionNumber || cur.currentVersionNumber + 1,
        }));
        setProposal(null);
        setMessage('Proposal accepted and promoted to current version atomically.');
        onSaved();
      } catch {
        setMessage('Error accepting proposal.');
      }
    } else {
      // No piece exists yet: approval must atomically create the artwork
      // rather than merely staging code for a separate, unprotected save.
      try {
        const response = await fetch('/api/admin/pieces/create', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'same-origin',
          body: JSON.stringify({
            title: draft.title,
            prompt: proposal.prompt || draft.prompt || agentInstruction || null,
            engine: draft.engine,
            status: draft.status,
            description: draft.description || null,
            thumbnailUrl: draft.thumbnailUrl || null,
            sortOrder: draft.sortOrder,
            commentsEnabled: draft.commentsEnabled,
            htmlCode: proposal.htmlCode,
            cssCode: proposal.cssCode,
            generatedCode: proposal.generatedCode,
            mediaRefs: draft.mediaIds.map((mediaFileId, sortOrder) => ({ mediaFileId, intentText: null, sortOrder })),
          }),
        });
        if (!response.ok) {
          const body = (await response.json()) as { error?: string };
          setMessage(`Could not create artwork from the approved proposal (${body.error || response.status}).`);
          return;
        }
        setProposal(null);
        setMessage('Proposal approved and artwork created atomically. Select it from the Artwork list to continue editing.');
        onSaved();
      } catch {
        setMessage('Error creating artwork from the approved proposal.');
      }
    }
  }

  async function rejectProposal() {
    if (piece?.id && proposal?.draftVersionId) {
      try {
        await fetch(`/api/admin/pieces/${piece.id}/agent/reject`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
          credentials: 'same-origin',
          body: JSON.stringify({ proposalId: proposal.draftVersionId }),
        });
      } catch {
        // ignore
      }
    }
    setProposal(null);
    setMessage('Proposal rejected. Active version was not changed. (Recorded draft attempt remains in history.)');
    onSaved();
  }

  const confirmedMedia = media.filter((file) => file.status === 'ready');
  const previewRender =
    draft.htmlCode || draft.cssCode || draft.generatedCode
      ? {
          id: piece?.id || 0,
          title: draft.title,
          versionNumber: draft.currentVersionNumber,
          engine: draft.engine,
          htmlCode: draft.htmlCode,
          cssCode: draft.cssCode,
          generatedCode: draft.generatedCode,
          media: confirmedMedia.map((file) => ({
            id: file.id,
            filename: file.filename || `media-${file.id}`,
            mimeType: file.mimeType,
            url: `/media/${file.id}`,
          })),
        }
      : null;

  return (
    <form className="admin-form page-card" onSubmit={(event) => void save(event)}>
      <h3>{piece ? `Edit: ${piece.title}` : 'Create artwork'}</h3>
      {!piece && templates.length > 0 && (
        <label>
          Starter template
          <select value={selectedTemplateKey} onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">-- Choose starter template --</option>
            {templates.map((t) => (
              <option key={t.id} value={t.templateKey}>
                {t.label} ({t.engine} · {t.generationMode})
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Title
        <input required maxLength={255} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      </label>

      <fieldset className="agentic-panel">
        <legend>Agentic Plan &rarr; Preview &rarr; Approve (Creation & Layer Editing)</legend>
        <div className="agentic-budget">
          <span><strong>Budget:</strong> 3 Steps (Plan &rarr; Prepare &rarr; Validate)</span>
          <span><strong>Timeout:</strong> 30s</span>
          <span><strong>Payload Limit:</strong> 500 KB per field</span>
        </div>
        <label>
          Agent instruction
          <textarea
            maxLength={20000}
            placeholder="e.g. 'change the particle speed and color to cyan' or 'create a generative soundscape with harmonic motion'"
            value={agentInstruction}
            onChange={(e) => setAgentInstruction(e.target.value)}
          />
        </label>
        <label>
          Target layer / region
          <select value={agentTarget} onChange={(e) => setAgentTarget(e.target.value)}>
            <option value="auto">Auto-detect from instruction</option>
            <option value="visual-object">Visual Objects / Geometry</option>
            <option value="background">Background & Backdrop</option>
            <option value="audio">Audio Synth & Sonic Params</option>
            <option value="overlay">Camera Overlay / Viewfinder</option>
            <option value="settings">Settings & Metadata</option>
            <option value="js">JavaScript Logic</option>
            <option value="css">CSS Styling</option>
            <option value="html">HTML Structure</option>
          </select>
        </label>
        {agentClarification && (
          <div className="clarification-banner" role="alert">
            <strong>Clarification Needed:</strong> {agentClarification}
          </div>
        )}
        <button
          className="button"
          type="button"
          disabled={isAgentOrchestrating}
          onClick={() => void runAgentOrchestration()}
        >
          {isAgentOrchestrating ? 'Orchestrating…' : 'Plan & Prepare Changes'}
        </button>
      </fieldset>

      <fieldset>
        <legend>AI Generation & Scoped Refinement</legend>
        <label>
          Refinement prompt
          <textarea maxLength={20000} value={draft.prompt} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} />
        </label>
        <label>
          AI profile
          <select value={draft.profileId ? String(draft.profileId) : ''} onChange={(event) => setDraft({ ...draft, profileId: event.target.value ? Number(event.target.value) : null })}>
            <option value="">Use configured default</option>
            {profiles.filter((profile) => profile.enabled).map((profile) => <option key={profile.id} value={profile.id}>{profile.profileName} ({profile.vendor}{profile.model ? ` · ${profile.model}` : ''})</option>)}
          </select>
        </label>
        <label>
          AI persona
          <select value={draft.personaId ? String(draft.personaId) : ''} onChange={(event) => setDraft({ ...draft, personaId: event.target.value ? Number(event.target.value) : null })}>
            <option value="">None</option>
            {personas.map((persona) => <option key={persona.id} value={persona.id}>{persona.name}</option>)}
          </select>
        </label>
        <label>
          Refinement scope
          <select
            value={draft.refineScope}
            onChange={(event) => setDraft({ ...draft, refineScope: event.target.value as AdminPieceDraft['refineScope'] })}
          >
            <option value="combined">Visual & Audio (Combined)</option>
            <option value="visual">Visual only</option>
            <option value="audio">Audio only</option>
          </select>
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={draft.soundEnabled}
            onChange={(event) => setDraft({ ...draft, soundEnabled: event.target.checked })}
          />
          Enable sonic synthesis / audio
        </label>
        {draft.soundEnabled && (
          <label>
            Sound feel
            <input
              maxLength={100}
              placeholder="e.g. ambient, hypnotic, rhythmic, generative"
              value={draft.soundFeel}
              onChange={(event) => setDraft({ ...draft, soundFeel: event.target.value })}
            />
          </label>
        )}
        <button className="button secondary-button" type="button" onClick={() => void generateOrRefine()}>
          Generate proposal with AI
        </button>
      </fieldset>

      {proposal && (
        <div className="proposal-review-box" role="region" aria-label="AI Proposal Review">
          <h4>
            AI Proposal Review {proposal.draftVersionId && <span className="badge">Draft #{proposal.draftVersionId}</span>}
          </h4>
          <div className="proposal-plan">
            <strong>Stated Plan</strong>
            <pre>{proposal.plan}</pre>
            {proposal.targets && proposal.targets.length > 0 && (
              <div style={{ marginTop: '0.5rem' }}>
                <strong>Targeted Layers:</strong>{' '}
                {proposal.targets.map((t) => (
                  <span key={t} className="badge" style={{ marginRight: '0.35rem' }}>
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <fieldset>
            <legend>Editable Proposed Source</legend>
            <label>
              JavaScript
              <textarea
                maxLength={500000}
                value={proposal.generatedCode}
                onChange={(e) => setProposal({ ...proposal, generatedCode: e.target.value })}
              />
            </label>
            <label>
              CSS
              <textarea
                maxLength={500000}
                value={proposal.cssCode}
                onChange={(e) => setProposal({ ...proposal, cssCode: e.target.value })}
              />
            </label>
            <label>
              HTML
              <textarea
                maxLength={500000}
                value={proposal.htmlCode}
                onChange={(e) => setProposal({ ...proposal, htmlCode: e.target.value })}
              />
            </label>
          </fieldset>
          <div>
            <strong>Source Diff View</strong>
            <div style={{ display: 'flex', gap: '0.5rem', margin: '0.5rem 0' }}>
              <button
                type="button"
                className={`button ${activeDiffTab === 'js' ? '' : 'secondary-button'}`}
                onClick={() => setActiveDiffTab('js')}
              >
                JavaScript Diff
              </button>
              <button
                type="button"
                className={`button ${activeDiffTab === 'css' ? '' : 'secondary-button'}`}
                onClick={() => setActiveDiffTab('css')}
              >
                CSS Diff
              </button>
              <button
                type="button"
                className={`button ${activeDiffTab === 'html' ? '' : 'secondary-button'}`}
                onClick={() => setActiveDiffTab('html')}
              >
                HTML Diff
              </button>
            </div>
            <div className="diff-viewer">
              {activeDiffTab === 'js' &&
                computeDiffLines(draft.generatedCode, proposal.generatedCode).map((line, idx) => (
                  <span key={idx} className={line.type === 'add' ? 'diff-line-add' : line.type === 'del' ? 'diff-line-del' : 'diff-line-same'}>
                    {line.text}
                  </span>
                ))}
              {activeDiffTab === 'css' &&
                computeDiffLines(draft.cssCode, proposal.cssCode).map((line, idx) => (
                  <span key={idx} className={line.type === 'add' ? 'diff-line-add' : line.type === 'del' ? 'diff-line-del' : 'diff-line-same'}>
                    {line.text}
                  </span>
                ))}
              {activeDiffTab === 'html' &&
                computeDiffLines(draft.htmlCode, proposal.htmlCode).map((line, idx) => (
                  <span key={idx} className={line.type === 'add' ? 'diff-line-add' : line.type === 'del' ? 'diff-line-del' : 'diff-line-same'}>
                    {line.text}
                  </span>
                ))}
            </div>
          </div>
          <div>
            <strong>Sandboxed Preview</strong>
            <div className="proposal-preview-grid">
              <figure className="proposal-preview">
                <figcaption>Before (current version)</figcaption>
                <iframe
                  title="Current version preview"
                  sandbox="allow-scripts"
                  className="runtime-piece-frame"
                  srcDoc={pieceRenderDocument({
                    id: piece?.id || 0,
                    title: draft.title || 'Current version preview',
                    versionNumber: draft.currentVersionNumber,
                    engine: draft.engine,
                    htmlCode: draft.htmlCode,
                    cssCode: draft.cssCode,
                    generatedCode: draft.generatedCode,
                    media: confirmedMedia.map((f) => ({
                      id: f.id,
                      filename: f.filename || `media-${f.id}`,
                      mimeType: f.mimeType,
                      url: `/media/${f.id}`,
                    })),
                  })}
                />
              </figure>
              <figure className="proposal-preview">
                <figcaption>After (proposed version)</figcaption>
                <iframe
                  title="Proposal preview"
                  sandbox="allow-scripts"
                  className="runtime-piece-frame"
                  srcDoc={pieceRenderDocument({
                    id: piece?.id || 0,
                    title: draft.title || 'Proposal Preview',
                    versionNumber: draft.currentVersionNumber + 1,
                    engine: draft.engine,
                    htmlCode: proposal.htmlCode,
                    cssCode: proposal.cssCode,
                    generatedCode: proposal.generatedCode,
                    media: confirmedMedia.map((f) => ({
                      id: f.id,
                      filename: f.filename || `media-${f.id}`,
                      mimeType: f.mimeType,
                      url: `/media/${f.id}`,
                    })),
                  })}
                />
              </figure>
            </div>
          </div>
          <div className="proposal-actions">
            <button className="button" type="button" onClick={() => void acceptProposal()}>
              Approve proposal
            </button>
            <button
              className="button secondary-button"
              type="button"
              onClick={() => {
                setMessage('Edit your instruction above and click Plan & Prepare to revise.');
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
            >
              Revise request
            </button>
            <button className="button secondary-button" type="button" onClick={() => void rejectProposal()}>
              Reject / Cancel
            </button>
          </div>
        </div>
      )}

      <label>
        Engine
        <input required maxLength={16} pattern="[A-Za-z0-9_-]+" value={draft.engine} onChange={(event) => setDraft({ ...draft, engine: event.target.value })} />
      </label>
      <label>
        Status
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminPieceDraft['status'] })}>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <label>
        Description
        <textarea maxLength={100000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
      </label>
      <label>
        Thumbnail URL
        <input type="url" maxLength={2048} value={draft.thumbnailUrl} onChange={(event) => setDraft({ ...draft, thumbnailUrl: event.target.value })} />
      </label>
      {piece && (
        <fieldset>
          <legend>Thumbnail capture</legend>
          {previewRender && (
            <>
              <iframe ref={runtimeFrameRef} title="Artwork runtime preview" sandbox="allow-scripts" className="runtime-piece-frame" srcDoc={pieceRenderDocument(previewRender)} />
              <button className="button secondary-button" type="button" onClick={() => void captureRuntimeThumbnail()}>
                Capture runtime canvas
              </button>
            </>
          )}
          <label>
            PNG file
            <input type="file" accept="image/png" onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} />
          </label>
          <button className="button secondary-button" type="button" onClick={() => void captureThumbnail()}>
            Upload thumbnail
          </button>
        </fieldset>
      )}
      <label>
        <input type="checkbox" checked={draft.commentsEnabled} onChange={(event) => setDraft({ ...draft, commentsEnabled: event.target.checked })} /> Enable comments
      </label>
      <fieldset>
        <legend>Portfolio categories</legend>
        {categories.length === 0 ? (
          <p className="empty-state">No portfolio categories available.</p>
        ) : (
          categories.map((category) => (
            <label className="checkbox-label" key={category.id}>
              <input
                type="checkbox"
                checked={draft.categoryIds.includes(category.id)}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    categoryIds: event.target.checked
                      ? [...draft.categoryIds, category.id]
                      : draft.categoryIds.filter((id) => id !== category.id),
                  })
                }
              />{' '}
              {category.name}
            </label>
          ))
        )}
      </fieldset>
      <fieldset>
        <legend>Version media references</legend>
        {confirmedMedia
          .filter((file) => file.mimeType.startsWith('image/') || file.mimeType === 'model/gltf-binary' || file.mimeType === 'model/gltf+json')
          .map((file) => (
            <label className="checkbox-label" key={file.id}>
              <input
                type="checkbox"
                checked={draft.mediaIds.includes(file.id)}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    mediaIds: event.target.checked ? [...draft.mediaIds, file.id] : draft.mediaIds.filter((id) => id !== file.id),
                  })
                }
              />{' '}
              {file.filename || `Media #${file.id}`}
            </label>
          ))}
      </fieldset>
      <label>
        Order
        <input type="number" value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} />
      </label>
      <details open={!piece}>
        <summary>Source version (HTML, CSS, JavaScript)</summary>
        <label>
          HTML
          <textarea maxLength={500000} value={draft.htmlCode} onChange={(event) => setDraft({ ...draft, htmlCode: event.target.value })} />
        </label>
        <label>
          CSS
          <textarea maxLength={500000} value={draft.cssCode} onChange={(event) => setDraft({ ...draft, cssCode: event.target.value })} />
        </label>
        <label>
          JavaScript
          <textarea maxLength={500000} value={draft.generatedCode} onChange={(event) => setDraft({ ...draft, generatedCode: event.target.value })} />
        </label>
      </details>
      <button className="button" type="submit">
        {piece ? 'Save artwork' : 'Create artwork'}
      </button>
      {message && (
        <p
          className={
            message === 'Saved.' ||
            message === 'Thumbnail captured.' ||
            message.startsWith('Loaded version') ||
            message.startsWith('Proposal accepted') ||
            message.startsWith('Applied starter')
              ? 'status'
              : 'error'
          }
          role={
            message === 'Saved.' ||
            message === 'Thumbnail captured.' ||
            message.startsWith('Loaded version') ||
            message.startsWith('Proposal accepted') ||
            message.startsWith('Applied starter')
              ? 'status'
              : 'alert'
          }
        >
          {message}
        </p>
      )}
    </form>
  );
}

function AdminPiecesView() {
  const [pieces, setPieces] = useState<AdminPiece[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [media, setMedia] = useState<Array<{ id: number; filename: string | null; mimeType: string; altText: string | null; status: string }>>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [versions, setVersions] = useState<AdminPieceVersion[]>([]);
  const [loadedVersionId, setLoadedVersionId] = useState<number | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [message, setMessage] = useState('Loading artwork editor…');

  const load = useCallback(async () => {
    try {
      const [body, categoryBody, mediaBody, csrf] = await Promise.all([
        getJson<{ pieces: AdminPiece[] }>('/api/admin/pieces?limit=100'),
        getJson<{ categories: BlogCategory[] }>('/api/admin/categories?scope=portfolio'),
        getJson<{ media: Array<{ id: number; filename: string | null; mimeType: string; altText: string | null; status: string }> }>('/api/admin/media?limit=100'),
        getAdminCsrf(),
      ]);
      setPieces(body.pieces);
      setCategories(categoryBody.categories);
      setMedia(mediaBody.media);
      setCsrfToken(csrf);
      setMessage('');
      const routeId = Number(window.location.pathname.match(/^\/admin\/pieces\/(\d+)\/edit$/)?.[1] || 0);
      const isCreateRoute = window.location.pathname === '/admin/pieces/create' || window.location.pathname === '/admin/pieces/generate' || window.location.pathname === '/admin/pieces/generate/preview';
      setSelectedId(isCreateRoute ? null : routeId && body.pieces.some((piece) => piece.id === routeId) ? routeId : (current) => (current && body.pieces.some((piece) => piece.id === current) ? current : body.pieces[0]?.id || null));
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to edit artwork.' : 'The artwork editor could not be loaded.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadVersions = useCallback(async () => {
    if (!selectedId || !csrfToken) {
      setVersions([]);
      return;
    }
    try {
      const response = await fetch(`/api/admin/pieces/${selectedId}/versions`, {
        headers: { accept: 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'same-origin',
      });
      if (!response.ok) throw new Error('version_history_unavailable');
      const body = (await response.json()) as { versions: AdminPieceVersion[] };
      setVersions(body.versions);
    } catch {
      setVersions([]);
    }
  }, [selectedId, csrfToken]);

  useEffect(() => {
    setLoadedVersionId(null);
    void loadVersions();
  }, [loadVersions]);

  async function remove(id: number) {
    if (!csrfToken || !window.confirm('Move this artwork to trash?')) return;
    const response = await fetch(`/api/admin/pieces/${id}/delete`, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: '{}',
    });
    if (!response.ok) {
      setMessage('The artwork could not be moved to trash.');
      return;
    }
    await load();
  }

  async function restoreVersion(pieceId: number, versionId: number) {
    if (!csrfToken || !window.confirm('Restore this version as the current version?')) return;
    const response = await fetch(`/api/admin/pieces/${pieceId}/versions/${versionId}/set-current`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      credentials: 'same-origin',
      body: '{}',
    });
    if (response.status === 409) {
      const body = (await response.json()) as { error?: string };
      setMessage(body.error === 'draft_attempt' ? 'A draft attempt cannot be restored directly; load it into the editor and save instead.' : 'This version is already current.');
      return;
    }
    if (!response.ok) {
      setMessage('This version could not be restored.');
      return;
    }
    setMessage('Version restored as current.');
    setLoadedVersionId(null);
    await Promise.all([load(), loadVersions()]);
  }

  if (message) {
    return (
      <section className="content-panel" aria-labelledby="admin-pieces-heading">
        <h2 id="admin-pieces-heading">Artwork editor</h2>
        <p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>
          {message}
        </p>
      </section>
    );
  }
  if (!csrfToken) return null;
  const selected = pieces.find((piece) => piece.id === selectedId) || null;

  return (
    <section className="content-panel admin-pages" aria-labelledby="admin-pieces-heading">
      <div className="section-heading">
        <p className="eyebrow">Administration</p>
        <h2 id="admin-pieces-heading">Artwork editor</h2>
      </div>
      <div className="admin-layout">
        <aside>
          <h3>Artwork</h3>
          <ul className="item-list">
            {pieces.map((piece) => (
              <li key={piece.id}>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setSelectedId(piece.id)}
                  aria-current={selected?.id === piece.id ? 'page' : undefined}
                >
                  {piece.title} <small>({piece.status})</small>
                </button>
              </li>
            ))}
          </ul>
          <button className="button" type="button" onClick={() => setSelectedId(null)}>
            New artwork
          </button>
        </aside>
        <div>
          <AdminPieceForm
            piece={selected}
            categories={categories}
            media={media}
            csrfToken={csrfToken}
            loadedVersionId={loadedVersionId}
            onSaved={() => void load()}
          />
          {selected && (
            <>
              <section className="page-card" aria-labelledby="piece-version-history">
                <h3 id="piece-version-history">Version history</h3>
                {versions.length === 0 ? (
                  <p className="empty-state">No versions found.</p>
                ) : (
                  <ul className="item-list">
                    {versions.map((version) => (
                      <li key={version.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                        <div>
                          <strong>Version {version.versionNumber}</strong> · {version.engine || 'unknown engine'} · {version.validationStatus || 'unvalidated'}{' '}
                          {version.isDraftAttempt && <span className="badge">draft attempt</span>}
                          {version.notes && <p>{version.notes}</p>}
                        </div>
                        <span style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="text-button"
                            type="button"
                            onClick={() => setLoadedVersionId(version.id)}
                          >
                            Load into editor
                          </button>
                          {!version.isDraftAttempt && (
                            <button
                              className="text-button"
                              type="button"
                              onClick={() => void restoreVersion(selected.id, version.id)}
                            >
                              Restore this version
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <button className="button danger-button" type="button" onClick={() => void remove(selected.id)}>
                Move artwork to trash
              </button>
            </>
          )}
        </div>
      </div>
      <p>
        <a href="/portfolio">Return to portfolio</a>
      </p>
    </section>
  );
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
type AdminFormField = { id: number; formId: number; fieldKey: string; label: string; fieldType: 'text' | 'email' | 'textarea' | 'select' | 'checkbox'; helpText: string | null; placeholder: string | null; options: Array<{ value: string; label: string }>; isRequired: boolean; sortOrder: number };

// Stored select options are normalized `{ value, label }` pairs. The editor
// round-trips them one per line as `value | label`; a bare line means the
// value and label are the same.
const formOptionToLine = (option: { value: string; label: string }): string => option.value === option.label ? option.value : `${option.value} | ${option.label}`;
const parseFormOptionLine = (line: string): { value: string; label: string } | null => {
  const separator = line.indexOf('|');
  if (separator === -1) return { value: line, label: line };
  const value = line.slice(0, separator).trim();
  const label = line.slice(separator + 1).trim();
  return value && label ? { value, label } : null;
};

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
  return <section className="page-card"><h3>Fields</h3><ul className="item-list">{fields.map((field) => <li key={field.id}><button className="text-button" type="button" onClick={() => setSelectedId(field.id)} aria-current={selectedId === field.id ? 'page' : undefined}>{field.label} <small>({field.fieldType})</small></button></li>)}</ul><button className="button" type="button" onClick={() => setSelectedId(null)}>New field</button><form className="admin-form" onSubmit={(event) => void save(event)}><label>Key<input required maxLength={100} value={draft.fieldKey} onChange={(event) => setDraft({ ...draft, fieldKey: event.target.value })} /></label><label>Label<input required maxLength={255} value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} /></label><label>Type<select value={draft.fieldType} onChange={(event) => setDraft({ ...draft, fieldType: event.target.value as AdminFormField['fieldType'] })}>{['text', 'email', 'textarea', 'select', 'checkbox'].map((type) => <option key={type} value={type}>{type}</option>)}</select></label><label>Placeholder<input maxLength={255} value={draft.placeholder || ''} onChange={(event) => setDraft({ ...draft, placeholder: event.target.value })} /></label><label>Help text<textarea maxLength={5000} value={draft.helpText || ''} onChange={(event) => setDraft({ ...draft, helpText: event.target.value })} /></label><label>Options (one per line, "value | label")<textarea maxLength={25500} value={draft.options.map(formOptionToLine).join('\n')} onChange={(event) => setDraft({ ...draft, options: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean).map(parseFormOptionLine).filter((option) => option !== null) })} /></label><label><input type="checkbox" checked={draft.isRequired} onChange={(event) => setDraft({ ...draft, isRequired: event.target.checked })} /> Required</label><label>Order<input type="number" min={0} max={1000} value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} /></label><button className="button" type="submit">{draft.id ? 'Save field' : 'Create field'}</button>{draft.id && <button className="button danger-button" type="button" onClick={() => void remove()}>Delete field</button>}{message && <p className={message === 'Saved.' ? 'status' : 'error'} role={message === 'Saved.' ? 'status' : 'alert'}>{message}</p>}</form></section>;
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

function AdminMediaTextAssistant({ file, csrfToken, onAccepted }: { file: AdminMedia; csrfToken: string; onAccepted: () => void }) {
  const [field, setField] = useState<'title' | 'altText'>('altText'); const [prompt, setPrompt] = useState(''); const [draft, setDraft] = useState<{ content: string; model: string; prompt: string } | null>(null); const [message, setMessage] = useState('');
  async function generate() { if (!prompt.trim()) { setMessage('Enter AI instructions first.'); return; } setMessage('Generating draft…'); const current = field === 'title' ? file.title || '' : file.altText || ''; const fullPrompt = `${prompt.trim()}\n\nCurrent ${field === 'title' ? 'title' : 'alt text'}:\n${current}`; const response = await fetch('/api/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'media', prompt: fullPrompt }) }); const body = await response.json() as { result?: string; model?: string; error?: string }; if (!response.ok || !body.result) { setMessage(`AI draft failed (${body.error || response.status}).`); return; } setDraft({ content: body.result, model: body.model || 'configured provider', prompt: fullPrompt }); setMessage('AI draft received. Review it before accepting.'); }
  async function accept() { if (!draft) return; setMessage('Accepting AI text…'); const response = await fetch(`/api/admin/media/${file.id}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ field, content: draft.content, prompt: draft.prompt, vendor: 'configured-provider', model: draft.model }) }); const body = await response.json() as { error?: string }; if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; } setDraft(null); setMessage('AI text accepted.'); onAccepted(); }
  return <fieldset><legend>Text assistant</legend><label>Target<select value={field} onChange={(event) => { setField(event.target.value as typeof field); setDraft(null); }}><option value="altText">Alt text</option><option value="title">Title</option></select></label><label>Instructions<textarea maxLength={100000} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe how to improve this media text" /></label><button className="button secondary-button" type="button" onClick={() => void generate()}>Generate draft</button>{draft && <><p className="muted">Model: {draft.model}. Review it before accepting.</p><label>Draft text<textarea required maxLength={field === 'title' ? 255 : 500} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><button className="button" type="button" onClick={() => void accept()}>Accept AI text</button></>}{message && <p className={message.includes('failed') || message.includes('could not') ? 'error' : 'status'} role="status">{message}</p>}</fieldset>;
}

function AdminMediaView() {
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [importUrl, setImportUrl] = useState('');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<'all' | 'image' | 'video' | 'audio' | 'model' | 'other'>('all');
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

  const filteredMedia = media.filter((file) => {
    const matchesSearch = `${file.title || ''} ${file.filename || ''}`.toLowerCase().includes(search.trim().toLowerCase());
    const matchesKind = kind === 'all' || (kind === 'image' && file.mimeType.startsWith('image/')) || (kind === 'video' && file.mimeType.startsWith('video/')) || (kind === 'audio' && file.mimeType.startsWith('audio/')) || (kind === 'model' && (file.mimeType === 'model/gltf-binary' || file.mimeType === 'model/gltf+json' || file.mimeType === 'model/obj')) || (kind === 'other' && !file.mimeType.startsWith('image/') && !file.mimeType.startsWith('video/') && !file.mimeType.startsWith('audio/') && !file.mimeType.startsWith('model/'));
    return matchesSearch && matchesKind;
  });

  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-media-heading"><h2 id="admin-media-heading">Media manager</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-media-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-media-heading">Media manager</h2></div><form className="admin-form page-card" onSubmit={(event) => void upload(event)}><h3>Upload media</h3><label>File<input required name="media-file" type="file" /></label><button className="button" type="submit">Upload and inspect</button></form><form className="admin-form page-card" onSubmit={(event) => void importRemote(event)}><h3>Import remote image</h3><label>Image URL<input required type="url" maxLength={2048} value={importUrl} onChange={(event) => setImportUrl(event.target.value)} placeholder="https://example.com/image.png" /></label><button className="button secondary-button" type="submit">Fetch and stage image</button><small>Safe HTTP(S) images are staged as drafts until accessible metadata is confirmed.</small></form>{pendingId && <form className="admin-form page-card" onSubmit={(event) => void confirmUpload(event)}><h3>Confirm upload #{pendingId}</h3><label>Title<input maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Alt text<input required maxLength={500} value={altText} onChange={(event) => setAltText(event.target.value)} /></label><button className="button" type="submit">Confirm media</button></form>}<div className="media-library-toolbar" role="search"><label>Search media<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title or filename" /></label><label>Kind<select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}><option value="all">All media</option><option value="image">Images</option><option value="video">Videos</option><option value="audio">Audio</option><option value="model">Models</option><option value="other">Other</option></select></label><span className="muted">Showing {filteredMedia.length} of {media.length}</span></div><div className="page-list">{media.length === 0 ? <p className="empty-state">No active media files are available.</p> : filteredMedia.length === 0 ? <p className="empty-state">No media matches the current search and kind filter.</p> : filteredMedia.map((file) => <article className="page-card" key={file.id}>{file.mimeType.startsWith('image/') && <img className="content-thumbnail" src={`/media/${file.id}`} alt={file.altText || file.filename || 'Media file'} loading="lazy" />}<p className="page-kind">{file.status} · {file.mimeType} · {file.byteSize} bytes</p><h3>{file.title || file.filename || `Media #${file.id}`}</h3><p>{file.altText || 'No alt text'}</p><AdminMediaTextAssistant file={file} csrfToken={csrfToken} onAccepted={() => void load()} /><form className="admin-form" onSubmit={(event) => void replace(event, file.id)}><label>Replacement file<input required name="replace-file" type="file" /></label><button className="button secondary-button" type="submit">Replace and inspect</button></form><button className="button secondary-button" type="button" onClick={() => void remove(file.id, false)}>Move to trash</button><button className="button danger-button" type="button" onClick={() => void remove(file.id, true)}>Delete permanently</button></article>)}</div><p><a href="/">Return to site</a></p>{message && <p className="status" role="status">{message}</p>}</section>;
}

function LocalLoginView() {
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [developmentToken, setDevelopmentToken] = useState<string | null>(null);
  const [authProviders, setAuthProviders] = useState<{ providers: string[]; emailAuth: boolean } | null>(null);
  const isAdmin = window.location.pathname.startsWith('/admin');

  useEffect(() => {
    void fetch(apiOriginUrl('/api/auth/providers'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { providers: string[]; emailAuth: boolean } | null) => {
        if (data) setAuthProviders(data);
      })
      .catch(() => {});
  }, []);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Signing in…');
    const response = await fetch(apiOriginUrl('/api/auth/dev-login'), { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage(response.status === 404 ? 'The local development login is disabled.' : 'Local sign-in failed. Check DEV_AUTH_USER_ID and the local database.'); return; }
    window.location.href = '/admin/pages';
  }
  async function requestMagicLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('Requesting sign-in link…'); setDevelopmentToken(null);
    const response = await fetch(apiOriginUrl(isAdmin ? '/admin/auth/email' : '/user/auth/email'), { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ email }) });
    const body = await response.json() as { error?: string; developmentToken?: string };
    if (!response.ok) { setMessage(body.error === 'invalid_email' ? 'Enter a valid email address.' : 'The sign-in link could not be created.'); return; }
    setDevelopmentToken(body.developmentToken || null); setMessage('If eligible, a sign-in link has been issued.');
  }
  const context = isAdmin ? 'admin' : 'member';
  const providerLabels: Record<string, string> = {
    github: 'GitHub',
    google: 'Google',
    microsoft: 'Microsoft',
    facebook: 'Facebook',
    wordpress_com: 'WordPress',
  };
  const activeProviders = authProviders ? authProviders.providers : ['github', 'google'];

  return (
    <section className="content-panel" aria-labelledby="local-login-heading">
      <div className="section-heading">
        <p className="eyebrow">{isAdmin ? 'Administration' : 'Sign in'}</p>
        <h2 id="local-login-heading">Sign in</h2>
      </div>
      <p>Sign in using a configured OAuth provider or passwordless email verification.</p>
      <form className="admin-form page-card" onSubmit={(event) => void login(event)}>
        <button className="button" type="submit">Sign in locally</button>
      </form>
      {authProviders?.emailAuth !== false && (
        <form className="admin-form page-card" onSubmit={(event) => void requestMagicLink(event)}>
          <h3>Email sign-in</h3>
          <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <button className="button" type="submit">Request sign-in link</button>
          {developmentToken && <p className="status">Local verification link: <a href={`/auth/email/verify?token=${encodeURIComponent(developmentToken)}&context=${context}`}>verify email</a></p>}
          {message && <p className={message.endsWith('…') ? 'status' : 'status'} role="status">{message}</p>}
        </form>
      )}
      <nav aria-label="OAuth providers">
        <p>OAuth</p>
        {activeProviders.length > 0 ? (
          activeProviders.map((provider) => (
            <a key={provider} className="button secondary-button" href={apiOriginUrl(`${isAdmin ? '/admin' : '/user'}/auth/${provider}/start`)}>
              {providerLabels[provider] || provider}
            </a>
          ))
        ) : (
          <p className="muted">No OAuth providers are configured.</p>
        )}
      </nav>
    </section>
  );
}

type UserSettingsProfile = { id: string; name: string | null; username: string | null; image: string | null; bio: string; website: string | null };
const userStyleKeys = ['color_background', 'color_foreground', 'color_background_dark', 'color_foreground_dark', 'color_primary', 'color_primary_foreground', 'color_secondary', 'color_secondary_foreground', 'color_accent', 'color_accent_foreground', 'color_muted', 'color_muted_foreground', 'color_destructive', 'color_destructive_foreground'];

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
  async function removePhoto() {
    if (!csrfToken || !window.confirm('Remove your profile photo?')) return;
    setMessage('Removing photo…');
    const response = await fetch('/api/auth/profile/photo/delete', { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' });
    if (!response.ok) { setMessage('Profile photo could not be removed.'); return; }
    setProfile((current) => current ? { ...current, image: null } : current); setMessage('Photo removed.');
  }
  if (message && !profile) return <section className="content-panel" aria-labelledby="user-settings-heading"><h2 id="user-settings-heading">Profile settings</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!profile || !csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="user-settings-heading"><div className="section-heading"><p className="eyebrow">Account</p><h2 id="user-settings-heading">Profile settings</h2><p>@{profile.username || 'member'}</p></div>{safeImageUrl(profile.image) && <img className="profile-photo" src={safeImageUrl(profile.image)!} alt="Current profile" /> }<form className="admin-form page-card" onSubmit={(event) => void save(event)}><label>Name<input maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Bio<textarea maxLength={500} value={bio} onChange={(event) => setBio(event.target.value)} /></label><label>Website<input type="url" maxLength={2048} value={website} onChange={(event) => setWebsite(event.target.value)} /></label><button className="button" type="submit">Save profile</button>{message && <p className={message === 'Saved.' ? 'status' : 'error'} role="status">{message}</p>}</form><form className="admin-form page-card" onSubmit={(event) => void uploadPhoto(event)}><label>Profile photo<input required name="profile-photo" type="file" accept="image/jpeg,image/png,image/gif,image/webp" /></label><button className="button" type="submit">Upload photo</button>{profile.image && <button className="button danger-button" type="button" onClick={() => void removePhoto()}>Remove photo</button>}</form><form className="admin-form page-card" onSubmit={(event) => void saveStyle(event)}><h3>Profile style</h3>{userStyleKeys.map((key) => <label key={key}>{key.replaceAll('_', ' ')}<input maxLength={64} value={style[key] || ''} onChange={(event) => setStyle({ ...style, [key]: event.target.value })} placeholder={key.startsWith('color_') ? 'H S% L%' : undefined} /></label>)}<button className="button" type="submit">Save style</button></form><p><a href={`/user/${profile.username || profile.id}`}>View public profile</a></p></section>;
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

const trashTypeLabels: Record<string, string> = {
  page: 'Pages', exhibit: 'Exhibits', 'art-medium': 'Portfolio categories', category: 'Blog categories',
  collection: 'Collections', media: 'Media files', media_asset: 'Media assets', post: 'Posts', comment: 'Comments',
};
const trashTypeOrder = ['page', 'exhibit', 'art-medium', 'category', 'collection', 'media', 'media_asset', 'post', 'comment'];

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
  async function purge(item: AdminTrashItem) {
    if (!csrfToken || !window.confirm(`Permanently delete ${item.label}? This cannot be undone.`)) return;
    setMessage(`Deleting ${item.label}…`);
    const response = await fetch('/api/admin/trash/purge', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ type: item.type, id: item.id }) });
    if (!response.ok) { setMessage('The item could not be permanently deleted.'); return; }
    await load(); setMessage('Item permanently deleted.');
  }
  async function empty(type: string) {
    if (!csrfToken) return;
    const label = trashTypeLabels[type] || type;
    if (!window.confirm(`Permanently delete every trashed item in ${label}? This cannot be undone.`)) return;
    setMessage(`Emptying ${label}…`);
    const types = type === 'media' ? ['media', 'media_asset'] : [type];
    for (const targetType of types) {
      const response = await fetch('/api/admin/trash/empty', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ type: targetType }) });
      if (!response.ok) { setMessage(`${label} could not be emptied completely.`); await load(); return; }
    }
    await load(); setMessage(`${label} emptied.`);
  }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-trash-heading"><h2 id="admin-trash-heading">Recycle bin</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-trash-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-trash-heading">Recycle bin</h2></div><p className="muted">Trash is grouped by content type. Permanent deletion is restricted to trashed rows.</p>{items.length === 0 ? <p className="empty-state">The recycle bin is empty.</p> : <ul className="item-list">{items.map((item) => <li className="page-card" key={`${item.type}-${item.id}`}><strong>{item.label}</strong><small> · {trashTypeLabels[item.type] || item.type} · {item.deletedAt || 'deleted'}</small><button className="button secondary-button" type="button" onClick={() => void restore(item)}>Restore</button><button className="button danger-button" type="button" onClick={() => void purge(item)}>Delete permanently</button></li>)}</ul>}<div className="page-list"><h3>Empty trash by type</h3>{trashTypeOrder.filter((type) => items.some((item) => item.type === type)).map((type) => <button className="button danger-button" key={type} type="button" onClick={() => void empty(type)}>Empty {trashTypeLabels[type]}</button>)}</div><p><a href="/">Return to site</a></p>{message && <p className="status" role="status">{message}</p>}</section>;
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

type AdminExhibit = { id: number; slug: string; title: string; artistName: string | null; year: string | null; medium: string | null; dimensions?: string | null; description: string; placardNotes?: string | null; thumbnailType?: string | null; thumbnailValue?: string | null; commentsEnabled?: boolean; status: string; collectionIds?: number[]; items?: Array<{ id: number; mediaKind: string; mediaFileId: number | null; posterMediaFileId: number | null; altText: string | null; title: string | null; caption: string | null; sortOrder: number }> };

function AdminExhibitsView() {
  const [exhibits, setExhibits] = useState<AdminExhibit[]>([]); const [message, setMessage] = useState('Loading exhibits…');
  useEffect(() => { void getJson<{ exhibits: AdminExhibit[] }>('/api/admin/exhibits?limit=100').then((body) => { setExhibits(body.exhibits); setMessage(''); }).catch((error) => setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to view exhibits.' : 'Exhibits could not be loaded.')); }, []);
  if (message) return <section className="content-panel" aria-labelledby="admin-exhibits-heading"><h2 id="admin-exhibits-heading">Exhibit inventory</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  return <section className="content-panel admin-pages" aria-labelledby="admin-exhibits-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-exhibits-heading">Exhibit inventory</h2></div>{exhibits.length === 0 ? <p className="empty-state">No exhibits are available.</p> : <div className="page-list">{exhibits.map((exhibit) => <article className="page-card" key={exhibit.id}><p className="page-kind">{exhibit.status} · {exhibit.year || 'No year'} · {exhibit.medium || 'No medium'}</p><h3>{exhibit.title || `Exhibit #${exhibit.id}`}</h3>{exhibit.artistName && <p>{exhibit.artistName}</p>}{exhibit.description && <p>{exhibit.description}</p>}<p>{exhibit.items?.length || 0} media items · <a href={`/portfolio/exhibit/${exhibit.slug}`}>View public exhibit</a></p></article>)}</div>}<p className="muted">This inventory is read-only; exhibit mutations remain a separate parity increment.</p><p><a href="/">Return to site</a></p></section>;
}

type AdminExhibitMediaDraft = { mediaKind: string; mediaFileId: number | null; posterMediaFileId: number | null; altText: string; title: string; caption: string; iframeHtml: string | null; contentHtml: string | null; contentWrapperClass: string | null };

function AdminExhibitTextAssistant({ id, csrfToken, description, placardNotes, onAccepted }: { id: number; csrfToken: string; description: string; placardNotes: string; onAccepted: (field: 'description' | 'placardNotes', content: string) => void }) {
  const [field, setField] = useState<'description' | 'placardNotes'>('description');
  const [prompt, setPrompt] = useState('');
  const [draft, setDraft] = useState<{ content: string; model: string; prompt: string } | null>(null);
  const [message, setMessage] = useState('');
  async function generate() {
    if (!prompt.trim()) { setMessage('Enter AI instructions first.'); return; }
    setMessage('Generating draft…');
    const current = field === 'description' ? description : placardNotes;
    const fullPrompt = `${prompt.trim()}\n\nCurrent ${field === 'description' ? 'description' : 'placard notes'}:\n${current}`;
    const response = await fetch('/api/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'exhibits', prompt: fullPrompt }) });
    const body = await response.json() as { result?: string; model?: string; error?: string };
    if (!response.ok || !body.result) { setMessage(`AI draft failed (${body.error || response.status}).`); return; }
    setDraft({ content: body.result, model: body.model || 'configured provider', prompt: fullPrompt }); setMessage('AI draft received. Review it before accepting.');
  }
  async function accept() {
    if (!draft) return;
    setMessage('Accepting AI text…');
    const response = await fetch(`/api/admin/exhibits/${id}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ field, content: draft.content, prompt: draft.prompt, vendor: 'configured-provider', model: draft.model }) });
    const body = await response.json() as { error?: string };
    if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; }
    onAccepted(field, draft.content); setDraft(null); setMessage('AI text accepted. Save the exhibit to retain other edits.');
  }
  return <fieldset><legend>Text assistant</legend><label>Target<select value={field} onChange={(event) => { setField(event.target.value as 'description' | 'placardNotes'); setDraft(null); }}><option value="description">Description</option><option value="placardNotes">Placard notes</option></select></label><label>Instructions<textarea maxLength={100000} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe how to improve this exhibit text" /></label><button className="button secondary-button" type="button" onClick={() => void generate()}>Generate draft</button>{draft && <><p className="muted">Model: {draft.model}. Review and edit before accepting.</p><label>Draft text<textarea required maxLength={100000} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><button className="button" type="button" onClick={() => void accept()}>Accept AI text</button></>}{message && <p className={message.includes('failed') || message.includes('could not') ? 'error' : 'status'} role="status">{message}</p>}</fieldset>;
}

function AdminExhibitMediaEditor({ items, setItems, media }: { items: AdminExhibitMediaDraft[]; setItems: React.Dispatch<React.SetStateAction<AdminExhibitMediaDraft[]>>; media: AdminMedia[] }) {
  function update(index: number, field: keyof AdminExhibitMediaDraft, value: string) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: field.endsWith('Id') ? (value ? Number(value) : null) : value } : item));
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((current) => { const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }
  const confirmedMedia = media.filter((file) => file.status === 'ready');
  return <fieldset><legend>Ordered media items</legend>{items.length === 0 && <p className="empty-state">No media items. Add a confirmed media reference or an embedded item.</p>}{items.map((item, index) => <fieldset className="page-card" key={`${index}-${item.mediaFileId || 'none'}`}><legend>Item {index + 1}</legend><label>Media kind<select value={item.mediaKind} onChange={(event) => update(index, 'mediaKind', event.target.value)}><option value="image">Image</option><option value="video">Video</option><option value="model">3D model</option><option value="iframe">Iframe</option><option value="content">HTML content</option></select></label><label>Media file<select value={item.mediaFileId ?? ''} onChange={(event) => update(index, 'mediaFileId', event.target.value)}><option value="">Choose confirmed media</option>{confirmedMedia.map((file) => <option key={file.id} value={file.id}>{file.title || file.filename || `Media #${file.id}`} · {file.mimeType}</option>)}</select></label><label>Poster media file<select value={item.posterMediaFileId ?? ''} onChange={(event) => update(index, 'posterMediaFileId', event.target.value)}><option value="">No poster</option>{confirmedMedia.filter((file) => file.mimeType.startsWith('image/')).map((file) => <option key={file.id} value={file.id}>{file.title || file.filename || `Image #${file.id}`}</option>)}</select></label>{item.mediaKind === 'iframe' && <label>Iframe HTML<textarea maxLength={100000} value={item.iframeHtml || ''} onChange={(event) => update(index, 'iframeHtml', event.target.value)} /></label>}{item.mediaKind === 'content' && <><label>HTML content<textarea maxLength={100000} value={item.contentHtml || ''} onChange={(event) => update(index, 'contentHtml', event.target.value)} /></label><label>Content wrapper class<input maxLength={100} pattern="[A-Za-z][A-Za-z0-9_-]*" value={item.contentWrapperClass || ''} onChange={(event) => update(index, 'contentWrapperClass', event.target.value)} /></label></>}<label>Alt text<input maxLength={250} value={item.altText} onChange={(event) => update(index, 'altText', event.target.value)} /></label><label>Title<input maxLength={255} value={item.title} onChange={(event) => update(index, 'title', event.target.value)} /></label><label>Caption<input maxLength={250} value={item.caption} onChange={(event) => update(index, 'caption', event.target.value)} /></label><button className="button secondary-button" type="button" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button> <button className="button secondary-button" type="button" disabled={index === items.length - 1} onClick={() => move(index, 1)}>Move down</button> <button className="button danger-button" type="button" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove item</button></fieldset>)}<button className="button secondary-button" type="button" onClick={() => setItems((current) => [...current, { mediaKind: 'image', mediaFileId: null, posterMediaFileId: null, altText: '', title: '', caption: '', iframeHtml: null, contentHtml: null, contentWrapperClass: null }])}>Add media item</button><small>Only confirmed media is selectable. Failed, staged, or trashed files are excluded.</small></fieldset>;
}

function AdminExhibitsEditor() {
  const [exhibits, setExhibits] = useState<AdminExhibit[]>([]); const [collections, setCollections] = useState<AdminExhibitCollection[]>([]); const [media, setMedia] = useState<AdminMedia[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [title, setTitle] = useState(''); const [slug, setSlug] = useState(''); const [artistName, setArtistName] = useState(''); const [year, setYear] = useState(''); const [medium, setMedium] = useState(''); const [dimensions, setDimensions] = useState(''); const [description, setDescription] = useState(''); const [placardNotes, setPlacardNotes] = useState(''); const [thumbnailType, setThumbnailType] = useState(''); const [thumbnailValue, setThumbnailValue] = useState(''); const [commentsEnabled, setCommentsEnabled] = useState(false); const [mediaItems, setMediaItems] = useState<AdminExhibitMediaDraft[]>([]); const [collectionIds, setCollectionIds] = useState<number[]>([]); const [status, setStatus] = useState<'active' | 'draft' | 'archived'>('draft'); const [sortOrder, setSortOrder] = useState(0); const [aiField, setAiField] = useState<'description' | 'placardNotes'>('description'); const [aiPrompt, setAiPrompt] = useState(''); const [aiDraft, setAiDraft] = useState<{ content: string; model: string; prompt: string } | null>(null); const [message, setMessage] = useState('Loading exhibits…');
  const load = useCallback(async () => { try { const [body, collectionBody, mediaBody, csrf] = await Promise.all([getJson<{ exhibits: AdminExhibit[] }>('/api/admin/exhibits?limit=100'), getJson<{ collections: AdminExhibitCollection[] }>('/api/admin/exhibit-collections?limit=100'), getJson<{ media: AdminMedia[] }>('/api/admin/media?limit=100'), getAdminCsrf()]); setExhibits(body.exhibits); setCollections(collectionBody.collections); setMedia(mediaBody.media); setCsrfToken(csrf); setMessage(''); setSelectedId((current) => current && body.exhibits.some((item) => item.id === current) ? current : null); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage exhibits.' : 'Exhibits could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setTitle(''); setSlug(''); setArtistName(''); setYear(''); setMedium(''); setDimensions(''); setDescription(''); setPlacardNotes(''); setThumbnailType(''); setThumbnailValue(''); setCommentsEnabled(false); setMediaItems([]); setCollectionIds([]); setStatus('draft'); setSortOrder(0); setAiDraft(null); setAiPrompt(''); }
  function select(item: AdminExhibit) { setSelectedId(item.id); setTitle(item.title); setSlug(item.slug); setArtistName(item.artistName || ''); setYear(item.year || ''); setMedium(item.medium || ''); setDimensions(item.dimensions || ''); setDescription(item.description || ''); setPlacardNotes(item.placardNotes || ''); setThumbnailType(item.thumbnailType || ''); setThumbnailValue(item.thumbnailValue || ''); setCommentsEnabled(item.commentsEnabled === true); setCollectionIds(item.collectionIds || []); setMediaItems((item.items || []).map((media) => ({ mediaKind: media.mediaKind, mediaFileId: media.mediaFileId, posterMediaFileId: media.posterMediaFileId, altText: media.altText || '', title: media.title || '', caption: media.caption || '', iframeHtml: null, contentHtml: null, contentWrapperClass: null }))); setStatus(item.status === 'active' || item.status === 'archived' ? item.status : 'draft'); setAiDraft(null); setAiPrompt(''); }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/exhibits/${selectedId}/edit` : '/api/admin/exhibits/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ title, slug: slug || null, artistName: artistName || null, year: year || null, medium: medium || null, dimensions: dimensions || null, description: description || null, placardNotes: placardNotes || null, thumbnailType: thumbnailType || null, thumbnailValue: thumbnailValue || null, commentsEnabled, status, sortOrder, mediaItems, collectionIds }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save exhibit (${body.error || response.status}).`); return; } clear(); await load(); }
  async function generateAiDraft() { if (!selectedId || !aiPrompt.trim()) { setMessage('Select an exhibit and enter AI instructions first.'); return; } setMessage('Generating draft…'); const current = aiField === 'description' ? description : placardNotes; const prompt = `${aiPrompt.trim()}\n\nCurrent ${aiField === 'description' ? 'description' : 'placard notes'}:\n${current}`; const response = await fetch('/api/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken || '' }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'exhibits', prompt }) }); const body = await response.json() as { result?: string; model?: string; error?: string }; if (!response.ok || !body.result) { setMessage(`AI draft failed (${body.error || response.status}).`); return; } setAiDraft({ content: body.result, model: body.model || 'configured provider', prompt }); setMessage('AI draft received. Review it before accepting.'); }
  async function acceptAiDraft() { if (!selectedId || !aiDraft) return; setMessage('Accepting AI text…'); const response = await fetch(`/api/admin/exhibits/${selectedId}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken || '' }, credentials: 'same-origin', body: JSON.stringify({ field: aiField, content: aiDraft.content, prompt: aiDraft.prompt, vendor: 'configured-provider', model: aiDraft.model }) }); const body = await response.json() as { error?: string }; if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; } if (aiField === 'description') setDescription(aiDraft.content); else setPlacardNotes(aiDraft.content); setAiDraft(null); setMessage('AI text accepted. Save the exhibit to retain other edits.'); await load(); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this exhibit to the trash?')) return; const response = await fetch(`/admin/exhibits/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The exhibit could not be deleted.'); return; } if (selectedId === id) clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= exhibits.length) return; const ids = exhibits.map((item) => item.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch('/api/admin/exhibits/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Exhibit order could not be saved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-exhibits-heading"><h2 id="admin-exhibits-heading">Exhibit editor</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  const confirmedImages = media.filter((file) => file.status === 'ready' && file.mimeType.startsWith('image/'));
  return <section className="content-panel admin-pages" aria-labelledby="admin-exhibits-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-exhibits-heading">Exhibit editor</h2></div><div className="admin-layout"><aside><h3>Exhibits</h3><ol className="item-list">{exhibits.map((item, index) => <li key={item.id}><button className="text-button" type="button" onClick={() => select(item)} aria-current={selectedId === item.id ? 'page' : undefined}>{item.title} <small>({item.status})</small></button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === exhibits.length - 1} onClick={() => void move(index, 1)}>Down</button> <button className="button danger-button" type="button" onClick={() => void remove(item.id)}>Trash</button></li>)}</ol><button className="button" type="button" onClick={clear}>New exhibit</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit exhibit' : 'Create exhibit'}</h3><label>Title<input required maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Slug<input maxLength={255} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Generated from title when blank" /></label><label>Artist<input maxLength={255} value={artistName} onChange={(event) => setArtistName(event.target.value)} /></label><label>Year<input maxLength={10} value={year} onChange={(event) => setYear(event.target.value)} /></label><label>Medium<input maxLength={255} value={medium} onChange={(event) => setMedium(event.target.value)} /></label><label>Dimensions<input maxLength={255} value={dimensions} onChange={(event) => setDimensions(event.target.value)} /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Placard notes<textarea maxLength={100000} value={placardNotes} onChange={(event) => setPlacardNotes(event.target.value)} /></label><label>Thumbnail type<select value={thumbnailType} onChange={(event) => { setThumbnailType(event.target.value); if (event.target.value !== 'media') setThumbnailValue(''); }}><option value="">No thumbnail</option><option value="media">Confirmed media</option><option value="url">External URL</option></select></label>{thumbnailType === 'media' ? <label>Thumbnail image<select required value={thumbnailValue} onChange={(event) => setThumbnailValue(event.target.value)}><option value="">Choose confirmed image</option>{confirmedImages.map((file) => <option key={file.id} value={`/media/${file.id}`}>{file.title || file.filename || `Image #${file.id}`}</option>)}</select></label> : thumbnailType === 'url' ? <label>Thumbnail URL<input required type="url" maxLength={2048} value={thumbnailValue} onChange={(event) => setThumbnailValue(event.target.value)} /></label> : null}<label className="checkbox-label"><input type="checkbox" checked={commentsEnabled} onChange={(event) => setCommentsEnabled(event.target.checked)} /> Enable comments</label><fieldset><legend>Exhibit collections</legend>{collections.length === 0 ? <p className="empty-state">No exhibit collections available.</p> : collections.map((collection) => <label className="checkbox-label" key={collection.id}><input type="checkbox" checked={collectionIds.includes(collection.id)} onChange={(event) => setCollectionIds((current) => event.target.checked ? [...current, collection.id] : current.filter((id) => id !== collection.id))} /> {collection.name}</label>)}</fieldset>{selectedId && <AdminExhibitTextAssistant id={selectedId} csrfToken={csrfToken} description={description} placardNotes={placardNotes} onAccepted={(field, content) => field === 'description' ? setDescription(content) : setPlacardNotes(content)} />}<AdminExhibitMediaEditor items={mediaItems} setItems={setMediaItems} media={media} /><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as 'active' | 'draft' | 'archived')}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Order<input type="number" min="0" max="100000" value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} /></label><button className="button" type="submit">{selectedId ? 'Save exhibit' : 'Create exhibit'}</button>{message && <p className={message === 'Saving…' ? 'status' : 'error'} role={message === 'Saving…' ? 'status' : 'alert'}>{message}</p>}</form></div><p className="muted">Exhibit media items are replaced as one ordered set, matching the legacy save behavior; only confirmed media is selectable.</p><p><a href="/portfolio/exhibits">Return to exhibits</a></p></section>;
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

type AdminMediaAsset = { id: number; filename: string | null; mimeType: string; title: string | null; status: string };
type AdminPlatformCollection = { id: number; name: string; slug: string; description: string; artistStatement: string; biography: string; rows: number | null; cols: number | null; iframeCode: string | null; status: string; sortOrder: number; items: Array<{ itemType: string; itemId: number; sortOrder: number }> };

function AdminPlatformCollectionTextAssistant({ id, csrfToken, values, onAccepted }: { id: number; csrfToken: string; values: { description: string; artistStatement: string; biography: string }; onAccepted: (field: 'description' | 'artistStatement' | 'biography', content: string) => void }) {
  const [field, setField] = useState<'description' | 'artistStatement' | 'biography'>('description');
  const [prompt, setPrompt] = useState(''); const [draft, setDraft] = useState<{ content: string; model: string; prompt: string } | null>(null); const [message, setMessage] = useState('');
  async function generate() { if (!prompt.trim()) { setMessage('Enter AI instructions first.'); return; } setMessage('Generating draft…'); const current = values[field]; const fullPrompt = `${prompt.trim()}\n\nCurrent ${field}:\n${current}`; const response = await fetch('/api/admin/ai/process', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ operation: 'text', feature: 'platform-collections', prompt: fullPrompt }) }); const body = await response.json() as { result?: string; model?: string; error?: string }; if (!response.ok || !body.result) { setMessage(`AI draft failed (${body.error || response.status}).`); return; } setDraft({ content: body.result, model: body.model || 'configured provider', prompt: fullPrompt }); setMessage('AI draft received. Review it before accepting.'); }
  async function accept() { if (!draft) return; setMessage('Accepting AI text…'); const response = await fetch(`/api/admin/platform-collections/${id}/ai-accept`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ field, content: draft.content, prompt: draft.prompt, vendor: 'configured-provider', model: draft.model }) }); const body = await response.json() as { error?: string }; if (!response.ok) { setMessage(`AI text could not be accepted (${body.error || response.status}).`); return; } onAccepted(field, draft.content); setDraft(null); setMessage('AI text accepted. Save the collection to retain other edits.'); }
  return <fieldset><legend>Text assistant</legend><label>Target<select value={field} onChange={(event) => { setField(event.target.value as typeof field); setDraft(null); }}><option value="description">Description</option><option value="artistStatement">Artist statement</option><option value="biography">Biography</option></select></label><label>Instructions<textarea maxLength={100000} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe how to improve this collection text" /></label><button className="button secondary-button" type="button" onClick={() => void generate()}>Generate draft</button>{draft && <><p className="muted">Model: {draft.model}. Review and edit before accepting.</p><label>Draft text<textarea required maxLength={100000} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} /></label><button className="button" type="button" onClick={() => void accept()}>Accept AI text</button></>}{message && <p className={message.includes('failed') || message.includes('could not') ? 'error' : 'status'} role="status">{message}</p>}</fieldset>;
}

function AdminPlatformCollectionsEditor() {
  const [collections, setCollections] = useState<AdminPlatformCollection[]>([]); const [pieces, setPieces] = useState<Array<{ id: number; title: string }>>([]); const [mediaAssets, setMediaAssets] = useState<AdminMediaAsset[]>([]); const [selectedId, setSelectedId] = useState<number | null>(null); const [csrfToken, setCsrfToken] = useState<string | null>(null); const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [description, setDescription] = useState(''); const [artistStatement, setArtistStatement] = useState(''); const [biography, setBiography] = useState(''); const [iframeCode, setIframeCode] = useState(''); const [thumbnailUrl, setThumbnailUrl] = useState(''); const [thumbnailFile, setThumbnailFile] = useState<File | null>(null); const [rows, setRows] = useState(1); const [cols, setCols] = useState(1); const [status, setStatus] = useState<'active' | 'draft' | 'archived'>('draft'); const [sortOrder, setSortOrder] = useState(0); const [items, setItems] = useState<Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number }>>([]); const [message, setMessage] = useState('Loading platform collections…');
  const load = useCallback(async () => { try { const [collectionBody, pieceBody, mediaBody, csrf] = await Promise.all([getJson<{ collections: AdminPlatformCollection[] }>('/api/admin/platform-collections?limit=100'), getJson<{ pieces: Array<{ id: number; title: string }> }>('/api/admin/pieces?limit=100'), getJson<{ mediaAssets: AdminMediaAsset[] }>('/api/admin/media-assets?limit=100'), getAdminCsrf()]); setCollections(collectionBody.collections); setPieces(pieceBody.pieces); setMediaAssets(mediaBody.mediaAssets); setCsrfToken(csrf); setMessage(''); } catch (error) { setMessage(error instanceof Error && error.message === 'authentication_required' ? 'An administrator session is required to manage platform collections.' : 'Platform collections could not be loaded.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  function clear() { setSelectedId(null); setName(''); setSlug(''); setDescription(''); setArtistStatement(''); setBiography(''); setIframeCode(''); setThumbnailUrl(''); setThumbnailFile(null); setRows(1); setCols(1); setStatus('draft'); setSortOrder(0); setItems([]); }
  function select(item: AdminPlatformCollection) { setSelectedId(item.id); setName(item.name); setSlug(item.slug); setDescription(item.description); setArtistStatement(item.artistStatement); setBiography(item.biography); setIframeCode(item.iframeCode || ''); setThumbnailUrl((item as AdminPlatformCollection & { thumbnailUrl?: string | null }).thumbnailUrl || ''); setThumbnailFile(null); setRows(item.rows || 1); setCols(item.cols || 1); setStatus(item.status === 'active' || item.status === 'archived' ? item.status : 'draft'); setSortOrder(item.sortOrder); setItems(item.items.filter((entry) => entry.itemType === 'art_piece' || entry.itemType === 'media_asset').map((entry) => ({ itemType: entry.itemType, itemId: entry.itemId })) as Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number }>); }
  function toggleItem(itemType: 'art_piece' | 'media_asset', itemId: number, checked: boolean) { setItems((current) => checked ? [...current, { itemType, itemId }] : current.filter((item) => item.itemType !== itemType || item.itemId !== itemId)); }
  function moveItem(index: number, direction: -1 | 1) { setItems((current) => { const target = index + direction; if (target < 0 || target >= current.length) return current; const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next; }); }
  function itemLabel(item: { itemType: 'art_piece' | 'media_asset'; itemId: number }) { return item.itemType === 'art_piece' ? pieces.find((piece) => piece.id === item.itemId)?.title || `Art piece #${item.itemId}` : mediaAssets.find((asset) => asset.id === item.itemId)?.title || mediaAssets.find((asset) => asset.id === item.itemId)?.filename || `Media asset #${item.itemId}`; }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!csrfToken) return; setMessage('Saving…'); const response = await fetch(selectedId ? `/api/admin/platform-collections/${selectedId}/edit` : '/api/admin/platform-collections/create', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ name, slug: slug || null, description: description || null, artistStatement: artistStatement || null, biography: biography || null, rows, cols, iframeCode: iframeCode || null, thumbnailUrl: thumbnailUrl || null, commentsEnabled: false, status, sortOrder, items }) }); if (!response.ok) { const body = await response.json() as { error?: string }; setMessage(`Could not save platform collection (${body.error || response.status}).`); return; } clear(); await load(); }
  async function captureThumbnail() { if (!selectedId || !thumbnailFile || !csrfToken) { setMessage('Save the collection before capturing a thumbnail, then choose a PNG file.'); return; } if (thumbnailFile.type !== 'image/png' || thumbnailFile.size > 8_000_000) { setMessage('Thumbnail capture requires a PNG no larger than 8 MB.'); return; } setMessage('Uploading thumbnail…'); const reader = new FileReader(); reader.onload = async () => { const imageData = typeof reader.result === 'string' ? reader.result : ''; const response = await fetch(`/api/admin/platform-collections/${selectedId}/capture-thumbnail`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ imageData }) }); const body = await response.json() as { error?: string; url?: string }; setMessage(response.ok ? 'Thumbnail captured.' : `Thumbnail capture failed (${body.error || response.status}).`); if (response.ok) { setThumbnailUrl(body.url || ''); setThumbnailFile(null); await load(); } }; reader.onerror = () => setMessage('The thumbnail file could not be read.'); reader.readAsDataURL(thumbnailFile); }
  async function remove(id: number) { if (!csrfToken || !window.confirm('Move this platform collection to trash?')) return; const response = await fetch(`/api/admin/platform-collections/${id}/delete`, { method: 'POST', headers: { 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: '{}' }); if (!response.ok) { setMessage('The platform collection could not be moved to trash.'); return; } clear(); await load(); }
  async function move(index: number, direction: -1 | 1) { if (!csrfToken) return; const target = index + direction; if (target < 0 || target >= collections.length) return; const ids = collections.map((item) => item.id); [ids[index], ids[target]] = [ids[target], ids[index]]; const response = await fetch('/api/admin/platform-collections/reorder', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken }, credentials: 'same-origin', body: JSON.stringify({ ids }) }); if (!response.ok) { setMessage('Platform collection order could not be saved.'); return; } await load(); }
  if (message && !csrfToken) return <section className="content-panel" aria-labelledby="admin-platform-collections-heading"><h2 id="admin-platform-collections-heading">Platform collections</h2><p className={message.endsWith('…') ? 'status' : 'error'} role={message.endsWith('…') ? 'status' : 'alert'}>{message}</p></section>;
  if (!csrfToken) return null;
  return <section className="content-panel admin-pages" aria-labelledby="admin-platform-collections-heading"><div className="section-heading"><p className="eyebrow">Administration</p><h2 id="admin-platform-collections-heading">Platform collections</h2></div><div className="admin-layout"><aside><h3>Collections</h3><ol className="item-list">{collections.map((item, index) => <li key={item.id}><button className="text-button" type="button" onClick={() => select(item)} aria-current={selectedId === item.id ? 'page' : undefined}>{item.name} <small>({item.status})</small></button> <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => void move(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === collections.length - 1} onClick={() => void move(index, 1)}>Down</button></li>)}</ol><button className="button" type="button" onClick={clear}>New collection</button></aside><form className="admin-form page-card" onSubmit={(event) => void save(event)}><h3>{selectedId ? 'Edit platform collection' : 'Create platform collection'}</h3><label>Name<input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Slug<input maxLength={255} pattern="[a-z0-9-]+" value={slug} onChange={(event) => setSlug(event.target.value)} /></label><label>Description<textarea maxLength={100000} value={description} onChange={(event) => setDescription(event.target.value)} /></label><label>Artist statement<textarea maxLength={100000} value={artistStatement} onChange={(event) => setArtistStatement(event.target.value)} /></label><label>Biography<textarea maxLength={100000} value={biography} onChange={(event) => setBiography(event.target.value)} /></label>{selectedId && <AdminPlatformCollectionTextAssistant id={selectedId} csrfToken={csrfToken} values={{ description, artistStatement, biography }} onAccepted={(field, content) => field === 'description' ? setDescription(content) : field === 'artistStatement' ? setArtistStatement(content) : setBiography(content)} />}<label>Iframe HTML<textarea maxLength={100000} value={iframeCode} onChange={(event) => setIframeCode(event.target.value)} /></label><label>Thumbnail URL<input type="url" maxLength={2048} value={thumbnailUrl} onChange={(event) => setThumbnailUrl(event.target.value)} /></label>{selectedId && <fieldset><legend>Thumbnail capture</legend><label>PNG file<input type="file" accept="image/png" onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} /></label><button className="button secondary-button" type="button" onClick={() => void captureThumbnail()}>Capture thumbnail</button></fieldset>}<label>Rows<input type="number" min="1" max="20" value={rows} onChange={(event) => setRows(Number(event.target.value))} /></label><label>Columns<input type="number" min="1" max="20" value={cols} onChange={(event) => setCols(Number(event.target.value))} /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Order<input type="number" min="0" max="100000" value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} /></label><fieldset><legend>Art pieces</legend>{pieces.map((item) => <label className="checkbox-label" key={item.id}><input type="checkbox" checked={items.some((entry) => entry.itemType === 'art_piece' && entry.itemId === item.id)} onChange={(event) => toggleItem('art_piece', item.id, event.target.checked)} /> {item.title}</label>)}</fieldset><fieldset><legend>Media assets</legend>{mediaAssets.filter((item) => item.status === 'ready').map((item) => <label className="checkbox-label" key={item.id}><input type="checkbox" checked={items.some((entry) => entry.itemType === 'media_asset' && entry.itemId === item.id)} onChange={(event) => toggleItem('media_asset', item.id, event.target.checked)} /> {item.title || item.filename || `Media asset #${item.id}`}</label>)}</fieldset>{items.length > 0 && <fieldset><legend>Selected item order</legend><ol className="item-list">{items.map((item, index) => <li key={`${item.itemType}-${item.itemId}`}>{itemLabel(item)} <button className="button secondary-button" type="button" disabled={index === 0} onClick={() => moveItem(index, -1)}>Up</button> <button className="button secondary-button" type="button" disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}>Down</button></li>)}</ol></fieldset>}<button className="button" type="submit">{selectedId ? 'Save collection' : 'Create collection'}</button>{selectedId && <button className="button danger-button" type="button" onClick={() => void remove(selectedId)}>Move to trash</button>}{message && <p className={message === 'Saving…' || message === 'Thumbnail captured.' ? 'status' : 'error'} role="status">{message}</p>}</form></div><p><a href="/portfolio/platform-collections">Return to platform collections</a></p></section>;
}

function App() {
  const [state, setState] = useState<ContentState>(initialState);
  const [visitorThemeMode, setVisitorThemeMode] = useState<ThemePreference>(() => readStoredThemePreference(window.localStorage) || 'system');
  const requestedPath = window.location.pathname.replace(/\/$/, '') || '/';
  const blogPostMatch = requestedPath.match(/^\/blog\/posts\/(\d+)$/);
  const blogCategoryMatch = requestedPath.match(/^\/blog\/category\/([a-z0-9-]+)$/);
  const isSearchRoute = requestedPath === '/search';
  const searchParams = new URLSearchParams(window.location.search);
  const searchQuery = searchParams.get('q') || '';
  const searchType = searchParams.get('type') || '';
  const searchSort = searchParams.get('sort') === 'relevance' ? 'relevance' : 'newest';
  const blogQ = searchParams.get('q') || '';
  const blogCat = searchParams.get('cat') || '';
  const blogSort = searchParams.get('sort') === 'oldest' || searchParams.get('sort') === 'relevance' ? searchParams.get('sort')! : 'newest';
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
  const runtimeCollectionMatch = requestedPath.match(/^\/(?:embed|immersive)\/collections\/([a-z0-9-]+)$/);
  const runtimeCollectionSlug = runtimeCollectionMatch?.[1] || null;
  const runtimeExhibitMatch = requestedPath.match(/^\/(?:embed|immersive)\/exhibits\/([a-z0-9-]+)$/);
  const runtimeExhibitSlug = runtimeExhibitMatch?.[1] || null;
  const exhibitMatch = requestedPath.match(/^\/portfolio\/exhibit\/([a-z0-9-]+)$/);
  const portfolioCategoryMatch = requestedPath.match(/^\/portfolio\/art-media\/([a-z0-9-]+)$/);
  const portfolioCategorySlug = portfolioCategoryMatch?.[1] || null;
  const profileMatch = requestedPath.match(/^\/user\/([a-z0-9_-]+)$/i);
  const pageAliasMatch = requestedPath.match(/^\/p\/([a-z0-9-]+)$/);
  const isProfileRoute = Boolean(profileMatch && !['login', 'settings'].includes(profileMatch[1].toLowerCase()));
  const isLoginRoute = requestedPath === '/login' || requestedPath === '/user/login' || requestedPath === '/user/auth/email' || requestedPath === '/admin/login' || requestedPath === '/admin/auth/email' || requestedPath === '/admin/setup';
  const isUserSettingsRoute = requestedPath === '/user/settings';
  const isRuntimePieceRoute = Boolean(runtimePieceMatch);
  const isRuntimeCollectionRoute = Boolean(runtimeCollectionMatch);
  const isRuntimeExhibitRoute = Boolean(runtimeExhibitMatch);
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
  const isPortfolioRoute = requestedPath === '/portfolio' || requestedPath === '/portfolio/pieces' || requestedPath === '/portfolio/art-media' || requestedPath === '/portfolio/exhibit-collections' || requestedPath === '/portfolio/platform-collections' || requestedPath === '/portfolio/exhibits' || requestedPath === '/pieces' || requestedPath === '/collections' || Boolean(pieceMatch || collectionMatch || exhibitMatch || portfolioCategorySlug || nativeCollectionSlug);
  const isCatalogRoute = requestedPath === '/portfolio' || requestedPath === '/portfolio/pieces' || requestedPath === '/portfolio/art-media' || requestedPath === '/portfolio/exhibit-collections' || requestedPath === '/portfolio/platform-collections' || requestedPath === '/portfolio/exhibits';
  const needsPortfolioData = isPortfolioRoute || isRuntimeCollectionRoute || isRuntimeExhibitRoute;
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
    if (contentFixture === 'error') {
      setState((current) => ({ ...current, loading: false, error: 'Published content could not be loaded.' }));
      return;
    }
    if (runtimeCollectionSlug) {
      const runtimeCollection = await loadRuntimeCollection<PortfolioCollection, NativeCollection, ArtPiece>(runtimeCollectionSlug, getJson);
      setState({ ...initialState, selectedCollection: runtimeCollection.collection, selectedNativeCollection: runtimeCollection.nativeCollection, pieces: runtimeCollection.pieces, runtimeCollectionUnavailable: runtimeCollection.unavailableName, loading: false });
      return;
    }
    try {
      const blogParams = new URLSearchParams();
      blogParams.set('limit', '25');
      if (blogQ.trim()) blogParams.set('q', blogQ.trim());
      if (blogCat.trim()) blogParams.set('cat', blogCat.trim());
      if (blogSort !== 'newest') blogParams.set('sort', blogSort);
      const blogPostsPath = blogCategoryMatch ? `/api/categories/${blogCategoryMatch[1]}/posts?limit=25` : `/api/posts?${blogParams.toString()}`;
      const categoriesPath = isPortfolioRoute ? '/api/categories?scope=portfolio' : '/api/categories';
      const [site, navigation, pages, postsResponse, categories, piecesResponse, collectionsResponse, nativeCollectionsResponse, exhibitsResponse, selectedPost, fullPost, selectedPiece, selectedRender, runtimeCollectionResult, selectedNativeCollection, selectedExhibit, searchResponse, commentsResponse, profileResponse] = await Promise.all([
        getJson<SiteResponse>('/api/site'),
        getOptionalJson<{ navigation: NavigationItem[] }>('/api/navigation', { navigation: [] }),
        isCatalogRoute ? Promise.resolve({ pages: [] as Page[] }) : getOptionalJson<{ pages: Page[] }>('/api/pages', { pages: [] }),
        isCatalogRoute ? Promise.resolve({ posts: [] as BlogPost[] }) : getOptionalJson<{ posts: BlogPost[] }>(blogPostsPath, { posts: [] }),
        isCatalogRoute ? getJson<{ categories: BlogCategory[] }>(categoriesPath) : getOptionalJson<{ categories: BlogCategory[] }>(categoriesPath, { categories: [] }),
        needsPortfolioData ? getJson<{ pieces: ArtPiece[] }>('/api/art-pieces?limit=100') : Promise.resolve({ pieces: [] as ArtPiece[] }),
        needsPortfolioData ? getJson<{ collections: PortfolioCollection[] }>('/api/collections?limit=100') : Promise.resolve({ collections: [] as PortfolioCollection[] }),
        needsPortfolioData ? getJson<{ collections: NativeCollection[] }>('/api/exhibit-collections?limit=100') : Promise.resolve({ collections: [] as NativeCollection[] }),
        needsPortfolioData ? getJson<{ exhibits: Exhibit[] }>('/api/exhibits?limit=100') : Promise.resolve({ exhibits: [] as Exhibit[] }),
        (blogPostMatch || runtimePostId) ? getJson<{ post: BlogPost }>(`/api/posts/${blogPostMatch?.[1] || runtimePostId}`) : Promise.resolve(null),
        (blogPostMatch || runtimePostId) ? getJson<{ content: string }>(`/api/posts/${blogPostMatch?.[1] || runtimePostId}/full`) : Promise.resolve(null),
        pieceMatch ? getJson<{ piece: ArtPiece }>(`/api/art-pieces/${pieceMatch[1]}`) : Promise.resolve(null),
        (pieceMatch || runtimePieceId) ? getOptionalJson<{ render: ArtPieceRender } | null>(`/api/art-pieces/${pieceMatch?.[1] || runtimePieceId}/render`, null) : Promise.resolve(null),
        collectionMatch ? getJson<{ collection: PortfolioCollection }>(`/api/collections/${collectionMatch[1]}`) : Promise.resolve(null),
        nativeCollectionSlug ? getJson<{ collection: NativeCollection }>(`/api/exhibit-collections/${nativeCollectionSlug}`) : Promise.resolve(null),
        (exhibitMatch || runtimeExhibitMatch) ? getJson<{ exhibit: Exhibit }>(`/api/exhibits/${exhibitMatch?.[1] || runtimeExhibitSlug}`) : Promise.resolve(null),
        isSearchRoute ? getJson<{ results: SearchResult[] }>(`/api/search?q=${encodeURIComponent(searchQuery)}&type=${encodeURIComponent(searchType)}&sort=${searchSort}`) : Promise.resolve({ results: [] as SearchResult[] }),
        blogPostMatch ? getOptionalJson<PublicComment[]>(`/api/posts/${blogPostMatch[1]}/comments`, []) : pieceMatch ? getOptionalJson<PublicComment[]>(`/api/pieces/${pieceMatch[1]}/comments`, []) : exhibitMatch ? getOptionalJson<PublicComment[]>(`/api/exhibits/${exhibitMatch[1]}/comments`, []) : nativeCollectionSlug ? getOptionalJson<PublicComment[]>(`/api/exhibit-collections/${nativeCollectionSlug}/comments`, []) : collectionMatch ? getOptionalJson<PublicComment[]>(`/api/collections/${collectionMatch[1]}/comments`, []) : Promise.resolve([] as PublicComment[]),
        isProfileRoute ? getJson<PublicProfile>(`/api/users/${encodeURIComponent(profileMatch![1])}`) : Promise.resolve(null),
      ]);
      setState({ site, navigation: navigation.navigation, pages: pages.pages, posts: postsResponse.posts, categories: categories.categories, pieces: piecesResponse.pieces, collections: collectionsResponse.collections, nativeCollections: nativeCollectionsResponse.collections, exhibits: exhibitsResponse.exhibits, searchResults: searchResponse.results, comments: commentsResponse, profile: profileResponse, selectedPost: selectedPost?.post || null, fullPostContent: fullPost?.content || null, selectedPiece: selectedPiece?.piece || null, selectedRender: selectedRender?.render || null, selectedCollection: runtimeCollectionResult?.collection || null, selectedNativeCollection: selectedNativeCollection?.collection || null, selectedExhibit: selectedExhibit?.exhibit || null, runtimeCollectionUnavailable: null, loading: false, error: null });
    } catch {
      setState((current) => ({ ...current, loading: false, error: 'Published content could not be loaded.' }));
    }
  }, [blogCat, blogCategoryMatch?.[1], blogPostMatch?.[1], blogQ, blogSort, collectionMatch?.[1], contentFixture, exhibitMatch?.[1], isAdminAiSettingsRoute, isAdminCategoriesRoute, isAdminCommentsRoute, isAdminExhibitCollectionsRoute, isAdminExhibitsRoute, isAdminFeaturesRoute, isAdminFeedImportsRoute, isAdminFeedSourcesRoute, isAdminFormsRoute, isAdminMediaRoute, isAdminNavigationRoute, isAdminPagesRoute, isAdminPiecesRoute, isAdminPlatformCollectionsRoute, isAdminPlatformConnectionsRoute, isAdminPostsRoute, isAdminPublicCopyRoute, isAdminSiteSettingsRoute, isAdminTrashRoute, isAdminUserProfilesRoute, isCatalogRoute, isLoginRoute, isPortfolioRoute, isProfileRoute, isSearchRoute, isUserSettingsRoute, nativeCollectionSlug, needsPortfolioData, pieceMatch?.[1], profileMatch?.[1], runtimeCollectionSlug, runtimeExhibitSlug, runtimePieceId, runtimePostId, searchQuery, searchSort, searchType]);

  // Public navigation uses document URLs, so load this route once per App mount.
  // Keeping the fetch effect independent from its callback also prevents fresh
  // RegExp match objects from retriggering the load loop on detail routes.
  useEffect(() => { void loadContent(); }, []);
  // Keep the loading/error shell on the same identity projection as the API.
  const title = state.site?.site.title?.trim() || 'Augment Humankind';
  const description = state.site?.site.description || 'A local-first content system.';
  const publicCopy = state.site?.site.publicCopy;
  // PHP footer contract: `© YEAR copyright_line. footer_credit` plus footer
  // navigation. The copyright line falls back to the site title, and the
  // credit comes from the approved public-copy keys; nothing is hardcoded.
  const footerCredit = publicCopyText(publicCopy?.publicArt, ['footer_credit'], publicCopyText(publicCopy?.portfolio, ['footer_credit'], publicCopyText(publicCopy?.publicArt, ['footer_copy'], publicCopyText(publicCopy?.portfolio, ['footer_copy'], ''))));
  useEffect(() => {
    if (readStoredThemePreference(window.localStorage)) return;
    const serverDefault = state.site?.site.defaultThemeMode;
    if (serverDefault) setVisitorThemeMode(serverDefault);
  }, [state.site?.site.defaultThemeMode]);
  const updateVisitorTheme = (preference: ThemePreference) => {
    setVisitorThemeMode(preference);
    writeStoredThemePreference(window.localStorage, preference);
  };
  useEffect(() => {
    const root = document.documentElement;
    const allowedTokens = ['background', 'foreground', 'primary', 'primary_foreground', 'secondary', 'secondary_foreground', 'accent', 'accent_foreground', 'muted', 'muted_foreground', 'destructive', 'destructive_foreground'];
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTokens = () => {
      const effectiveMode = effectiveThemeMode(visitorThemeMode, media.matches);
      root.dataset.themeMode = effectiveMode;
      root.dataset.themePreference = visitorThemeMode;
      const layoutTheme = state.site?.site.theme?.trim().toLowerCase().replace(/[^a-z0-9_-]/giu, '');
      if (layoutTheme) root.dataset.layoutTheme = layoutTheme;
      else delete root.dataset.layoutTheme;
      const tokens = state.site?.site.colors?.[effectiveMode] || {};
      for (const token of allowedTokens) {
        const value = tokens[token];
        const property = `--color-${token.replaceAll('_', '-')}`;
        const safeValue = typeof value === 'string' ? safeThemeToken(value) : null;
        if (safeValue) root.style.setProperty(property, safeValue);
        else root.style.removeProperty(property);
      }
    };
    applyTokens();
    media.addEventListener?.('change', applyTokens);
    return () => {
      media.removeEventListener?.('change', applyTokens);
      delete root.dataset.themeMode;
      delete root.dataset.themePreference;
      delete root.dataset.layoutTheme;
      for (const token of allowedTokens) root.style.removeProperty(`--color-${token.replaceAll('_', '-')}`);
    };
  }, [state.site?.site.colors, visitorThemeMode]);
  const isContactRoute = requestedPath === '/contact';
  const currentPage = isContactRoute ? undefined : state.pages.find((page) => page.url === requestedPath || (pageAliasMatch ? page.slug === pageAliasMatch[1] : false) || (requestedPath === '/' && page.systemKey === 'home'));
  const isNotFound = isContactRoute || (!state.loading && !state.error && requestedPath !== '/' && !currentPage && !isBlogRoute && !isPortfolioRoute && !isSearchRoute && !isProfileRoute && !isLoginRoute && !isUserSettingsRoute && !isRuntimePieceRoute && !isRuntimeCollectionRoute && !isRuntimeExhibitRoute && !isImmersiveImageRoute && !runtimePostId && !isAdminCommentsRoute && !isAdminSiteSettingsRoute && !isAdminPublicCopyRoute && !isAdminNavigationRoute && !isAdminUserProfilesRoute && !isAdminAiSettingsRoute && !isAdminFeaturesRoute && !isAdminPlatformConnectionsRoute && !isAdminPagesRoute && !isAdminPostsRoute && !isAdminMediaRoute && !isAdminFormsRoute && !isAdminPiecesRoute && !isAdminCategoriesRoute && !isAdminTrashRoute && !isAdminFeedSourcesRoute && !isAdminFeedImportsRoute && !isAdminExhibitsRoute && !isAdminExhibitCollectionsRoute && !isAdminPlatformCollectionsRoute);
  const publicNavigation = state.navigation.map((item) => ({ ...item, href: publicHref(item.url) })).filter((item) => item.href);
  const isAdminRoute = isAdminCommentsRoute || isAdminSiteSettingsRoute || isAdminPublicCopyRoute || isAdminNavigationRoute || isAdminUserProfilesRoute || isAdminAiSettingsRoute || isAdminFeaturesRoute || isAdminPlatformConnectionsRoute || isAdminPagesRoute || isAdminPostsRoute || isAdminMediaRoute || isAdminFormsRoute || isAdminPiecesRoute || isAdminCategoriesRoute || isAdminTrashRoute || isAdminFeedSourcesRoute || isAdminFeedImportsRoute || isAdminExhibitsRoute || isAdminExhibitCollectionsRoute || isAdminPlatformCollectionsRoute || isUserSettingsRoute;
  const isolatedRoute = isRuntimePieceRoute
    || (isRuntimeCollectionRoute && (requestedPath.startsWith('/embed/') || searchParams.get('embed') === '1'))
    || isRuntimeExhibitRoute
    || isImmersiveImageRoute || Boolean(runtimePostId);
  const showGlobalHero = requestedPath === '/' || isAdminRoute;

  useEffect(() => {
    const routeTitle = blogPostMatch && state.selectedPost?.title
      ? `${state.selectedPost.title} · ${title}`
      : pieceMatch && state.selectedPiece?.title
        ? `${state.selectedPiece.title} · ${title}`
      : collectionMatch && state.selectedCollection?.name
          ? `${state.selectedCollection.name} · ${title}`
      : (exhibitMatch || runtimeExhibitSlug) && state.selectedExhibit?.title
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
    document.title = currentPage?.meta?.title?.trim() ? currentPage.meta.title.trim() : routeTitle;
  }, [blogCategoryMatch, blogPostMatch, collectionMatch, exhibitMatch, currentPage?.meta?.title, isPortfolioRoute, isProfileRoute, isSearchRoute, nativeCollectionSlug, pieceMatch, requestedPath, runtimeExhibitSlug, state.profile?.user.name, state.selectedCollection?.name, state.selectedExhibit?.title, state.selectedPiece?.title, state.selectedPost?.title, title]);

  useEffect(() => {
    const head = document.head;
    const applyDescription = (value: string) => {
      const existing = head.querySelector('meta[name="description"]');
      if (existing) existing.setAttribute('content', value);
      else {
        const created = document.createElement('meta');
        created.setAttribute('name', 'description');
        created.setAttribute('content', value);
        head.appendChild(created);
      }
    };
    const managedOpenGraph = () => Array.from(head.querySelectorAll('meta[data-page-meta="og"]'));
    if (state.loading || state.error || isAdminRoute || isNotFound || !currentPage) {
      for (const element of managedOpenGraph()) element.remove();
      applyDescription(description);
      return;
    }
    const resolved = computePageMetadata(currentPage.meta, { title, description }, window.location.origin);
    applyDescription(resolved.description);
    const openGraphValues: Array<[string, string | null]> = [
      ['og:title', resolved.ogTitle],
      ['og:description', resolved.ogDescription],
      ['og:image', resolved.ogImage],
    ];
    const managed = managedOpenGraph();
    for (const [property, value] of openGraphValues) {
      const existing = managed.find((element) => element.getAttribute('property') === property);
      if (!value) {
        existing?.remove();
        continue;
      }
      const element = existing || document.createElement('meta');
      element.setAttribute('property', property);
      element.setAttribute('content', value);
      element.setAttribute('data-page-meta', 'og');
      if (!existing) head.appendChild(element);
    }
    return () => { for (const element of head.querySelectorAll('meta[data-page-meta="og"]')) element.remove(); };
  }, [currentPage, description, isAdminRoute, isNotFound, state.error, state.loading, title]);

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
    <div className={`app-shell${isolatedRoute ? ' isolated-app' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {!isolatedRoute && <header className="site-header">
        <a className="brand" href="/" aria-label={`${title} home`}>
          {safeImageUrl(state.site?.site.logo?.light || null) && <span className="brand-logos" aria-hidden="true">
            <img className="brand-logo-light" src={safeImageUrl(state.site!.site.logo!.light)!} alt="" />
            {safeImageUrl(state.site?.site.logo?.dark || null) && <img className="brand-logo-dark" src={safeImageUrl(state.site!.site.logo!.dark)!} alt="" />}
          </span>}
          <span>{title}</span>
        </a>
        <nav aria-label="Primary navigation">
          {publicNavigation.map((item) => (
            <a key={item.id} href={item.href!} aria-current={requestedPath === item.href || (item.href !== '/' && requestedPath.startsWith(`${item.href}/`)) ? 'page' : undefined} target={item.target || undefined} rel={item.target === '_blank' ? 'noreferrer noopener' : undefined}>{item.label}</a>
          ))}
        </nav>
        <AccountControl />
      </header>}
      {!isolatedRoute && <ThemeControl value={visitorThemeMode} onChange={updateVisitorTheme} />}
      <main id="main-content">
        {showGlobalHero && <section className={`hero${isAdminRoute ? ' admin-hero' : ''}`} aria-labelledby="page-title">
          <p className="eyebrow">{publicCopyText(publicCopy?.publicArt, ['site_eyebrow'], publicCopyText(publicCopy?.portfolio, ['site_eyebrow'], 'Local-first rewrite'))}</p>
          <h1 id="page-title">{title}</h1>
          <p className="lede">{description}</p>
          {state.site?.site.cta.label && publicHref(state.site.site.cta.href) && <a className="button" href={publicHref(state.site.site.cta.href)!}>{state.site.site.cta.label}</a>}
        </section>}
        {isAdminRoute && <AdminNavigation path={requestedPath} />}
        {state.loading && <section className={isCatalogRoute ? 'catalog-loading' : undefined} aria-busy="true"><p className="status" role="status">{isCatalogRoute ? 'Loading portfolio items…' : 'Loading public content…'}</p>{isCatalogRoute && <div className="catalog-loading-grid" aria-hidden="true"><span /><span /><span /></div>}</section>}
        {state.error && <div className="error" role="alert"><p>{state.error}</p><button type="button" onClick={() => void loadContent()}>Try again</button></div>}
        {!state.loading && !state.error && isRuntimePieceRoute && <RuntimePieceView render={state.selectedRender} immersive={requestedPath.startsWith('/immersive/')} isolatedRoute />}
        {!state.loading && !state.error && runtimeCollectionSlug && state.runtimeCollectionUnavailable && <RuntimeCollectionUnavailable name={state.runtimeCollectionUnavailable} onRetry={() => void loadContent()} />}
        {!state.loading && !state.error && runtimeCollectionSlug && !state.runtimeCollectionUnavailable && state.selectedCollection && <RuntimeCollectionView collection={state.selectedCollection} pieces={state.pieces} isolated />}
        {!state.loading && !state.error && runtimeCollectionSlug && !state.runtimeCollectionUnavailable && !state.selectedCollection && <RuntimeNativeCollectionView collection={state.selectedNativeCollection} isolated />}
        {!state.loading && !state.error && isRuntimeExhibitRoute && <RuntimeExhibitView exhibit={state.selectedExhibit} isolated />}
        {!state.loading && !state.error && isImmersiveImageRoute && <RuntimeImageView source={decodeImmersiveImageReference(immersiveImageMatch![1])} title={searchParams.get('title') || ''} alt={searchParams.get('alt') || ''} caption={searchParams.get('caption') || ''} description={searchParams.get('description') || ''} />}
        {!state.loading && !state.error && runtimePostId && <EmbedPostView post={state.selectedPost} content={state.fullPostContent} />}
        {!state.loading && !state.error && isSearchRoute && (
          <section className="content-panel search-panel" aria-labelledby="search-heading">
            <div className="section-heading"><p className="eyebrow">Site search</p><h2 id="search-heading">Search</h2></div>
            <form className="search-form" action="/search" method="get" role="search" aria-label="Site search">
              <div className="filter-group">
                <label htmlFor="search-query">Search published content</label>
                <input id="search-query" name="q" type="search" defaultValue={searchQuery} maxLength={200} />
              </div>
              <div className="filter-group">
                <label htmlFor="search-type">Content type</label>
                <select id="search-type" name="type" defaultValue={searchType}>
                  <option value="">All content</option>
                  <option value="posts">Posts</option>
                  <option value="pieces">Pieces</option>
                  <option value="platform-collections">Platform collections</option>
                  <option value="collections">Exhibit collections</option>
                  <option value="exhibits">Exhibits</option>
                  <option value="pages">Pages</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="search-sort">Sort</label>
                <select id="search-sort" name="sort" defaultValue={searchSort}>
                  <option value="newest">Newest first</option>
                  <option value="relevance">Relevance</option>
                </select>
              </div>
              <div className="filter-actions">
                <button className="button" type="submit">Search</button>
                {(searchQuery.trim() !== '' || searchType !== '' || searchSort !== 'newest') && (
                  <a href="/search" className="button secondary-button filter-reset">Reset</a>
                )}
              </div>
            </form>
            {searchQuery.trim() !== '' && (
              <div className="search-controls">
                <nav className="search-type-strip" aria-label="Filter by content type">
                  {[
                    { val: '', label: 'All' },
                    { val: 'posts', label: 'Posts' },
                    { val: 'pieces', label: 'Pieces' },
                    { val: 'platform-collections', label: 'Platform collections' },
                    { val: 'collections', label: 'Exhibit collections' },
                    { val: 'exhibits', label: 'Exhibits' },
                    { val: 'pages', label: 'Pages' },
                  ].map((item) => (
                    <a
                      key={item.val}
                      href={`/search?q=${encodeURIComponent(searchQuery)}${item.val ? `&type=${encodeURIComponent(item.val)}` : ''}${searchSort !== 'newest' ? `&sort=${encodeURIComponent(searchSort)}` : ''}`}
                      className={`search-type-chip${searchType === item.val ? ' search-type-chip-active' : ''}`}
                      aria-current={searchType === item.val ? 'true' : undefined}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
                <div className="search-sort-row">
                  <span className="search-sort-label">Sort:</span>
                  <a
                    href={`/search?q=${encodeURIComponent(searchQuery)}${searchType ? `&type=${encodeURIComponent(searchType)}` : ''}&sort=newest`}
                    className={`search-sort-link${searchSort === 'newest' ? ' search-sort-active' : ''}`}
                    aria-current={searchSort === 'newest' ? 'true' : undefined}
                  >
                    Newest first
                  </a>
                  <a
                    href={`/search?q=${encodeURIComponent(searchQuery)}${searchType ? `&type=${encodeURIComponent(searchType)}` : ''}&sort=relevance`}
                    className={`search-sort-link${searchSort === 'relevance' ? ' search-sort-active' : ''}`}
                    aria-current={searchSort === 'relevance' ? 'true' : undefined}
                  >
                    Relevance
                  </a>
                </div>
              </div>
            )}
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
            {requestedPath === '/blog' && !blogPostMatch && !blogCategoryMatch && (
              <form className="blog-filter-toolbar" action="/blog" method="get" role="search" aria-label="Filter blog posts">
                <div className="filter-group">
                  <label htmlFor="blog-filter-q">Search posts</label>
                  <input id="blog-filter-q" name="q" type="search" defaultValue={blogQ} placeholder="Search posts…" maxLength={200} />
                </div>
                <div className="filter-group">
                  <label htmlFor="blog-filter-cat">Category</label>
                  <select id="blog-filter-cat" name="cat" defaultValue={blogCat}>
                    <option value="">All categories</option>
                    {state.categories.map((category) => (
                      <option key={category.id} value={category.slug}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div className="filter-group">
                  <label htmlFor="blog-filter-sort">Sort</label>
                  <select id="blog-filter-sort" name="sort" defaultValue={blogSort}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="relevance">Relevance</option>
                  </select>
                </div>
                <div className="filter-actions">
                  <button className="button" type="submit">Filter</button>
                  {(blogQ.trim() !== '' || blogCat.trim() !== '' || (blogSort !== 'newest' && blogSort !== '')) && (
                    <a href="/blog" className="button secondary-button filter-reset">Reset</a>
                  )}
                </div>
              </form>
            )}
            {requestedPath === '/blog/feeds' ? <div className="category-list"><article className="page-card"><h3>All posts</h3><p>Subscribe to the complete published-post feed.</p><p><a href="/feed.xml">Atom</a> · <a href="/feed.json">JSON Feed</a> · <a href="/feeds/mf2">h-feed JSON</a></p></article>{state.categories.map((category) => <article className="page-card" key={category.id}><h3>{category.name}</h3><p>{category.publishedPostCount} published posts</p><p><a href={`/blog/category/${category.slug}/feed.xml`}>Atom</a> · <a href={`/blog/category/${category.slug}/feed.json`}>JSON Feed</a></p></article>)}</div> : blogPostMatch ? state.selectedPost ? <article className="post-detail">{safeImageUrl(state.selectedPost.featuredImageUrl) && <img className="content-thumbnail" src={safeImageUrl(state.selectedPost.featuredImageUrl)!} alt={state.selectedPost.title || 'Post'} />}<p className="page-kind">{state.selectedPost.author.name}</p>{state.fullPostContent ? <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(state.fullPostContent) }} /> : <p className="section-content">{state.selectedPost.content}</p>}{state.selectedPost.commentsEnabled && <CommentsView comments={state.comments} endpoint={`/api/posts/${state.selectedPost.id}/comments`} />}<a href="/blog">Back to blog</a></article> : <p className="empty-state">That post is not available.</p> : requestedPath === '/blog/categories' ? <div className="category-list">{state.categories.map((category) => <article className="page-card" key={category.id}><h3><a href={`/blog/category/${category.slug}`}>{category.name}</a></h3><p>{category.publishedPostCount} published posts</p>{category.description && <p>{category.description}</p>}</article>)}</div> : state.posts.length === 0 ? <p className="empty-state">{(blogQ.trim() !== '' || blogCat.trim() !== '' || (blogSort !== 'newest' && blogSort !== '')) ? 'No published posts match your filters.' : 'No published posts are available yet.'}</p> : <div className="page-list">{state.posts.map((post) => <article className="page-card" key={post.id}>{safeImageUrl(post.featuredImageUrl) && <img className="content-thumbnail" src={safeImageUrl(post.featuredImageUrl)!} alt={post.title || 'Post'} loading="lazy" />}<p className="page-kind">{post.categories[0]?.name || 'Post'}</p><h3><a href={`/blog/posts/${post.id}`}>{post.title || 'Untitled post'}</a></h3><p>{post.content.slice(0, 220)}{post.content.length > 220 ? '…' : ''}</p></article>)}</div>}
            {!blogPostMatch && <p className="section-links"><a href="/blog">All posts</a> · <a href="/blog/categories">Categories</a></p>}
          </section>
        )}
        {!state.loading && !state.error && isPortfolioRoute && !isRuntimeCollectionRoute && !isRuntimeExhibitRoute && <PortfolioView path={requestedPath} piece={state.selectedPiece} render={state.selectedRender} collection={state.selectedCollection} nativeCollection={state.selectedNativeCollection} exhibit={state.selectedExhibit} pieces={state.pieces} collections={state.collections} nativeCollections={state.nativeCollections} exhibits={state.exhibits} comments={state.comments} categories={state.categories} copy={publicCopy?.portfolio} />}
        {!state.loading && !state.error && isNotFound && (
          <section className="content-panel" aria-labelledby="not-found-heading">
            <div className="section-heading"><p className="eyebrow">404</p><h2 id="not-found-heading">Page not found</h2></div>
            <p className="empty-state">That public URL does not match a published page.</p>
            <a className="button" href="/">Return home</a>
          </section>
        )}
        {!state.loading && !state.error && currentPage && !isNotFound && !isBlogRoute && !isPortfolioRoute && !isSearchRoute && !isProfileRoute && !isLoginRoute && !isUserSettingsRoute && !isRuntimePieceRoute && !isRuntimeCollectionRoute && !isRuntimeExhibitRoute && !isImmersiveImageRoute && !runtimePostId && !isAdminRoute && (
          <section className="content-panel page-content-panel" aria-labelledby="page-content-title">
            <article className="page-detail">
              <p className="page-kind">{currentPage.navLabel || currentPage.systemKey || 'Page'}</p>
              <h2 id="page-content-title">{currentPage.title}</h2>
              {currentPage.description && <p>{currentPage.description}</p>}
              {currentPage.sections.length === 0 ? <p className="empty-state">This page has no published sections yet.</p> : <ManagedPageSections sections={currentPage.sections} />}
            </article>
          </section>
        )}
      </main>
      {!isAdminRoute && !isolatedRoute && <ThemeRuntimeFrame runtime={state.site?.site.themeRuntime} theme={state.site?.site.theme} />}
      {!isolatedRoute && <footer className="site-footer"><div className="site-footer-text">&copy; {new Date().getFullYear()} {title}{footerCredit ? `. ${footerCredit}` : ''}</div><nav aria-label="Footer navigation">{publicNavigation.map((item) => (
            <a key={item.id} href={item.href!} target={item.target || undefined} rel={item.target === '_blank' ? 'noreferrer noopener' : undefined}>{item.label}</a>
          ))}</nav></footer>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
