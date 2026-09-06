-- Legacy ai_personas.user_id is an unmapped source identifier, not a
-- relationship to the rewrite's UUID-backed users table. Replit's schema
-- gate must not reintroduce this target-only foreign key.
ALTER TABLE ai_personas
  DROP CONSTRAINT IF EXISTS ai_personas_user_id_fkey;
