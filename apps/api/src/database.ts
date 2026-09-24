import { randomUUID } from 'node:crypto';
import type { DatabaseConfig } from './config.js';
import type { CompatConnection, CompatQuery } from './postgres-compat.js';
import { buildCollectionArtifactArchive, buildPieceArtifactArchive, type ArtifactMedia, type PieceArtifact } from './artifact-export.js';
import type { ArchiveFile } from './archive.js';
import { likePattern, parseSearchQuery, snippet } from './search.js';
import type { AuthRepository, AuthUser } from './auth.js';
import { createHash } from 'node:crypto';
import { resolvePieceEngine } from './piece-engine.js';

export type QueryableDatabase = { query: CompatQuery; getConnection?: () => Promise<CompatConnection> };

type SiteSettingsRow = Record<string, unknown>;
type NavigationRow = Record<string, unknown>;
type PageRow = Record<string, unknown>;
type PageSectionRow = Record<string, unknown>;
type PostRow = Record<string, unknown>;
type CategoryRow = Record<string, unknown>;
type ArtPieceRow = Record<string, unknown>;
type ArtPieceVersionRow = Record<string, unknown>;
type PlatformCollectionRow = Record<string, unknown>;
type CollectionItemRow = Record<string, unknown>;
type MediaAssetRow = Record<string, unknown>;
type ExhibitRow = Record<string, unknown>;
type ExhibitMediaRow = Record<string, unknown>;
type StarterTemplateRow = Record<string, unknown>;

const PUBLIC_SITE_TITLE = 'Augment Humankind';
const FALLBACK_PUBLIC_NAVIGATION = [
  ['Home', '/', null],
  ['Services', '/services', null],
  ['Notes', '/notes', null],
  ['Blog', '/blog', null],
  ['Contact', '/contact', null],
  ['Portfolio', '/portfolio', null],
] as const;

export type CommentTarget = {
  itemType: 'post' | 'art_piece' | 'exhibit' | 'collection';
  itemId: number;
  postId: number | null;
};

export type CommentWrite = {
  id: number;
  author_name: string;
  content: string;
  created_at: string;
  can_manage: boolean;
};

export type PostWriteInput = {
  title: string;
  content: string;
  contentFormat: 'plain' | 'html';
  status: 'draft' | 'published' | 'scheduled';
  scheduledAt: Date | null;
  featuredImageUrl: string | null;
};

export type PostSectionWriteInput = {
  heading: string | null;
  content: string;
  wrapperClass: string | null;
  sortOrder: number;
};

export type PageWriteInput = {
  authorUserId?: string | null;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  template: 'standard';
  navLabel: string | null;
  showInNav: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  sortOrder: number;
  expectedUpdatedAt?: string | null;
};

export type PageSectionWriteInput = {
  heading: string | null;
  content: string;
  wrapperClass: string | null;
  sectionKind: 'content' | 'form';
  formId: number | null;
  sortOrder: number;
};

export type SiteSettingsWriteInput = {
  siteTitle: string;
  heroSubheading: string;
  canonicalPublicUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  logoUrl: string | null;
  logoDarkUrl: string | null;
  logoLayout: string;
  theme: string;
  palette: string;
  defaultThemeMode: string;
};

const featureRegistry = [
  ['pieces', 'Art Pieces', 'pieces', []],
  ['platform_collections', 'Platform Collections', 'pieces', ['pieces']],
  ['media_models', '3D Models', 'pieces', []],
  ['immersive_hand_nav', 'Spatial Hand Navigation', 'pieces', ['pieces']],
  ['media_audio', 'Audio Files', 'pieces', []],
  ['exhibits', 'Exhibits', 'exhibits', []],
  ['exhibit_collections', 'Exhibit Collections', 'exhibits', ['exhibits']],
  ['blog', 'Blog', 'blog', []],
  ['ai', 'AI', 'ai', []],
  ['ai_pieces_code', 'Piece code generation', 'ai', ['ai', 'pieces']],
  ['ai_pieces_p5', 'P5.js', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_pieces_c2', 'C2.js', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_pieces_c2_interactive', 'C2.js Interactive', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_pieces_three', 'Three.js', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_pieces_svg', 'SVG', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_pieces_aframe', 'A-Frame', 'ai', ['ai', 'ai_pieces_code']],
  ['ai_theme', 'Theme generation', 'ai', ['ai']],
  ['ai_alt_text', 'Image descriptions', 'ai', ['ai']],
  ['ai_editor', 'Editor AI', 'ai', ['ai']],
  ['ai_text_pages', 'Pages', 'ai', ['ai', 'ai_editor']],
  ['ai_text_blog', 'Blog text tools', 'ai', ['ai', 'ai_editor']],
  ['ai_text_exhibits', 'Exhibit text tools', 'ai', ['ai', 'ai_editor']],
  ['ai_text_platform_collections', 'Collection text tools', 'ai', ['ai', 'ai_editor']],
  ['ai_text_media', 'Media text tools', 'ai', ['ai', 'ai_editor']],
] as const;

const featureDescriptions: Record<string, string> = {
  pieces: 'Manual creation, versions, and forks for platform art pieces.',
  platform_collections: 'Collections of art pieces and media.',
  media_models: 'Allow OBJ, GLTF, and GLB uploads and their use in pieces.',
  immersive_hand_nav: 'Allow opt-in stabilized hand navigation in immersive rooms.',
  media_audio: 'Allow MP3, OGG, and WAV uploads for artwork audio.',
  exhibits: 'Native exhibits with ordered carousel media.',
  exhibit_collections: 'Curated groups of exhibits.',
  blog: 'Posts, blog categories, and external feed import.',
  ai: 'Master switch for every AI capability.',
  ai_pieces_code: 'AI piece-code generation and refinement.',
  ai_pieces_p5: 'AI generation for P5.js canvas pieces.',
  ai_pieces_c2: 'AI generation and refinement for C2.js pieces.',
  ai_pieces_c2_interactive: 'AI generation for interactive C2.js pieces.',
  ai_pieces_three: 'AI generation and refinement for Three.js pieces.',
  ai_pieces_svg: 'AI generation and refinement for SVG pieces.',
  ai_pieces_aframe: 'AI generation and refinement for A-Frame pieces.',
  ai_theme: 'AI assistance for site theme CSS, JavaScript, and HTML.',
  ai_alt_text: 'AI-generated image descriptions.',
  ai_editor: 'Master switch for editor text-improvement tools.',
  ai_text_pages: 'Text improvement in page editors.',
  ai_text_blog: 'Text improvement in post editors.',
  ai_text_exhibits: 'Text improvement in exhibit editors.',
  ai_text_platform_collections: 'Text improvement in collection editors.',
  ai_text_media: 'Text improvement in the media library.',
};

type FeatureDefinition = { key: string; label: string; description: string; group: string; requires: string[] };
const featureDefinitions: FeatureDefinition[] = featureRegistry.map(([key, label, group, requires]) => ({
  key, label, description: featureDescriptions[key] || '', group, requires: [...requires],
}));

function storedFeatureEnabled(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['false', '0', 'off', 'no'].includes(normalized)) return false;
    if (['true', '1', 'on', 'yes'].includes(normalized)) return true;
  }
  // Legacy settings fail open when a value cannot be interpreted safely.
  return true;
}

function effectiveFeatureEnabled(key: string, stored: Record<string, unknown>, visiting = new Set<string>()): boolean {
  const definition = featureDefinitions.find((item) => item.key === key);
  // The legacy helper fails open for unknown keys. Only registered keys can be
  // persisted by the admin API, while an unregistered gate must not hide
  // existing content during a rolling rewrite deployment.
  if (!definition) return true;
  if (visiting.has(key)) return false;
  const nextVisiting = new Set(visiting).add(key);
  return storedFeatureEnabled(stored[key]) && definition.requires.every((parent) => effectiveFeatureEnabled(parent, stored, nextVisiting));
}

function publicCopyValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (typeof value === 'string') return value.slice(0, 2_000);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.slice(0, 100).map((item) => publicCopyValue(item, depth + 1)).filter((item) => item !== undefined);
  if (!value || typeof value !== 'object') return undefined;
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value).slice(0, 100)) {
    if (/password|secret|token|credential|api[_-]?key|private/i.test(key)) continue;
    const safe = publicCopyValue(item, depth + 1);
    if (safe !== undefined) output[key.slice(0, 100)] = safe;
  }
  return output;
}

export type UserProfileWriteInput = {
  name: string | null;
  bio: string | null;
  website: string | null;
};

export type UserStyleWriteInput = {
  theme: string | null;
  palette: string | null;
  colors: Record<string, string | null>;
};

const userStyleColumns = [
  'theme', 'palette', 'color_background', 'color_foreground',
  'color_background_dark', 'color_foreground_dark', 'color_primary',
  'color_primary_foreground', 'color_secondary', 'color_secondary_foreground',
  'color_accent', 'color_accent_foreground', 'color_muted',
  'color_muted_foreground', 'color_destructive', 'color_destructive_foreground',
] as const;

export type CategoryScope = 'blog' | 'portfolio';

export type CategoryWriteInput = {
  scope: CategoryScope;
  name: string;
  slug: string | null;
  description: string | null;
};

export type TrashItemType = 'page' | 'exhibit' | 'art-medium' | 'category' | 'collection' | 'media' | 'media_asset' | 'post' | 'comment';
export type TrashItem = { type: TrashItemType; id: number; label: string; deletedAt: string | null };

export type FeedSource = {
  id: number;
  name: string;
  authorName: string | null;
  username: string | null;
  bio: string | null;
  imageUrl: string | null;
  siteUrl: string | null;
  feedUrl: string;
  cadence: string;
  enabled: boolean;
  profilePhotoUrl: string | null;
  lastFetchedAt: string | null;
  nextFetchAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  itemsImported: number;
};

export type FeedSourceWriteInput = {
  name: string;
  authorName: string | null;
  username: string | null;
  bio: string | null;
  imageUrl: string | null;
  siteUrl: string | null;
  feedUrl: string;
  cadence: 'hourly' | 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
  profilePhotoUrl: string | null;
};

export type PendingFeedImport = {
  seenId: number;
  sourceId: number;
  sourceName: string;
  title: string;
  content: string;
  contentText: string;
  guid: string;
  sourceUrl: string | null;
  authorName: string | null;
  publishedAt: string | null;
};

const trashTable: Record<TrashItemType, { table: string; scope?: CategoryScope }> = {
  page: { table: 'pages' },
  exhibit: { table: 'exhibits' },
  'art-medium': { table: 'categories', scope: 'portfolio' },
  category: { table: 'categories', scope: 'blog' },
  collection: { table: 'collections' },
  media: { table: 'media_files' },
  media_asset: { table: 'media_assets' },
  post: { table: 'posts' },
  comment: { table: 'comments' },
};

export type FormWriteInput = {
  formKey: string;
  title: string;
  description: string | null;
  formType: 'email' | 'newsletter';
  status: 'active' | 'inactive';
  submitLabel: string;
  successMessage: string | null;
  recipientEmail: string | null;
};

export type FormFieldWriteInput = {
  fieldKey: string;
  label: string;
  fieldType: 'text' | 'email' | 'textarea' | 'select' | 'checkbox';
  helpText: string | null;
  placeholder: string | null;
  options: FormOption[];
  isRequired: boolean;
  sortOrder: number;
};

export type FormOption = { value: string; label: string };

export type ExhibitWriteInput = {
  title: string;
  artistName: string | null;
  slug: string | null;
  year: string | null;
  medium: string | null;
  dimensions: string | null;
  description: string | null;
  placardNotes: string | null;
  thumbnailType: 'upload' | 'link' | null;
  thumbnailValue: string | null;
  commentsEnabled: boolean;
  status: 'active' | 'draft' | 'archived';
  sortOrder: number;
  collectionIds?: number[];
  mediaItems?: ExhibitMediaWriteInput[];
};

export type ExhibitMediaWriteInput = {
  mediaKind: 'image' | 'video' | 'iframe' | 'content' | 'model';
  mediaFileId: number | null;
  posterMediaFileId: number | null;
  iframeHtml: string | null;
  altText: string | null;
  title: string | null;
  caption: string | null;
  contentHtml: string | null;
  contentWrapperClass: string | null;
};

export type ExhibitCollectionWriteInput = {
  name: string;
  slug: string | null;
  description: string | null;
  thumbnailType: 'upload' | 'link' | null;
  thumbnailValue: string | null;
  commentsEnabled: boolean;
  status: 'active' | 'draft' | 'archived';
  sortOrder: number;
  exhibitIds: number[];
};

export type PlatformCollectionWriteInput = {
  name: string;
  slug: string | null;
  description: string | null;
  artistStatement: string | null;
  biography: string | null;
  rows: number;
  cols: number;
  iframeCode: string | null;
  thumbnailUrl: string | null;
  commentsEnabled: boolean;
  status: 'active' | 'draft' | 'archived';
  sortOrder: number;
  items: Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number; sortOrder: number }>;
};

export type ArtPieceCodeInput = {
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
};

export type ArtPieceWriteInput = {
  title: string;
  prompt: string | null;
  engine: string;
  status: 'active' | 'draft';
  thumbnailUrl: string | null;
  description: string | null;
  commentsEnabled: boolean;
  sortOrder: number;
  generationVendor?: string | null;
  generationModel?: string | null;
  generationAttemptCount?: number;
  code: ArtPieceCodeInput | null;
  mediaRefs?: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>;
};

export type ArtPieceVersionWriteInput = {
  prompt: string;
  engine: string;
  code: ArtPieceCodeInput;
  notes: string | null;
  generationVendor?: string | null;
  generationModel?: string | null;
  generationMode?: string | null;
  generationAttemptCount?: number;
  sonicParams?: unknown | null;
  cameraOverlay?: string | number | null;
  cameraPlacement?: string | null;
  isDraftAttempt?: boolean;
  attemptSequenceToken?: string | null;
  aiProfileId?: number | null;
  aiPersonaId?: number | null;
  expectedVersionNumber?: number;
  mediaRefs?: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>;
};

export type BinaryMedia = {
  metadata: {
    id: number;
    mimeType: string;
    byteSize: number;
    filename?: string | null;
    url?: string | null;
    title?: string | null;
    altText?: string | null;
    uploadedAt?: string | null;
    createdAt?: string | null;
  };
  data: Uint8Array;
};

export type PublicArtPieceRender = {
  id: number;
  title: string;
  versionNumber: number;
  engine: string | null;
  cameraOverlay: boolean;
  handControl: boolean;
  cameraPlacement: 'background' | 'overlay';
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
  media: Array<{
    id: number;
    filename: string;
    mimeType: string;
    url: string;
  }>;
};

export type ThemeCode = {
  themeName: string;
  label: string;
  css: string;
  js: string;
  html: string;
  hasDefaults: boolean;
  isBuiltin: boolean;
};

export type AuditEvent = {
  eventType?: string;
  scope: string;
  targetType?: string | null;
  targetId?: string | number | null;
  outcome: string;
  httpStatus: number;
  metadata: Record<string, number | string | boolean | null>;
};

function plainTextContent(value: unknown): string {
  if (value == null) return '';
  return String(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function slugify(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 160);
}

function nullableString(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  return value == null || String(value).trim() === '' ? null : String(value);
}

// Stored `options_json` accepts both legacy string arrays (value = label) and
// the legacy object shape with distinct `value`/`label` properties. MySQL
// delivers the value as a JSON string while PostgreSQL `jsonb` delivers an
// already-parsed array; both are normalized here. Reads return normalized
// ordered pairs; malformed, blank, duplicate, and over-limit entries are
// deterministically rejected rather than surfaced.
function parseOptions(value: unknown): FormOption[] {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    if (value.trim() === '') return [];
    try {
      parsed = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const options: FormOption[] = [];
  const seen = new Set<string>();
  for (const item of parsed) {
    if (options.length >= 100) break;
    let option: FormOption | null = null;
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed && trimmed.length <= 255) option = { value: trimmed, label: trimmed };
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const record = item as Record<string, unknown>;
      const optionValue = typeof record.value === 'string' ? record.value.trim() : '';
      const optionLabel = typeof record.label === 'string' ? record.label.trim() : '';
      if (optionValue && optionLabel && optionValue.length <= 255 && optionLabel.length <= 255) option = { value: optionValue, label: optionLabel };
    }
    if (option && !seen.has(option.value)) {
      seen.add(option.value);
      options.push(option);
    }
  }
  return options;
}

function publicPost(row: PostRow, categories: Array<{ name: string; slug: string }> = []) {
  return {
    id: Number(row.id),
    author: {
      name: String(row.author_name ?? ''),
      imageUrl: nullableString(row, 'author_image_url'),
    },
    title: String(row.title ?? ''),
    content: plainTextContent(row.content_text ?? row.content),
    contentFormat: 'plain',
    sourceUrl: nullableString(row, 'source_canonical_url'),
    featuredImageUrl: nullableString(row, 'featured_image_url'),
    createdAt: row.created_at == null ? null : String(row.created_at),
    categories,
    commentCount: row.comment_count == null ? 0 : Number(row.comment_count),
    reactionCount: row.reaction_count == null ? 0 : Number(row.reaction_count),
    commentsEnabled: Boolean(row.comments_enabled),
  };
}

function publicVersion(row: ArtPieceVersionRow) {
  let sonicParams: unknown = null;
  if (row.sonic_params != null) {
    try { sonicParams = typeof row.sonic_params === 'string' ? JSON.parse(row.sonic_params) : row.sonic_params; } catch { sonicParams = null; }
  }
  const engineResolution = resolvePieceEngine({ engine: row.engine, htmlCode: row.html_code, generatedCode: row.generated_code });
  return {
    id: Number(row.id),
    artPieceId: Number(row.art_piece_id),
    versionNumber: Number(row.version_number ?? 0),
    prompt: row.prompt == null ? null : String(row.prompt),
    engine: engineResolution.engine,
    engineResolution,
    generationMode: row.generation_mode == null ? null : String(row.generation_mode),
    generationVendor: row.generation_vendor == null ? null : String(row.generation_vendor),
    generationModel: row.generation_model == null ? null : String(row.generation_model),
    aiProfileName: row.ai_profile_name == null ? null : String(row.ai_profile_name),
    aiPersonaName: row.ai_persona_name == null ? null : String(row.ai_persona_name),
    sonicParams,
    validationStatus: row.validation_status == null ? null : String(row.validation_status),
    createdAt: row.created_at == null ? null : String(row.created_at),
  };
}

function publicArtPiece(
  row: ArtPieceRow,
  categories: Array<{ id: number; name: string; slug: string }> = [],
  versions: ArtPieceVersionRow[] = [],
) {
  const currentVersionId = Number(row.current_version_id ?? 0);
  const currentRow = versions.find((version) => Number(version.id) === currentVersionId) || versions[0];
  const engineResolution = resolvePieceEngine({
    engine: row.engine ?? currentRow?.engine,
    htmlCode: currentRow?.html_code,
    generatedCode: currentRow?.generated_code,
  });
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    description: plainTextContent(row.description),
    engine: engineResolution.engine,
    engineResolution,
    status: String(row.status ?? 'active'),
    thumbnailUrl: nullableString(row, 'thumbnail_url'),
    thumbnailAltText: nullableString(row, 'thumbnail_alt_text'),
    sortOrder: Number(row.sort_order ?? 0),
    commentsEnabled: Boolean(row.comments_enabled),
    categories,
    versionCount: versions.length,
    currentVersion: currentRow ? publicVersion(currentRow) : null,
    createdAt: row.created_at == null ? null : String(row.created_at),
    updatedAt: row.updated_at == null ? null : String(row.updated_at),
  };
}

function publicCollection(row: PlatformCollectionRow, itemCount = 0, items?: CollectionItemRow[]) {
  return {
    id: Number(row.id),
    slug: String(row.slug ?? ''),
    name: String(row.name ?? ''),
    description: plainTextContent(row.description),
    artistStatement: plainTextContent(row.artist_statement),
    biography: plainTextContent(row.biography),
    rows: row.rows == null ? null : Number(row.rows),
    cols: row.cols == null ? null : Number(row.cols),
    thumbnailUrl: nullableString(row, 'thumbnail_url'),
    sortOrder: Number(row.sort_order ?? 0),
    commentsEnabled: Boolean(row.comments_enabled),
    itemCount,
    ...(items ? { items: items.map(publicCollectionItem) } : {}),
  };
}

