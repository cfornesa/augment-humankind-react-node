-- Base PostgreSQL Application Schema for Augment Humankind
-- Reconciles legacy schema, platform assimilation, and setup migrations.
-- Safe for bootstrap on empty PostgreSQL instances (Replit / local).

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(191) NOT NULL PRIMARY KEY,
  platform_source_id VARCHAR(191) NULL,
  name VARCHAR(255) NULL,
  username VARCHAR(255) NULL,
  email VARCHAR(191) NULL,
  email_verified TIMESTAMP(3) NULL DEFAULT NULL,
  image VARCHAR(2048) NULL,
  bio TEXT NULL,
  website VARCHAR(2048) NULL,
  social_links JSONB NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'member',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  post_count INT NOT NULL DEFAULT 0,
  theme VARCHAR(32) NULL,
  palette VARCHAR(32) NULL,
  color_background VARCHAR(64) NULL,
  color_foreground VARCHAR(64) NULL,
  color_background_dark VARCHAR(64) NULL,
  color_foreground_dark VARCHAR(64) NULL,
  color_primary VARCHAR(64) NULL,
  color_primary_foreground VARCHAR(64) NULL,
  color_secondary VARCHAR(64) NULL,
  color_secondary_foreground VARCHAR(64) NULL,
  color_accent VARCHAR(64) NULL,
  color_accent_foreground VARCHAR(64) NULL,
  color_muted VARCHAR(64) NULL,
  color_muted_foreground VARCHAR(64) NULL,
  color_destructive VARCHAR(64) NULL,
  color_destructive_foreground VARCHAR(64) NULL,
  preferred_art_piece_profile_id INT NULL,
  preferred_text_improve_profile_id INT NULL,
  preferred_alt_text_profile_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_login_at TIMESTAMP(3) NULL,
  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_username_unique UNIQUE (username),
  CONSTRAINT users_platform_source_unique UNIQUE (platform_source_id)
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  provider_account_id VARCHAR(255) NOT NULL,
  refresh_token TEXT NULL,
  access_token TEXT NULL,
  expires_at INT NULL,
  token_type VARCHAR(255) NULL,
  scope VARCHAR(255) NULL,
  id_token TEXT NULL,
  session_state VARCHAR(255) NULL,
  CONSTRAINT accounts_provider_provider_account_id_unique UNIQUE (provider, provider_account_id)
);
CREATE INDEX IF NOT EXISTS accounts_user_id_idx ON accounts(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  session_token VARCHAR(255) NOT NULL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMP(3) NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (identifier, token)
);

CREATE TABLE IF NOT EXISTS admin_identities (
  id SERIAL PRIMARY KEY,
  provider VARCHAR(32) NOT NULL,
  provider_subject VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  display_name VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500) NULL,
  is_active SMALLINT NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP(3) NULL DEFAULT NULL,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT admin_identities_uniq_provider_subject UNIQUE (provider, provider_subject)
);

CREATE TABLE IF NOT EXISTS media_files (
  id SERIAL PRIMARY KEY,
  data BYTEA NULL,
  mime_type VARCHAR(50) NULL,
  byte_size INT NULL,
  original_name VARCHAR(255) NULL,
  title VARCHAR(255) NULL,
  alt_text VARCHAR(500) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ready',
  poster_media_file_id INT NULL,
  confirmed_at TIMESTAMP(3) NULL,
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);
CREATE INDEX IF NOT EXISTS media_files_idx_deleted ON media_files(deleted_at);
CREATE INDEX IF NOT EXISTS media_files_idx_status ON media_files(status);
CREATE INDEX IF NOT EXISTS media_files_idx_poster ON media_files(poster_media_file_id);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  thumbnail_type VARCHAR(32) NULL,
  thumbnail_value VARCHAR(500) NULL,
  description TEXT NULL,
  sort_order INT DEFAULT 0,
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL,
  category_scope VARCHAR(32) NOT NULL DEFAULT 'portfolio',
  platform_source_id INT NULL,
  platform_original_slug VARCHAR(191) NULL,
  platform_created_at TIMESTAMP(3) NULL,
  platform_updated_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT uniq_categories_platform_source UNIQUE (category_scope, platform_source_id)
);
CREATE INDEX IF NOT EXISTS idx_categories_scope ON categories(category_scope);

CREATE TABLE IF NOT EXISTS exhibits (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  artist_name VARCHAR(255) NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  year VARCHAR(10) NULL,
  medium VARCHAR(255) NULL,
  dimensions VARCHAR(255) NULL,
  description TEXT NULL,
  placard_notes TEXT NULL,
  thumbnail_type VARCHAR(32) NULL DEFAULT NULL,
  thumbnail_value VARCHAR(500) NULL DEFAULT NULL,
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS exhibit_media_items (
  id SERIAL PRIMARY KEY,
  exhibit_id INT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  media_kind VARCHAR(32) NOT NULL,
  media_file_id INT NULL REFERENCES media_files(id) ON DELETE SET NULL,
  iframe_html TEXT NULL,
  poster_media_file_id INT NULL REFERENCES media_files(id) ON DELETE SET NULL,
  alt_text VARCHAR(250) NULL,
  title VARCHAR(255) NULL,
  caption VARCHAR(250) NULL,
  content_html TEXT NULL DEFAULT NULL,
  content_wrapper_class VARCHAR(100) NULL DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS collections (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  thumbnail_type VARCHAR(32) NULL,
  thumbnail_value VARCHAR(500) NULL,
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS collection_exhibits (
  collection_id INT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  exhibit_id INT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  sort_order INT DEFAULT 0,
  PRIMARY KEY (collection_id, exhibit_id)
);

CREATE TABLE IF NOT EXISTS exhibit_categories (
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  exhibit_id INT NOT NULL REFERENCES exhibits(id) ON DELETE CASCADE,
  PRIMARY KEY (category_id, exhibit_id)
);

CREATE TABLE IF NOT EXISTS site_settings (
  id SERIAL PRIMARY KEY,
  site_title VARCHAR(255) NOT NULL DEFAULT 'Augment Humankind',
  hero_heading VARCHAR(255) NULL,
  hero_subheading TEXT NULL,
  canonical_public_url VARCHAR(2048) NULL,
  cta_label VARCHAR(100) NULL,
  cta_href VARCHAR(255) NULL,
  about_heading VARCHAR(255) NULL,
  about_body TEXT NULL,
  logo_url VARCHAR(500) NULL,
  logo_dark_url VARCHAR(500) NULL,
  logo_layout VARCHAR(32) NOT NULL DEFAULT 'text_only',
  theme VARCHAR(32) NOT NULL DEFAULT 'classic',
  palette VARCHAR(32) NOT NULL DEFAULT 'stone',
  default_theme_mode VARCHAR(16) NOT NULL DEFAULT 'system',
  color_background VARCHAR(64) NULL,
  color_foreground VARCHAR(64) NULL,
  color_background_dark VARCHAR(64) NULL,
  color_foreground_dark VARCHAR(64) NULL,
  color_primary VARCHAR(64) NULL,
  color_primary_foreground VARCHAR(64) NULL,
  color_primary_dark VARCHAR(64) NULL,
  color_primary_foreground_dark VARCHAR(64) NULL,
  color_secondary VARCHAR(64) NULL,
  color_secondary_foreground VARCHAR(64) NULL,
  color_secondary_dark VARCHAR(64) NULL,
  color_secondary_foreground_dark VARCHAR(64) NULL,
  color_accent VARCHAR(64) NULL,
  color_accent_foreground VARCHAR(64) NULL,
  color_accent_dark VARCHAR(64) NULL,
  color_accent_foreground_dark VARCHAR(64) NULL,
  color_muted VARCHAR(64) NULL,
  color_muted_foreground VARCHAR(64) NULL,
  color_muted_dark VARCHAR(64) NULL,
  color_muted_foreground_dark VARCHAR(64) NULL,
  color_destructive VARCHAR(64) NULL,
  color_destructive_foreground VARCHAR(64) NULL,
  color_destructive_dark VARCHAR(64) NULL,
  color_destructive_foreground_dark VARCHAR(64) NULL,
  custom_css TEXT NULL,
  custom_js TEXT NULL,
  custom_html_body TEXT NULL,
  copyright_line TEXT NULL,
  footer_credit TEXT NULL,
  settings_json JSONB NULL,
  admin_nav_order_json JSONB NULL,
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS site_assets (
  id SERIAL PRIMARY KEY,
  asset_key VARCHAR(100) NOT NULL UNIQUE,
  filename VARCHAR(255) NULL,
  mime_type VARCHAR(100) NULL,
  byte_size INT NULL,
  data BYTEA NULL,
  file_data BYTEA NULL,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS pages (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(255) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'published',
  template VARCHAR(50) NOT NULL DEFAULT 'standard',
  nav_label VARCHAR(100) NULL,
  show_in_nav SMALLINT NOT NULL DEFAULT 0,
  sort_order INT DEFAULT 0,
  meta_title VARCHAR(255) NULL,
  meta_description TEXT NULL,
  og_title VARCHAR(255) NULL,
  og_description TEXT NULL,
  og_image VARCHAR(500) NULL,
  system_key VARCHAR(64) NULL UNIQUE,
  show_description_section SMALLINT NOT NULL DEFAULT 1,
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  author_user_id VARCHAR(191) NULL REFERENCES users(id) ON DELETE SET NULL,
  platform_source_id INT NULL UNIQUE,
  platform_original_slug VARCHAR(96) NULL,
  content_format VARCHAR(16) NOT NULL DEFAULT 'html',
  content_text TEXT NULL,
  platform_created_at TIMESTAMP(3) NULL,
  platform_updated_at TIMESTAMP(3) NULL,
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS page_sections (
  id SERIAL PRIMARY KEY,
  page_id INT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  heading VARCHAR(255) NULL,
  content TEXT,
  wrapper_class VARCHAR(100) NULL DEFAULT NULL,
  section_kind VARCHAR(32) NOT NULL DEFAULT 'content',
  form_id INT NULL,
  is_required SMALLINT NOT NULL DEFAULT 0,
  config_json JSONB NULL,
  sort_order INT NULL DEFAULT 0,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS page_slug_redirects (
  id SERIAL PRIMARY KEY,
  page_id INT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  old_slug VARCHAR(255) NOT NULL UNIQUE,
  system_key VARCHAR(64) NULL,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS navigation_items (
  id SERIAL PRIMARY KEY,
  label VARCHAR(255) NULL,
  url VARCHAR(500) NULL,
  target VARCHAR(20) DEFAULT '_self',
  sort_order INT DEFAULT 0,
  is_visible SMALLINT DEFAULT 1,
  page_id INT NULL REFERENCES pages(id) ON DELETE SET NULL,
  source_type VARCHAR(20) DEFAULT 'custom',
  system_key VARCHAR(50) NULL,
  platform_source_id INT NULL UNIQUE,
  platform_original_url VARCHAR(2048) NULL,
  platform_kind VARCHAR(32) NULL,
  open_in_new_tab SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  author_id VARCHAR(191) NULL,
  author_user_id VARCHAR(191) NULL REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(255) NULL,
  author_image_url VARCHAR(2048) NULL,
  title VARCHAR(500) NULL,
  content TEXT NULL,
  content_format VARCHAR(16) NOT NULL DEFAULT 'plain',
  content_text TEXT NULL,
  featured_image_url VARCHAR(2048) NULL,
  source_feed_id INT NULL,
  source_url VARCHAR(2048) NULL,
  source_canonical_url VARCHAR(2048) NULL,
  source_guid VARCHAR(255) NULL,
  platform_source_id INT NULL UNIQUE,
  scheduled_at TIMESTAMP(3) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'published',
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  pending_platform_ids JSONB NULL,
  social_post_drafts JSONB NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS post_sections (
  id SERIAL PRIMARY KEY,
  post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  heading VARCHAR(255) NULL,
  content TEXT NOT NULL,
  wrapper_class VARCHAR(100) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS post_categories (
  post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (post_id, category_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  post_id INT NULL REFERENCES posts(id) ON DELETE CASCADE,
  item_type VARCHAR(32) NULL DEFAULT 'post',
  item_id INT NULL,
  author_id VARCHAR(191) NULL,
  author_user_id VARCHAR(191) NULL REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(255) NOT NULL,
  author_image_url VARCHAR(2048) NULL,
  content TEXT NOT NULL,
  platform_source_id INT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS reactions (
  id SERIAL PRIMARY KEY,
  post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(32) NOT NULL DEFAULT 'like',
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT reactions_post_user_type_unique UNIQUE (post_id, user_id, type)
);

CREATE TABLE IF NOT EXISTS art_pieces (
  id SERIAL PRIMARY KEY,
  owner_user_id VARCHAR(191) NULL REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  prompt TEXT NULL,
  engine VARCHAR(64) NOT NULL DEFAULT 'p5',
  current_version_id INT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  thumbnail_url VARCHAR(2048) NULL,
  thumbnail_alt_text VARCHAR(500) NULL,
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  platform_source_id INT NULL UNIQUE,
  platform_current_version_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS art_piece_versions (
  id SERIAL PRIMARY KEY,
  art_piece_id INT NOT NULL REFERENCES art_pieces(id) ON DELETE CASCADE,
  -- Retained history can contain duplicate version numbers for one piece;
  -- version_number is historical metadata, not a uniqueness key.
  version_number INT NOT NULL DEFAULT 1,
  engine VARCHAR(64) NOT NULL DEFAULT 'p5',
  prompt TEXT NULL,
  html_code TEXT NULL,
  css_code TEXT NULL,
  generated_code TEXT NULL,
  notes TEXT NULL,
  ai_profile_id INT NULL,
  ai_persona_id INT NULL,
  generation_vendor VARCHAR(64) NULL,
  generation_model VARCHAR(128) NULL,
  generation_mode VARCHAR(64) NULL,
  generation_attempt_count INT NOT NULL DEFAULT 1,
  validation_status VARCHAR(32) NOT NULL DEFAULT 'valid',
  is_draft_attempt SMALLINT NOT NULL DEFAULT 0,
  attempt_sequence_token VARCHAR(128) NULL,
  regular_hand_motion SMALLINT NULL,
  sonic_params JSONB NULL,
  structured_spec JSONB NULL,
  camera_overlay VARCHAR(32) NULL,
  camera_placement VARCHAR(32) NULL,
  immersive_camera_overlay VARCHAR(32) NULL,
  immersive_camera_placement VARCHAR(32) NULL,
  platform_source_id INT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS art_piece_categories (
  art_piece_id INT NOT NULL REFERENCES art_pieces(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (art_piece_id, category_id)
);

CREATE TABLE IF NOT EXISTS art_piece_starter_templates (
  id SERIAL PRIMARY KEY,
  template_key VARCHAR(64) NOT NULL UNIQUE,
  label VARCHAR(128) NOT NULL,
  engine VARCHAR(64) NOT NULL,
  generation_mode VARCHAR(64) NOT NULL DEFAULT 'code',
  description TEXT NULL,
  html_code TEXT NULL,
  css_code TEXT NULL,
  js_code TEXT NULL,
  is_active SMALLINT NOT NULL DEFAULT 1,
  is_default SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS art_piece_version_media_refs (
  id SERIAL PRIMARY KEY,
  art_piece_version_id INT NOT NULL REFERENCES art_piece_versions(id) ON DELETE CASCADE,
  media_file_id INT NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
  intent_text VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS platform_collections (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  artist_statement TEXT NULL,
  biography TEXT NULL,
  rows INT NULL,
  cols INT NULL,
  iframe_code TEXT NULL,
  thumbnail_url VARCHAR(2048) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  comments_enabled SMALLINT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  platform_source_id INT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS platform_collection_items (
  collection_id INT NOT NULL REFERENCES platform_collections(id) ON DELETE CASCADE,
  item_type VARCHAR(32) NOT NULL,
  item_id INT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  source_id INT NULL,
  PRIMARY KEY (collection_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  url VARCHAR(2048) NULL,
  filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  byte_size INT NULL,
  alt_text VARCHAR(500) NULL,
  title VARCHAR(255) NULL,
  file_data BYTEA NULL,
  platform_source_id INT NULL UNIQUE,
  uploaded_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at TIMESTAMP(3) NULL DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS forms (
  id SERIAL PRIMARY KEY,
  form_key VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(500) NULL,
  description TEXT NULL,
  form_type VARCHAR(32) NOT NULL DEFAULT 'email',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  submit_label VARCHAR(64) NOT NULL DEFAULT 'Submit',
  success_message TEXT NULL,
  recipient_email VARCHAR(255) NULL,
  recaptcha_site_key VARCHAR(255) NULL,
  encrypted_recaptcha_secret TEXT NULL,
  recaptcha_minimum_score NUMERIC(3, 2) NOT NULL DEFAULT 0.50,
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS form_fields (
  id SERIAL PRIMARY KEY,
  form_id INT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  field_key VARCHAR(64) NOT NULL,
  label VARCHAR(255) NOT NULL,
  field_type VARCHAR(32) NOT NULL DEFAULT 'text',
  help_text VARCHAR(255) NULL,
  placeholder VARCHAR(255) NULL,
  options_json JSONB NULL,
  is_required SMALLINT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT form_fields_unique UNIQUE (form_id, field_key)
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id SERIAL PRIMARY KEY,
  form_id INT NULL REFERENCES forms(id) ON DELETE SET NULL,
  page_id INT NULL REFERENCES pages(id) ON DELETE SET NULL,
  email VARCHAR(255) NOT NULL,
  source_path VARCHAR(255) NULL,
  consent SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS site_theme_code (
  theme_name VARCHAR(64) NOT NULL PRIMARY KEY,
  label VARCHAR(191) NOT NULL DEFAULT '',
  custom_css TEXT NULL,
  custom_js TEXT NULL,
  custom_html_body TEXT NULL,
  default_css TEXT NULL,
  default_js TEXT NULL,
  default_html_body TEXT NULL,
  is_builtin SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS site_theme_snapshots (
  id SERIAL PRIMARY KEY,
  snapshot_number INT NOT NULL DEFAULT 1,
  label VARCHAR(128) NULL,
  notes TEXT NULL,
  custom_css TEXT NULL,
  custom_js TEXT NULL,
  custom_html_body TEXT NULL,
  ai_profile_id INT NULL,
  ai_persona_id INT NULL,
  generation_vendor VARCHAR(64) NULL,
  generation_model VARCHAR(128) NULL,
  generation_prompt TEXT NULL,
  is_draft_attempt SMALLINT NOT NULL DEFAULT 0,
  attempt_sequence_token VARCHAR(128) NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS feed_sources (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  author_name VARCHAR(255) NULL,
  username VARCHAR(255) NULL,
  bio TEXT NULL,
  image_url VARCHAR(2048) NULL,
  site_url VARCHAR(2048) NULL,
  feed_url VARCHAR(2048) NOT NULL,
  cadence VARCHAR(32) NOT NULL DEFAULT 'daily',
  enabled SMALLINT NOT NULL DEFAULT 1,
  profile_photo_url VARCHAR(2048) NULL,
  last_fetched_at TIMESTAMP(3) NULL,
  next_fetch_at TIMESTAMP(3) NULL,
  last_status VARCHAR(64) NULL,
  last_error TEXT NULL,
  items_imported INT NOT NULL DEFAULT 0,
  platform_source_id INT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS feed_import_items (
  id SERIAL PRIMARY KEY,
  source_id INT NOT NULL REFERENCES feed_sources(id) ON DELETE CASCADE,
  seen_id INT NULL,
  post_id INT NULL REFERENCES posts(id) ON DELETE SET NULL,
  title VARCHAR(255) NULL,
  content TEXT NULL,
  content_text TEXT NULL,
  guid VARCHAR(255) NOT NULL,
  guid_hash VARCHAR(64) NOT NULL,
  source_url VARCHAR(2048) NULL,
  author_name VARCHAR(255) NULL,
  published_at TIMESTAMP(3) NULL,
  raw_item_json JSONB NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS feed_items_seen (
  id SERIAL PRIMARY KEY,
  source_id INT NOT NULL REFERENCES feed_sources(id) ON DELETE CASCADE,
  post_id INT NULL REFERENCES posts(id) ON DELETE SET NULL,
  guid_hash VARCHAR(64) NOT NULL,
  seen_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  platform_source_id INT NULL,
  CONSTRAINT feed_items_seen_unique UNIQUE (source_id, guid_hash)
);

CREATE TABLE IF NOT EXISTS user_ai_vendor_settings (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_name VARCHAR(128) NOT NULL DEFAULT 'default',
  vendor VARCHAR(64) NOT NULL,
  model VARCHAR(128) NOT NULL,
  endpoint_kind VARCHAR(64) NOT NULL DEFAULT 'chat',
  enabled SMALLINT NOT NULL DEFAULT 1,
  capabilities JSONB NULL,
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT user_ai_vendor_settings_unique UNIQUE (user_id, profile_name, vendor, endpoint_kind)
);

CREATE TABLE IF NOT EXISTS user_ai_vendor_keys (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vendor VARCHAR(64) NOT NULL,
  encrypted_api_key TEXT NOT NULL,
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT user_ai_vendor_keys_unique UNIQUE (user_id, vendor)
);

CREATE TABLE IF NOT EXISTS ai_personas (
  id SERIAL PRIMARY KEY,
  -- Legacy source stores a numeric owner identifier without a source FK;
  -- preserve it as text rather than inventing a UUID mapping.
  user_id VARCHAR(191) NOT NULL,
  name VARCHAR(128) NOT NULL,
  system_prompt TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS audit_log_events (
  id SERIAL PRIMARY KEY,
  actor_admin_identity_id INT NULL,
  scope VARCHAR(64) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  target_type VARCHAR(64) NULL,
  target_id VARCHAR(64) NULL,
  outcome VARCHAR(32) NOT NULL,
  http_status INT NULL,
  subject_hash VARCHAR(64) NULL,
  metadata_json JSONB NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS platform_connections (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform VARCHAR(64) NOT NULL,
  enabled SMALLINT NOT NULL DEFAULT 1,
  encrypted_access_token TEXT NULL,
  encrypted_refresh_token TEXT NULL,
  access_token_format VARCHAR(32) NULL,
  refresh_token_format VARCHAR(32) NULL,
  expires_at TIMESTAMP(3) NULL,
  metadata JSONB NULL,
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT platform_connections_user_platform_unique UNIQUE (user_id, platform)
);

CREATE TABLE IF NOT EXISTS platform_oauth_apps (
  id SERIAL PRIMARY KEY,
  platform VARCHAR(64) NOT NULL UNIQUE,
  encrypted_client_id TEXT NOT NULL,
  encrypted_client_secret TEXT NOT NULL,
  blog_url VARCHAR(2048) NULL,
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS platform_migration_map (
  id SERIAL PRIMARY KEY,
  entity_type VARCHAR(64) NOT NULL,
  source_id VARCHAR(191) NOT NULL,
  target_id VARCHAR(191) NOT NULL,
  target_table VARCHAR(64) NOT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT platform_migration_map_unique UNIQUE (entity_type, source_id)
);

CREATE TABLE IF NOT EXISTS profile_photo_assets (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(191) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url VARCHAR(2048) NULL,
  filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  file_data BYTEA NULL,
  platform_source_id INT NULL,
  uploaded_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS post_syndications (
  id SERIAL PRIMARY KEY,
  post_id INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  platform_connection_id INT NULL REFERENCES platform_connections(id) ON DELETE SET NULL,
  external_id VARCHAR(255) NULL,
  external_url VARCHAR(2048) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  error_message TEXT NULL,
  synced_at TIMESTAMP(3) NULL,
  platform_source_id INT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS request_rate_limits (
  id SERIAL PRIMARY KEY,
  scope VARCHAR(64) NOT NULL,
  subject_hash VARCHAR(64) NOT NULL,
  request_count INT NOT NULL DEFAULT 1,
  window_start TIMESTAMP(3) NOT NULL,
  first_request_at TIMESTAMP(3) NOT NULL,
  last_request_at TIMESTAMP(3) NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT request_rate_limits_unique UNIQUE (scope, subject_hash)
);