function publicCollectionItem(row: CollectionItemRow) {
  return {
    itemType: String(row.item_type ?? ''),
    itemId: Number(row.item_id),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function publicExhibitCollection(row: Record<string, unknown>, exhibits: ExhibitRow[] = [], exhibitCountOverride?: number, includeRichContent = false) {
  return {
    id: Number(row.id), slug: String(row.slug ?? ''), name: String(row.name ?? ''),
    description: plainTextContent(row.description), thumbnailType: nullableString(row, 'thumbnail_type'),
    thumbnailValue: nullableString(row, 'thumbnail_value'), sortOrder: Number(row.sort_order ?? 0),
    commentsEnabled: Boolean(row.comments_enabled), exhibitCount: exhibitCountOverride ?? exhibits.length,
    firstActiveExhibitThumbnailType: nullableString(row, 'first_active_exhibit_thumbnail_type'),
    firstActiveExhibitThumbnailValue: nullableString(row, 'first_active_exhibit_thumbnail_value'),
    ...(includeRichContent ? { descriptionHtml: nullableString(row, 'description') } : {}),
    exhibits: exhibits.map((exhibit) => publicExhibit(exhibit, [], includeRichContent)),
  };
}

function publicExhibit(row: ExhibitRow, items: ExhibitMediaRow[] = [], includeRichContent = false) {
  return {
    id: Number(row.id),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    artistName: nullableString(row, 'artist_name'),
    year: row.year == null ? null : String(row.year),
    medium: nullableString(row, 'medium'),
    dimensions: nullableString(row, 'dimensions'),
    description: plainTextContent(row.description),
    placardNotes: plainTextContent(row.placard_notes),
    thumbnailType: nullableString(row, 'thumbnail_type'),
    thumbnailValue: nullableString(row, 'thumbnail_value'),
    status: String(row.status ?? 'active'),
    commentsEnabled: Boolean(row.comments_enabled),
    sortOrder: Number(row.sort_order ?? 0),
    ...(includeRichContent ? { descriptionHtml: nullableString(row as Record<string, unknown>, 'description'), placardNotesHtml: nullableString(row as Record<string, unknown>, 'placard_notes') } : {}),
    items: items.map((item) => ({
      id: Number(item.id),
      mediaKind: String(item.media_kind ?? ''),
      mediaFileId: item.media_file_id == null ? null : Number(item.media_file_id),
      posterMediaFileId: item.poster_media_file_id == null ? null : Number(item.poster_media_file_id),
      altText: nullableString(item, 'alt_text'),
      title: nullableString(item, 'title'),
      caption: nullableString(item, 'caption'),
      iframeHtml: nullableString(item, 'iframe_html'),
      contentHtml: item.content_html == null ? null : String(item.content_html),
      contentWrapperClass: nullableString(item, 'content_wrapper_class'),
      sortOrder: Number(item.sort_order ?? 0),
    })),
  };
}

function publicMediaAsset(row: MediaAssetRow) {
  return {
    id: Number(row.id),
    url: nullableString(row, 'url'),
    filename: String(row.filename ?? ''),
    mimeType: String(row.mime_type ?? 'application/octet-stream'),
    byteSize: Number(row.byte_size ?? 0),
    altText: nullableString(row, 'alt_text'),
    title: nullableString(row, 'title'),
    uploadedAt: row.uploaded_at == null ? null : String(row.uploaded_at),
  };
}

export interface PublicPostsOptions {
  limit?: number;
  offset?: number;
  q?: string;
  cat?: string;
  sort?: 'newest' | 'oldest' | 'relevance';
}

export class PublicReadRepository implements AuthRepository {
  constructor(private readonly database: QueryableDatabase) {}

  async findUserById(userId: string): Promise<AuthUser | null> {
    const [rows] = await this.database.query(
      `SELECT id, name, username, role
         FROM users
        WHERE id = ? AND status = 'active'
        LIMIT 1`,
      [userId],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      name: row.name == null ? null : String(row.name),
      username: row.username == null ? null : String(row.username),
      role: String(row.role ?? 'member'),
    };
  }

  async findUserBySessionHash(sessionHash: string): Promise<AuthUser | null> {
    const [rows] = await this.database.query(
      `SELECT u.id, u.name, u.username, u.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.session_token = ?
          AND s.expires > CURRENT_TIMESTAMP(3)
          AND u.status = 'active'
        LIMIT 1`,
      [sessionHash],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      name: row.name == null ? null : String(row.name),
      username: row.username == null ? null : String(row.username),
      role: String(row.role ?? 'member'),
    };
  }

  async findOrCreateEmailUser(email: string, role: 'member' | 'admin' = 'member'): Promise<AuthUser> {
    const [existingRows] = await this.database.query('SELECT id, name, username, role FROM users WHERE email = ? AND status = \'active\' LIMIT 1', [email]);
    const existing = (Array.isArray(existingRows) ? existingRows[0] : undefined) as Record<string, unknown> | undefined;
    if (existing) return { id: String(existing.id), name: existing.name == null ? null : String(existing.name), username: existing.username == null ? null : String(existing.username), role: String(existing.role ?? 'member') };
    const id = randomUUID();
    const username = `member-${id.slice(0, 12)}`;
    await this.database.query(
      `INSERT INTO users (id, name, username, email, role, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'active', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [id, email, username, email, role],
    );
    return { id, name: email, username, role };
  }

  async findOrCreateOAuthUser(input: { provider: string; providerSubject: string; email: string | null; name: string; image: string | null; role: 'member' | 'admin' }): Promise<AuthUser> {
    const [accountRows] = await this.database.query('SELECT user_id FROM accounts WHERE provider = ? AND provider_account_id = ? LIMIT 1', [input.provider, input.providerSubject]);
    const account = (Array.isArray(accountRows) ? accountRows[0] : undefined) as Record<string, unknown> | undefined;
    let userId = account?.user_id == null ? '' : String(account.user_id);
    if (!userId && input.email) {
      const [emailRows] = await this.database.query('SELECT id FROM users WHERE email = ? AND status = \'active\' LIMIT 1', [input.email]);
      const existing = (Array.isArray(emailRows) ? emailRows[0] : undefined) as Record<string, unknown> | undefined;
      userId = existing?.id == null ? '' : String(existing.id);
    }
    if (!userId) {
      userId = randomUUID();
      const base = `${input.provider}-${input.providerSubject}`.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 220) || `member-${userId.slice(0, 12)}`;
      await this.database.query(`INSERT INTO users
        (id, name, username, email, image, role, status, last_login_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'active', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [userId, input.name || 'Member', base, input.email, input.image, input.role]);
    } else {
      await this.database.query(`UPDATE users SET name = COALESCE(NULLIF(?, ''), name), image = COALESCE(NULLIF(?, ''), image), last_login_at = CURRENT_TIMESTAMP(3), updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND status = 'active'`, [input.name, input.image, userId]);
      if (input.role === 'admin') await this.database.query("UPDATE users SET role = 'admin', updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND status = 'active'", [userId]);
    }
    await this.database.query('INSERT IGNORE INTO accounts (user_id, type, provider, provider_account_id) VALUES (?, ?, ?, ?)', [userId, 'oauth', input.provider, input.providerSubject]);
    const user = await this.findUserById(userId);
    if (!user) throw new Error('oauth_user_unavailable');
    return user;
  }

  async issueVerificationToken(identifier: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.database.query('DELETE FROM verification_tokens WHERE identifier = ?', [identifier]);
    await this.database.query('INSERT INTO verification_tokens (identifier, token, expires) VALUES (?, ?, ?)', [identifier, tokenHash, expiresAt]);
  }

  async consumeRateLimit(scope: string, subject: string, limit: number, windowMs: number): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
    const boundedWindowMs = Math.max(1_000, Math.min(Math.trunc(windowMs), 86_400_000));
    if (this.database.getConnection) {
      const connection = await this.database.getConnection();
      try {
        await connection.query('INSERT IGNORE INTO rewrite_rate_limits (scope, subject, window_started_at, request_count) VALUES (?, ?, CURRENT_TIMESTAMP(3), 0)', [scope, subject]);
        await connection.beginTransaction();
        const [rows] = await connection.query('SELECT window_started_at, request_count FROM rewrite_rate_limits WHERE scope = ? AND subject = ? FOR UPDATE', [scope, subject]);
        const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
        const rawStartedAt = row?.window_started_at;
        const startedAt = rawStartedAt instanceof Date ? rawStartedAt.getTime() : typeof rawStartedAt === 'string' ? Date.parse(rawStartedAt) : Number.NaN;
        const expired = !row || !Number.isFinite(startedAt) || Date.now() - startedAt >= boundedWindowMs;
        const count = Number(row?.request_count ?? 0);
        const allowed = expired || count < limit;
        if (!row) {
          throw new Error('rate_limit_row_unavailable');
        } else if (expired) {
          await connection.query('UPDATE rewrite_rate_limits SET window_started_at = CURRENT_TIMESTAMP(3), request_count = 1 WHERE scope = ? AND subject = ?', [scope, subject]);
        } else if (allowed) {
          await connection.query('UPDATE rewrite_rate_limits SET request_count = request_count + 1 WHERE scope = ? AND subject = ?', [scope, subject]);
        }
        await connection.commit();
        return { allowed, retryAfterSeconds: Math.max(1, Math.ceil(((expired ? Date.now() : startedAt) + boundedWindowMs - Date.now()) / 1000)) };
      } catch (error) {
        await connection.rollback().catch(() => undefined);
        throw error;
      } finally {
        connection.release();
      }
    }
    const cutoffOffsetMicros = -boundedWindowMs * 1_000;
    const [changeResult] = await this.database.query(
      `INSERT INTO rewrite_rate_limits (scope, subject, window_started_at, request_count)
       VALUES (?, ?, CURRENT_TIMESTAMP(3), 1)
       ON DUPLICATE KEY UPDATE
         request_count = IF(window_started_at <= TIMESTAMPADD(MICROSECOND, ?, CURRENT_TIMESTAMP(3)), 1, IF(request_count < ?, request_count + 1, request_count)),
         window_started_at = IF(window_started_at <= TIMESTAMPADD(MICROSECOND, ?, CURRENT_TIMESTAMP(3)), CURRENT_TIMESTAMP(3), window_started_at)`,
      [scope, subject, cutoffOffsetMicros, limit, cutoffOffsetMicros],
    );
    const [rows] = await this.database.query('SELECT window_started_at, request_count FROM rewrite_rate_limits WHERE scope = ? AND subject = ? LIMIT 1', [scope, subject]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    const startedAt = row?.window_started_at instanceof Date ? row.window_started_at.getTime() : Date.now();
    const count = Number(row?.request_count ?? 0);
    const retryAfterSeconds = Math.max(1, Math.ceil((startedAt + boundedWindowMs - Date.now()) / 1000));
    return { allowed: Number((changeResult as { affectedRows?: number }).affectedRows ?? 0) > 0 && count <= limit, retryAfterSeconds };
  }

  async consumeVerificationToken(tokenHash: string, context: 'member' | 'admin'): Promise<string | null> {
    await this.database.query('DELETE FROM verification_tokens WHERE expires < CURRENT_TIMESTAMP(3)');
    const claimedToken = `consumed:${tokenHash}`;
    const [claimResult] = await this.database.query(
      'UPDATE verification_tokens SET token = ? WHERE token = ? AND expires > CURRENT_TIMESTAMP(3)',
      [claimedToken, tokenHash],
    );
    if (Number((claimResult as { affectedRows?: number }).affectedRows ?? 0) !== 1) return null;
    const [rows] = await this.database.query('SELECT identifier FROM verification_tokens WHERE token = ? LIMIT 1', [claimedToken]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    const [email, rowContext] = String(row.identifier).split('|');
    if (!email || rowContext !== context) {
      await this.database.query('UPDATE verification_tokens SET token = ? WHERE token = ?', [tokenHash, claimedToken]);
      return null;
    }
    await this.database.query('DELETE FROM verification_tokens WHERE identifier = ? AND token = ?', [String(row.identifier), claimedToken]);
    return email;
  }

  async userSettings(userId: string) {
    const [rows] = await this.database.query(
      `SELECT id, name, username, image, bio, website
         FROM users
        WHERE id = ? AND status = 'active'
        LIMIT 1`,
      [userId],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      name: nullableString(row, 'name'),
      username: nullableString(row, 'username'),
      image: nullableString(row, 'image'),
      bio: plainTextContent(row.bio),
      website: nullableString(row, 'website'),
    };
  }

  async updateUserProfile(userId: string, input: UserProfileWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE users
          SET name = ?, bio = ?, website = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND status = 'active'`,
      [input.name, input.bio, input.website, userId],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  private async availableUserStyleColumns(): Promise<string[]> {
    const [rows] = await this.database.query('SHOW COLUMNS FROM users');
    const available = new Set((Array.isArray(rows) ? rows : []).map((row) => String((row as Record<string, unknown>).Field ?? '')));
    return userStyleColumns.filter((column) => available.has(column));
  }

  async userStyleSettings(userId: string): Promise<Record<string, string | null>> {
    const columns = await this.availableUserStyleColumns();
    if (columns.length === 0) return {};
    const [rows] = await this.database.query(`SELECT ${columns.join(', ')} FROM users WHERE id = ? AND status = 'active' LIMIT 1`, [userId]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return {};
    return Object.fromEntries(columns.map((column) => [column, nullableString(row, column)]));
  }

  async updateUserStyle(userId: string, input: UserStyleWriteInput): Promise<'updated' | 'unavailable' | 'not_found'> {
    const columns = await this.availableUserStyleColumns();
    if (columns.length === 0) return 'unavailable';
    const [userRows] = await this.database.query('SELECT id FROM users WHERE id = ? AND status = \'active\' LIMIT 1', [userId]);
    if (!Array.isArray(userRows) || userRows.length === 0) return 'not_found';
    const values: Record<string, string | null> = { theme: input.theme, palette: input.palette, ...input.colors };
    const writable = columns.filter((column) => Object.prototype.hasOwnProperty.call(values, column));
    if (writable.length === 0) return 'unavailable';
    await this.database.query(`UPDATE users SET ${writable.map((column) => `${column} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'active'`, [...writable.map((column) => values[column]), userId]);
    return 'updated';
  }

  async adminUsers(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT id, name, username, email, bio, website, image, role, status
        FROM users ORDER BY name ASC, id ASC LIMIT ${boundedLimit}`);
    return { users: (Array.isArray(rows) ? rows : []).map((row) => {
      const value = row as Record<string, unknown>;
      return { id: String(value.id), name: nullableString(value, 'name'), username: nullableString(value, 'username'), email: nullableString(value, 'email'), bio: plainTextContent(value.bio), website: nullableString(value, 'website'), image: nullableString(value, 'image'), role: String(value.role ?? 'member'), status: String(value.status ?? 'active') };
    }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 } };
  }

  async adminUser(userId: string) {
    const [rows] = await this.database.query(`SELECT id, name, username, email, bio, website, image, role, status FROM users WHERE id = ? LIMIT 1`, [userId]);
    const value = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!value) return null;
    return { id: String(value.id), name: nullableString(value, 'name'), username: nullableString(value, 'username'), email: nullableString(value, 'email'), bio: plainTextContent(value.bio), website: nullableString(value, 'website'), image: nullableString(value, 'image'), role: String(value.role ?? 'member'), status: String(value.status ?? 'active') };
  }

  async updateAdminUser(userId: string, input: { name: string | null; username: string | null; email: string | null; bio: string | null; website: string | null }): Promise<boolean> {
    const [result] = await this.database.query(`UPDATE users SET name = ?, username = ?, email = ?, bio = ?, website = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [input.name, input.username, input.email, input.bio, input.website, userId]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminAiProfiles(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'user_ai_vendor_settings'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return { profiles: [], pagination: { limit: boundedLimit, returned: 0 }, available: false };
    const [columnRows] = await this.database.query('SHOW COLUMNS FROM user_ai_vendor_settings');
    const hasCapabilities = (Array.isArray(columnRows) ? columnRows : []).some((row) => String((row as Record<string, unknown>).Field ?? '') === 'capabilities');
    const capabilities = hasCapabilities ? ', uavs.capabilities' : '';
    const [rows] = await this.database.query(`
      SELECT uavs.id, uavs.user_id, u.name AS user_name, uavs.vendor,
             uavs.profile_name, uavs.endpoint_kind, uavs.enabled, uavs.model${capabilities}
        FROM user_ai_vendor_settings uavs JOIN users u ON u.id = uavs.user_id
       ORDER BY uavs.created_at DESC, uavs.id DESC LIMIT ${boundedLimit}`);
    return { profiles: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), userId: String(value.user_id), userName: nullableString(value, 'user_name'), vendor: String(value.vendor ?? ''), profileName: String(value.profile_name ?? 'Default'), endpointKind: nullableString(value, 'endpoint_kind'), enabled: Boolean(value.enabled), capabilities: nullableString(value, 'capabilities') || 'text,code', model: nullableString(value, 'model') }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 }, available: true };
  }

  async createAiProfile(input: { userId: string; vendor: string; profileName: string; endpointKind: string | null; enabled: boolean; capabilities: string; model: string | null }): Promise<number | null> {
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'user_ai_vendor_settings'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return null;
    const [columnRows] = await this.database.query('SHOW COLUMNS FROM user_ai_vendor_settings');
    const hasCapabilities = (Array.isArray(columnRows) ? columnRows : []).some((row) => String((row as Record<string, unknown>).Field ?? '') === 'capabilities');
    const fields = hasCapabilities ? '(user_id, vendor, profile_name, endpoint_kind, enabled, capabilities, model)' : '(user_id, vendor, profile_name, endpoint_kind, enabled, model)';
    const values = hasCapabilities ? [input.userId, input.vendor, input.profileName, input.endpointKind, input.enabled ? 1 : 0, input.capabilities, input.model] : [input.userId, input.vendor, input.profileName, input.endpointKind, input.enabled ? 1 : 0, input.model];
    const [result] = await this.database.query(`INSERT INTO user_ai_vendor_settings ${fields} VALUES (?, ?, ?, ?, ?, ${hasCapabilities ? '?, ' : ''}?)`, values);
    return Number((result as { insertId?: number }).insertId ?? 0) || null;
  }

  async updateAiProfile(id: number, input: { vendor: string; profileName: string; endpointKind: string | null; enabled: boolean; capabilities: string; model: string | null }): Promise<boolean> {
    const [columnRows] = await this.database.query('SHOW COLUMNS FROM user_ai_vendor_settings');
    const hasCapabilities = (Array.isArray(columnRows) ? columnRows : []).some((row) => String((row as Record<string, unknown>).Field ?? '') === 'capabilities');
    const sql = hasCapabilities ? 'UPDATE user_ai_vendor_settings SET vendor = ?, profile_name = ?, endpoint_kind = ?, enabled = ?, capabilities = ?, model = ? WHERE id = ?' : 'UPDATE user_ai_vendor_settings SET vendor = ?, profile_name = ?, endpoint_kind = ?, enabled = ?, model = ? WHERE id = ?';
    const values = hasCapabilities ? [input.vendor, input.profileName, input.endpointKind, input.enabled ? 1 : 0, input.capabilities, input.model, id] : [input.vendor, input.profileName, input.endpointKind, input.enabled ? 1 : 0, input.model, id];
    const [result] = await this.database.query(sql, values);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteAiProfile(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM user_ai_vendor_settings WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updateAiVendorPreferences(userId: string, input: { artPieceProfileId: number | null; textImproveProfileId: number | null; altTextProfileId: number | null; themeDefaultProfileId: number | null }): Promise<boolean> {
    const profileIds = [input.artPieceProfileId, input.textImproveProfileId, input.altTextProfileId, input.themeDefaultProfileId]
      .filter((id): id is number => id !== null);
    if (profileIds.length > 0) {
      const placeholders = profileIds.map(() => '?').join(', ');
      const [profileRows] = await this.database.query(
        `SELECT id FROM user_ai_vendor_settings WHERE user_id = ? AND id IN (${placeholders})`,
        [userId, ...profileIds],
      );
      const ownedIds = new Set((Array.isArray(profileRows) ? profileRows : []).map((row) => Number((row as Record<string, unknown>).id)));
      if (profileIds.some((id) => !ownedIds.has(id))) return false;
    }
    const [columnRows] = await this.database.query('SHOW COLUMNS FROM users');
    const available = new Set((Array.isArray(columnRows) ? columnRows : []).map((row) => String((row as Record<string, unknown>).Field ?? '')));
    const values: Record<string, number | null> = {
      preferred_art_piece_profile_id: input.artPieceProfileId,
      preferred_text_improve_profile_id: input.textImproveProfileId,
      preferred_alt_text_profile_id: input.altTextProfileId,
    };
    const columns = Object.keys(values).filter((column) => available.has(column));
    if (columns.length === 0) return false;
    const [result] = await this.database.query(
      `UPDATE users SET ${columns.map((column) => `${column} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND status = 'active'`,
      [...columns.map((column) => values[column]), userId],
    );
    if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) return false;
    const [settingsRows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(settingsRows) ? settingsRows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') { try { const parsed: unknown = JSON.parse(row.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* replace malformed state */ } }
    else if (row?.settings_json && typeof row.settings_json === 'object' && !Array.isArray(row.settings_json)) state = row.settings_json as Record<string, unknown>;
    state.ai_theme_default_profile_id = input.themeDefaultProfileId;
    await this.database.query('UPDATE site_settings SET settings_json = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = 1', [JSON.stringify(state)]);
    return true;
  }

  async aiVendorPreferences(userId: string) {
    const [columnRows] = await this.database.query('SHOW COLUMNS FROM users');
    const available = new Set((Array.isArray(columnRows) ? columnRows : []).map((row) => String((row as Record<string, unknown>).Field ?? '')));
    const columns = ['preferred_art_piece_profile_id', 'preferred_text_improve_profile_id', 'preferred_alt_text_profile_id'].filter((column) => available.has(column));
    if (columns.length === 0) return null;
    const [rows] = await this.database.query(`SELECT ${columns.join(', ')} FROM users WHERE id = ? AND status = 'active' LIMIT 1`, [userId]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    const [settingsRows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const settingsRow = (Array.isArray(settingsRows) ? settingsRows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof settingsRow?.settings_json === 'string') { try { const parsed: unknown = JSON.parse(settingsRow.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* use empty settings */ } }
    else if (settingsRow?.settings_json && typeof settingsRow.settings_json === 'object' && !Array.isArray(settingsRow.settings_json)) state = settingsRow.settings_json as Record<string, unknown>;
    const id = (column: string) => row[column] == null ? null : Number(row[column]);
    return { artPieceProfileId: id('preferred_art_piece_profile_id'), textImproveProfileId: id('preferred_text_improve_profile_id'), altTextProfileId: id('preferred_alt_text_profile_id'), themeDefaultProfileId: state.ai_theme_default_profile_id == null ? null : Number(state.ai_theme_default_profile_id) };
  }

  async adminAiKeys(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`SELECT id, user_id, vendor, encrypted_api_key, created_at, updated_at FROM user_ai_vendor_keys ORDER BY created_at DESC, id DESC LIMIT ${boundedLimit}`);
    return { keys: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), userId: String(value.user_id), vendor: String(value.vendor ?? ''), configured: String(value.encrypted_api_key ?? '').length > 0, createdAt: value.created_at == null ? null : String(value.created_at), updatedAt: value.updated_at == null ? null : String(value.updated_at) }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 } };
  }

  async createAiKey(input: { userId: string; vendor: string; encryptedApiKey: string }): Promise<number> {
    const [result] = await this.database.query('INSERT INTO user_ai_vendor_keys (user_id, vendor, encrypted_api_key) VALUES (?, ?, ?)', [input.userId, input.vendor, input.encryptedApiKey]);
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateAiKey(id: number, input: { vendor: string; encryptedApiKey: string }): Promise<boolean> {
    const [result] = await this.database.query('UPDATE user_ai_vendor_keys SET vendor = ?, encrypted_api_key = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [input.vendor, input.encryptedApiKey, id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteAiKey(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM user_ai_vendor_keys WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminAiPersonas(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`SELECT id, user_id, name, system_prompt, created_at, updated_at FROM ai_personas ORDER BY name ASC, id ASC LIMIT ${boundedLimit}`);
    return { personas: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), userId: value.user_id == null ? null : String(value.user_id), name: String(value.name ?? ''), systemPrompt: plainTextContent(value.system_prompt), createdAt: value.created_at == null ? null : String(value.created_at), updatedAt: value.updated_at == null ? null : String(value.updated_at) }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 } };
  }

  async createAiPersona(userId: string, input: { name: string; systemPrompt: string }): Promise<number> {
    const [result] = await this.database.query('INSERT INTO ai_personas (user_id, name, system_prompt) VALUES (?, ?, ?)', [userId, input.name, input.systemPrompt]);
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateAiPersona(id: number, input: { name: string; systemPrompt: string }): Promise<boolean> {
    const [result] = await this.database.query('UPDATE ai_personas SET name = ?, system_prompt = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [input.name, input.systemPrompt, id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteAiPersona(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM ai_personas WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminPlatformConnections(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'platform_connections'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return { connections: [], pagination: { limit: boundedLimit, returned: 0 }, available: false };
    const [rows] = await this.database.query(`SELECT pc.id, pc.user_id, u.name AS user_name, pc.platform, pc.access_token_format, pc.refresh_token_format, pc.expires_at, pc.metadata, pc.enabled, pc.created_at, pc.updated_at FROM platform_connections pc LEFT JOIN users u ON u.id = pc.user_id ORDER BY pc.created_at DESC, pc.id DESC LIMIT ${boundedLimit}`);
    return { connections: (Array.isArray(rows) ? rows : []).map((row) => {
      const value = row as Record<string, unknown>;
      let metadata: Record<string, unknown> = {};
      if (typeof value.metadata === 'string') { try { const parsed = JSON.parse(value.metadata); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) metadata = parsed as Record<string, unknown>; } catch { metadata = {}; } }
      else if (value.metadata && typeof value.metadata === 'object' && !Array.isArray(value.metadata)) metadata = value.metadata as Record<string, unknown>;
      return { id: Number(value.id), userId: value.user_id == null ? null : String(value.user_id), userName: nullableString(value, 'user_name'), platform: String(value.platform ?? ''), accessTokenConfigured: String(value.access_token_format ?? 'none') !== 'none', refreshTokenConfigured: String(value.refresh_token_format ?? 'none') !== 'none', expiresAt: value.expires_at == null ? null : String(value.expires_at), metadata, enabled: Boolean(value.enabled), createdAt: value.created_at == null ? null : String(value.created_at), updatedAt: value.updated_at == null ? null : String(value.updated_at) };
    }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 }, available: true };
  }

  async createPlatformConnection(input: { userId: string | null; platform: string; metadata: string | null; enabled: boolean }): Promise<number> {
    try {
      const [result] = await this.database.query(`INSERT INTO platform_connections (user_id, platform, metadata, enabled) VALUES (?, ?, ?, ?)`, [input.userId, input.platform, input.metadata, input.enabled ? 1 : 0]);
      return Number((result as { insertId?: number }).insertId ?? 0);
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'ER_DUP_ENTRY') throw new Error('platform_connection_duplicate');
      throw error;
    }
  }

  async upsertPlatformOAuthConnection(input: { userId: string; platform: string; metadata: string; encryptedAccessToken: string; encryptedRefreshToken: string | null; expiresAt: string | null }): Promise<number> {
    await this.database.query(`
      INSERT INTO platform_connections
        (user_id, platform, encrypted_access_token, encrypted_refresh_token,
         access_token_format, refresh_token_format, expires_at, metadata, enabled)
      VALUES (?, ?, ?, ?, 'platform_aes_256_gcm',
              CASE WHEN ? IS NULL THEN 'none' ELSE 'platform_aes_256_gcm' END,
              ?, ?, 1)
      ON DUPLICATE KEY UPDATE
        encrypted_access_token = VALUES(encrypted_access_token),
        encrypted_refresh_token = VALUES(encrypted_refresh_token),
        access_token_format = 'platform_aes_256_gcm',
        refresh_token_format = CASE WHEN VALUES(encrypted_refresh_token) IS NULL THEN 'none' ELSE 'platform_aes_256_gcm' END,
        expires_at = VALUES(expires_at), metadata = VALUES(metadata), enabled = 1,
        updated_at = CURRENT_TIMESTAMP(3)`,
    [input.userId, input.platform, input.encryptedAccessToken, input.encryptedRefreshToken, input.encryptedRefreshToken, input.expiresAt, input.metadata]);
    const [rows] = await this.database.query('SELECT id FROM platform_connections WHERE user_id = ? AND platform = ? LIMIT 1', [input.userId, input.platform]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as { id?: unknown } | undefined;
    return Number(row?.id ?? 0);
  }

  async updatePlatformConnection(id: number, input: { userId: string | null; platform: string; metadata: string | null; enabled: boolean }): Promise<boolean> {
    try {
      const [result] = await this.database.query('UPDATE platform_connections SET user_id = ?, platform = ?, metadata = ?, enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [input.userId, input.platform, input.metadata, input.enabled ? 1 : 0, id]);
      return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'ER_DUP_ENTRY') throw new Error('platform_connection_duplicate');
      throw error;
    }
  }

  async deletePlatformConnection(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM platform_connections WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async platformConnectionOAuthInput(id: number) {
    const [rows] = await this.database.query(`
      SELECT id, platform, encrypted_access_token, encrypted_refresh_token, expires_at
        FROM platform_connections WHERE id = ? AND enabled = 1 LIMIT 1`, [id]);
    const value = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return value ? {
      id: Number(value.id), platform: String(value.platform ?? ''),
      encryptedAccessToken: value.encrypted_access_token == null ? null : String(value.encrypted_access_token),
      encryptedRefreshToken: value.encrypted_refresh_token == null ? null : String(value.encrypted_refresh_token),
      expiresAt: value.expires_at == null ? null : String(value.expires_at),
    } : null;
  }

  async platformOAuthCredentials(platform: string) {
    const [rows] = await this.database.query(
      'SELECT encrypted_client_id, encrypted_client_secret FROM platform_oauth_apps WHERE platform = ? LIMIT 1',
      [platform],
    );
    const value = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return value ? {
      encryptedClientId: String(value.encrypted_client_id ?? ''),
      encryptedClientSecret: String(value.encrypted_client_secret ?? ''),
    } : null;
  }

  async updatePlatformConnectionTokens(id: number, input: { encryptedAccessToken: string; encryptedRefreshToken: string | null; expiresAt: string | null }): Promise<boolean> {
    const [result] = await this.database.query(`
      UPDATE platform_connections
         SET encrypted_access_token = ?, access_token_format = 'platform_aes_256_gcm',
             encrypted_refresh_token = COALESCE(?, encrypted_refresh_token),
             refresh_token_format = CASE WHEN ? IS NULL THEN refresh_token_format ELSE 'platform_aes_256_gcm' END,
             expires_at = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
    [input.encryptedAccessToken, input.encryptedRefreshToken, input.encryptedRefreshToken, input.expiresAt, id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async clearPlatformConnectionTokens(id: number): Promise<boolean> {
    const [result] = await this.database.query(`
      UPDATE platform_connections
         SET encrypted_access_token = NULL, encrypted_refresh_token = NULL,
             access_token_format = 'none', refresh_token_format = 'none',
             expires_at = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`, [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminPlatformOAuthApps(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'platform_oauth_apps'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return { apps: [], pagination: { limit: boundedLimit, returned: 0 }, available: false };
    const [rows] = await this.database.query(`SELECT id, platform, encrypted_client_id, encrypted_client_secret, blog_url, created_at, updated_at FROM platform_oauth_apps ORDER BY platform ASC LIMIT ${boundedLimit}`);
    return { apps: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), platform: String(value.platform ?? ''), clientIdConfigured: String(value.encrypted_client_id ?? '').length > 0, clientSecretConfigured: String(value.encrypted_client_secret ?? '').length > 0, blogUrl: nullableString(value, 'blog_url'), createdAt: value.created_at == null ? null : String(value.created_at), updatedAt: value.updated_at == null ? null : String(value.updated_at) }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 }, available: true };
  }

  async upsertPlatformOAuthApp(input: { platform: string; encryptedClientId: string; encryptedClientSecret: string; blogUrl: string | null }): Promise<number> {
    const [result] = await this.database.query(`INSERT INTO platform_oauth_apps (platform, encrypted_client_id, encrypted_client_secret, blog_url) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE encrypted_client_id = VALUES(encrypted_client_id), encrypted_client_secret = VALUES(encrypted_client_secret), blog_url = VALUES(blog_url), updated_at = CURRENT_TIMESTAMP`, [input.platform, input.encryptedClientId, input.encryptedClientSecret, input.blogUrl]);
    const insertId = Number((result as { insertId?: number }).insertId ?? 0);
    if (insertId > 0) return insertId;
    const [rows] = await this.database.query('SELECT id FROM platform_oauth_apps WHERE platform = ? LIMIT 1', [input.platform]);
    return Number((Array.isArray(rows) ? rows[0] as Record<string, unknown> | undefined : undefined)?.id ?? 0);
  }

  async platformOAuthAppCredentials(platform: string): Promise<{ encryptedClientId: string; encryptedClientSecret: string } | null> {
    const [rows] = await this.database.query('SELECT encrypted_client_id, encrypted_client_secret FROM platform_oauth_apps WHERE platform = ? LIMIT 1', [platform]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row || typeof row.encrypted_client_id !== 'string' || typeof row.encrypted_client_secret !== 'string') return null;
    return { encryptedClientId: row.encrypted_client_id, encryptedClientSecret: row.encrypted_client_secret };
  }

  async adminPostSyndications(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'post_syndications'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return { syndications: [], pagination: { limit: boundedLimit, returned: 0 }, available: false };
    const [rows] = await this.database.query(`SELECT ps.id, ps.post_id, p.title AS post_title, ps.platform_connection_id, pc.platform, ps.external_id, ps.external_url, ps.status, ps.error_message, ps.synced_at, ps.created_at FROM post_syndications ps LEFT JOIN posts p ON p.id = ps.post_id LEFT JOIN platform_connections pc ON pc.id = ps.platform_connection_id ORDER BY ps.created_at DESC, ps.id DESC LIMIT ${boundedLimit}`);
    return { syndications: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), postId: Number(value.post_id), postTitle: nullableString(value, 'post_title'), platformConnectionId: Number(value.platform_connection_id), platform: nullableString(value, 'platform'), externalId: nullableString(value, 'external_id'), externalUrl: nullableString(value, 'external_url'), status: String(value.status ?? 'pending'), errorMessage: nullableString(value, 'error_message'), syncedAt: value.synced_at == null ? null : String(value.synced_at), createdAt: value.created_at == null ? null : String(value.created_at) }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 }, available: true };
  }

  async createPostSyndication(input: { postId: number; platformConnectionId: number; status: 'pending' | 'failed' }): Promise<number> {
    const [result] = await this.database.query('INSERT INTO post_syndications (post_id, platform_connection_id, status) VALUES (?, ?, ?)', [input.postId, input.platformConnectionId, input.status]);
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async deletePostSyndication(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM post_syndications WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async syndicationPublishInput(id: number): Promise<{ syndicationId: number; postId: number; platform: string; status: 'pending' | 'failed' | 'synced'; externalId: string | null; externalUrl: string | null; accessToken: string | null; metadata: Record<string, unknown>; post: Record<string, unknown> } | null> {
    const [rows] = await this.database.query(`
      SELECT ps.id AS syndication_id, ps.post_id, ps.status, ps.external_id, ps.external_url,
             pc.platform, pc.encrypted_access_token,
             pc.metadata, p.title, p.content, p.content_format, p.featured_image_url,
             p.social_post_drafts
        FROM post_syndications ps
        JOIN platform_connections pc ON pc.id = ps.platform_connection_id
        JOIN posts p ON p.id = ps.post_id
       WHERE ps.id = ? AND ps.status IN ('pending', 'failed', 'synced') AND pc.enabled = 1
       LIMIT 1`, [id]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    let metadata: Record<string, unknown> = {};
    if (typeof row.metadata === 'string') { try { const parsed = JSON.parse(row.metadata); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) metadata = parsed as Record<string, unknown>; } catch { /* malformed metadata is handled by the adapter */ } }
    else if (row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)) metadata = row.metadata as Record<string, unknown>;
    const status = row.status === 'failed' || row.status === 'synced' ? row.status : 'pending';
    return { syndicationId: Number(row.syndication_id), postId: Number(row.post_id), platform: String(row.platform ?? ''), status, externalId: row.external_id == null ? null : String(row.external_id), externalUrl: row.external_url == null ? null : String(row.external_url), accessToken: row.encrypted_access_token == null ? null : String(row.encrypted_access_token), metadata, post: { title: row.title, content: row.content, content_format: row.content_format, featured_image_url: row.featured_image_url, social_post_drafts: row.social_post_drafts } };
  }

  async recordSyndicationResult(id: number, result: { status: 'synced' | 'failed'; externalId?: string | null; externalUrl?: string | null; errorMessage?: string | null }): Promise<boolean> {
    const [queryResult] = await this.database.query(`UPDATE post_syndications SET external_id = ?, external_url = ?, status = ?, error_message = ?, synced_at = CASE WHEN ? = 'synced' THEN CURRENT_TIMESTAMP(3) ELSE NULL END WHERE id = ?`, [result.externalId ?? null, result.externalUrl ?? null, result.status, result.errorMessage ?? null, result.status, id]);
    return Number((queryResult as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminReactions(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [tableRows] = await this.database.query(`SHOW TABLES LIKE 'reactions'`);
    if (!Array.isArray(tableRows) || tableRows.length === 0) return { reactions: [], pagination: { limit: boundedLimit, returned: 0 }, available: false };
    const [rows] = await this.database.query(`SELECT r.id, r.post_id, p.title AS post_title, r.user_id, u.name AS user_name, r.type, r.created_at FROM reactions r LEFT JOIN posts p ON p.id = r.post_id LEFT JOIN users u ON u.id = r.user_id ORDER BY r.created_at DESC, r.id DESC LIMIT ${boundedLimit}`);
    return { reactions: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), postId: Number(value.post_id), postTitle: nullableString(value, 'post_title'), userId: String(value.user_id ?? ''), userName: nullableString(value, 'user_name'), type: String(value.type ?? ''), createdAt: value.created_at == null ? null : String(value.created_at) }; }), pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 }, available: true };
  }

  async deleteReaction(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM reactions WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async saveUserProfilePhoto(userId: string, input: { filename: string; mimeType: string; data: Uint8Array }): Promise<string | null> {
    const connection = this.database.getConnection ? await this.database.getConnection() : null;
    const database = connection ?? this.database;
    try {
      if (connection) await connection.beginTransaction();
      const [userRows] = await database.query(
        `SELECT id, image FROM users WHERE id = ? AND status = 'active' LIMIT 1`,
        [userId],
      );
      const user = (Array.isArray(userRows) ? userRows[0] : undefined) as Record<string, unknown> | undefined;
      if (!user) {
        if (connection) await connection.rollback();
        return null;
      }
      await database.query(
        `INSERT INTO profile_photo_assets (user_id, filename, mime_type, file_data, uploaded_at)
         VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
        [userId, input.filename, input.mimeType, input.data],
      );
      const imageUrl = `/api/profile-photos/${encodeURIComponent(input.filename)}`;
      const [updateResult] = await database.query(
        `UPDATE users SET image = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND status = 'active'`,
        [imageUrl, userId],
      );
      if (Number((updateResult as { affectedRows?: number }).affectedRows ?? 0) !== 1) {
        throw new Error('profile_photo_user_update_failed');
      }
      await database.query(
        `DELETE FROM profile_photo_assets WHERE user_id = ? AND filename <> ?`,
        [userId, input.filename],
      );
      if (connection) await connection.commit();
      return imageUrl;
    } catch (error) {
      if (connection) await connection.rollback().catch(() => undefined);
      throw error;
    } finally {
      connection?.release();
    }
  }

  async removeUserProfilePhoto(userId: string): Promise<boolean> {
    const [userRows] = await this.database.query('SELECT image FROM users WHERE id = ? AND status = \'active\' LIMIT 1', [userId]);
    const user = (Array.isArray(userRows) ? userRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!user) return false;
    await this.database.query('UPDATE users SET image = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = \'active\'', [userId]);
    await this.database.query('DELETE FROM profile_photo_assets WHERE user_id = ?', [userId]);
    return true;
  }

  async createSession(userId: string, sessionHash: string, expiresAt: Date): Promise<void> {
    await this.database.query(
      `INSERT INTO sessions (session_token, user_id, expires)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), expires = VALUES(expires)`,
      [sessionHash, userId, expiresAt],
    );
  }

  async deleteSession(sessionHash: string): Promise<void> {
    await this.database.query('DELETE FROM sessions WHERE session_token = ?', [sessionHash]);
  }

  async site() {
    const [rows] = await this.database.query(
      'SELECT * FROM site_settings WHERE id = 1 LIMIT 1',
    );
    const settings = (Array.isArray(rows) ? rows[0] : undefined) as SiteSettingsRow | undefined;
    const value = (key: string): string => {
      const raw = settings?.[key];
      return typeof raw === 'string' ? raw.trim() : raw == null ? '' : String(raw);
    };
    const nullable = (key: string): string | null => value(key) || null;
    const colors = {
      light: {} as Record<string, string>,
      dark: {} as Record<string, string>,
    };
    let settingsJson: Record<string, unknown> = {};
    const rawSettingsJson = settings?.settings_json;
    if (typeof rawSettingsJson === 'string') {
      try {
        const parsed: unknown = JSON.parse(rawSettingsJson);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) settingsJson = parsed as Record<string, unknown>;
      } catch { /* malformed public-copy state fails closed to defaults */ }
    } else if (rawSettingsJson && typeof rawSettingsJson === 'object' && !Array.isArray(rawSettingsJson)) {
      settingsJson = rawSettingsJson as Record<string, unknown>;
    }
    const publicCopy = {
      portfolio: publicCopyValue(settingsJson.portfolio_copy) || {},
      publicArt: publicCopyValue(settingsJson.public_art_copy) || {},
    };
    const runtimeValues = {
      css: value('custom_css'),
      js: value('custom_js'),
      html: value('custom_html_body'),
    };
    const runtimeTooLarge = Object.values(runtimeValues).some((item) => item.length > 750_000);
    for (const token of [
      'background', 'foreground', 'primary', 'primary_foreground',
      'secondary', 'secondary_foreground', 'accent', 'accent_foreground',
      'muted', 'muted_foreground', 'destructive', 'destructive_foreground',
    ]) {
      const light = nullable(`color_${token}`);
      const dark = nullable(`color_${token}_dark`);
      if (light) colors.light[token] = light;
      if (dark) colors.dark[token] = dark;
    }

    return {
      site: {
        title: value('site_title') || PUBLIC_SITE_TITLE,
        description: value('hero_subheading'),
        canonicalPublicUrl: nullable('canonical_public_url'),
        theme: value('theme'),
        palette: value('palette'),
        defaultThemeMode: value('default_theme_mode') || 'system',
        logo: {
          light: nullable('logo_url'),
          dark: nullable('logo_dark_url'),
          layout: value('logo_layout') || 'text_only',
        },
        cta: { label: nullable('cta_label'), href: nullable('cta_href') },
        colors,
        publicCopy,
        themeRuntime: runtimeTooLarge ? { status: 'rejected', error: 'theme_runtime_too_large' } : {
          status: 'ready',
          css: runtimeValues.css,
          js: runtimeValues.js,
          html: runtimeValues.html,
        },
        feeds: { atom: '/feed.xml', json: '/feed.json', mf2: '/feeds/mf2' },
      },
    };
  }

  async adminSiteSettings() {
    const [rows] = await this.database.query(`
      SELECT site_title, hero_subheading, canonical_public_url, cta_label,
             cta_href, logo_url, logo_dark_url, logo_layout, theme, palette,
             default_theme_mode
        FROM site_settings
       WHERE id = 1
       LIMIT 1
    `);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as SiteSettingsRow | undefined;
    if (!row) return null;
    const value = (key: string) => row[key] == null ? '' : String(row[key]);
    const nullable = (key: string) => value(key).trim() || null;
    return { settings: {
      siteTitle: value('site_title').trim(), heroSubheading: value('hero_subheading').trim(),
      canonicalPublicUrl: nullable('canonical_public_url'), ctaLabel: nullable('cta_label'),
      ctaHref: nullable('cta_href'), logoUrl: nullable('logo_url'), logoDarkUrl: nullable('logo_dark_url'),
      logoLayout: value('logo_layout').trim() || 'text_only', theme: value('theme').trim(),
      palette: value('palette').trim(), defaultThemeMode: value('default_theme_mode').trim() || 'system',
    } };
  }

  async updateSiteSettings(input: SiteSettingsWriteInput): Promise<boolean> {
    const [result] = await this.database.query(`
      UPDATE site_settings
         SET site_title = ?, hero_subheading = ?, canonical_public_url = ?,
             cta_label = ?, cta_href = ?, logo_url = ?, logo_dark_url = ?,
             logo_layout = ?, theme = ?, palette = ?, default_theme_mode = ?,
             updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = 1
    `, [input.siteTitle, input.heroSubheading, input.canonicalPublicUrl, input.ctaLabel, input.ctaHref, input.logoUrl, input.logoDarkUrl, input.logoLayout, input.theme, input.palette, input.defaultThemeMode]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updateAdminNavigationOrder(keys: string[]): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE site_settings
          SET admin_nav_order_json = ?, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = 1`,
      [JSON.stringify(keys)],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminFeatures() {
    const [rows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') {
      try { const parsed: unknown = JSON.parse(row.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* fail open */ }
    } else if (row?.settings_json && typeof row.settings_json === 'object') state = row.settings_json as Record<string, unknown>;
    const stored = state.features_json && typeof state.features_json === 'object' && !Array.isArray(state.features_json) ? state.features_json as Record<string, unknown> : {};
    return { features: featureDefinitions.map((definition) => ({ ...definition, enabled: effectiveFeatureEnabled(definition.key, stored) })) };
  }

  async isFeatureEnabled(key: string): Promise<boolean> {
    const definition = featureDefinitions.find((item) => item.key === key);
    if (!definition) return true;
    const [rows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') {
      try {
        const parsed: unknown = JSON.parse(row.settings_json);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>;
      } catch { /* malformed settings use safe defaults */ }
    } else if (row?.settings_json && typeof row.settings_json === 'object' && !Array.isArray(row.settings_json)) {
      state = row.settings_json as Record<string, unknown>;
    }
    const stored = state.features_json && typeof state.features_json === 'object' && !Array.isArray(state.features_json)
      ? state.features_json as Record<string, unknown>
      : {};
    return effectiveFeatureEnabled(key, stored);
  }

  async updateFeatureFlags(flags: Record<string, boolean>): Promise<boolean> {
    const [rows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') { try { const parsed: unknown = JSON.parse(row.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* replace malformed state */ } }
    else if (row?.settings_json && typeof row.settings_json === 'object') state = row.settings_json as Record<string, unknown>;
    const stored = state.features_json && typeof state.features_json === 'object' && !Array.isArray(state.features_json) ? { ...(state.features_json as Record<string, unknown>) } : {};
    for (const definition of featureDefinitions) if (flags[definition.key] !== undefined) stored[definition.key] = flags[definition.key];
    for (const definition of featureDefinitions) if (definition.requires.some((parent) => stored[parent] === false)) stored[definition.key] = false;
    state.features_json = stored;
    const [result] = await this.database.query('UPDATE site_settings SET settings_json = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = 1', [JSON.stringify(state)]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminPublicCopy() {
    const [rows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') { try { const parsed: unknown = JSON.parse(row.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* fail closed to an empty editor */ } }
    else if (row?.settings_json && typeof row.settings_json === 'object') state = row.settings_json as Record<string, unknown>;
    return { copy: { portfolio_copy: state.portfolio_copy && typeof state.portfolio_copy === 'object' ? state.portfolio_copy : {}, public_art_copy: state.public_art_copy && typeof state.public_art_copy === 'object' ? state.public_art_copy : {} } };
  }

  async updatePublicCopy(copy: Record<string, unknown>): Promise<boolean> {
    const [rows] = await this.database.query('SELECT settings_json FROM site_settings WHERE id = 1 LIMIT 1');
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    let state: Record<string, unknown> = {};
    if (typeof row?.settings_json === 'string') { try { const parsed: unknown = JSON.parse(row.settings_json); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) state = parsed as Record<string, unknown>; } catch { /* replace malformed state */ } }
    else if (row?.settings_json && typeof row.settings_json === 'object') state = row.settings_json as Record<string, unknown>;
    for (const key of ['portfolio_copy', 'public_art_copy']) if (copy[key] !== undefined) state[key] = copy[key];
    const [result] = await this.database.query('UPDATE site_settings SET settings_json = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = 1', [JSON.stringify(state)]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminSiteAssets() {
    const [rows] = await this.database.query('SELECT id, asset_key, filename, mime_type, byte_size, created_at, updated_at FROM site_assets ORDER BY asset_key ASC');
    return { assets: (Array.isArray(rows) ? rows : []).map((row) => ({
      id: Number((row as Record<string, unknown>).id), assetKey: String((row as Record<string, unknown>).asset_key ?? ''),
      filename: nullableString(row as Record<string, unknown>, 'filename'), mimeType: String((row as Record<string, unknown>).mime_type ?? 'application/octet-stream'),
      byteSize: Number((row as Record<string, unknown>).byte_size ?? 0), createdAt: String((row as Record<string, unknown>).created_at ?? ''), updatedAt: String((row as Record<string, unknown>).updated_at ?? ''),
    })) };
  }

  async siteAsset(id: number): Promise<BinaryMedia | null> {
    const [rows] = await this.database.query(
      `SELECT id, filename, mime_type, byte_size, COALESCE(file_data, data) AS binary_data
         FROM site_assets
        WHERE id = ?
        LIMIT 1`,
      [id],
    );
    const asset = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!asset || asset.binary_data == null) return null;
    return {
      metadata: {
        id: Number(asset.id),
        filename: nullableString(asset, 'filename'),
        mimeType: String(asset.mime_type ?? 'application/octet-stream'),
        byteSize: Number(asset.byte_size ?? (asset.binary_data as Uint8Array).length),
      },
      data: asset.binary_data as Uint8Array,
    };
  }

  async createSiteAsset(assetKey: string, filename: string, mimeType: string, data: Uint8Array): Promise<number> {
    const [result] = await this.database.query('INSERT INTO site_assets (asset_key, filename, mime_type, byte_size, data, file_data) VALUES (?, ?, ?, ?, ?, ?)', [assetKey, filename, mimeType, data.length, data, data]);
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async replaceSiteAsset(id: number, filename: string, mimeType: string, data: Uint8Array): Promise<boolean> {
    const [result] = await this.database.query(
      'UPDATE site_assets SET filename = ?, mime_type = ?, byte_size = ?, data = ?, file_data = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?',
      [filename, mimeType, data.length, data, data, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteSiteAsset(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM site_assets WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async themeCode(themeName: string): Promise<ThemeCode | null> {
    const [rows] = await this.database.query('SELECT theme_name, label, custom_css, custom_js, custom_html_body, default_css, default_js, default_html_body, is_builtin FROM site_theme_code WHERE theme_name = ? LIMIT 1', [themeName]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return row ? { themeName: String(row.theme_name), label: String(row.label ?? ''), css: String(row.custom_css ?? ''), js: String(row.custom_js ?? ''), html: String(row.custom_html_body ?? ''), hasDefaults: row.default_css != null || row.default_js != null || row.default_html_body != null, isBuiltin: Boolean(row.is_builtin) } : null;
  }

  async themeSnapshots(limit = 10) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
    const [rows] = await this.database.query(`SELECT id, snapshot_number, label, custom_css, custom_js, custom_html_body, notes, created_at FROM site_theme_snapshots WHERE is_draft_attempt = 0 ORDER BY created_at DESC, id DESC LIMIT ${boundedLimit}`);
    return { snapshots: (Array.isArray(rows) ? rows : []).map((row) => { const value = row as Record<string, unknown>; return { id: Number(value.id), snapshotNumber: Number(value.snapshot_number ?? 0), label: nullableString(value, 'label'), css: String(value.custom_css ?? ''), js: String(value.custom_js ?? ''), html: String(value.custom_html_body ?? ''), notes: nullableString(value, 'notes'), createdAt: String(value.created_at ?? '') }; }) };
  }

  async saveNamedTheme(input: { name: string; label: string; css: string; js: string; html: string; isBuiltin: boolean; setActive: boolean }): Promise<boolean> {
    await this.database.query(`INSERT INTO site_theme_code
      (theme_name, label, custom_css, custom_js, custom_html_body, is_builtin)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE label = VALUES(label), custom_css = VALUES(custom_css),
      custom_js = VALUES(custom_js), custom_html_body = VALUES(custom_html_body),
      is_builtin = VALUES(is_builtin), updated_at = CURRENT_TIMESTAMP`,
    [input.name, input.label, input.css || null, input.js || null, input.html || null, input.isBuiltin ? 1 : 0]);
    if (input.setActive) {
      await this.database.query(`UPDATE site_settings
        SET custom_css = ?, custom_js = ?, custom_html_body = ?, theme = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = 1`, [input.css, input.js, input.html, input.name]);
    }
    return true;
  }

  async resetThemeDefaults(name: string): Promise<ThemeCode | null> {
    const [rows] = await this.database.query('SELECT default_css, default_js, default_html_body FROM site_theme_code WHERE theme_name = ? LIMIT 1', [name]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row || (row.default_css == null && row.default_js == null && row.default_html_body == null)) return null;
    await this.database.query(`UPDATE site_theme_code
      SET custom_css = default_css, custom_js = default_js, custom_html_body = default_html_body,
      updated_at = CURRENT_TIMESTAMP WHERE theme_name = ?`, [name]);
    return this.themeCode(name);
  }

  async createThemeSnapshot(input: { css: string; js: string; html: string; label: string | null; notes: string | null; draft?: boolean }): Promise<number> {
    const [result] = await this.database.query(`INSERT INTO site_theme_snapshots
      (snapshot_number, label, custom_css, custom_js, custom_html_body, is_draft_attempt, notes)
      SELECT COALESCE(MAX(snapshot_number), 0) + 1, ?, ?, ?, ?, ?, ? FROM site_theme_snapshots`,
    [input.label, input.css, input.js, input.html, input.draft ? 1 : 0, input.notes]);
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async saveThemeWithSnapshot(input: { css: string; js: string; html: string }): Promise<boolean> {
    const [rows] = await this.database.query('SELECT theme, custom_css, custom_js, custom_html_body FROM site_settings WHERE id = 1 LIMIT 1');
    const current = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!current) return false;
    await this.createThemeSnapshot({ css: String(current.custom_css ?? ''), js: String(current.custom_js ?? ''), html: String(current.custom_html_body ?? ''), label: null, notes: 'Auto-snapshot before theme save' });
    await this.database.query(`UPDATE site_settings
      SET custom_css = ?, custom_js = ?, custom_html_body = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1`,
    [input.css, input.js, input.html]);
    const theme = String(current.theme ?? '').trim();
    if (theme) {
      const existing = await this.themeCode(theme);
      await this.saveNamedTheme({ name: theme, label: existing?.label || theme, css: input.css, js: input.js, html: input.html, isBuiltin: existing?.isBuiltin ?? true, setActive: false });
    }
    return true;
  }

  async revertThemeSnapshot(id: number): Promise<'reverted' | 'not_found'> {
    const [snapshotRows] = await this.database.query('SELECT custom_css, custom_js, custom_html_body FROM site_theme_snapshots WHERE id = ? AND is_draft_attempt = 0 LIMIT 1', [id]);
    const snapshot = (Array.isArray(snapshotRows) ? snapshotRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!snapshot) return 'not_found';
    const [currentRows] = await this.database.query('SELECT custom_css, custom_js, custom_html_body FROM site_settings WHERE id = 1 LIMIT 1');
    const current = (Array.isArray(currentRows) ? currentRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!current) return 'not_found';
    await this.createThemeSnapshot({ css: String(current.custom_css ?? ''), js: String(current.custom_js ?? ''), html: String(current.custom_html_body ?? ''), label: null, notes: `Auto-snapshot before revert to #${id}` });
    await this.database.query('UPDATE site_settings SET custom_css = ?, custom_js = ?, custom_html_body = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1', [String(snapshot.custom_css ?? ''), String(snapshot.custom_js ?? ''), String(snapshot.custom_html_body ?? '')]);
    return 'reverted';
  }

  async navigation(includeHidden = false) {
    const [rows] = await this.database.query(`
      SELECT n.id, n.source_type, n.system_key, n.page_id, n.label, n.url,
             n.target, n.is_visible, n.sort_order,
             COALESCE(p.slug, sp.slug) AS page_slug,
             COALESCE(p.title, sp.title) AS page_title,
             COALESCE(p.nav_label, sp.nav_label) AS page_nav_label
        FROM navigation_items n
        LEFT JOIN pages p ON p.id = n.page_id
        LEFT JOIN pages sp
          ON n.source_type = 'system'
         AND n.system_key IS NOT NULL
         AND sp.system_key = n.system_key
         AND sp.deleted_at IS NULL
       WHERE ${includeHidden ? '1 = 1' : 'n.is_visible = 1'}
       ORDER BY n.sort_order ASC, n.id ASC
    `);
    const items = (Array.isArray(rows) ? rows : []) as NavigationRow[];
    if (items.length === 0 && !includeHidden) {
      return {
        navigation: FALLBACK_PUBLIC_NAVIGATION.map(([label, url, target], index) => ({
          id: -(index + 1),
          source_type: 'fallback',
          label,
          url,
          target,
          active_key: null,
        })),
      };
    }
    return {
      navigation: items.map((item) => {
        const sourceType = String(item.source_type ?? '');
        const storedLabel = String(item.label ?? '').trim();
        const pageLabel = String(item.page_nav_label ?? '').trim();
        const pageTitle = String(item.page_title ?? '').trim();
        const pageSlug = String(item.page_slug ?? '').trim();
        const storedUrl = String(item.url ?? '').trim();
        const label = storedLabel || pageLabel || pageTitle;
        const url = sourceType === 'page' || sourceType === 'system'
          ? pageSlug ? `/${pageSlug}`.replace('//', '/') : storedUrl
          : storedUrl;
        return {
          id: Number(item.id),
          source_type: sourceType,
          label,
          url: url || '/',
          target: item.target == null ? null : String(item.target),
          ...(includeHidden ? {
            isVisible: Boolean(item.is_visible),
            sortOrder: item.sort_order == null ? 0 : Number(item.sort_order),
          } : {}),
          active_key: item.system_key == null ? null : String(item.system_key),
        };
      }),
    };
  }

  async adminNavigation() {
    return this.navigation(true);
  }

  async pages(includeDrafts = false) {
    const [rows] = await this.database.query(`
      SELECT id, system_key, title, slug, nav_label, description, status,
             show_in_nav,
             show_description_section, meta_title, meta_description,
             og_title, og_description, og_image, sort_order, author_user_id, created_at,
             updated_at
        FROM pages
       WHERE deleted_at IS NULL ${includeDrafts ? '' : "AND status = 'published'"}
       ORDER BY sort_order ASC, id ASC
    `);
    const pages = (Array.isArray(rows) ? rows : []) as PageRow[];
    const pageIds = pages
      .map((page) => Number(page.id))
      .filter((id) => Number.isInteger(id) && id > 0);
    const sectionsByPage = new Map<number, PageSectionRow[]>();
    if (pageIds.length > 0) {
      const placeholders = pageIds.map(() => '?').join(', ');
      const [sectionRows] = await this.database.query(`
      SELECT id, page_id, section_kind, form_id, heading, content, wrapper_class,
               sort_order, is_required
          FROM page_sections
         WHERE page_id IN (${placeholders})
         ORDER BY sort_order ASC, id ASC
      `, pageIds);
      for (const section of (Array.isArray(sectionRows) ? sectionRows : []) as PageSectionRow[]) {
        const pageId = Number(section.page_id);
        const existing = sectionsByPage.get(pageId) || [];
        existing.push(section);
        sectionsByPage.set(pageId, existing);
      }
    }
    const nullable = (page: PageRow, key: string): string | null => {
      const raw = page[key];
      return raw == null || String(raw).trim() === '' ? null : String(raw);
    };
    return {
      pages: pages.map((page) => ({
        id: Number(page.id),
        systemKey: nullable(page, 'system_key'),
        title: String(page.title ?? ''),
        slug: String(page.slug ?? ''),
        status: String(page.status ?? 'published'),
        url: `/${String(page.slug ?? '').replace(/^\/+/, '')}`,
        navLabel: nullable(page, 'nav_label'),
        showInNav: Boolean(page.show_in_nav),
        description: nullable(page, 'description'),
        showDescriptionSection: Boolean(page.show_description_section),
        meta: {
          title: nullable(page, 'meta_title'),
          description: nullable(page, 'meta_description'),
          ogTitle: nullable(page, 'og_title'),
          ogDescription: nullable(page, 'og_description'),
          ogImage: nullable(page, 'og_image'),
        },
        sortOrder: page.sort_order == null ? 0 : Number(page.sort_order),
        ...(includeDrafts ? { authorUserId: nullable(page, 'author_user_id') } : {}),
        createdAt: page.created_at == null ? null : String(page.created_at),
        updatedAt: page.updated_at == null ? null : String(page.updated_at),
        sections: (sectionsByPage.get(Number(page.id)) || []).map((section) => ({
          id: Number(section.id),
          sectionKind: String(section.section_kind ?? 'content'),
          formId: section.form_id == null ? null : Number(section.form_id),
          heading: nullable(section, 'heading'),
          content: plainTextContent(section.content),
          contentHtml: String(section.content ?? ''),
          wrapperClass: nullable(section, 'wrapper_class'),
          sortOrder: section.sort_order == null ? 0 : Number(section.sort_order),
          isRequired: Boolean(section.is_required),
        })),
      })),
    };
  }

  async adminPages() {
    return this.pages(true);
  }

  async pageBySlug(slug: string) {
    const result = await this.pages();
    return result.pages.find((page) => page.slug === slug) ?? null;
  }

  async form(id: number) {
    const [formRows] = await this.database.query(`
      SELECT id, form_key, title, description, form_type, submit_label,
             success_message
        FROM forms
       WHERE id = ? AND status = 'active'
       LIMIT 1
    `, [id]);
    const form = (Array.isArray(formRows) ? formRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!form) return null;
    const [fieldRows] = await this.database.query(`
      SELECT id, field_key, label, field_type, help_text, placeholder,
             options_json, is_required, sort_order
        FROM form_fields
       WHERE form_id = ?
       ORDER BY sort_order ASC, id ASC
    `, [id]);
    const fields = (Array.isArray(fieldRows) ? fieldRows : []) as Record<string, unknown>[];
    return {
      form: {
        id: Number(form.id),
        formKey: String(form.form_key ?? ''),
        title: String(form.title ?? ''),
        description: nullableString(form, 'description'),
        formType: String(form.form_type ?? 'email'),
        submitLabel: String(form.submit_label ?? 'Submit'),
        successMessage: nullableString(form, 'success_message'),
        fields: fields.map((field) => ({
          id: Number(field.id),
          fieldKey: String(field.field_key ?? ''),
          label: String(field.label ?? ''),
          fieldType: String(field.field_type ?? 'text'),
          helpText: nullableString(field, 'help_text'),
          placeholder: nullableString(field, 'placeholder'),
          options: parseOptions(field.options_json),
          isRequired: Boolean(field.is_required),
          sortOrder: Number(field.sort_order ?? 0),
        })),
      },
    };
  }

  async formDeliveryConfig(id: number): Promise<{ recipientEmail: string | null } | null> {
    const [rows] = await this.database.query('SELECT recipient_email FROM forms WHERE id = ? AND status = \'active\' LIMIT 1', [id]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return row ? { recipientEmail: nullableString(row, 'recipient_email') } : null;
  }

  async adminForms() {
    const [rows] = await this.database.query(`
      SELECT id, form_key, title, description, form_type, status, recipient_email,
             submit_label, success_message, created_at, updated_at
        FROM forms
       ORDER BY title ASC, id ASC
    `);
    const forms = (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    return {
      forms: forms.map((row) => ({
        id: Number(row.id),
        formKey: String(row.form_key ?? ''),
        title: String(row.title ?? ''),
        description: nullableString(row, 'description'),
        formType: row.form_type === 'newsletter' ? 'newsletter' : 'email',
        status: row.status === 'inactive' ? 'inactive' : 'active',
        recipientEmail: nullableString(row, 'recipient_email'),
        submitLabel: String(row.submit_label ?? 'Submit'),
        successMessage: nullableString(row, 'success_message'),
      })),
    };
  }

  async createForm(input: FormWriteInput): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO forms (form_key, title, description, form_type, status, recipient_email, submit_label, success_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [input.formKey, input.title, input.description, input.formType, input.status, input.recipientEmail, input.submitLabel, input.successMessage],
    );
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateForm(id: number, input: FormWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE forms
          SET form_key = ?, title = ?, description = ?, form_type = ?, status = ?,
              recipient_email = ?, submit_label = ?, success_message = ?
        WHERE id = ?`,
      [input.formKey, input.title, input.description, input.formType, input.status, input.recipientEmail, input.submitLabel, input.successMessage, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async adminFormFields(formId: number) {
    const [formRows] = await this.database.query('SELECT id FROM forms WHERE id = ? LIMIT 1', [formId]);
    if (!Array.isArray(formRows) || formRows.length === 0) return null;
    const [rows] = await this.database.query(`
      SELECT id, field_key, label, field_type, help_text, placeholder,
             options_json, is_required, sort_order
        FROM form_fields
       WHERE form_id = ?
       ORDER BY sort_order ASC, id ASC
    `, [formId]);
    const fields = (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    return {
      fields: fields.map((row) => ({
        id: Number(row.id),
        formId,
        fieldKey: String(row.field_key ?? ''),
        label: String(row.label ?? ''),
        fieldType: ['text', 'email', 'textarea', 'select', 'checkbox'].includes(String(row.field_type)) ? String(row.field_type) : 'text',
        helpText: nullableString(row, 'help_text'),
        placeholder: nullableString(row, 'placeholder'),
        options: parseOptions(row.options_json),
        isRequired: Boolean(row.is_required),
        sortOrder: Number(row.sort_order ?? 0),
      })),
    };
  }

  async createFormField(formId: number, input: FormFieldWriteInput): Promise<number | null> {
    const [formRows] = await this.database.query('SELECT id FROM forms WHERE id = ? LIMIT 1', [formId]);
    if (!Array.isArray(formRows) || formRows.length === 0) return null;
    const [result] = await this.database.query(
      `INSERT INTO form_fields
        (form_id, field_key, label, field_type, help_text, placeholder, options_json, is_required, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [formId, input.fieldKey, input.label, input.fieldType, input.helpText, input.placeholder, JSON.stringify(input.options), input.isRequired ? 1 : 0, input.sortOrder],
    );
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateFormField(id: number, input: FormFieldWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE form_fields
          SET field_key = ?, label = ?, field_type = ?, help_text = ?, placeholder = ?,
              options_json = ?, is_required = ?, sort_order = ?
        WHERE id = ?`,
      [input.fieldKey, input.label, input.fieldType, input.helpText, input.placeholder, JSON.stringify(input.options), input.isRequired ? 1 : 0, input.sortOrder, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteFormField(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM form_fields WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async submitNewsletter(formId: number, email: string, pageId: number | null, sourcePath: string): Promise<'created' | 'duplicate' | 'not_found'> {
    const [formRows] = await this.database.query(
      `SELECT id FROM forms WHERE id = ? AND form_type = 'newsletter' AND status = 'active' LIMIT 1`,
      [formId],
    );
    if (!Array.isArray(formRows) || formRows.length === 0) return 'not_found';
    const [result] = await this.database.query(
      `INSERT IGNORE INTO newsletter_subscribers
        (form_id, page_id, email, consent, source_path)
       VALUES (?, ?, ?, 1, ?)`,
      [formId, pageId, email, sourcePath.slice(0, 255)],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'created' : 'duplicate';
  }

  async createPage(input: PageWriteInput): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO pages
        (title, slug, status, template, nav_label, show_in_nav,
         meta_title, meta_description, og_title, og_description, og_image,
         sort_order, author_user_id, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        input.title,
        input.slug,
        input.status,
        input.template,
        input.navLabel,
        input.showInNav ? 1 : 0,
        input.metaTitle,
        input.metaDescription,
        input.ogTitle,
        input.ogDescription,
        input.ogImage,
        input.sortOrder,
        input.authorUserId || null,
      ],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('page_insert_failed');
    await this.syncPageNavigation(id, input);
    return id;
  }

  async updatePage(id: number, input: PageWriteInput): Promise<boolean | 'conflict'> {
    const [existingRows] = await this.database.query(
      `SELECT id, slug, system_key, updated_at
         FROM pages
        WHERE id = ? AND deleted_at IS NULL
        LIMIT 1`,
      [id],
    );
    const existing = (Array.isArray(existingRows) ? existingRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!existing) return false;
    const expectedUpdatedAt = input.expectedUpdatedAt?.trim() || null;
    const [result] = await this.database.query(
      `UPDATE pages
          SET title = ?, slug = ?, status = ?, template = ?, nav_label = ?,
              show_in_nav = ?, meta_title = ?, meta_description = ?,
              og_title = ?, og_description = ?, og_image = ?, sort_order = ?
        WHERE id = ? AND deleted_at IS NULL${expectedUpdatedAt ? ' AND updated_at = ?' : ''}`,
      [
        input.title,
        input.slug,
        input.status,
        input.template,
        input.navLabel,
        input.showInNav ? 1 : 0,
        input.metaTitle,
        input.metaDescription,
        input.ogTitle,
        input.ogDescription,
        input.ogImage,
        input.sortOrder,
        id,
        ...(expectedUpdatedAt ? [expectedUpdatedAt] : []),
      ],
    );
    if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) {
      return expectedUpdatedAt ? 'conflict' : false;
    }
    if (String(existing.slug ?? '') !== input.slug) {
      await this.database.query(
        `INSERT INTO page_slug_redirects (old_slug, page_id, system_key)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE page_id = VALUES(page_id), system_key = VALUES(system_key)`,
        [String(existing.slug ?? ''), id, existing.system_key == null ? null : String(existing.system_key)],
      );
    }
    await this.syncPageNavigation(id, input);
    return true;
  }

  private async syncPageNavigation(pageId: number, input: PageWriteInput): Promise<void> {
    if (input.showInNav) {
      await this.database.query(
        `INSERT INTO navigation_items
          (source_type, page_id, label, url, target, is_visible, sort_order, created_at, updated_at)
         VALUES ('page', ?, ?, ?, NULL, 1, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE
           label = VALUES(label), url = VALUES(url), is_visible = 1,
           sort_order = VALUES(sort_order), updated_at = CURRENT_TIMESTAMP(3)`,
        [pageId, input.navLabel || input.title, `/${input.slug}`, input.sortOrder],
      );
      return;
    }
    await this.database.query(
      `UPDATE navigation_items
          SET is_visible = 0, updated_at = CURRENT_TIMESTAMP(3)
        WHERE page_id = ? AND source_type = 'page'`,
      [pageId],
    );
  }

  async deletePage(id: number): Promise<'deleted' | 'not_found' | 'protected'> {
    const [rows] = await this.database.query(
      `SELECT slug, system_key
         FROM pages
        WHERE id = ? AND deleted_at IS NULL
        LIMIT 1`,
      [id],
    );
    const page = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!page) return 'not_found';
    const systemKey = String(page.system_key ?? '');
    const slug = String(page.slug ?? '');
    if (['home', 'about', 'contact'].includes(systemKey || slug)) return 'protected';
    const [result] = await this.database.query(
      `UPDATE pages SET deleted_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async createPageSection(pageId: number, input: PageSectionWriteInput): Promise<number | null> {
    const [pageRows] = await this.database.query(
      'SELECT id FROM pages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pageId],
    );
    if (!Array.isArray(pageRows) || pageRows.length === 0) return null;
    const [result] = await this.database.query(
      `INSERT INTO page_sections
        (page_id, section_kind, form_id, heading, content, wrapper_class,
         sort_order, is_required)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [pageId, input.sectionKind, input.formId, input.heading, input.content, input.wrapperClass, input.sortOrder],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  async updatePageSection(id: number, input: PageSectionWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE page_sections
          SET section_kind = ?, form_id = ?, heading = ?, content = ?, wrapper_class = ?
        WHERE id = ?`,
      [input.sectionKind, input.formId, input.heading, input.content, input.wrapperClass, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updatePageSectionContent(id: number, content: string): Promise<boolean> {
    const [result] = await this.database.query(
      'UPDATE page_sections SET content = ? WHERE id = ?',
      [content, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async reorderPages(ids: number[]): Promise<boolean> {
    if (ids.length > 100 || new Set(ids).size !== ids.length) return false;
    for (const [index, id] of ids.entries()) {
      const [result] = await this.database.query('UPDATE pages SET sort_order = ? WHERE id = ? AND deleted_at IS NULL', [index, id]);
      if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) return false;
    }
    return true;
  }

  async deletePageSection(id: number): Promise<'deleted' | 'not_found' | 'required'> {
    const [rows] = await this.database.query(
      'SELECT is_required FROM page_sections WHERE id = ? LIMIT 1',
      [id],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return 'not_found';
    if (Boolean(row.is_required)) return 'required';
    const [result] = await this.database.query('DELETE FROM page_sections WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async reorderPageSections(pageId: number, ids: number[]): Promise<boolean> {
    const [pageRows] = await this.database.query(
      'SELECT id FROM pages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pageId],
    );
    if (!Array.isArray(pageRows) || pageRows.length === 0) return false;
    for (const [index, id] of ids.entries()) {
      await this.database.query(
        'UPDATE page_sections SET sort_order = ? WHERE id = ? AND page_id = ?',
        [index, id, pageId],
      );
    }
    return true;
  }

  async createExternalNavigation(label: string, url: string, isVisible: boolean, openInNewTab: boolean): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO navigation_items
        (source_type, label, url, target, is_visible, sort_order, created_at, updated_at)
       SELECT 'external', ?, ?, ?, ?, COALESCE(MAX(sort_order), -1) + 1,
              CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)
         FROM navigation_items
        WHERE is_visible = ?`,
      [label, url, openInNewTab ? '_blank' : null, isVisible ? 1 : 0, isVisible ? 1 : 0],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('navigation_insert_failed');
    return id;
  }

  private async navigationItem(id: number): Promise<Record<string, unknown> | null> {
    const [rows] = await this.database.query(
      'SELECT id, source_type, label, target FROM navigation_items WHERE id = ? LIMIT 1',
      [id],
    );
    return (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined ?? null;
  }

  async updateExternalNavigationLabel(id: number, label: string): Promise<'updated' | 'not_found' | 'protected'> {
    const item = await this.navigationItem(id);
    if (!item) return 'not_found';
    if (String(item.source_type) !== 'external') return 'protected';
    const [result] = await this.database.query(
      'UPDATE navigation_items SET label = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?',
      [label, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'updated' : 'not_found';
  }

  async toggleNavigationVisibility(id: number): Promise<'updated' | 'not_found'> {
    const item = await this.navigationItem(id);
    if (!item) return 'not_found';
    const [result] = await this.database.query(
      `UPDATE navigation_items
          SET is_visible = CASE WHEN is_visible = 1 THEN 0 ELSE 1 END,
              sort_order = (
                SELECT next_order FROM (
                  SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order
                    FROM navigation_items n2
                   WHERE n2.is_visible = CASE WHEN navigation_items.is_visible = 1 THEN 0 ELSE 1 END
                ) ordered
              ),
              updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ?`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'updated' : 'not_found';
  }

  async toggleExternalNavigationTarget(id: number): Promise<'updated' | 'not_found' | 'protected'> {
    const item = await this.navigationItem(id);
    if (!item) return 'not_found';
    if (String(item.source_type) !== 'external') return 'protected';
    const [result] = await this.database.query(
      `UPDATE navigation_items
          SET target = CASE WHEN target = '_blank' THEN NULL ELSE '_blank' END,
              updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ?`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'updated' : 'not_found';
  }

  async deleteExternalNavigation(id: number): Promise<'deleted' | 'not_found' | 'protected'> {
    const item = await this.navigationItem(id);
    if (!item) return 'not_found';
    if (String(item.source_type) !== 'external') return 'protected';
    const [result] = await this.database.query('DELETE FROM navigation_items WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async reorderNavigation(isVisible: boolean, ids: number[]): Promise<void> {
    for (const [index, id] of ids.entries()) {
      await this.database.query(
        `UPDATE navigation_items
            SET sort_order = ?, updated_at = CURRENT_TIMESTAMP(3)
          WHERE id = ? AND is_visible = ?`,
        [index, id, isVisible ? 1 : 0],
      );
    }
  }

  async createArtPiece(input: ArtPieceWriteInput, user: AuthUser): Promise<{ id: number; versionId: number | null }> {
    const [result] = await this.database.query(
      `INSERT INTO art_pieces
        (owner_user_id, title, prompt, engine, status, thumbnail_url,
         description, sort_order, comments_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [
        user.id,
        input.title,
        input.prompt,
        input.engine,
        input.status,
        input.thumbnailUrl,
        input.description,
        input.sortOrder,
        input.commentsEnabled ? 1 : 0,
      ],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('art_piece_insert_failed');
    const versionId = input.code ? await this.insertArtPieceVersion(id, 1, input, input.code) : null;
    if (versionId) await this.database.query('UPDATE art_pieces SET current_version_id = ? WHERE id = ?', [versionId, id]);
    return { id, versionId };
  }

  private async insertArtPieceVersion(
    pieceId: number,
    versionNumber: number,
    input: ArtPieceWriteInput,
    code: ArtPieceCodeInput,
  ): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO art_piece_versions
        (art_piece_id, version_number, prompt, html_code, css_code,
         generated_code, engine, generation_vendor, generation_model,
         validation_status, generation_attempt_count, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unvalidated', ?, NULL, CURRENT_TIMESTAMP(3))`,
      [pieceId, versionNumber, input.prompt?.trim() || null, code.htmlCode, code.cssCode, code.generatedCode, input.engine, input.generationVendor ?? null, input.generationModel ?? null, input.generationAttemptCount ?? 0],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('art_piece_version_insert_failed');
    if (input.mediaRefs !== undefined) await this.replaceVersionMediaRefs(id, input.mediaRefs);
    return id;
  }

  async updateArtPiece(id: number, input: ArtPieceWriteInput): Promise<{ versionId: number | null } | null> {
    const [existingRows] = await this.database.query(
      'SELECT id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    if (!Array.isArray(existingRows) || existingRows.length === 0) return null;
    const [result] = await this.database.query(
      `UPDATE art_pieces
          SET title = ?, prompt = ?, engine = ?, status = ?, thumbnail_url = ?,
              description = ?, sort_order = ?, comments_enabled = ?,
              updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [input.title, input.prompt, input.engine, input.status, input.thumbnailUrl, input.description, input.sortOrder, input.commentsEnabled ? 1 : 0, id],
    );
    if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) return null;
    let versionId: number | null = null;
    if (input.code) {
      const [versionRows] = await this.database.query(
        'SELECT COALESCE(MAX(version_number), 0) AS max_version FROM art_piece_versions WHERE art_piece_id = ?',
        [id],
      );
      const maxVersion = Number(((Array.isArray(versionRows) ? versionRows[0] : undefined) as Record<string, unknown> | undefined)?.max_version ?? 0);
      versionId = await this.insertArtPieceVersion(id, maxVersion + 1, input, input.code);
      await this.database.query('UPDATE art_pieces SET current_version_id = ? WHERE id = ?', [versionId, id]);
    }
    return { versionId };
  }

  async updateArtPieceStatus(id: number, status: 'active' | 'draft' | 'archived'): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE art_pieces
          SET status = ?, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [status, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updateArtPieceThumbnail(id: number, thumbnailUrl: string, altText: string | null): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE art_pieces
          SET thumbnail_url = ?, thumbnail_alt_text = ?, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [thumbnailUrl, altText, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteArtPiece(id: number): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE art_pieces SET deleted_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async reorderArtPieces(ids: number[]): Promise<boolean> {
    for (const [sortOrder, id] of ids.entries()) {
      await this.database.query('UPDATE art_pieces SET sort_order = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND deleted_at IS NULL', [sortOrder, id]);
    }
    return true;
  }

  async createArtPieceVersion(pieceId: number, input: ArtPieceVersionWriteInput): Promise<number | null> {
    const [pieceRows] = await this.database.query(
      'SELECT id, current_version_id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pieceId],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) return null;
    const piece = pieceRows[0] as Record<string, unknown>;

    if (input.expectedVersionNumber !== undefined && piece.current_version_id) {
      const [currentVerRows] = await this.database.query(
        'SELECT version_number FROM art_piece_versions WHERE id = ? LIMIT 1',
        [piece.current_version_id],
      );
      const currentVer = Array.isArray(currentVerRows) ? (currentVerRows[0] as Record<string, unknown> | undefined) : undefined;
      if (currentVer && Number(currentVer.version_number) !== input.expectedVersionNumber) {
        throw new Error('stale_base_version');
      }
    }

    const [versionRows] = await this.database.query(
      'SELECT COALESCE(MAX(version_number), 0) AS max_version FROM art_piece_versions WHERE art_piece_id = ?',
      [pieceId],
    );
    const nextVersion = Number(((Array.isArray(versionRows) ? versionRows[0] : undefined) as Record<string, unknown> | undefined)?.max_version ?? 0) + 1;
    const isDraft = input.isDraftAttempt === true ? 1 : 0;
    const sonicStr = input.sonicParams == null ? null : typeof input.sonicParams === 'string' ? input.sonicParams : JSON.stringify(input.sonicParams);
    const cameraOverlay = input.cameraOverlay == null ? null : String(input.cameraOverlay);
    const cameraPlacement = input.cameraPlacement == null ? null : String(input.cameraPlacement);

    const [result] = await this.database.query(
      `INSERT INTO art_piece_versions
        (art_piece_id, version_number, prompt, html_code, css_code,
         generated_code, engine, generation_vendor, generation_model,
         generation_mode, validation_status, generation_attempt_count, notes,
         is_draft_attempt, attempt_sequence_token, ai_profile_id, ai_persona_id,
         sonic_params, camera_overlay, camera_placement, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'validated', ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        pieceId, nextVersion, input.prompt, input.code.htmlCode, input.code.cssCode,
        input.code.generatedCode, input.engine, input.generationVendor ?? null, input.generationModel ?? null,
        input.generationMode ?? null, input.generationAttemptCount ?? 0, input.notes,
        isDraft, input.attemptSequenceToken ?? null, input.aiProfileId ?? null, input.aiPersonaId ?? null,
        sonicStr, cameraOverlay, cameraPlacement,
      ],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('art_piece_version_insert_failed');
    if (!isDraft) {
      await this.database.query('UPDATE art_pieces SET current_version_id = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [id, pieceId]);
    }
    if (input.mediaRefs !== undefined) await this.replaceVersionMediaRefs(id, input.mediaRefs);
    return id;
  }

  async persistDraftAttempt(input: {
    pieceId: number;
    engine: string;
    generationMode?: string | null;
    prompt: string;
    code: ArtPieceCodeInput;
    profileId?: number | null;
    personaId?: number | null;
    sequenceToken?: string | null;
    attemptNumber?: number;
    validationStatus?: string;
    sonicParams?: unknown | null;
    structuredSpec?: unknown | null;
    mediaRefs?: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>;
  }): Promise<number> {
    const [pieceRows] = await this.database.query(
      'SELECT id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [input.pieceId],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) throw new Error('not_found');
    const [versionRows] = await this.database.query(
      'SELECT COALESCE(MAX(version_number), 0) AS max_version FROM art_piece_versions WHERE art_piece_id = ?',
      [input.pieceId],
    );
    const nextVersion = Number(((Array.isArray(versionRows) ? versionRows[0] : undefined) as Record<string, unknown> | undefined)?.max_version ?? 0) + 1;
    const sonicStr = input.sonicParams == null ? null : typeof input.sonicParams === 'string' ? input.sonicParams : JSON.stringify(input.sonicParams);
    const structuredStr = input.structuredSpec == null ? null : typeof input.structuredSpec === 'string' ? input.structuredSpec : JSON.stringify(input.structuredSpec);
    const [result] = await this.database.query(
      `INSERT INTO art_piece_versions
        (art_piece_id, version_number, prompt, html_code, css_code,
         generated_code, engine, generation_mode, validation_status,
         generation_attempt_count, notes, is_draft_attempt, attempt_sequence_token,
         ai_profile_id, ai_persona_id, sonic_params, structured_spec, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AI draft attempt', 1, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        input.pieceId, nextVersion, input.prompt, input.code.htmlCode, input.code.cssCode,
        input.code.generatedCode, input.engine, input.generationMode ?? null, input.validationStatus || 'validated',
        input.attemptNumber ?? 1, input.sequenceToken ?? null, input.profileId ?? null,
        input.personaId ?? null, sonicStr, structuredStr,
      ],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('draft_attempt_insert_failed');
    if (input.mediaRefs !== undefined) await this.replaceVersionMediaRefs(id, input.mediaRefs);
    return id;
  }

  async promoteDraftToCurrent(pieceId: number, draftVersionId: number, input: {
    prompt: string;
    code?: ArtPieceCodeInput;
    sonicParams?: unknown | null;
    structuredSpec?: unknown | null;
    expectedVersionNumber?: number;
    profileId?: number | null;
    personaId?: number | null;
    mediaRefs?: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>;
  }): Promise<{ versionId: number; versionNumber: number } | 'not_found' | 'stale_base_version'> {
    const [pieceRows] = await this.database.query(
      'SELECT id, current_version_id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pieceId],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) return 'not_found';
    const piece = pieceRows[0] as Record<string, unknown>;

    if (input.expectedVersionNumber !== undefined && piece.current_version_id) {
      const [currentVerRows] = await this.database.query(
        'SELECT version_number FROM art_piece_versions WHERE id = ? LIMIT 1',
        [piece.current_version_id],
      );
      const currentVer = Array.isArray(currentVerRows) ? (currentVerRows[0] as Record<string, unknown> | undefined) : undefined;
      if (currentVer && Number(currentVer.version_number) !== input.expectedVersionNumber) {
        return 'stale_base_version';
      }
    }

    const [draftRows] = await this.database.query(
      'SELECT id, version_number, is_draft_attempt, attempt_sequence_token FROM art_piece_versions WHERE id = ? AND art_piece_id = ? LIMIT 1',
      [draftVersionId, pieceId],
    );
    const draft = Array.isArray(draftRows) ? (draftRows[0] as Record<string, unknown> | undefined) : undefined;
    if (!draft) return 'not_found';

    if (Boolean(draft.is_draft_attempt)) {
      const [maxVerRows] = await this.database.query(
        'SELECT COALESCE(MAX(version_number), 0) AS max_ver FROM art_piece_versions WHERE art_piece_id = ? AND is_draft_attempt = 0',
        [pieceId],
      );
      const nextVersion = Number(((Array.isArray(maxVerRows) ? maxVerRows[0] : undefined) as Record<string, unknown> | undefined)?.max_ver ?? 0) + 1;

      const updates: string[] = ['is_draft_attempt = 0', 'version_number = ?', 'prompt = ?', 'validation_status = \'validated\''];
      const params: unknown[] = [nextVersion, input.prompt];
      if (input.code) {
        updates.push('html_code = ?', 'css_code = ?', 'generated_code = ?');
        params.push(input.code.htmlCode, input.code.cssCode, input.code.generatedCode);
      }
      if (input.sonicParams !== undefined) {
        updates.push('sonic_params = ?');
        params.push(input.sonicParams == null ? null : typeof input.sonicParams === 'string' ? input.sonicParams : JSON.stringify(input.sonicParams));
      }
      if (input.structuredSpec !== undefined) {
        updates.push('structured_spec = ?');
        params.push(input.structuredSpec == null ? null : typeof input.structuredSpec === 'string' ? input.structuredSpec : JSON.stringify(input.structuredSpec));
      }
      if (input.profileId !== undefined) {
        updates.push('ai_profile_id = ?');
        params.push(input.profileId);
      }
      if (input.personaId !== undefined) {
        updates.push('ai_persona_id = ?');
        params.push(input.personaId);
      }
      params.push(draftVersionId);
      await this.database.query(`UPDATE art_piece_versions SET ${updates.join(', ')} WHERE id = ?`, params);

      if (input.mediaRefs !== undefined) {
        await this.replaceVersionMediaRefs(draftVersionId, input.mediaRefs);
      }

      await this.database.query('UPDATE art_pieces SET current_version_id = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [draftVersionId, pieceId]);

      if (draft.attempt_sequence_token) {
        await this.database.query(
          'DELETE FROM art_piece_versions WHERE art_piece_id = ? AND attempt_sequence_token = ? AND is_draft_attempt = 1 AND id != ?',
          [pieceId, draft.attempt_sequence_token, draftVersionId],
        );
      }

      return { versionId: draftVersionId, versionNumber: nextVersion };
    } else {
      if (piece.current_version_id !== draftVersionId) {
        await this.database.query('UPDATE art_pieces SET current_version_id = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [draftVersionId, pieceId]);
      }
      return { versionId: draftVersionId, versionNumber: Number(draft.version_number) };
    }
  }

  async updateArtPieceVersion(pieceId: number, versionId: number, input: ArtPieceVersionWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE art_piece_versions
          SET prompt = ?, html_code = ?, css_code = ?, generated_code = ?,
              engine = ?, generation_vendor = ?, generation_model = ?,
              generation_attempt_count = ?, notes = ?, validation_status = 'unvalidated'
        WHERE id = ? AND art_piece_id = ?`,
      [input.prompt, input.code.htmlCode, input.code.cssCode, input.code.generatedCode, input.engine, input.generationVendor ?? null, input.generationModel ?? null, input.generationAttemptCount ?? 0, input.notes, versionId, pieceId],
    );
    if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) return false;
    if (input.mediaRefs !== undefined) await this.replaceVersionMediaRefs(versionId, input.mediaRefs);
    return true;
  }

  private async replaceVersionMediaRefs(versionId: number, refs: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>): Promise<void> {
    const uniqueIds = [...new Set(refs.map((ref) => ref.mediaFileId))];
    if (uniqueIds.length > 0) {
      const placeholders = uniqueIds.map(() => '?').join(', ');
      const [mediaRows] = await this.database.query(
        `SELECT id FROM media_files WHERE id IN (${placeholders}) AND deleted_at IS NULL AND status = 'ready'`,
        uniqueIds,
      );
      const validIds = new Set((Array.isArray(mediaRows) ? mediaRows : []).map((row) => Number((row as Record<string, unknown>).id)));
      if (validIds.size !== uniqueIds.length) throw new Error('invalid_media_reference');
    }
    await this.database.query('DELETE FROM art_piece_version_media_refs WHERE art_piece_version_id = ?', [versionId]);
    for (const ref of refs.slice(0, 50)) {
      await this.database.query(
        `INSERT INTO art_piece_version_media_refs
          (art_piece_version_id, media_file_id, intent_text, sort_order)
         SELECT ?, id, ?, ? FROM media_files
          WHERE id = ? AND deleted_at IS NULL AND status = 'ready'`,
        [versionId, ref.intentText, ref.sortOrder, ref.mediaFileId],
      );
    }
  }

  async setCurrentArtPieceVersion(pieceId: number, versionId: number): Promise<'updated' | 'not_found' | 'draft_attempt'> {
    const [rows] = await this.database.query(
      `SELECT id, is_draft_attempt
         FROM art_piece_versions
        WHERE id = ? AND art_piece_id = ?
        LIMIT 1`,
      [versionId, pieceId],
    );
    const version = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!version) return 'not_found';
    if (Boolean(version.is_draft_attempt)) return 'draft_attempt';
    const [result] = await this.database.query(
      'UPDATE art_pieces SET current_version_id = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND deleted_at IS NULL',
      [versionId, pieceId],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'updated' : 'not_found';
  }

  async deleteArtPieceVersion(pieceId: number, versionId: number): Promise<'deleted' | 'not_found' | 'current' | 'draft_attempt'> {
    const [rows] = await this.database.query(
      `SELECT v.id, v.is_draft_attempt, p.current_version_id
         FROM art_piece_versions v
         JOIN art_pieces p ON p.id = v.art_piece_id
        WHERE v.id = ? AND v.art_piece_id = ? AND p.deleted_at IS NULL
        LIMIT 1`,
      [versionId, pieceId],
    );
    const version = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!version) return 'not_found';
    if (Number(version.current_version_id) === versionId) return 'current';
    if (Boolean(version.is_draft_attempt)) return 'draft_attempt';
    const [result] = await this.database.query('DELETE FROM art_piece_versions WHERE id = ? AND art_piece_id = ?', [versionId, pieceId]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async forkArtPieceVersion(pieceId: number, versionId: number, user: AuthUser): Promise<{ pieceId: number; versionId: number } | null> {
    const [rows] = await this.database.query(
      `SELECT p.title AS piece_title, p.description, v.prompt, v.engine,
              v.html_code, v.css_code, v.generated_code, v.version_number
         FROM art_piece_versions v
         JOIN art_pieces p ON p.id = v.art_piece_id
        WHERE v.id = ? AND v.art_piece_id = ? AND p.deleted_at IS NULL
        LIMIT 1`,
      [versionId, pieceId],
    );
    const source = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!source) return null;
    const [pieceResult] = await this.database.query(
      `INSERT INTO art_pieces
        (owner_user_id, title, prompt, engine, status, description,
         sort_order, comments_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'draft', ?, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [user.id, `${String(source.piece_title ?? 'Untitled')} (forked from v${Number(source.version_number ?? 0)})`, source.prompt ?? null, source.engine ?? 'p5', source.description ?? null],
    );
    const newPieceId = Number((pieceResult as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(newPieceId) || newPieceId < 1) throw new Error('art_piece_fork_failed');
    const [versionResult] = await this.database.query(
      `INSERT INTO art_piece_versions
        (art_piece_id, version_number, prompt, html_code, css_code,
         generated_code, engine, generation_vendor, generation_model,
         validation_status, generation_attempt_count, notes, created_at)
       VALUES (?, 1, ?, ?, ?, ?, ?, NULL, NULL, 'unvalidated', 0, NULL, CURRENT_TIMESTAMP(3))`,
      [newPieceId, source.prompt ?? null, source.html_code ?? '', source.css_code ?? '', source.generated_code ?? '', source.engine ?? 'p5'],
    );
    const newVersionId = Number((versionResult as { insertId?: number }).insertId ?? 0);
    await this.database.query('UPDATE art_pieces SET current_version_id = ? WHERE id = ?', [newVersionId, newPieceId]);
    return { pieceId: newPieceId, versionId: newVersionId };
  }

  async posts(
    optionsOrLimit: number | PublicPostsOptions = 25,
    offsetParam = 0,
    filtersParam?: { q?: string; cat?: string; sort?: 'newest' | 'oldest' | 'relevance' },
  ) {
    const options = typeof optionsOrLimit === 'number'
      ? { limit: optionsOrLimit, offset: offsetParam, ...filtersParam }
      : (optionsOrLimit || {});

    const boundedLimit = Math.min(Math.max(Math.trunc(Number(options.limit ?? 25) || 25), 1), 100);
    const boundedOffset = Math.min(Math.max(Math.trunc(Number(options.offset ?? 0) || 0), 0), 10_000);
    const rawQ = (options.q ?? '').trim().slice(0, 200);
    const cat = (options.cat ?? '').trim().slice(0, 160);
    let sort = options.sort === 'oldest' || options.sort === 'relevance' ? options.sort : 'newest';
    if (sort === 'relevance' && rawQ === '') {
      sort = 'newest';
    }

    const parsed = rawQ ? parseSearchQuery(rawQ) : null;
    const useRelevance = sort === 'relevance' && Boolean(parsed && parsed.boolean !== '');

    let selectClause = `
      SELECT p.id, p.author_name, p.author_image_url, p.title,
             p.content, p.content_text, p.source_canonical_url,
             p.featured_image_url, p.comments_enabled, p.created_at,
             COUNT(DISTINCT cm.id) AS comment_count,
             COUNT(DISTINCT r.id) AS reaction_count
    `;
    let fromClause = `
        FROM posts p
        LEFT JOIN comments cm ON cm.post_id = p.id AND cm.deleted_at IS NULL
        LEFT JOIN reactions r ON r.post_id = p.id
    `;
    const whereClauses: string[] = ["p.status = 'published'", "p.deleted_at IS NULL"];
    const baseParams: unknown[] = [];

    if (cat !== '') {
      fromClause += `
        INNER JOIN post_categories pc ON pc.post_id = p.id
        INNER JOIN categories c ON c.id = pc.category_id
               AND c.slug = ? AND c.category_scope = 'blog' AND c.deleted_at IS NULL
      `;
      baseParams.push(cat);
    }

    const orderClause = sort === 'oldest' ? 'p.created_at ASC, p.id ASC' : 'p.created_at DESC, p.id DESC';

    let rows: unknown;
    if (useRelevance && parsed) {
      const like = likePattern(rawQ);
      const relevanceSql = `
        ${selectClause}, MATCH(p.content_text) AGAINST(? IN BOOLEAN MODE) AS relevance
        ${fromClause}
        WHERE ${whereClauses.join(' AND ')}
          AND (MATCH(p.content_text) AGAINST(? IN BOOLEAN MODE) OR p.title LIKE ? OR p.content_text LIKE ? OR p.content LIKE ?)
        GROUP BY p.id
        ORDER BY relevance DESC, p.created_at DESC, p.id DESC
        LIMIT ? OFFSET ?
      `;
      const relevanceParams = [parsed.boolean, ...baseParams, parsed.boolean, like, like, like, boundedLimit, boundedOffset];
      try {
        const [resultRows] = await this.database.query(relevanceSql, relevanceParams);
        rows = resultRows;
      } catch {
        const fallbackSql = `
          ${selectClause}
          ${fromClause}
          WHERE ${whereClauses.join(' AND ')}
            AND (p.title LIKE ? OR p.content_text LIKE ? OR p.content LIKE ?)
          GROUP BY p.id
          ORDER BY p.created_at DESC, p.id DESC
          LIMIT ? OFFSET ?
        `;
        const fallbackParams = [...baseParams, like, like, like, boundedLimit, boundedOffset];
        const [resultRows] = await this.database.query(fallbackSql, fallbackParams);
        rows = resultRows;
      }
    } else {
      if (rawQ !== '') {
        const like = likePattern(rawQ);
        whereClauses.push('(p.title LIKE ? OR p.content_text LIKE ? OR p.content LIKE ?)');
        baseParams.push(like, like, like);
      }
      const sql = `
        ${selectClause}
        ${fromClause}
        WHERE ${whereClauses.join(' AND ')}
        GROUP BY p.id
        ORDER BY ${orderClause}
        LIMIT ? OFFSET ?
      `;
      const params = [...baseParams, boundedLimit, boundedOffset];
      const [resultRows] = await this.database.query(sql, params);
      rows = resultRows;
    }

    const posts = (Array.isArray(rows) ? rows : []) as PostRow[];
    const categories = await this.categoriesForPosts(posts.map((post) => Number(post.id)));
    return {
      posts: posts.map((post) => publicPost(post, categories.get(Number(post.id)) || [])),
      pagination: { limit: boundedLimit, offset: boundedOffset, returned: posts.length },
    };
  }

  async adminPosts(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT p.id, p.author_name, p.author_image_url, p.title,
             p.content, p.content_text, p.content_format, p.status,
             p.scheduled_at, p.source_canonical_url, p.featured_image_url,
             p.comments_enabled, p.created_at,
             COUNT(DISTINCT cm.id) AS comment_count,
             COUNT(DISTINCT r.id) AS reaction_count
        FROM posts p
        LEFT JOIN comments cm ON cm.post_id = p.id AND cm.deleted_at IS NULL
        LEFT JOIN reactions r ON r.post_id = p.id
       WHERE p.deleted_at IS NULL
       GROUP BY p.id
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ?
    `, [boundedLimit]);
    const posts = (Array.isArray(rows) ? rows : []) as PostRow[];
    const categories = await this.adminCategoriesForPosts(posts.map((post) => Number(post.id)));
    return {
      posts: posts.map((post) => ({
        ...publicPost(post, categories.get(Number(post.id)) || []),
        content: String(post.content ?? ''),
        contentFormat: post.content_format === 'html' ? 'html' : 'plain',
        status: String(post.status ?? 'draft'),
        scheduledAt: post.scheduled_at == null ? null : String(post.scheduled_at),
      })),
      pagination: { limit: boundedLimit, returned: posts.length },
    };
  }

  async adminMedia(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT id, mime_type, byte_size, original_name, title, alt_text,
             status, created_at, confirmed_at
        FROM media_files
       WHERE deleted_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT ?
    `, [boundedLimit]);
    const files = (Array.isArray(rows) ? rows : []) as MediaAssetRow[];
    return {
      media: files.map((file) => ({
        id: Number(file.id),
        mimeType: String(file.mime_type ?? 'application/octet-stream'),
        byteSize: Number(file.byte_size ?? 0),
        filename: nullableString(file, 'original_name'),
        title: nullableString(file, 'title'),
        altText: nullableString(file, 'alt_text'),
        status: String(file.status ?? 'draft'),
        createdAt: file.created_at == null ? null : String(file.created_at),
        confirmedAt: file.confirmed_at == null ? null : String(file.confirmed_at),
      })),
      pagination: { limit: boundedLimit, returned: files.length },
    };
  }

  async adminMediaAssets(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT id, url, filename, mime_type, byte_size, alt_text, title,
             uploaded_at
        FROM media_assets
       WHERE deleted_at IS NULL AND file_data IS NOT NULL
       ORDER BY uploaded_at DESC, id DESC
       LIMIT ?
    `, [boundedLimit]);
    const assets = (Array.isArray(rows) ? rows : []) as MediaAssetRow[];
    return {
      mediaAssets: assets.map((asset) => ({
        id: Number(asset.id),
        url: nullableString(asset, 'url'),
        filename: nullableString(asset, 'filename'),
        mimeType: String(asset.mime_type ?? 'application/octet-stream'),
        byteSize: Number(asset.byte_size ?? 0),
        altText: nullableString(asset, 'alt_text'),
        title: nullableString(asset, 'title'),
        status: 'ready' as const,
        uploadedAt: asset.uploaded_at == null ? null : String(asset.uploaded_at),
      })),
      pagination: { limit: boundedLimit, returned: assets.length },
    };
  }

  async adminArtPieces(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT ap.id, ap.title, ap.description, ap.prompt, ap.engine, ap.status,
             ap.thumbnail_url, ap.thumbnail_alt_text, ap.comments_enabled,
             ap.sort_order, ap.current_version_id, ap.created_at, ap.updated_at
        FROM art_pieces ap
       WHERE ap.deleted_at IS NULL
       ORDER BY ap.sort_order ASC, ap.id ASC
       LIMIT ?
    `, [boundedLimit]);
    const pieces = (Array.isArray(rows) ? rows : []) as ArtPieceRow[];
    const decorated = await this.decorateArtPieces(pieces);
    const versionIds = decorated
      .map((piece) => piece.currentVersion?.id)
      .filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0);
    const mediaIdsByVersion = new Map<number, number[]>();
    if (versionIds.length > 0) {
      const placeholders = versionIds.map(() => '?').join(', ');
      const [mediaRows] = await this.database.query(
        `SELECT art_piece_version_id, media_file_id
           FROM art_piece_version_media_refs
          WHERE art_piece_version_id IN (${placeholders})
          ORDER BY sort_order ASC, id ASC`,
        versionIds,
      );
      for (const row of (Array.isArray(mediaRows) ? mediaRows : []) as Record<string, unknown>[]) {
        const versionId = Number(row.art_piece_version_id);
        const mediaIds = mediaIdsByVersion.get(versionId) || [];
        mediaIds.push(Number(row.media_file_id));
        mediaIdsByVersion.set(versionId, mediaIds);
      }
    }
    return {
      pieces: decorated.map((piece) => ({
        ...piece,
        mediaIds: piece.currentVersion?.id ? mediaIdsByVersion.get(piece.currentVersion.id) || [] : [],
      })),
      pagination: { limit: boundedLimit, returned: decorated.length },
    };
  }

  async adminStarterTemplates(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT id, template_key, engine, generation_mode, label, description,
             html_code, css_code, js_code, is_default, is_active,
             created_at, updated_at
        FROM art_piece_starter_templates
       ORDER BY generation_mode ASC, id ASC
       LIMIT ?
    `, [boundedLimit]);
    const templates = (Array.isArray(rows) ? rows : []) as StarterTemplateRow[];
    return {
      templates: templates.map((template) => ({
        id: Number(template.id),
        templateKey: String(template.template_key ?? ''),
        engine: String(template.engine ?? ''),
        generationMode: String(template.generation_mode ?? ''),
        label: String(template.label ?? ''),
        description: nullableString(template, 'description'),
        htmlCode: String(template.html_code ?? ''),
        cssCode: String(template.css_code ?? ''),
        jsCode: String(template.js_code ?? ''),
        isDefault: Boolean(template.is_default),
        isActive: Boolean(template.is_active),
        createdAt: template.created_at == null ? null : String(template.created_at),
        updatedAt: template.updated_at == null ? null : String(template.updated_at),
      })),
      pagination: { limit: boundedLimit, returned: templates.length },
    };
  }

  async updateStarterTemplate(id: number, input: {
    label: string;
    description: string | null;
    htmlCode: string;
    cssCode: string;
    jsCode: string;
    isDefault: boolean;
    isActive: boolean;
  }): Promise<'updated' | 'not_found'> {
    const [existingRows] = await this.database.query(
      'SELECT id, generation_mode FROM art_piece_starter_templates WHERE id = ? LIMIT 1',
      [id],
    );
    const existing = (Array.isArray(existingRows) ? existingRows[0] : undefined) as StarterTemplateRow | undefined;
    if (!existing) return 'not_found';
    const [result] = await this.database.query(`
      UPDATE art_piece_starter_templates
         SET label = ?, description = ?, html_code = ?, css_code = ?, js_code = ?,
             is_default = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?
    `, [input.label, input.description, input.htmlCode, input.cssCode, input.jsCode, input.isDefault ? 1 : 0, input.isActive ? 1 : 0, id]);
    if (input.isDefault) {
      await this.database.query(
        'UPDATE art_piece_starter_templates SET is_default = 0 WHERE generation_mode = ? AND id != ?',
        [String(existing.generation_mode ?? ''), id],
      );
    }
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'updated' : 'not_found';
  }

  async adminStarterTemplate(idOrKey: number | string) {
    const isId = typeof idOrKey === 'number' || /^\d+$/.test(String(idOrKey));
    const sql = isId
      ? 'SELECT * FROM art_piece_starter_templates WHERE id = ? LIMIT 1'
      : 'SELECT * FROM art_piece_starter_templates WHERE template_key = ? LIMIT 1';
    const [rows] = await this.database.query(sql, [idOrKey]);
    const template = (Array.isArray(rows) ? rows[0] : undefined) as StarterTemplateRow | undefined;
    if (!template) return null;
    return {
      id: Number(template.id),
      templateKey: String(template.template_key ?? ''),
      engine: String(template.engine ?? ''),
      generationMode: String(template.generation_mode ?? ''),
      label: String(template.label ?? ''),
      description: nullableString(template, 'description'),
      htmlCode: String(template.html_code ?? ''),
      cssCode: String(template.css_code ?? ''),
      jsCode: String(template.js_code ?? ''),
      isDefault: Boolean(template.is_default),
      isActive: Boolean(template.is_active),
      createdAt: template.created_at == null ? null : String(template.created_at),
      updatedAt: template.updated_at == null ? null : String(template.updated_at),
    };
  }

  async adminArtPieceVersions(pieceId: number) {
    const [pieceRows] = await this.database.query(
      'SELECT id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pieceId],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) return null;
    const [rows] = await this.database.query(`
      SELECT id, art_piece_id, version_number, engine, generation_mode,
             prompt, attempt_sequence_token, generation_attempt_count,
             validation_status, is_draft_attempt, notes, structured_spec, created_at
        FROM art_piece_versions
       WHERE art_piece_id = ?
       ORDER BY version_number DESC, created_at DESC, id DESC
       LIMIT 100
    `, [pieceId]);
    return {
      versions: (Array.isArray(rows) ? (rows as Record<string, unknown>[]) : []).map((row) => ({
        id: Number(row.id),
        artPieceId: Number(row.art_piece_id),
        versionNumber: Number(row.version_number ?? 0),
        engine: row.engine == null ? null : String(row.engine),
        generationMode: row.generation_mode == null ? null : String(row.generation_mode),
        prompt: row.prompt == null ? null : String(row.prompt),
        attemptSequenceToken: row.attempt_sequence_token == null ? null : String(row.attempt_sequence_token),
        generationAttemptCount: row.generation_attempt_count == null ? 1 : Number(row.generation_attempt_count),
        validationStatus: row.validation_status == null ? null : String(row.validation_status),
        isDraftAttempt: Boolean(row.is_draft_attempt),
        notes: row.notes == null ? null : String(row.notes),
        structuredSpec: row.structured_spec ? (typeof row.structured_spec === 'string' ? JSON.parse(row.structured_spec) : row.structured_spec) : null,
        createdAt: row.created_at == null ? null : String(row.created_at),
      })),
    };
  }

  async adminArtPiece(id: number) {
    const [rows] = await this.database.query(`
      SELECT ap.id, ap.owner_user_id, ap.title, ap.prompt, ap.engine,
             ap.status, ap.thumbnail_url, ap.thumbnail_alt_text,
             ap.description, ap.sort_order, ap.comments_enabled,
             ap.current_version_id, ap.created_at, ap.updated_at,
             u.name AS owner_name
        FROM art_pieces ap
        LEFT JOIN users u ON u.id = ap.owner_user_id
       WHERE ap.id = ? AND ap.deleted_at IS NULL
       LIMIT 1
    `, [id]);
    const piece = (Array.isArray(rows) ? rows[0] : undefined) as ArtPieceRow | undefined;
    if (!piece) return null;

    let categories: Array<{ id: number; name: string; slug: string }> = [];
    try {
      const [categoryRows] = await this.database.query(`
        SELECT c.id, c.name, c.slug
          FROM art_piece_categories apc
          JOIN categories c ON c.id = apc.category_id
         WHERE apc.art_piece_id = ? AND c.deleted_at IS NULL
         ORDER BY c.sort_order ASC, c.id ASC
      `, [id]);
      categories = (Array.isArray(categoryRows) ? (categoryRows as Record<string, unknown>[]) : []).map((c) => ({
        id: Number(c.id),
        name: String(c.name ?? ''),
        slug: String(c.slug ?? ''),
      }));
    } catch {
      // Table may not exist in all environments
    }

    let currentVersionRow: Record<string, unknown> | null = null;
    if (piece.current_version_id) {
      const [vRows] = await this.database.query(
        'SELECT * FROM art_piece_versions WHERE id = ? AND art_piece_id = ? LIMIT 1',
        [piece.current_version_id, id],
      );
      if (Array.isArray(vRows) && vRows.length > 0) currentVersionRow = vRows[0] as Record<string, unknown>;
    }
    if (!currentVersionRow) {
      const [vRows] = await this.database.query(
        'SELECT * FROM art_piece_versions WHERE art_piece_id = ? AND is_draft_attempt = 0 ORDER BY version_number DESC, id DESC LIMIT 1',
        [id],
      );
      if (Array.isArray(vRows) && vRows.length > 0) currentVersionRow = vRows[0] as Record<string, unknown>;
    }

    let mediaRefs: Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }> = [];
    if (currentVersionRow) {
      const [mRows] = await this.database.query(
        'SELECT media_file_id, intent_text, sort_order FROM art_piece_version_media_refs WHERE art_piece_version_id = ? ORDER BY sort_order ASC, id ASC',
        [currentVersionRow.id],
      );
      mediaRefs = (Array.isArray(mRows) ? (mRows as Record<string, unknown>[]) : []).map((m) => ({
        mediaFileId: Number(m.media_file_id),
        intentText: m.intent_text == null ? null : String(m.intent_text),
        sortOrder: Number(m.sort_order ?? 0),
      }));
    }

    return {
      id: Number(piece.id),
      title: String(piece.title ?? ''),
      description: piece.description == null ? null : String(piece.description),
      prompt: piece.prompt == null ? null : String(piece.prompt),
      engine: resolvePieceEngine({ engine: piece.engine, htmlCode: currentVersionRow?.html_code, generatedCode: currentVersionRow?.generated_code }).engine,
      status: String(piece.status ?? 'draft'),
      thumbnailUrl: nullableString(piece, 'thumbnail_url'),
      thumbnailAltText: nullableString(piece, 'thumbnail_alt_text'),
      sortOrder: Number(piece.sort_order ?? 0),
      commentsEnabled: Boolean(piece.comments_enabled),
      currentVersionId: piece.current_version_id == null ? null : Number(piece.current_version_id),
      categories,
      mediaIds: mediaRefs.map((m) => m.mediaFileId),
      currentVersion: currentVersionRow ? {
        id: Number(currentVersionRow.id),
        artPieceId: Number(currentVersionRow.art_piece_id),
        versionNumber: Number(currentVersionRow.version_number ?? 1),
        prompt: currentVersionRow.prompt == null ? null : String(currentVersionRow.prompt),
        engine: currentVersionRow.engine == null ? null : String(currentVersionRow.engine),
        generationMode: currentVersionRow.generation_mode == null ? null : String(currentVersionRow.generation_mode),
        generationVendor: currentVersionRow.generation_vendor == null ? null : String(currentVersionRow.generation_vendor),
        generationModel: currentVersionRow.generation_model == null ? null : String(currentVersionRow.generation_model),
        generationAttemptCount: currentVersionRow.generation_attempt_count == null ? 1 : Number(currentVersionRow.generation_attempt_count),
        htmlCode: String(currentVersionRow.html_code ?? ''),
        cssCode: String(currentVersionRow.css_code ?? ''),
        generatedCode: String(currentVersionRow.generated_code ?? ''),
        notes: currentVersionRow.notes == null ? null : String(currentVersionRow.notes),
        sonicParams: currentVersionRow.sonic_params ?? null,
        cameraOverlay: currentVersionRow.camera_overlay == null ? null : String(currentVersionRow.camera_overlay),
        cameraPlacement: currentVersionRow.camera_placement == null ? null : String(currentVersionRow.camera_placement),
        validationStatus: currentVersionRow.validation_status == null ? null : String(currentVersionRow.validation_status),
        isDraftAttempt: Boolean(currentVersionRow.is_draft_attempt),
        attemptSequenceToken: currentVersionRow.attempt_sequence_token == null ? null : String(currentVersionRow.attempt_sequence_token),
        mediaRefs,
        structuredSpec: currentVersionRow.structured_spec ? (typeof currentVersionRow.structured_spec === 'string' ? JSON.parse(currentVersionRow.structured_spec) : currentVersionRow.structured_spec) : null,
        createdAt: currentVersionRow.created_at == null ? null : String(currentVersionRow.created_at),
      } : null,
      createdAt: piece.created_at == null ? null : String(piece.created_at),
      updatedAt: piece.updated_at == null ? null : String(piece.updated_at),
    };
  }

  async adminArtPieceVersion(pieceId: number, versionId: number) {
    const [rows] = await this.database.query(
      'SELECT * FROM art_piece_versions WHERE id = ? AND art_piece_id = ? LIMIT 1',
      [versionId, pieceId],
    );
    const row = Array.isArray(rows) && rows.length > 0 ? (rows[0] as Record<string, unknown>) : undefined;
    if (!row) return null;

    const [mRows] = await this.database.query(
      'SELECT media_file_id, intent_text, sort_order FROM art_piece_version_media_refs WHERE art_piece_version_id = ? ORDER BY sort_order ASC, id ASC',
      [versionId],
    );
    const mediaRefs = (Array.isArray(mRows) ? (mRows as Record<string, unknown>[]) : []).map((m) => ({
      mediaFileId: Number(m.media_file_id),
      intentText: m.intent_text == null ? null : String(m.intent_text),
      sortOrder: Number(m.sort_order ?? 0),
    }));

    return {
      id: Number(row.id),
      artPieceId: Number(row.art_piece_id),
      versionNumber: Number(row.version_number ?? 1),
      prompt: row.prompt == null ? null : String(row.prompt),
      engine: row.engine == null ? null : String(row.engine),
      generationMode: row.generation_mode == null ? null : String(row.generation_mode),
      generationVendor: row.generation_vendor == null ? null : String(row.generation_vendor),
      generationModel: row.generation_model == null ? null : String(row.generation_model),
      generationAttemptCount: row.generation_attempt_count == null ? 1 : Number(row.generation_attempt_count),
      htmlCode: String(row.html_code ?? ''),
      cssCode: String(row.css_code ?? ''),
      generatedCode: String(row.generated_code ?? ''),
      notes: row.notes == null ? null : String(row.notes),
      sonicParams: row.sonic_params ?? null,
      cameraOverlay: row.camera_overlay == null ? null : String(row.camera_overlay),
      cameraPlacement: row.camera_placement == null ? null : String(row.camera_placement),
      validationStatus: row.validation_status == null ? null : String(row.validation_status),
      isDraftAttempt: Boolean(row.is_draft_attempt),
      attemptSequenceToken: row.attempt_sequence_token == null ? null : String(row.attempt_sequence_token),
      mediaRefs,
      structuredSpec: row.structured_spec ? (typeof row.structured_spec === 'string' ? JSON.parse(row.structured_spec) : row.structured_spec) : null,
      createdAt: row.created_at == null ? null : String(row.created_at),
    };
  }

  async adminCategories(scope: 'portfolio' | 'blog' = 'portfolio') {
    const [rows] = await this.database.query(`
      SELECT id, name, slug, description, sort_order
        FROM categories
       WHERE category_scope = ? AND deleted_at IS NULL
       ORDER BY sort_order ASC, name ASC, id ASC
    `, [scope]);
    return { categories: (Array.isArray(rows) ? rows : []).map((row) => ({
      id: Number((row as CategoryRow).id), name: String((row as CategoryRow).name ?? ''),
      slug: String((row as CategoryRow).slug ?? ''), description: nullableString(row as CategoryRow, 'description'),
    })) };
  }

  private async uniqueCategorySlug(scope: CategoryScope, requested: string | null, name: string, excludeId: number | null = null): Promise<string> {
    const base = slugify(requested?.trim() || name) || 'category';
    for (let suffix = 0; suffix < 1000; suffix += 1) {
      const candidate = suffix === 0 ? base : `${base}-${suffix}`.slice(0, 160);
      const [rows] = await this.database.query(
        `SELECT id FROM categories WHERE category_scope = ? AND slug = ? AND deleted_at IS NULL${excludeId ? ' AND id <> ?' : ''} LIMIT 1`,
        excludeId ? [scope, candidate, excludeId] : [scope, candidate],
      );
      if (!Array.isArray(rows) || rows.length === 0) return candidate;
    }
    throw new Error('category_slug_unavailable');
  }

  async createCategory(input: CategoryWriteInput): Promise<number> {
    const name = input.name.trim();
    const description = input.description?.trim() || null;
    const slug = await this.uniqueCategorySlug(input.scope, input.slug, name);
    const [result] = await this.database.query(
      `INSERT INTO categories (name, slug, sort_order, description, category_scope)
       VALUES (?, ?, COALESCE((SELECT MAX(sort_order) + 1 FROM categories existing WHERE existing.category_scope = ? AND existing.deleted_at IS NULL), 0), ?, ?)`,
      [name, slug, input.scope, description, input.scope],
    );
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateCategory(id: number, input: CategoryWriteInput): Promise<'updated' | 'not_found'> {
    const [existingRows] = await this.database.query(
      'SELECT id FROM categories WHERE id = ? AND category_scope = ? AND deleted_at IS NULL LIMIT 1',
      [id, input.scope],
    );
    if (!Array.isArray(existingRows) || existingRows.length === 0) return 'not_found';
    const name = input.name.trim();
    const description = input.description?.trim() || null;
    const slug = await this.uniqueCategorySlug(input.scope, input.slug, name, id);
    await this.database.query(
      'UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ? AND category_scope = ? AND deleted_at IS NULL',
      [name, slug, description, id, input.scope],
    );
    return 'updated';
  }

  async deleteCategory(id: number, scope: CategoryScope): Promise<'deleted' | 'not_found'> {
    const [result] = await this.database.query(
      'UPDATE categories SET deleted_at = NOW() WHERE id = ? AND category_scope = ? AND deleted_at IS NULL',
      [id, scope],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async reorderCategories(scope: CategoryScope, ids: number[]): Promise<boolean> {
    for (const [sortOrder, id] of ids.entries()) {
      await this.database.query(
        'UPDATE categories SET sort_order = ? WHERE id = ? AND category_scope = ? AND deleted_at IS NULL',
        [sortOrder, id, scope],
      );
    }
    return true;
  }

  async adminTrash(): Promise<{ items: TrashItem[] }> {
    const items: TrashItem[] = [];
    const labelColumn: Record<TrashItemType, string> = {
      page: "COALESCE(title, CONCAT('Page #', id))",
      exhibit: "COALESCE(title, CONCAT('Exhibit #', id))",
      'art-medium': "COALESCE(name, CONCAT('Art medium #', id))",
      category: "COALESCE(name, CONCAT('Category #', id))",
      collection: "COALESCE(name, CONCAT('Collection #', id))",
      media: "COALESCE(title, original_name, CONCAT('Media #', id))",
      media_asset: "COALESCE(title, filename, CONCAT('Media asset #', id))",
      post: "COALESCE(title, CONCAT('Post #', id))",
      comment: "CONCAT(COALESCE(author_name, 'Comment'), ' #', id)",
    };
    for (const type of Object.keys(trashTable) as TrashItemType[]) {
      const spec = trashTable[type];
      const scopeClause = spec.scope ? ' AND category_scope = ?' : '';
      const [rows] = await this.database.query(
        `SELECT id, deleted_at, ${labelColumn[type]} AS label FROM ${spec.table} WHERE deleted_at IS NOT NULL${scopeClause} ORDER BY deleted_at DESC, id DESC`,
        spec.scope ? [spec.scope] : [],
      );
      for (const row of (Array.isArray(rows) ? rows : []) as Array<Record<string, unknown>>) {
        items.push({ type, id: Number(row.id), label: String(row.label ?? `${type} #${row.id}`), deletedAt: row.deleted_at == null ? null : String(row.deleted_at) });
      }
    }
    return { items };
  }

  async adminFeedSources(): Promise<{ sources: FeedSource[] }> {
    const [rows] = await this.database.query(`
      SELECT id, name, author_name, username, bio, image_url, site_url, feed_url,
             cadence, enabled, profile_photo_url, last_fetched_at, next_fetch_at,
             last_status, last_error, items_imported
        FROM feed_sources
       ORDER BY created_at DESC, id DESC
    `);
    return { sources: (Array.isArray(rows) ? rows : []).map((row) => {
      const source = row as Record<string, unknown>;
      return {
        id: Number(source.id), name: String(source.name ?? ''),
        authorName: nullableString(source, 'author_name'), username: nullableString(source, 'username'),
        bio: nullableString(source, 'bio'), imageUrl: nullableString(source, 'image_url'),
        siteUrl: nullableString(source, 'site_url'), feedUrl: String(source.feed_url ?? ''),
        cadence: String(source.cadence ?? 'daily'), enabled: Boolean(source.enabled),
        profilePhotoUrl: nullableString(source, 'profile_photo_url'),
        lastFetchedAt: nullableString(source, 'last_fetched_at'), nextFetchAt: nullableString(source, 'next_fetch_at'),
        lastStatus: nullableString(source, 'last_status'), lastError: nullableString(source, 'last_error'),
        itemsImported: Number(source.items_imported ?? 0),
      };
    }) };
  }

  async feedSource(id: number): Promise<{ feedUrl: string; cadence: string } | null> {
    const [rows] = await this.database.query('SELECT feed_url, cadence FROM feed_sources WHERE id = ? LIMIT 1', [id]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return row ? { feedUrl: String(row.feed_url ?? ''), cadence: String(row.cadence ?? 'daily') } : null;
  }

  async dueFeedSources(): Promise<Array<{ id: number; feedUrl: string; cadence: string }>> {
    const [rows] = await this.database.query(`
      SELECT id, feed_url, cadence
        FROM feed_sources
       WHERE enabled = 1 AND (next_fetch_at IS NULL OR next_fetch_at <= CURRENT_TIMESTAMP(3))
       ORDER BY id ASC
    `);
    return (Array.isArray(rows) ? rows : []).map((row) => {
      const source = row as Record<string, unknown>;
      return { id: Number(source.id), feedUrl: String(source.feed_url ?? ''), cadence: String(source.cadence ?? 'daily') };
    });
  }

  async updateFeedFetchStatus(id: number, cadence: string, status: string, error: string | null, imported: number): Promise<void> {
    const intervals: Record<string, string> = { hourly: '1 HOUR', daily: '1 DAY', weekly: '7 DAY', monthly: '30 DAY' };
    const interval = intervals[cadence] || intervals.daily;
    await this.database.query(`
      UPDATE feed_sources
         SET last_fetched_at = CURRENT_TIMESTAMP(3),
             next_fetch_at = DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL ${interval}),
             last_status = ?, last_error = ?, items_imported = items_imported + ?,
             updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?
    `, [status, error, imported, id]);
  }

  async createFeedSource(input: FeedSourceWriteInput): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO feed_sources
        (name, author_name, username, bio, image_url, site_url, feed_url,
         cadence, enabled, profile_photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [input.name, input.authorName, input.username, input.bio, input.imageUrl, input.siteUrl, input.feedUrl, input.cadence, input.enabled ? 1 : 0, input.profilePhotoUrl],
    );
    return Number((result as { insertId?: number }).insertId ?? 0);
  }

  async updateFeedSource(id: number, input: FeedSourceWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE feed_sources SET
        name = ?, author_name = ?, username = ?, bio = ?, image_url = ?,
        site_url = ?, feed_url = ?, cadence = ?, enabled = ?, profile_photo_url = ?
       WHERE id = ?`,
      [input.name, input.authorName, input.username, input.bio, input.imageUrl, input.siteUrl, input.feedUrl, input.cadence, input.enabled ? 1 : 0, input.profilePhotoUrl, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deleteFeedSource(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM feed_sources WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async ingestFeedItems(sourceId: number, items: Array<{ title: string; content: string; contentText: string; link: string | null; published: string | null; guid: string; author: string | null }>): Promise<number> {
    const [sourceRows] = await this.database.query('SELECT id FROM feed_sources WHERE id = ? LIMIT 1', [sourceId]);
    if (!Array.isArray(sourceRows) || sourceRows.length === 0) return 0;
    let inserted = 0;
    for (const item of items) {
      const hash = createHash('md5').update(item.guid).digest('hex');
      const [seenRows] = await this.database.query('SELECT id FROM feed_items_seen WHERE source_id = ? AND guid_hash = ? LIMIT 1', [sourceId, hash]);
      if (Array.isArray(seenRows) && seenRows.length > 0) continue;
      const [seenResult] = await this.database.query('INSERT INTO feed_items_seen (source_id, guid_hash, seen_at) VALUES (?, ?, CURRENT_TIMESTAMP(3))', [sourceId, hash]);
      const seenId = Number((seenResult as { insertId?: number }).insertId ?? 0);
      await this.database.query(`INSERT INTO feed_import_items (seen_id, source_id, guid, guid_hash, title, content, content_text, source_url, author_name, published_at, raw_item_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`, [seenId, sourceId, item.guid, hash, item.title, item.content, item.contentText, item.link, item.author, item.published ? new Date(item.published) : null, JSON.stringify(item)]);
      inserted += 1;
    }
    await this.database.query('UPDATE feed_sources SET last_fetched_at = CURRENT_TIMESTAMP(3), last_status = ?, last_error = NULL, items_imported = items_imported + ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', ['success', inserted, sourceId]);
    return inserted;
  }

  async pendingFeedImports(limit = 100): Promise<{ imports: PendingFeedImport[] }> {
    const boundedLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
    const [rows] = await this.database.query(`
      SELECT fii.seen_id, fii.source_id, fii.guid, fii.title, fii.content,
             fs.name AS source_name, fs.author_name AS source_author_name,
             fs.image_url AS source_image_url, fii.content_text, fii.source_url,
             fii.author_name, fii.published_at
        FROM feed_import_items fii
        JOIN feed_sources fs ON fs.id = fii.source_id
       WHERE fii.status = 'pending'
       ORDER BY fii.created_at DESC, fii.seen_id DESC
       LIMIT ${boundedLimit}
    `);
    return { imports: (Array.isArray(rows) ? rows : []).map((row) => {
      const item = row as Record<string, unknown>;
      return {
        seenId: Number(item.seen_id), sourceId: Number(item.source_id), sourceName: String(item.source_name ?? ''),
        title: String(item.title ?? ''), content: String(item.content ?? ''), contentText: String(item.content_text ?? ''),
        guid: String(item.guid ?? ''),
        sourceUrl: nullableString(item, 'source_url'), authorName: nullableString(item, 'author_name'),
        publishedAt: nullableString(item, 'published_at'),
      };
    }) };
  }

  async rejectFeedImport(seenId: number): Promise<boolean> {
    const [result] = await this.database.query(
      "UPDATE feed_import_items SET status = 'rejected' WHERE seen_id = ? AND status = 'pending'",
      [seenId],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async approveFeedImport(seenId: number): Promise<number | null> {
    const [rows] = await this.database.query(`
      SELECT fii.source_id, fii.guid, fii.guid_hash, fii.title, fii.content,
             fii.content_text, fii.source_url, fii.author_name,
             fs.name AS source_name, fs.author_name AS source_author_name,
             fs.image_url AS source_image_url
        FROM feed_import_items fii
        JOIN feed_sources fs ON fs.id = fii.source_id
       WHERE fii.seen_id = ? AND fii.status = 'pending'
       LIMIT 1
    `, [seenId]);
    const item = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!item) return null;
    const sourceId = Number(item.source_id);
    const content = String(item.content ?? '') || '<p>Imported from feed.</p>';
    const contentText = String(item.content_text ?? '') || plainTextContent(content);
    const authorName = String(item.author_name ?? '').trim() || String(item.source_author_name ?? '').trim() || String(item.source_name ?? '').trim() || 'Feed Import';
    const guidHash = String(item.guid_hash ?? '');
    const title = String(item.title ?? '').trim() || `Imported: ${guidHash.slice(0, 12)}...`;
    const [result] = await this.database.query(
      `INSERT INTO posts
        (author_id, author_user_id, author_name, author_image_url, title,
         content, content_text, content_format, status, scheduled_at,
         featured_image_url, source_feed_id, source_guid, source_canonical_url,
         created_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, 'html', 'draft', NULL, NULL, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [`feed-source-${sourceId}`, authorName, nullableString(item, 'source_image_url'), title, content, contentText, sourceId, String(item.guid ?? ''), nullableString(item, 'source_url')],
    );
    const postId = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(postId) || postId < 1) throw new Error('post_insert_failed');
    await this.database.query("UPDATE feed_import_items SET status = 'approved', post_id = ? WHERE seen_id = ? AND status = 'pending'", [postId, seenId]);
    await this.database.query('UPDATE feed_items_seen SET post_id = ? WHERE id = ?', [postId, seenId]);
    return postId;
  }

  async restoreTrash(type: TrashItemType, id: number): Promise<boolean> {
    const spec = trashTable[type];
    const scopeClause = spec.scope ? ' AND category_scope = ?' : '';
    const [result] = await this.database.query(
      `UPDATE ${spec.table} SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL${scopeClause}`,
      spec.scope ? [id, spec.scope] : [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async purgeTrash(type: TrashItemType, id: number): Promise<boolean> {
    const spec = trashTable[type];
    const scopeClause = spec.scope ? ' AND category_scope = ?' : '';
    const [result] = await this.database.query(
      `DELETE FROM ${spec.table} WHERE id = ? AND deleted_at IS NOT NULL${scopeClause}`,
      spec.scope ? [id, spec.scope] : [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async emptyTrash(type: TrashItemType): Promise<number> {
    const spec = trashTable[type];
    const scopeClause = spec.scope ? ' AND category_scope = ?' : '';
    const [result] = await this.database.query(
      `DELETE FROM ${spec.table} WHERE deleted_at IS NOT NULL${scopeClause}`,
      spec.scope ? [spec.scope] : [],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0);
  }

  async replacePostCategories(postId: number, categoryIds: number[]): Promise<'updated' | 'not_found' | 'invalid_category'> {
    const [postRows] = await this.database.query(
      'SELECT id FROM posts WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [postId],
    );
    if (!Array.isArray(postRows) || postRows.length === 0) return 'not_found';
    if (categoryIds.length > 0) {
      const placeholders = categoryIds.map(() => '?').join(', ');
      const [categoryRows] = await this.database.query(
        `SELECT id FROM categories WHERE category_scope = 'blog' AND deleted_at IS NULL AND id IN (${placeholders})`,
        categoryIds,
      );
      const validIds = new Set((Array.isArray(categoryRows) ? categoryRows : []).map((row) => Number((row as CategoryRow).id)));
      if (validIds.size !== categoryIds.length || categoryIds.some((id) => !validIds.has(id))) return 'invalid_category';
    }
    await this.database.query('DELETE FROM post_categories WHERE post_id = ?', [postId]);
    for (const categoryId of categoryIds) {
      await this.database.query('INSERT INTO post_categories (post_id, category_id) VALUES (?, ?)', [postId, categoryId]);
    }
    return 'updated';
  }

  async replaceArtPieceCategories(pieceId: number, categoryIds: number[]): Promise<'updated' | 'not_found' | 'invalid_category'> {
    const [pieceRows] = await this.database.query(
      'SELECT id FROM art_pieces WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [pieceId],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) return 'not_found';
    if (categoryIds.length > 0) {
      const placeholders = categoryIds.map(() => '?').join(', ');
      const [categoryRows] = await this.database.query(
        `SELECT id FROM categories WHERE category_scope = 'portfolio' AND deleted_at IS NULL AND id IN (${placeholders})`,
        categoryIds,
      );
      const validIds = new Set((Array.isArray(categoryRows) ? categoryRows : []).map((row) => Number((row as CategoryRow).id)));
      if (validIds.size !== categoryIds.length || categoryIds.some((id) => !validIds.has(id))) return 'invalid_category';
    }
    await this.database.query('DELETE FROM art_piece_categories WHERE art_piece_id = ?', [pieceId]);
    for (const categoryId of categoryIds) {
      await this.database.query('INSERT INTO art_piece_categories (art_piece_id, category_id) VALUES (?, ?)', [pieceId, categoryId]);
    }
    return 'updated';
  }

  async post(id: number) {
    const [rows] = await this.database.query(`
      SELECT p.id, p.author_name, p.author_image_url, p.title,
             p.content, p.content_text, p.source_canonical_url,
             p.featured_image_url, p.comments_enabled, p.created_at,
             COUNT(DISTINCT cm.id) AS comment_count,
             COUNT(DISTINCT r.id) AS reaction_count
        FROM posts p
        LEFT JOIN comments cm ON cm.post_id = p.id AND cm.deleted_at IS NULL
        LEFT JOIN reactions r ON r.post_id = p.id
       WHERE p.id = ? AND p.status = 'published' AND p.deleted_at IS NULL
       GROUP BY p.id
       LIMIT 1
    `, [id]);
    const post = (Array.isArray(rows) ? rows[0] : undefined) as PostRow | undefined;
    if (!post) return null;
    const categories = await this.categoriesForPosts([Number(post.id)]);
    return publicPost(post, categories.get(Number(post.id)) || []);
  }

  async createPost(input: PostWriteInput, user: AuthUser): Promise<number> {
    const [result] = await this.database.query(
      `INSERT INTO posts
        (author_id, author_user_id, author_name, author_image_url, title,
         content, content_text, content_format, status, scheduled_at,
         featured_image_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [
        user.id,
        user.id,
        user.name || user.username || 'Member',
        null,
        input.title,
        input.content,
        plainTextContent(input.content),
        input.contentFormat,
        input.status,
        input.scheduledAt,
        input.featuredImageUrl,
      ],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (!Number.isInteger(id) || id < 1) throw new Error('post_insert_failed');
    return id;
  }

  async updatePost(id: number, input: PostWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE posts
          SET title = ?, content = ?, content_text = ?, content_format = ?,
              status = ?, scheduled_at = ?, featured_image_url = ?
        WHERE id = ? AND deleted_at IS NULL`,
      [
        input.title,
        input.content,
        plainTextContent(input.content),
        input.contentFormat,
        input.status,
        input.scheduledAt,
        input.featuredImageUrl,
        id,
      ],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deletePost(id: number): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE posts
          SET deleted_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async publishDuePosts(now = new Date()): Promise<number[]> {
    const [rows] = await this.database.query(
      `SELECT id
         FROM posts
        WHERE status = 'scheduled'
          AND scheduled_at IS NOT NULL
          AND scheduled_at <= ?
          AND deleted_at IS NULL
        ORDER BY scheduled_at ASC, id ASC`,
      [now],
    );
    const ids = (Array.isArray(rows) ? rows : [])
      .map((row) => Number((row as Record<string, unknown>).id))
      .filter((id) => Number.isInteger(id) && id > 0);
    const published: number[] = [];
    for (const id of ids) {
      const [result] = await this.database.query(
        `UPDATE posts
            SET status = 'published', scheduled_at = NULL, created_at = ?
          WHERE id = ? AND status = 'scheduled' AND deleted_at IS NULL`,
        [now, id],
      );
      if (Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1) published.push(id);
    }
    return published;
  }

  async recordAuditEvent(event: AuditEvent): Promise<void> {
    await this.database.query(
      `INSERT INTO audit_log_events
        (event_type, scope, actor_admin_identity_id, subject_hash,
         target_type, target_id, outcome, http_status, metadata_json)
       VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?)`,
      [
        event.eventType || 'operation',
        event.scope,
        event.targetType ?? null,
        event.targetId == null ? null : String(event.targetId),
        event.outcome,
        event.httpStatus,
        JSON.stringify(event.metadata),
      ],
    );
  }

  async categories() {
    const [rows] = await this.database.query(`
      SELECT c.id, c.name, c.slug, c.description, c.sort_order,
             COUNT(DISTINCT p.id) AS published_post_count
        FROM categories c
        LEFT JOIN post_categories pc ON pc.category_id = c.id
        LEFT JOIN posts p
          ON p.id = pc.post_id AND p.status = 'published' AND p.deleted_at IS NULL
       WHERE c.category_scope = 'blog' AND c.deleted_at IS NULL
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC
    `);
    const categories = (Array.isArray(rows) ? rows : []) as CategoryRow[];
    return {
      categories: categories.map((category) => ({
        id: Number(category.id),
        name: String(category.name ?? ''),
        slug: String(category.slug ?? ''),
        description: nullableString(category, 'description'),
        publishedPostCount: Number(category.published_post_count ?? 0),
      })),
    };
  }

  async portfolioCategories() {
    const [rows] = await this.database.query(`
      SELECT c.id, c.name, c.slug, c.description, c.sort_order,
             COUNT(DISTINCT ap.id) AS piece_count
        FROM categories c
        LEFT JOIN art_piece_categories apc ON apc.category_id = c.id
        LEFT JOIN art_pieces ap
          ON ap.id = apc.art_piece_id AND ap.status = 'active' AND ap.deleted_at IS NULL
       WHERE c.category_scope = 'portfolio' AND c.deleted_at IS NULL
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC
    `);
    const categories = (Array.isArray(rows) ? rows : []) as CategoryRow[];
    return { categories: categories.map((category) => ({
      id: Number(category.id), name: String(category.name ?? ''), slug: String(category.slug ?? ''),
      description: nullableString(category, 'description'),
      publishedPostCount: Number(category.piece_count ?? 0),
    })) };
  }

  async category(slug: string) {
    const [rows] = await this.database.query(`
      SELECT c.id, c.name, c.slug, c.description, c.sort_order,
             COUNT(DISTINCT p.id) AS published_post_count
        FROM categories c
        LEFT JOIN post_categories pc ON pc.category_id = c.id
        LEFT JOIN posts p
          ON p.id = pc.post_id AND p.status = 'published' AND p.deleted_at IS NULL
       WHERE c.slug = ? AND c.category_scope = 'blog' AND c.deleted_at IS NULL
       GROUP BY c.id
       LIMIT 1
    `, [slug]);
    const category = (Array.isArray(rows) ? rows[0] : undefined) as CategoryRow | undefined;
    return category ? {
      id: Number(category.id),
      name: String(category.name ?? ''),
      slug: String(category.slug ?? ''),
      description: nullableString(category, 'description'),
      publishedPostCount: Number(category.published_post_count ?? 0),
    } : null;
  }

  async portfolioCategory(slug: string) {
    const [rows] = await this.database.query(`
      SELECT c.id, c.name, c.slug, c.description, c.sort_order,
             COUNT(DISTINCT ap.id) AS piece_count
        FROM categories c
        LEFT JOIN art_piece_categories apc ON apc.category_id = c.id
        LEFT JOIN art_pieces ap
          ON ap.id = apc.art_piece_id AND ap.status = 'active' AND ap.deleted_at IS NULL
       WHERE c.slug = ? AND c.category_scope = 'portfolio' AND c.deleted_at IS NULL
       GROUP BY c.id
       LIMIT 1
    `, [slug]);
    const category = (Array.isArray(rows) ? rows[0] : undefined) as CategoryRow | undefined;
    return category ? {
      id: Number(category.id), name: String(category.name ?? ''), slug: String(category.slug ?? ''),
      description: nullableString(category, 'description'),
      publishedPostCount: Number(category.piece_count ?? 0),
    } : null;
  }

  async portfolioCategoryPieces(slug: string) {
    const [rows] = await this.database.query(`
      SELECT ap.id, ap.owner_user_id, ap.title, ap.prompt, ap.engine,
             ap.status, ap.thumbnail_url, ap.thumbnail_alt_text,
             ap.description, ap.sort_order, ap.comments_enabled,
             ap.current_version_id, ap.created_at, ap.updated_at,
             u.name AS owner_name
        FROM categories c
        JOIN art_piece_categories apc ON apc.category_id = c.id
        JOIN art_pieces ap ON ap.id = apc.art_piece_id
        LEFT JOIN users u ON u.id = ap.owner_user_id
       WHERE c.slug = ? AND c.category_scope = 'portfolio' AND c.deleted_at IS NULL
         AND ap.deleted_at IS NULL AND ap.status = 'active'
       ORDER BY ap.sort_order ASC, ap.id ASC
       LIMIT 100
    `, [slug]);
    const pieces = (Array.isArray(rows) ? rows : []) as ArtPieceRow[];
    const decorated = await this.decorateArtPieces(pieces);
    return { pieces: decorated, pagination: { limit: 100, offset: 0, returned: decorated.length } };
  }

  async categoryPosts(slug: string, limit = 25) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [categoryRows] = await this.database.query(`
      SELECT id
        FROM categories
       WHERE slug = ? AND category_scope = 'blog' AND deleted_at IS NULL
       LIMIT 1
    `, [slug]);
    if (!Array.isArray(categoryRows) || categoryRows.length === 0) return null;
    const [rows] = await this.database.query(`
      SELECT p.id, p.author_name, p.author_image_url, p.title,
             p.content, p.content_text, p.source_canonical_url,
             p.featured_image_url, p.comments_enabled, p.created_at,
             COUNT(DISTINCT cm.id) AS comment_count,
             COUNT(DISTINCT r.id) AS reaction_count
        FROM categories c
        JOIN post_categories pc ON pc.category_id = c.id
        JOIN posts p ON p.id = pc.post_id
        LEFT JOIN comments cm ON cm.post_id = p.id AND cm.deleted_at IS NULL
        LEFT JOIN reactions r ON r.post_id = p.id
       WHERE c.slug = ? AND c.category_scope = 'blog' AND c.deleted_at IS NULL
         AND p.status = 'published' AND p.deleted_at IS NULL
       GROUP BY p.id
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ?
    `, [slug, boundedLimit]);
    const posts = (Array.isArray(rows) ? rows : []) as PostRow[];
    const categories = await this.categoriesForPosts(posts.map((post) => Number(post.id)));
    return {
      posts: posts.map((post) => publicPost(post, categories.get(Number(post.id)) || [])),
      pagination: { limit: boundedLimit, offset: 0, returned: posts.length },
    };
  }

  async search(rawQuery: string, type = '', sort: 'newest' | 'relevance' = 'newest', limit = 10, offset = 0) {
    const query = rawQuery.trim().slice(0, 200);
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
    const boundedOffset = Math.min(Math.max(Math.trunc(offset), 0), 10_000);
    const parsed = parseSearchQuery(query);
    const validTypes = new Set(['posts', 'pieces', 'collections', 'platform-collections', 'exhibits', 'pages']);
    const selectedType = validTypes.has(type) ? type : '';
    if (!parsed) {
      return { query, type: selectedType, sort, results: [], pagination: { limit: boundedLimit, offset: boundedOffset, returned: 0 } };
    }

    const results: Record<string, Array<Record<string, unknown>>> = {
      posts: [], pieces: [], collections: [], platformCollections: [], exhibits: [], pages: [],
    };
    const shouldSearch = (name: string) => selectedType === '' || selectedType === name;
    if (shouldSearch('posts')) {
      results.posts = await this.searchRows(
        'p.id, p.title, p.content_text, p.content, p.created_at',
        'posts p',
        "p.status = 'published' AND p.deleted_at IS NULL",
        ['p.title', 'p.content_text', 'p.content'],
        query, parsed, sort, 'p.created_at DESC, p.id DESC', boundedLimit, boundedOffset,
      );
    }
    if (shouldSearch('pieces')) {
      results.pieces = await this.searchRows(
        'ap.id, ap.title, ap.description, ap.prompt, ap.engine, ap.created_at',
        'art_pieces ap',
        "ap.status = 'active' AND ap.deleted_at IS NULL",
        ['ap.title', 'ap.description', 'ap.prompt'],
        query, parsed, sort, 'ap.created_at DESC, ap.id DESC', boundedLimit, boundedOffset,
      );
    }
    if (shouldSearch('platform-collections')) {
      results.platformCollections = await this.searchRows(
        'pc.id, pc.slug, pc.name, pc.description, pc.artist_statement, pc.created_at',
        'platform_collections pc',
        "pc.status = 'active' AND pc.deleted_at IS NULL",
        ['pc.name', 'pc.description', 'pc.artist_statement'],
        query, parsed, sort, 'pc.created_at DESC, pc.id DESC', boundedLimit, boundedOffset,
      );
    }
    if (shouldSearch('collections')) {
      results.collections = await this.searchRows(
        'c.id, c.slug, c.name, c.description, c.created_at',
        'collections c',
        "c.status = 'active' AND c.deleted_at IS NULL",
        ['c.name', 'c.description'],
        query, parsed, sort, 'c.created_at DESC, c.id DESC', boundedLimit, boundedOffset,
      );
    }
    if (shouldSearch('exhibits')) {
      results.exhibits = await this.searchRows(
        'e.id, e.slug, e.title, e.description, e.created_at',
        'exhibits e',
        "e.status = 'active' AND e.deleted_at IS NULL",
        ['e.title', 'e.description'],
        query, parsed, sort, 'e.created_at DESC, e.id DESC', boundedLimit, boundedOffset,
      );
    }
    if (shouldSearch('pages')) {
      results.pages = await this.searchRows(
        'pg.id, pg.slug, pg.title, pg.description, pg.meta_description, pg.content_text, pg.created_at',
        'pages pg',
        "pg.status = 'published' AND pg.deleted_at IS NULL",
        ['pg.title', 'pg.description', 'pg.meta_description', 'pg.content_text'],
        query, parsed, sort, 'pg.created_at DESC, pg.id DESC', boundedLimit, boundedOffset,
      );
    }

    const mapResult = (row: Record<string, unknown>, resultType: string) => {
      const description = String(row.content_text ?? row.description ?? row.meta_description ?? row.prompt ?? row.artist_statement ?? '');
      const id = Number(row.id);
      const slug = row.slug == null ? null : String(row.slug);
      const url = resultType === 'posts' ? `/blog/posts/${id}`
        : resultType === 'pieces' ? `/pieces/${id}`
          : slug == null ? null
            : resultType === 'exhibits' ? `/portfolio/exhibit/${slug}`
              : resultType === 'collections' || resultType === 'platform-collections' ? `/collections/${slug}`
                : `/${slug.replace(/^\/+/, '')}`;
      return {
        id,
        type: resultType,
        title: String(row.title ?? row.name ?? ''),
        url,
        snippet: snippet(description, parsed.terms),
        engine: row.engine == null ? undefined : String(row.engine),
        createdAt: row.created_at == null ? null : String(row.created_at),
      };
    };
    return {
      query,
      type: selectedType,
      sort,
      results: Object.entries(results).flatMap(([resultType, rows]) => rows.map((row) => mapResult(row, resultType))),
      pagination: { limit: boundedLimit, offset: boundedOffset, returned: Object.values(results).reduce((total, rows) => total + rows.length, 0) },
    };
  }

  async commentsFor(itemType: string, itemId: number, viewerUserId?: string) {
    const [rows] = await this.database.query(`
      SELECT id, author_user_id, author_name, content, created_at
        FROM comments
       WHERE item_type = ? AND item_id = ? AND deleted_at IS NULL
       ORDER BY created_at ASC, id ASC
    `, [itemType, itemId]);
    return (Array.isArray(rows) ? rows : []).map((row) => ({
      id: Number((row as Record<string, unknown>).id),
      author_name: String((row as Record<string, unknown>).author_name ?? 'Anonymous'),
      content: String((row as Record<string, unknown>).content ?? ''),
      created_at: String((row as Record<string, unknown>).created_at ?? ''),
      can_manage: Boolean(viewerUserId && String((row as Record<string, unknown>).author_user_id ?? '') === viewerUserId),
    }));
  }

  async recentComments(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT c.id, c.post_id, c.item_type, c.item_id, c.author_name,
             c.content, c.created_at, p.title AS post_title
        FROM comments c
        LEFT JOIN posts p ON p.id = c.post_id
       WHERE c.deleted_at IS NULL
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT ?
    `, [boundedLimit]);
    return {
      comments: (Array.isArray(rows) ? rows : []).map((row) => {
        const value = row as Record<string, unknown>;
        return {
          id: Number(value.id),
          postId: value.post_id == null ? null : Number(value.post_id),
          itemType: value.item_type == null ? null : String(value.item_type),
          itemId: value.item_id == null ? null : Number(value.item_id),
          authorName: String(value.author_name ?? 'Anonymous'),
          content: plainTextContent(value.content),
          createdAt: value.created_at == null ? null : String(value.created_at),
          postTitle: nullableString(value, 'post_title'),
        };
      }),
      pagination: { limit: boundedLimit, returned: Array.isArray(rows) ? rows.length : 0 },
    };
  }

  async adminDeleteComment(id: number): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE comments
          SET deleted_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async commentTarget(itemType: CommentTarget['itemType'], identifier: number | string): Promise<CommentTarget | null> {
    const table = itemType === 'post'
      ? 'posts'
      : itemType === 'art_piece'
        ? 'art_pieces'
        : itemType === 'exhibit'
          ? 'exhibits'
          : 'platform_collections';
    const key = typeof identifier === 'number' ? 'id' : 'slug';
    const [rows] = await this.database.query(
      `SELECT id, comments_enabled
         FROM ${table}
        WHERE ${key} = ?
          AND deleted_at IS NULL
          AND status = ?
        LIMIT 1`,
      [identifier, itemType === 'post' ? 'published' : 'active'],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row || !Boolean(row.comments_enabled)) return null;
    const itemId = Number(row.id);
    return { itemType, itemId, postId: itemType === 'post' ? itemId : null };
  }

  async nativeCollectionCommentTarget(identifier: string): Promise<CommentTarget | null> {
    const [rows] = await this.database.query(
      `SELECT id, comments_enabled FROM collections
        WHERE slug = ? AND deleted_at IS NULL AND status = 'active' LIMIT 1`,
      [identifier],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row || !Boolean(row.comments_enabled)) return null;
    return { itemType: 'collection', itemId: Number(row.id), postId: null };
  }

  async createComment(
    target: CommentTarget,
    user: AuthUser,
    content: string,
  ): Promise<CommentWrite> {
    const [result] = await this.database.query(
      `INSERT INTO comments
        (post_id, item_type, item_id, author_id, author_user_id, author_name,
         author_image_url, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
      [target.postId, target.itemType, target.itemId, user.id, user.id, user.name || user.username || 'Member', null, content],
    );
    const insertId = Number((result as { insertId?: number }).insertId ?? 0);
    const [rows] = await this.database.query(
      `SELECT id, author_name, content, created_at
         FROM comments
        WHERE id = ? AND deleted_at IS NULL
        LIMIT 1`,
      [insertId],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) throw new Error('comment_insert_reload_failed');
    return {
      id: Number(row.id),
      author_name: String(row.author_name ?? 'Anonymous'),
      content: String(row.content ?? ''),
      created_at: String(row.created_at ?? ''),
      can_manage: true,
    };
  }

  async commentOwner(id: number): Promise<string | null> {
    const [rows] = await this.database.query(
      `SELECT author_user_id
         FROM comments
        WHERE id = ? AND deleted_at IS NULL
        LIMIT 1`,
      [id],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return row?.author_user_id == null ? null : String(row.author_user_id);
  }

  async updateComment(id: number, userId: string, content: string): Promise<CommentWrite | null> {
    const [result] = await this.database.query(
      `UPDATE comments
          SET content = ?
        WHERE id = ? AND author_user_id = ? AND deleted_at IS NULL`,
      [content, id, userId],
    );
    if (Number((result as { affectedRows?: number }).affectedRows ?? 0) !== 1) return null;
    const [rows] = await this.database.query(
      `SELECT id, author_name, content, created_at
         FROM comments
        WHERE id = ? AND deleted_at IS NULL
        LIMIT 1`,
      [id],
    );
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    return row ? {
      id: Number(row.id),
      author_name: String(row.author_name ?? 'Anonymous'),
      content: String(row.content ?? ''),
      created_at: String(row.created_at ?? ''),
      can_manage: true,
    } : null;
  }

  async deleteComment(id: number, userId: string): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE comments
          SET deleted_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND author_user_id = ? AND deleted_at IS NULL`,
      [id, userId],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async postFull(id: number) {
    const [rows] = await this.database.query(`
      SELECT content
        FROM posts
       WHERE id = ? AND status = 'published' AND deleted_at IS NULL
       LIMIT 1
    `, [id]);
    const row = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!row) return null;
    const [sectionRows] = await this.database.query(
      `SELECT id, heading, content, wrapper_class, sort_order
         FROM post_sections
        WHERE post_id = ?
        ORDER BY sort_order ASC, id ASC`,
      [id],
    );
    const sections = (Array.isArray(sectionRows) ? sectionRows : []).map((section) => ({
        id: Number((section as Record<string, unknown>).id),
        heading: nullableString(section as Record<string, unknown>, 'heading'),
        content: String((section as Record<string, unknown>).content ?? ''),
        wrapperClass: nullableString(section as Record<string, unknown>, 'wrapper_class'),
        sortOrder: Number((section as Record<string, unknown>).sort_order ?? 0),
      }));
    return {
      content: sections.length > 0 ? sections.map((section) => [section.heading, section.content].filter(Boolean).join('\n')).join('\n\n') : String(row.content ?? ''),
      sections,
    };
  }

  async adminPostSections(postId: number) {
    const [rows] = await this.database.query(
      `SELECT id, post_id, heading, content, wrapper_class, sort_order
         FROM post_sections
        WHERE post_id = ?
        ORDER BY sort_order ASC, id ASC`,
      [postId],
    );
    return { sections: (Array.isArray(rows) ? rows : []).map((section) => {
      const row = section as Record<string, unknown>;
      return { id: Number(row.id), postId: Number(row.post_id), heading: nullableString(row, 'heading'), content: String(row.content ?? ''), wrapperClass: nullableString(row, 'wrapper_class'), sortOrder: Number(row.sort_order ?? 0) };
    }) };
  }

  async createPostSection(postId: number, input: PostSectionWriteInput): Promise<number | null> {
    const [postRows] = await this.database.query('SELECT id FROM posts WHERE id = ? AND deleted_at IS NULL LIMIT 1', [postId]);
    if (!Array.isArray(postRows) || postRows.length === 0) return null;
    const [result] = await this.database.query(
      `INSERT INTO post_sections (post_id, heading, content, wrapper_class, sort_order) VALUES (?, ?, ?, ?, ?)`,
      [postId, input.heading, input.content, input.wrapperClass, input.sortOrder],
    );
    return Number((result as { insertId?: number }).insertId ?? 0) || null;
  }

  async updatePostSection(id: number, input: PostSectionWriteInput): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE post_sections SET heading = ?, content = ?, wrapper_class = ?, sort_order = ? WHERE id = ?`,
      [input.heading, input.content, input.wrapperClass, input.sortOrder, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updatePostSectionContent(id: number, content: string): Promise<boolean> {
    const [result] = await this.database.query(
      'UPDATE post_sections SET content = ? WHERE id = ?',
      [content, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deletePostSection(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM post_sections WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async reorderPostSections(postId: number, ids: number[]): Promise<boolean> {
    const [rows] = await this.database.query('SELECT id FROM post_sections WHERE post_id = ?', [postId]);
    const existing = (Array.isArray(rows) ? rows : []).map((row) => Number((row as Record<string, unknown>).id));
    if (existing.length !== ids.length || existing.some((id) => !ids.includes(id))) return false;
    for (const [sortOrder, id] of ids.entries()) await this.database.query('UPDATE post_sections SET sort_order = ? WHERE id = ? AND post_id = ?', [sortOrder, id, postId]);
    return true;
  }

  async userProfile(usernameOrId: string) {
    const numeric = /^\d+$/.test(usernameOrId);
    const [userRows] = await this.database.query(
      `SELECT id, name, username, image, bio, website
         FROM users
        WHERE ${numeric ? 'id = ?' : 'username = ?'}
        LIMIT 1`,
      [usernameOrId],
    );
    const user = (Array.isArray(userRows) ? userRows[0] : undefined) as Record<string, unknown> | undefined;
    if (!user) return null;
    const userId = String(user.id);
    const [postRows] = await this.database.query(`
      SELECT id, title, featured_image_url, created_at
        FROM posts
       WHERE author_user_id = ? AND status = 'published' AND deleted_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT 20
    `, [userId]);
    const [pieceRows] = await this.database.query(`
      SELECT id, title, engine, thumbnail_url, description
        FROM art_pieces
       WHERE owner_user_id = ? AND deleted_at IS NULL AND status = 'active'
       ORDER BY created_at DESC, id DESC
       LIMIT 12
    `, [userId]);
    const [commentRows] = await this.database.query(`
      SELECT id, content, created_at, item_type, item_id
        FROM comments
       WHERE (author_user_id = ? OR author_id = ?) AND deleted_at IS NULL
       ORDER BY created_at DESC, id DESC
       LIMIT 20
    `, [userId, userId]);
    return {
      user: {
        id: Number(user.id),
        name: String(user.name ?? user.username ?? 'Member'),
        username: String(user.username ?? ''),
        image: nullableString(user, 'image'),
        bio: plainTextContent(user.bio),
        website: nullableString(user, 'website'),
      },
      posts: (Array.isArray(postRows) ? postRows : []).map((row) => ({
        id: Number((row as Record<string, unknown>).id),
        title: String((row as Record<string, unknown>).title ?? ''),
        featuredImageUrl: nullableString(row as Record<string, unknown>, 'featured_image_url'),
        createdAt: String((row as Record<string, unknown>).created_at ?? ''),
      })),
      pieces: (Array.isArray(pieceRows) ? pieceRows : []).map((row) => ({
        id: Number((row as Record<string, unknown>).id),
        title: String((row as Record<string, unknown>).title ?? ''),
        engine: nullableString(row as Record<string, unknown>, 'engine'),
        thumbnailUrl: nullableString(row as Record<string, unknown>, 'thumbnail_url'),
        description: plainTextContent((row as Record<string, unknown>).description),
      })),
      comments: (Array.isArray(commentRows) ? commentRows : []).map((row) => ({
        id: Number((row as Record<string, unknown>).id),
        content: plainTextContent((row as Record<string, unknown>).content),
        createdAt: String((row as Record<string, unknown>).created_at ?? ''),
        itemType: String((row as Record<string, unknown>).item_type ?? ''),
        itemId: Number((row as Record<string, unknown>).item_id ?? 0),
      })),
    };
  }

  async profilePhoto(filename: string): Promise<BinaryMedia | null> {
    const [rows] = await this.database.query(`
      SELECT id, filename, mime_type, OCTET_LENGTH(file_data) AS byte_size,
             file_data, uploaded_at
        FROM profile_photo_assets
       WHERE filename = ? AND file_data IS NOT NULL
       LIMIT 1
    `, [filename]);
    const asset = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!asset) return null;
    return {
      metadata: {
        id: Number(asset.id),
        filename: nullableString(asset, 'filename'),
        mimeType: String(asset.mime_type ?? 'application/octet-stream'),
        byteSize: Number(asset.byte_size ?? 0),
        uploadedAt: asset.uploaded_at == null ? null : String(asset.uploaded_at),
      },
      data: asset.file_data as Uint8Array,
    };
  }

  async commentsForSlug(itemType: 'exhibit' | 'collection', slug: string, viewerUserId?: string) {
    const table = itemType === 'exhibit' ? 'exhibits' : 'collections';
    const [rows] = await this.database.query(`
      SELECT c.id, c.author_user_id, c.author_name, c.content, c.created_at
        FROM comments c
        JOIN ${table} target ON target.id = c.item_id
       WHERE c.item_type = ? AND target.slug = ?
         AND target.deleted_at IS NULL AND target.status = 'active'
         AND c.deleted_at IS NULL
       ORDER BY c.created_at ASC, c.id ASC
    `, [itemType, slug]);
    if (!Array.isArray(rows) || rows.length === 0) {
      const [targetRows] = await this.database.query(
        `SELECT id FROM ${table} WHERE slug = ? AND deleted_at IS NULL AND status = 'active' LIMIT 1`,
        [slug],
      );
      if (!Array.isArray(targetRows) || targetRows.length === 0) return null;
    }
    return (rows as Record<string, unknown>[]).map((row) => ({
      id: Number(row.id),
      author_name: String(row.author_name ?? 'Anonymous'),
      content: String(row.content ?? ''),
      created_at: String(row.created_at ?? ''),
      can_manage: Boolean(viewerUserId && String(row.author_user_id ?? '') === viewerUserId),
    }));
  }

  private async searchRows(
    select: string,
    table: string,
    where: string,
    columns: string[],
    query: string,
    parsed: ReturnType<typeof parseSearchQuery> & object,
    sort: 'newest' | 'relevance',
    newestOrder: string,
    limit: number,
    offset: number,
  ) {
    const likeParams = columns.map(() => likePattern(query));
    const likeClause = columns.map((column) => `${column} LIKE ?`).join(' OR ');
    const useRelevance = sort === 'relevance' && parsed.boolean !== '';
    const relevanceSelect = useRelevance ? `, MATCH(${columns.join(', ')}) AGAINST(? IN BOOLEAN MODE) AS relevance` : '';
    const relevanceClause = useRelevance ? `MATCH(${columns.join(', ')}) AGAINST(? IN BOOLEAN MODE) OR ` : '';
    const order = useRelevance ? 'relevance DESC, ' + newestOrder : newestOrder;
    const sql = `SELECT ${select}${relevanceSelect} FROM ${table} WHERE ${where} AND (${relevanceClause}${likeClause}) ORDER BY ${order} LIMIT ? OFFSET ?`;
    const params = useRelevance ? [parsed.boolean, parsed.boolean, ...likeParams, limit, offset] : [...likeParams, limit, offset];
    try {
      const [rows] = await this.database.query(sql, params);
      return (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    } catch {
      if (!useRelevance) throw new Error('search_unavailable');
      const fallbackSql = `SELECT ${select} FROM ${table} WHERE ${where} AND (${likeClause}) ORDER BY ${newestOrder} LIMIT ? OFFSET ?`;
      const [rows] = await this.database.query(fallbackSql, [...likeParams, limit, offset]);
      return (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    }
  }

  async artPieces(limit = 25, offset = 0) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const boundedOffset = Math.max(Math.trunc(offset), 0);
    const [rows] = await this.database.query(`
      SELECT ap.id, ap.owner_user_id, ap.title, ap.prompt, ap.engine,
             ap.status, ap.thumbnail_url, ap.thumbnail_alt_text,
             ap.description, ap.sort_order, ap.comments_enabled,
             ap.current_version_id, ap.created_at, ap.updated_at,
             u.name AS owner_name
        FROM art_pieces ap
        LEFT JOIN users u ON u.id = ap.owner_user_id
       WHERE ap.deleted_at IS NULL AND ap.status = 'active'
       ORDER BY ap.sort_order ASC, ap.id ASC
       LIMIT ? OFFSET ?
    `, [boundedLimit, boundedOffset]);
    const pieces = (Array.isArray(rows) ? rows : []) as ArtPieceRow[];
    const decorated = await this.decorateArtPieces(pieces);
    return {
      pieces: decorated,
      pagination: { limit: boundedLimit, offset: boundedOffset, returned: decorated.length },
    };
  }

  async artPiece(id: number) {
    const [rows] = await this.database.query(`
      SELECT ap.id, ap.owner_user_id, ap.title, ap.prompt, ap.engine,
             ap.status, ap.thumbnail_url, ap.thumbnail_alt_text,
             ap.description, ap.sort_order, ap.comments_enabled,
             ap.current_version_id, ap.created_at, ap.updated_at,
             u.name AS owner_name
        FROM art_pieces ap
        LEFT JOIN users u ON u.id = ap.owner_user_id
       WHERE ap.id = ? AND ap.deleted_at IS NULL AND ap.status = 'active'
       LIMIT 1
    `, [id]);
    const piece = (Array.isArray(rows) ? rows[0] : undefined) as ArtPieceRow | undefined;
    if (!piece) return null;
    const [decorated] = await this.decorateArtPieces([piece]);
    return decorated ?? null;
  }

  async artPieceVersions(id: number) {
    const [pieceRows] = await this.database.query(
      'SELECT id FROM art_pieces WHERE id = ? AND deleted_at IS NULL AND status = \'active\' LIMIT 1',
      [id],
    );
    if (!Array.isArray(pieceRows) || pieceRows.length === 0) return null;
    const versions = await this.loadArtPieceVersions([id]);
    return { versions: (versions.get(id) || []).map(publicVersion) };
  }

  async artPieceRender(id: number): Promise<PublicArtPieceRender | null> {
    const artifact = await this.loadPieceArtifact(id);
    if (!artifact) return null;

    const replacements = new Map<string, string>();
    for (const media of artifact.media) {
      const url = `/media/${media.id}`;
      for (const sourcePath of media.sourcePaths) replacements.set(sourcePath, url);
    }
    const rewrite = (source: string) => {
      let result = source;
      for (const [from, to] of replacements) result = result.split(from).join(to);
      return result;
    };

    return {
      id: artifact.id,
      title: artifact.title,
      versionNumber: artifact.versionNumber,
      engine: artifact.engine ?? null,
      cameraOverlay: artifact.cameraOverlay !== false,
      handControl: artifact.handControl !== false,
      cameraPlacement: artifact.cameraPlacement === 'background' ? 'background' : 'overlay',
      htmlCode: rewrite(artifact.htmlCode),
      cssCode: rewrite(artifact.cssCode),
      generatedCode: rewrite(artifact.generatedCode),
      media: artifact.media.map((media) => ({
        id: media.id,
        filename: media.filename,
        mimeType: media.mimeType,
        url: `/media/${media.id}`,
      })),
    };
  }

  async pieceArtifact(id: number, requestedVersionId?: number, excludeCamera = false) {
    const artifact = await this.loadPieceArtifact(id, requestedVersionId);
    if (!artifact) return null;
    if (excludeCamera) {
      artifact.cameraOverlay = false;
      artifact.handControl = false;
    }
    return {
      filename: `piece-${id}-v${artifact.versionNumber}.zip`,
      versionNumber: artifact.versionNumber,
      archive: buildPieceArtifactArchive(artifact),
    };
  }

  async exhibits(limit = 25, offset = 0) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const boundedOffset = Math.max(Math.trunc(offset), 0);
    const [rows] = await this.database.query(`
      SELECT id, slug, title, artist_name, year, medium, dimensions,
             description, placard_notes, thumbnail_type, thumbnail_value,
             status, comments_enabled, sort_order
        FROM exhibits
       WHERE deleted_at IS NULL AND status = 'active'
       ORDER BY sort_order ASC, id ASC
       LIMIT ? OFFSET ?
    `, [boundedLimit, boundedOffset]);
    const exhibits = (Array.isArray(rows) ? rows : []) as ExhibitRow[];
    return {
      exhibits: exhibits.map((exhibit) => publicExhibit(exhibit)),
      pagination: { limit: boundedLimit, offset: boundedOffset, returned: exhibits.length },
    };
  }

  async adminExhibits(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT id, slug, title, artist_name, year, medium, dimensions,
             description, placard_notes, thumbnail_type, thumbnail_value,
             status, comments_enabled, sort_order, created_at, updated_at
        FROM exhibits
       WHERE deleted_at IS NULL
       ORDER BY sort_order ASC, id ASC
       LIMIT ${boundedLimit}
    `);
    const exhibits = (Array.isArray(rows) ? rows : []) as ExhibitRow[];
    return { exhibits: await Promise.all(exhibits.map(async (exhibit) => ({
      ...publicExhibit(exhibit, await this.loadExhibitItems(Number(exhibit.id))),
      collectionIds: await this.collectionIdsForExhibit(Number(exhibit.id)),
    }))) };
  }

  private async collectionIdsForExhibit(exhibitId: number): Promise<number[]> {
    const [rows] = await this.database.query(
      'SELECT collection_id FROM collection_exhibits WHERE exhibit_id = ? ORDER BY sort_order ASC, collection_id ASC',
      [exhibitId],
    );
    return (Array.isArray(rows) ? rows : []).map((row) => Number((row as Record<string, unknown>).collection_id));
  }

  private async syncExhibitCollections(exhibitId: number, collectionIds: number[]): Promise<void> {
    await this.database.query('DELETE FROM collection_exhibits WHERE exhibit_id = ?', [exhibitId]);
    for (const collectionId of [...new Set(collectionIds)]) {
      await this.database.query(
        `INSERT INTO collection_exhibits (collection_id, exhibit_id, sort_order)
         SELECT ?, ?, COALESCE(MAX(sort_order), -1) + 1
           FROM collection_exhibits
          WHERE collection_id = ?`,
        [collectionId, exhibitId, collectionId],
      );
    }
  }

  private async uniqueExhibitSlug(requested: string | null, title: string, excludeId: number | null = null): Promise<string> {
    const base = slugify(requested?.trim() || title) || 'exhibit';
    for (let suffix = 0; suffix < 1000; suffix += 1) {
      const candidate = (suffix === 0 ? base : `${base}-${suffix}`).slice(0, 255);
      const [rows] = await this.database.query(
        `SELECT id FROM exhibits WHERE slug = ? AND deleted_at IS NULL${excludeId ? ' AND id <> ?' : ''} LIMIT 1`,
        excludeId ? [candidate, excludeId] : [candidate],
      );
      if (!Array.isArray(rows) || rows.length === 0) return candidate;
    }
    throw new Error('exhibit_slug_unavailable');
  }

  async createExhibit(input: ExhibitWriteInput): Promise<number> {
    const slug = await this.uniqueExhibitSlug(input.slug, input.title);
    const [result] = await this.database.query(
      `INSERT INTO exhibits
        (title, artist_name, slug, year, medium, dimensions, description,
         placard_notes, thumbnail_type, thumbnail_value, sort_order,
         comments_enabled, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [input.title, input.artistName, slug, input.year, input.medium, input.dimensions, input.description, input.placardNotes, input.thumbnailType, input.thumbnailValue, input.sortOrder, input.commentsEnabled ? 1 : 0, input.status],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    if (input.mediaItems) await this.syncExhibitMediaItems(id, input.mediaItems);
    if (input.collectionIds) await this.syncExhibitCollections(id, input.collectionIds);
    return id;
  }

  async updateExhibit(id: number, input: ExhibitWriteInput): Promise<'updated' | 'not_found'> {
    const [existingRows] = await this.database.query('SELECT id FROM exhibits WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!Array.isArray(existingRows) || existingRows.length === 0) return 'not_found';
    const slug = await this.uniqueExhibitSlug(input.slug, input.title, id);
    await this.database.query(
      `UPDATE exhibits SET title = ?, artist_name = ?, slug = ?, year = ?,
         medium = ?, dimensions = ?, description = ?, placard_notes = ?,
         thumbnail_type = ?, thumbnail_value = ?, sort_order = ?,
         comments_enabled = ?, status = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [input.title, input.artistName, slug, input.year, input.medium, input.dimensions, input.description, input.placardNotes, input.thumbnailType, input.thumbnailValue, input.sortOrder, input.commentsEnabled ? 1 : 0, input.status, id],
    );
    if (input.mediaItems) await this.syncExhibitMediaItems(id, input.mediaItems);
    if (input.collectionIds) await this.syncExhibitCollections(id, input.collectionIds);
    return 'updated';
  }

  async updateExhibitText(id: number, field: 'description' | 'placardNotes', content: string): Promise<boolean> {
    const column = field === 'description' ? 'description' : 'placard_notes';
    const [result] = await this.database.query(
      `UPDATE exhibits SET ${column} = ? WHERE id = ? AND deleted_at IS NULL`,
      [content, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  private async syncExhibitMediaItems(exhibitId: number, items: ExhibitMediaWriteInput[]): Promise<void> {
    const mediaIds = [...new Set(items.flatMap((item) => [item.mediaFileId, item.posterMediaFileId].filter((id): id is number => id !== null)))];
    if (mediaIds.length > 0) {
      const placeholders = mediaIds.map(() => '?').join(', ');
      const [rows] = await this.database.query(`SELECT id FROM media_files WHERE id IN (${placeholders}) AND deleted_at IS NULL AND status = 'ready'`, mediaIds);
      const valid = new Set((Array.isArray(rows) ? rows : []).map((row) => Number((row as Record<string, unknown>).id)));
      if (valid.size !== mediaIds.length) throw new Error('invalid_exhibit_media_reference');
    }
    await this.database.query('DELETE FROM exhibit_media_items WHERE exhibit_id = ?', [exhibitId]);
    for (const [sortOrder, item] of items.entries()) {
      await this.database.query(`
        INSERT INTO exhibit_media_items
          (exhibit_id, media_kind, media_file_id, iframe_html, poster_media_file_id,
           alt_text, title, caption, content_html, content_wrapper_class, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [exhibitId, item.mediaKind, item.mediaFileId, item.iframeHtml, item.posterMediaFileId, item.altText, item.title, item.caption, item.contentHtml, item.contentWrapperClass, sortOrder]);
    }
  }

  async deleteExhibit(id: number): Promise<'deleted' | 'not_found'> {
    const [result] = await this.database.query(
      'UPDATE exhibits SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND deleted_at IS NULL',
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1 ? 'deleted' : 'not_found';
  }

  async reorderExhibits(ids: number[]): Promise<boolean> {
    for (const [sortOrder, id] of ids.entries()) {
      await this.database.query('UPDATE exhibits SET sort_order = ? WHERE id = ? AND deleted_at IS NULL', [sortOrder, id]);
    }
    return true;
  }

  async adminExhibitCollections(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT c.id, c.name, c.slug, c.description, c.thumbnail_type,
             c.thumbnail_value, c.sort_order, c.comments_enabled, c.status,
             c.created_at, c.updated_at, COUNT(ce.exhibit_id) AS exhibit_count
        FROM collections c
        LEFT JOIN collection_exhibits ce ON ce.collection_id = c.id
       WHERE c.deleted_at IS NULL
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC
       LIMIT ${boundedLimit}
    `);
    const collections = (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    return {
      collections: await Promise.all(collections.map(async (collection) => ({
        id: Number(collection.id), name: String(collection.name ?? ''), slug: String(collection.slug ?? ''),
        description: plainTextContent(collection.description), thumbnailType: nullableString(collection, 'thumbnail_type'),
        thumbnailValue: nullableString(collection, 'thumbnail_value'), sortOrder: Number(collection.sort_order ?? 0),
        commentsEnabled: Boolean(collection.comments_enabled), status: String(collection.status ?? 'active'),
        exhibitIds: await this.exhibitIdsForCollection(Number(collection.id)),
        exhibitCount: Number(collection.exhibit_count ?? 0),
      }))),
      pagination: { limit: boundedLimit, returned: collections.length },
    };
  }

  private async exhibitIdsForCollection(collectionId: number): Promise<number[]> {
    const [rows] = await this.database.query(
      'SELECT exhibit_id FROM collection_exhibits WHERE collection_id = ? ORDER BY sort_order ASC, exhibit_id ASC',
      [collectionId],
    );
    return (Array.isArray(rows) ? rows : []).map((row) => Number((row as Record<string, unknown>).exhibit_id));
  }

  private async uniqueExhibitCollectionSlug(requested: string | null, name: string, excludeId: number | null = null): Promise<string> {
    const base = slugify(requested?.trim() || name) || 'collection';
    for (let suffix = 0; suffix < 1000; suffix += 1) {
      const candidate = (suffix === 0 ? base : `${base}-${suffix}`).slice(0, 255);
      const [rows] = await this.database.query(
        `SELECT id FROM collections WHERE slug = ? AND deleted_at IS NULL${excludeId ? ' AND id <> ?' : ''} LIMIT 1`,
        excludeId ? [candidate, excludeId] : [candidate],
      );
      if (!Array.isArray(rows) || rows.length === 0) return candidate;
    }
    throw new Error('collection_slug_unavailable');
  }

  private async syncExhibitCollectionItems(collectionId: number, exhibitIds: number[]): Promise<void> {
    await this.database.query('DELETE FROM collection_exhibits WHERE collection_id = ?', [collectionId]);
    for (const [sortOrder, exhibitId] of [...new Set(exhibitIds)].entries()) {
      await this.database.query(
        `INSERT INTO collection_exhibits (collection_id, exhibit_id, sort_order)
         SELECT ?, id, ? FROM exhibits WHERE id = ? AND deleted_at IS NULL`,
        [collectionId, sortOrder, exhibitId],
      );
    }
  }

  async createExhibitCollection(input: ExhibitCollectionWriteInput): Promise<number> {
    const slug = await this.uniqueExhibitCollectionSlug(input.slug, input.name);
    const [result] = await this.database.query(
      `INSERT INTO collections
        (name, slug, description, thumbnail_type, thumbnail_value, sort_order, comments_enabled, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [input.name, slug, input.description, input.thumbnailType, input.thumbnailValue, input.sortOrder, input.commentsEnabled ? 1 : 0, input.status],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    await this.syncExhibitCollectionItems(id, input.exhibitIds);
    return id;
  }

  async updateExhibitCollection(id: number, input: ExhibitCollectionWriteInput): Promise<'updated' | 'not_found'> {
    const [existingRows] = await this.database.query('SELECT id FROM collections WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!Array.isArray(existingRows) || existingRows.length === 0) return 'not_found';
    const slug = await this.uniqueExhibitCollectionSlug(input.slug, input.name, id);
    await this.database.query(
      `UPDATE collections SET name = ?, slug = ?, description = ?, thumbnail_type = ?,
         thumbnail_value = ?, sort_order = ?, comments_enabled = ?, status = ?, updated_at = NOW()
       WHERE id = ? AND deleted_at IS NULL`,
      [input.name, slug, input.description, input.thumbnailType, input.thumbnailValue, input.sortOrder, input.commentsEnabled ? 1 : 0, input.status, id],
    );
    await this.syncExhibitCollectionItems(id, input.exhibitIds);
    return 'updated';
  }

  async deleteExhibitCollection(id: number): Promise<boolean> {
    const [result] = await this.database.query('UPDATE collections SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) > 0;
  }

  async reorderExhibitCollections(ids: number[]): Promise<boolean> {
    for (const [sortOrder, id] of ids.entries()) {
      await this.database.query('UPDATE collections SET sort_order = ? WHERE id = ? AND deleted_at IS NULL', [sortOrder, id]);
    }
    return true;
  }

  async exhibit(slug: string) {
    const [rows] = await this.database.query(`
      SELECT id, slug, title, artist_name, year, medium, dimensions,
             description, placard_notes, thumbnail_type, thumbnail_value,
             status, comments_enabled, sort_order
        FROM exhibits
       WHERE slug = ? AND deleted_at IS NULL AND status = 'active'
       LIMIT 1
    `, [slug]);
    const exhibit = (Array.isArray(rows) ? rows[0] : undefined) as ExhibitRow | undefined;
    if (!exhibit) return null;
    return publicExhibit(exhibit, await this.loadExhibitItems(Number(exhibit.id)), true);
  }

  async exhibitItems(slug: string) {
    const [rows] = await this.database.query(
      "SELECT id FROM exhibits WHERE slug = ? AND deleted_at IS NULL AND status = 'active' LIMIT 1",
      [slug],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const items = await this.loadExhibitItems(Number((rows[0] as Record<string, unknown>).id));
    return { items: publicExhibit({}, items).items };
  }

  private async loadExhibitItems(exhibitId: number) {
    const [rows] = await this.database.query(`
      SELECT id, media_kind, media_file_id, poster_media_file_id,
             alt_text, title, caption, sort_order
        FROM exhibit_media_items
       WHERE exhibit_id = ?
       ORDER BY sort_order ASC, id ASC
    `, [exhibitId]);
    return (Array.isArray(rows) ? rows : []) as ExhibitMediaRow[];
  }

  async collectionArtifact(slug: string) {
    const [pieceRows] = await this.database.query(`
      SELECT id, slug, name
        FROM platform_collections
       WHERE slug = ? AND deleted_at IS NULL AND status = 'active'
       LIMIT 1
    `, [slug]);
    const collection = (Array.isArray(pieceRows) ? pieceRows[0] : undefined) as PlatformCollectionRow | undefined;
    if (!collection) return null;
    const items = await this.loadCollectionItems(Number(collection.id));
    const pieces: PieceArtifact[] = [];
    const extraFiles: ArchiveFile[] = [];
    for (const item of items) {
      const itemType = String(item.item_type ?? '');
      const itemId = Number(item.item_id);
      if (itemType === 'art_piece') {
        const piece = await this.loadPieceArtifact(itemId);
        if (piece) pieces.push(piece);
      } else if (itemType === 'media_asset') {
        const asset = await this.loadMediaAssetForArchive(itemId);
        if (asset) extraFiles.push(asset);
      }
    }
    if (pieces.length === 0 && extraFiles.length === 0) return null;
    return {
      filename: `collection-${String(collection.slug)}.zip`,
      archive: buildCollectionArtifactArchive(String(collection.name ?? slug), pieces, extraFiles),
    };
  }

  private async loadPieceArtifact(id: number, requestedVersionId?: number): Promise<PieceArtifact | null> {
    const [pieceRows] = await this.database.query(`
      SELECT id, title, engine, current_version_id
        FROM art_pieces
       WHERE id = ? AND deleted_at IS NULL AND status = 'active'
       LIMIT 1
    `, [id]);
    const piece = (Array.isArray(pieceRows) ? pieceRows[0] : undefined) as ArtPieceRow | undefined;
    if (!piece) return null;

    const versions = await this.loadArtPieceVersions([id]);
    const candidates = versions.get(id) || [];
    const selected = requestedVersionId == null
      ? candidates.find((version) => Number(version.id) === Number(piece.current_version_id)) || candidates[0]
      : candidates.find((version) => Number(version.id) === requestedVersionId);
    if (!selected) return null;

    const media = await this.loadArtifactMedia(selected);
    const artifact: PieceArtifact = {
      id,
      title: String(piece.title ?? `Piece ${id}`),
      versionNumber: Number(selected.version_number ?? 0),
      engine: piece.engine == null ? null : String(piece.engine),
      // NULL preserves the legacy capability contract: camera view is
      // available unless the stored version explicitly disables it.
      cameraOverlay: selected.camera_overlay == null || String(selected.camera_overlay) === '1',
      handControl: selected.regular_hand_motion == null || String(selected.regular_hand_motion) === '1',
      cameraPlacement: selected.camera_placement === 'background' ? 'background' : 'overlay',
      sonicParams: selected.sonic_params == null
        ? null
        : typeof selected.sonic_params === 'string'
          ? (() => { try { return JSON.parse(selected.sonic_params as string); } catch { return null; } })()
          : selected.sonic_params,
      htmlCode: String(selected.html_code ?? ''),
      cssCode: String(selected.css_code ?? ''),
      generatedCode: String(selected.generated_code ?? ''),
      media,
    };
    return artifact;
  }

  async collections(limit = 25, offset = 0) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const boundedOffset = Math.max(Math.trunc(offset), 0);
    const [rows] = await this.database.query(`
      SELECT pc.id, pc.slug, pc.name, pc.description, pc.artist_statement,
             pc.biography, pc.\`rows\`, pc.cols, pc.thumbnail_url,
             pc.sort_order, pc.comments_enabled, COUNT(pcii.item_id) AS item_count
        FROM platform_collections pc
        LEFT JOIN platform_collection_items pcii ON pcii.collection_id = pc.id
       WHERE pc.deleted_at IS NULL AND pc.status = 'active'
       GROUP BY pc.id
       ORDER BY pc.sort_order ASC, pc.id ASC
       LIMIT ? OFFSET ?
    `, [boundedLimit, boundedOffset]);
    const collections = (Array.isArray(rows) ? rows : []) as PlatformCollectionRow[];
    return {
      collections: collections.map((collection) => publicCollection(collection, Number(collection.item_count ?? 0))),
      pagination: { limit: boundedLimit, offset: boundedOffset, returned: collections.length },
    };
  }

  async collection(slug: string) {
    const [rows] = await this.database.query(`
      SELECT id, slug, name, description, artist_statement, biography,
             \`rows\`, cols, thumbnail_url, sort_order, comments_enabled
        FROM platform_collections
       WHERE slug = ? AND deleted_at IS NULL AND status = 'active'
       LIMIT 1
    `, [slug]);
    const collection = (Array.isArray(rows) ? rows[0] : undefined) as PlatformCollectionRow | undefined;
    if (!collection) return null;
    const items = await this.loadCollectionItems(Number(collection.id));
    return publicCollection(collection, items.length, items);
  }

  async collectionItems(slug: string) {
    const [rows] = await this.database.query(
      'SELECT id FROM platform_collections WHERE slug = ? AND deleted_at IS NULL AND status = \'active\' LIMIT 1',
      [slug],
    );
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const collectionId = Number((rows[0] as Record<string, unknown>).id);
    return { items: (await this.loadCollectionItems(collectionId)).map(publicCollectionItem) };
  }

  async exhibitCollections(limit = 25, offset = 0) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100); const boundedOffset = Math.max(Math.trunc(offset), 0);
    const [rows] = await this.database.query(`SELECT c.id, c.slug, c.name, c.description, c.thumbnail_type, c.thumbnail_value, c.sort_order, c.comments_enabled, COUNT(e.id) AS exhibit_count, (SELECT e2.thumbnail_type FROM collection_exhibits ce2 JOIN exhibits e2 ON e2.id = ce2.exhibit_id WHERE ce2.collection_id = c.id AND e2.deleted_at IS NULL AND e2.status = 'active' ORDER BY ce2.sort_order ASC, e2.sort_order ASC, e2.id ASC LIMIT 1) AS first_active_exhibit_thumbnail_type, (SELECT e2.thumbnail_value FROM collection_exhibits ce2 JOIN exhibits e2 ON e2.id = ce2.exhibit_id WHERE ce2.collection_id = c.id AND e2.deleted_at IS NULL AND e2.status = 'active' ORDER BY ce2.sort_order ASC, e2.sort_order ASC, e2.id ASC LIMIT 1) AS first_active_exhibit_thumbnail_value FROM collections c LEFT JOIN collection_exhibits ce ON ce.collection_id = c.id LEFT JOIN exhibits e ON e.id = ce.exhibit_id AND e.deleted_at IS NULL AND e.status = 'active' WHERE c.deleted_at IS NULL AND c.status = 'active' GROUP BY c.id ORDER BY c.sort_order ASC, c.id ASC LIMIT ? OFFSET ?`, [boundedLimit, boundedOffset]);
    const collections = (Array.isArray(rows) ? rows : []) as Record<string, unknown>[];
    return { collections: collections.map((row) => publicExhibitCollection(row, [], Number(row.exhibit_count ?? 0))), pagination: { limit: boundedLimit, offset: boundedOffset, returned: collections.length } };
  }

  async exhibitCollection(slug: string) {
    const [rows] = await this.database.query(`SELECT id, slug, name, description, thumbnail_type, thumbnail_value, sort_order, comments_enabled FROM collections WHERE slug = ? AND deleted_at IS NULL AND status = 'active' LIMIT 1`, [slug]);
    const collection = (Array.isArray(rows) ? rows[0] : undefined) as Record<string, unknown> | undefined;
    if (!collection) return null;
    const [exhibitRows] = await this.database.query(`SELECT e.id, e.slug, e.title, e.artist_name, e.year, e.medium, e.dimensions, e.description, e.placard_notes, e.thumbnail_type, e.thumbnail_value, e.status, e.comments_enabled FROM collection_exhibits ce JOIN exhibits e ON e.id = ce.exhibit_id AND e.deleted_at IS NULL AND e.status = 'active' WHERE ce.collection_id = ? ORDER BY ce.sort_order ASC, e.sort_order ASC, e.id ASC`, [Number(collection.id)]);
    return publicExhibitCollection(collection, (Array.isArray(exhibitRows) ? exhibitRows : []) as ExhibitRow[], undefined, true);
  }

  async adminPlatformCollections(limit = 100) {
    const boundedLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const [rows] = await this.database.query(`
      SELECT pc.id, pc.slug, pc.name, pc.description, pc.artist_statement,
             pc.biography, pc.\`rows\`, pc.cols, pc.iframe_code, pc.thumbnail_url,
             pc.sort_order, pc.comments_enabled, pc.status, COUNT(pci.item_id) AS item_count
        FROM platform_collections pc
        LEFT JOIN platform_collection_items pci ON pci.collection_id = pc.id
       WHERE pc.deleted_at IS NULL
       GROUP BY pc.id
       ORDER BY pc.sort_order ASC, pc.id ASC
       LIMIT ${boundedLimit}`);
    const collections = (Array.isArray(rows) ? rows : []) as PlatformCollectionRow[];
    return {
      collections: await Promise.all(collections.map(async (row) => ({
        ...publicCollection(row, Number(row.item_count ?? 0)),
        artistStatement: plainTextContent(row.artist_statement), biography: plainTextContent(row.biography),
        iframeCode: nullableString(row, 'iframe_code'), thumbnailUrl: nullableString(row, 'thumbnail_url'),
        status: String(row.status ?? 'active'),
        items: (await this.loadCollectionItems(Number(row.id))).map(publicCollectionItem),
      }))),
      pagination: { limit: boundedLimit, returned: collections.length },
    };
  }

  private async uniquePlatformCollectionSlug(requested: string | null, name: string, excludeId: number | null = null): Promise<string> {
    const base = slugify(requested?.trim() || name) || 'collection';
    for (let suffix = 0; suffix < 1000; suffix += 1) {
      const candidate = (suffix === 0 ? base : `${base}-${suffix}`).slice(0, 255);
      const [rows] = await this.database.query(
        `SELECT id FROM platform_collections WHERE slug = ? AND deleted_at IS NULL${excludeId ? ' AND id <> ?' : ''} LIMIT 1`,
        excludeId ? [candidate, excludeId] : [candidate],
      );
      if (!Array.isArray(rows) || rows.length === 0) return candidate;
    }
    throw new Error('platform_collection_slug_unavailable');
  }

  private async syncPlatformCollectionItems(collectionId: number, items: PlatformCollectionWriteInput['items']): Promise<void> {
    const pieceIds = [...new Set(items.filter((item) => item.itemType === 'art_piece').map((item) => item.itemId))];
    const assetIds = [...new Set(items.filter((item) => item.itemType === 'media_asset').map((item) => item.itemId))];
    const validIds = async (table: 'art_pieces' | 'media_assets', ids: number[]) => {
      if (ids.length === 0) return new Set<number>();
      const placeholders = ids.map(() => '?').join(', ');
      const [rows] = await this.database.query(
        `SELECT id FROM ${table} WHERE id IN (${placeholders}) AND deleted_at IS NULL${table === 'media_assets' ? ' AND file_data IS NOT NULL' : ''}`,
        ids,
      );
      return new Set((Array.isArray(rows) ? rows : []).map((row) => Number((row as Record<string, unknown>).id)));
    };
    const [validPieceIds, validAssetIds] = await Promise.all([
      validIds('art_pieces', pieceIds),
      validIds('media_assets', assetIds),
    ]);
    if (pieceIds.some((id) => !validPieceIds.has(id)) || assetIds.some((id) => !validAssetIds.has(id))) {
      throw new Error('invalid_platform_collection_item');
    }
    await this.database.query('DELETE FROM platform_collection_items WHERE collection_id = ?', [collectionId]);
    for (const [sortOrder, item] of items.entries()) {
      await this.database.query(
        `INSERT INTO platform_collection_items (collection_id, item_type, item_id, sort_order) VALUES (?, ?, ?, ?)`,
        [collectionId, item.itemType, item.itemId, sortOrder],
      );
    }
  }

  async createPlatformCollection(input: PlatformCollectionWriteInput): Promise<number> {
    const slug = await this.uniquePlatformCollectionSlug(input.slug, input.name);
    const [result] = await this.database.query(
      `INSERT INTO platform_collections
        (slug, name, description, artist_statement, biography, \`rows\`, cols, iframe_code,
         sort_order, comments_enabled, thumbnail_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slug, input.name, input.description, input.artistStatement, input.biography, input.rows, input.cols, input.iframeCode, input.sortOrder, input.commentsEnabled ? 1 : 0, input.thumbnailUrl, input.status],
    );
    const id = Number((result as { insertId?: number }).insertId ?? 0);
    await this.syncPlatformCollectionItems(id, input.items);
    return id;
  }

  async updatePlatformCollection(id: number, input: PlatformCollectionWriteInput): Promise<'updated' | 'not_found'> {
    const [existingRows] = await this.database.query('SELECT id FROM platform_collections WHERE id = ? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!Array.isArray(existingRows) || existingRows.length === 0) return 'not_found';
    const slug = await this.uniquePlatformCollectionSlug(input.slug, input.name, id);
    await this.database.query(
      `UPDATE platform_collections SET slug = ?, name = ?, description = ?, artist_statement = ?,
         biography = ?, \`rows\` = ?, cols = ?, iframe_code = ?, sort_order = ?,
         comments_enabled = ?, thumbnail_url = ?, status = ?, updated_at = NOW()
       WHERE id = ? AND deleted_at IS NULL`,
      [slug, input.name, input.description, input.artistStatement, input.biography, input.rows, input.cols, input.iframeCode, input.sortOrder, input.commentsEnabled ? 1 : 0, input.thumbnailUrl, input.status, id],
    );
    await this.syncPlatformCollectionItems(id, input.items);
    return 'updated';
  }

  async updatePlatformCollectionText(id: number, field: 'description' | 'artistStatement' | 'biography', content: string): Promise<boolean> {
    const column = field === 'artistStatement' ? 'artist_statement' : field;
    const [result] = await this.database.query(
      `UPDATE platform_collections SET ${column} = ?, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [content, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async updatePlatformCollectionThumbnail(id: number, thumbnailUrl: string): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE platform_collections
          SET thumbnail_url = ?, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND deleted_at IS NULL`,
      [thumbnailUrl, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async deletePlatformCollection(id: number): Promise<boolean> {
    const [result] = await this.database.query('UPDATE platform_collections SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) > 0;
  }

  async reorderPlatformCollections(ids: number[]): Promise<boolean> {
    for (const [sortOrder, id] of ids.entries()) {
      await this.database.query('UPDATE platform_collections SET sort_order = ? WHERE id = ? AND deleted_at IS NULL', [sortOrder, id]);
    }
    return true;
  }

  async mediaAsset(id: number): Promise<BinaryMedia | null> {
    const [rows] = await this.database.query(`
      SELECT id, url, filename, mime_type, byte_size, alt_text, title,
             uploaded_at, file_data
        FROM media_assets
       WHERE id = ? AND deleted_at IS NULL
       LIMIT 1
    `, [id]);
    const asset = (Array.isArray(rows) ? rows[0] : undefined) as MediaAssetRow | undefined;
    if (!asset || asset.file_data == null) return null;
    return { metadata: publicMediaAsset(asset), data: asset.file_data as Uint8Array };
  }

  async mediaFile(id: number): Promise<BinaryMedia | null> {
    const [rows] = await this.database.query(`
      SELECT id, data, mime_type, byte_size, original_name, title, alt_text,
             created_at
        FROM media_files
       WHERE id = ? AND deleted_at IS NULL AND data IS NOT NULL
       LIMIT 1
    `, [id]);
    const file = (Array.isArray(rows) ? rows[0] : undefined) as MediaAssetRow | undefined;
    if (!file || file.data == null) return null;
    return {
      metadata: {
        id: Number(file.id),
        filename: nullableString(file, 'original_name'),
        title: nullableString(file, 'title'),
        altText: nullableString(file, 'alt_text'),
        mimeType: String(file.mime_type ?? 'application/octet-stream'),
        byteSize: Number(file.byte_size ?? (file.data as Uint8Array).length),
        createdAt: file.created_at == null ? null : String(file.created_at),
      },
      data: file.data as Uint8Array,
    };
  }

  async mediaAssetByFilename(filename: string): Promise<BinaryMedia | null> {
    const [rows] = await this.database.query(`
      SELECT id, url, filename, mime_type, byte_size, alt_text, title,
             uploaded_at, file_data
        FROM media_assets
       WHERE filename = ? AND deleted_at IS NULL
       LIMIT 1
    `, [filename]);
    const asset = (Array.isArray(rows) ? rows[0] : undefined) as MediaAssetRow | undefined;
    if (!asset || asset.file_data == null) return null;
    return { metadata: publicMediaAsset(asset), data: asset.file_data as Uint8Array };
  }

  async updateMediaAssetMetadata(id: number, title: string | null, altText: string | null): Promise<boolean> {
    const [result] = await this.database.query(
      'UPDATE media_assets SET title = ?, alt_text = ? WHERE id = ? AND deleted_at IS NULL',
      [title, altText, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async softDeleteMediaAsset(id: number): Promise<boolean> {
    const [result] = await this.database.query('UPDATE media_assets SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async hardDeleteMediaAsset(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM media_assets WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows ?? 0) === 1;
  }

  async mediaAssetCollections(filename: string) {
    const asset = await this.mediaAssetByFilename(filename);
    if (!asset) return null;
    const [rows] = await this.database.query(`
      SELECT pc.id, pc.slug, pc.name, pc.description, pc.artist_statement,
             pc.biography, pc.\`rows\`, pc.cols, pc.thumbnail_url,
             pc.sort_order, pc.comments_enabled
        FROM platform_collections pc
        JOIN platform_collection_items pci ON pci.collection_id = pc.id
       WHERE pci.item_type = 'media_asset' AND pci.item_id = ?
         AND pc.deleted_at IS NULL AND pc.status = 'active'
       ORDER BY pc.created_at DESC, pc.id DESC
    `, [asset.metadata.id]);
    const collections = (Array.isArray(rows) ? rows : []) as PlatformCollectionRow[];
    return {
      media: asset.metadata,
      collections: collections.map((collection) => publicCollection(collection)),
    };
  }

  async createMediaFile(data: Uint8Array, mimeType: string, filename: string, ownerUserId: string | null = null): Promise<number> {
    const title = filename.replace(/\.[^.]+$/, '').slice(0, 255) || null;
    const values = [Buffer.from(data), mimeType, data.byteLength, filename.slice(0, 255) || null, title];
    let result;
    try {
      const [ownedResult] = await this.database.query(
        `INSERT INTO media_files
          (owner_user_id, data, mime_type, byte_size, original_name, title, status, confirmed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'draft', NULL)`,
        [ownerUserId, ...values],
      );
      result = ownedResult;
    } catch (error) {
      // The coexistence production schema may predate the additive local
      // ownership migration. Retry only for the specific missing-column
      // condition; all other storage/constraint failures remain truthful.
      const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
      if (code !== 'ER_BAD_FIELD_ERROR') throw error;
      const [legacyResult] = await this.database.query(
        `INSERT INTO media_files
          (data, mime_type, byte_size, original_name, title, status, confirmed_at)
         VALUES (?, ?, ?, ?, ?, 'draft', NULL)`,
        values,
      );
      result = legacyResult;
    }
    return Number((result as { insertId?: number }).insertId);
  }

  async confirmMediaFile(id: number, title: string | null, altText: string): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE media_files
          SET title = ?, alt_text = ?, status = 'ready', confirmed_at = CURRENT_TIMESTAMP
        WHERE id = ? AND deleted_at IS NULL AND status = 'draft'`,
      [title, altText, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows) === 1;
  }

  async updateMediaFileMetadata(id: number, title: string | null, altText: string | null): Promise<boolean> {
    const [result] = await this.database.query(
      `UPDATE media_files
          SET title = ?, alt_text = ?
        WHERE id = ? AND deleted_at IS NULL`,
      [title, altText, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows) === 1;
  }

  async replaceMediaFile(id: number, data: Uint8Array, mimeType: string, filename: string): Promise<boolean> {
    const title = filename.replace(/\.[^.]+$/, '').slice(0, 255) || null;
    const [result] = await this.database.query(
      `UPDATE media_files
          SET data = ?, mime_type = ?, byte_size = ?, original_name = ?,
              title = ?, status = 'draft', confirmed_at = NULL
        WHERE id = ? AND deleted_at IS NULL`,
      [Buffer.from(data), mimeType, data.byteLength, filename.slice(0, 255) || null, title, id],
    );
    return Number((result as { affectedRows?: number }).affectedRows) === 1;
  }

  async softDeleteMediaFile(id: number): Promise<boolean> {
    const [result] = await this.database.query(
      'UPDATE media_files SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
      [id],
    );
    return Number((result as { affectedRows?: number }).affectedRows) === 1;
  }

  async hardDeleteMediaFile(id: number): Promise<boolean> {
    const [result] = await this.database.query('DELETE FROM media_files WHERE id = ?', [id]);
    return Number((result as { affectedRows?: number }).affectedRows) === 1;
  }

  private async loadCollectionItems(collectionId: number) {
    const [rows] = await this.database.query(`
      SELECT item_type, item_id, sort_order
        FROM platform_collection_items
       WHERE collection_id = ?
       ORDER BY sort_order ASC, item_id ASC
    `, [collectionId]);
    return (Array.isArray(rows) ? rows : []) as CollectionItemRow[];
  }

  private async decorateArtPieces(pieces: ArtPieceRow[]) {
    if (pieces.length === 0) return [];
    const ids = pieces.map((piece) => Number(piece.id));
    const placeholders = ids.map(() => '?').join(', ');
    const categoriesByPiece = new Map<number, Array<{ id: number; name: string; slug: string }>>();
    try {
      const [categoryRows] = await this.database.query(`
        SELECT apc.art_piece_id, c.id, c.name, c.slug
          FROM art_piece_categories apc
          JOIN categories c ON c.id = apc.category_id
         WHERE apc.art_piece_id IN (${placeholders})
           AND c.deleted_at IS NULL AND c.category_scope = 'portfolio'
         ORDER BY c.sort_order ASC, c.id ASC
      `, ids);
      for (const row of (Array.isArray(categoryRows) ? categoryRows : []) as CategoryRow[]) {
        const pieceId = Number(row.art_piece_id);
        const categories = categoriesByPiece.get(pieceId) || [];
        categories.push({ id: Number(row.id), name: String(row.name ?? ''), slug: String(row.slug ?? '') });
        categoriesByPiece.set(pieceId, categories);
      }
    } catch {
      // Older migrated installations may not have the optional relation table.
    }
    const versionsByPiece = await this.loadArtPieceVersions(ids);
    return pieces.map((piece) => publicArtPiece(
      piece,
      categoriesByPiece.get(Number(piece.id)) || [],
      versionsByPiece.get(Number(piece.id)) || [],
    ));
  }

  private async loadArtPieceVersions(pieceIds: number[]) {
    const result = new Map<number, ArtPieceVersionRow[]>();
    if (pieceIds.length === 0) return result;
    const placeholders = pieceIds.map(() => '?').join(', ');
    const [rows] = await this.database.query(`
      SELECT v.id, v.art_piece_id, v.version_number, v.prompt, v.structured_spec,
             html_code, css_code, generated_code, engine, generation_mode,
             generation_vendor, generation_model, sonic_params, camera_overlay, camera_placement,
             regular_hand_motion, validation_status, v.created_at,
             uavs.profile_name AS ai_profile_name, personas.name AS ai_persona_name
        FROM art_piece_versions v
        LEFT JOIN user_ai_vendor_settings uavs ON uavs.id = v.ai_profile_id
        LEFT JOIN ai_personas personas ON personas.id = v.ai_persona_id
       WHERE v.art_piece_id IN (${placeholders}) AND v.is_draft_attempt = 0
       ORDER BY v.version_number DESC, v.created_at DESC, v.id DESC
    `, pieceIds);
    for (const row of (Array.isArray(rows) ? rows : []) as ArtPieceVersionRow[]) {
      const pieceId = Number(row.art_piece_id);
      const versions = result.get(pieceId) || [];
      versions.push(row);
      result.set(pieceId, versions);
    }
    return result;
  }

  private async loadArtifactMedia(version: ArtPieceVersionRow): Promise<ArtifactMedia[]> {
    const versionId = Number(version.id);
    const [refRows] = await this.database.query(`
      SELECT media_file_id, sort_order
        FROM art_piece_version_media_refs
       WHERE art_piece_version_id = ?
       ORDER BY sort_order ASC, id ASC
    `, [versionId]);
    const refs = (Array.isArray(refRows) ? refRows : []) as ArtPieceVersionRow[];
    const source = [version.html_code, version.css_code, version.generated_code]
      .map((value) => String(value ?? ''))
      .join('\n');
    const requested = new Map<string, { id: number; kind: 'file' | 'asset'; sourcePaths: string[] }>();
    const addReference = (path: string, id: number, kind: 'file' | 'asset') => {
      const key = `${kind}:${id}`;
      const existing = requested.get(key) || { id, kind, sourcePaths: [] };
      if (!existing.sourcePaths.includes(path)) existing.sourcePaths.push(path);
      requested.set(key, existing);
    };
    for (const match of source.matchAll(/\/(image|media)\/(\d+)|\/api\/media-assets\/(\d+)/g)) {
      if (match[3]) addReference(`/api/media-assets/${match[3]}`, Number(match[3]), 'asset');
      else addReference(`/${match[1]}/${match[2]}`, Number(match[2]), 'file');
    }
    for (const ref of refs) {
      const id = Number(ref.media_file_id);
      if (id > 0) addReference(`/media/${id}`, id, 'file');
    }

    const media = new Map<string, ArtifactMedia>();
    const fileIds = [...requested.values()].filter((item) => item.kind === 'file').map((item) => item.id);
    if (fileIds.length > 0) {
      const placeholders = fileIds.map(() => '?').join(', ');
      const [rows] = await this.database.query(`
        SELECT id, original_name, mime_type, data
          FROM media_files
         WHERE id IN (${placeholders}) AND deleted_at IS NULL
      `, fileIds);
      for (const row of (Array.isArray(rows) ? rows : []) as MediaAssetRow[]) {
        const item = requested.get(`file:${Number(row.id)}`);
        if (!item || row.data == null) continue;
        media.set(`file:${Number(row.id)}`, {
          id: Number(row.id),
          filename: String(row.original_name ?? `media-${row.id}`),
          mimeType: String(row.mime_type ?? 'application/octet-stream'),
          data: row.data as Uint8Array,
          sourcePaths: item.sourcePaths,
        });
      }
    }
    const assetIds = [...requested.values()].filter((item) => item.kind === 'asset').map((item) => item.id);
    if (assetIds.length > 0) {
      const placeholders = assetIds.map(() => '?').join(', ');
      const [rows] = await this.database.query(`
        SELECT id, filename, mime_type, file_data
          FROM media_assets
         WHERE id IN (${placeholders}) AND deleted_at IS NULL
      `, assetIds);
      for (const row of (Array.isArray(rows) ? rows : []) as MediaAssetRow[]) {
        const item = requested.get(`asset:${Number(row.id)}`);
        if (!item || row.file_data == null) continue;
        media.set(`asset:${Number(row.id)}`, {
          id: Number(row.id),
          filename: String(row.filename ?? `asset-${row.id}`),
          mimeType: String(row.mime_type ?? 'application/octet-stream'),
          data: row.file_data as Uint8Array,
          sourcePaths: item.sourcePaths,
        });
      }
    }
    if (media.size !== requested.size) throw new Error('missing_artifact_media');
    return [...media.values()];
  }

  private async loadMediaAssetForArchive(id: number): Promise<ArchiveFile | null> {
    const [rows] = await this.database.query(
      'SELECT id, filename, file_data FROM media_assets WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [id],
    );
    const asset = (Array.isArray(rows) ? rows[0] : undefined) as MediaAssetRow | undefined;
    if (!asset || asset.file_data == null) return null;
    const filename = String(asset.filename ?? `asset-${id}`).replace(/[^A-Za-z0-9._-]+/g, '-');
    return { path: `assets/collection-media-${id}-${filename || 'asset'}`, data: asset.file_data as Uint8Array };
  }

  private async categoriesForPosts(postIds: number[]) {
    const result = new Map<number, Array<{ name: string; slug: string }>>();
    if (postIds.length === 0) return result;
    const placeholders = postIds.map(() => '?').join(', ');
    const [rows] = await this.database.query(`
      SELECT pc.post_id, c.name, c.slug
        FROM post_categories pc
        JOIN categories c ON c.id = pc.category_id
       WHERE c.category_scope = 'blog' AND c.deleted_at IS NULL
         AND pc.post_id IN (${placeholders})
       ORDER BY c.name ASC
    `, postIds);
    for (const row of (Array.isArray(rows) ? rows : []) as CategoryRow[]) {
      const postId = Number(row.post_id);
      const categories = result.get(postId) || [];
      categories.push({ name: String(row.name ?? ''), slug: String(row.slug ?? '') });
      result.set(postId, categories);
    }
    return result;
  }

  private async adminCategoriesForPosts(postIds: number[]) {
    const result = new Map<number, Array<{ id: number; name: string; slug: string }>>();
    if (postIds.length === 0) return result;
    const placeholders = postIds.map(() => '?').join(', ');
    const [rows] = await this.database.query(`
      SELECT pc.post_id, c.id, c.name, c.slug
        FROM post_categories pc
        JOIN categories c ON c.id = pc.category_id
       WHERE c.category_scope = 'blog' AND c.deleted_at IS NULL
         AND pc.post_id IN (${placeholders})
       ORDER BY c.name ASC
    `, postIds);
    for (const row of (Array.isArray(rows) ? rows : []) as CategoryRow[]) {
      const postId = Number(row.post_id);
      const categories = result.get(postId) || [];
      categories.push({ id: Number(row.id), name: String(row.name ?? ''), slug: String(row.slug ?? '') });
      result.set(postId, categories);
    }
    return result;
  }
}
