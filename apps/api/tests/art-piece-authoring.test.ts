import { describe, expect, it } from 'vitest';
import {
  applyRefinePatches,
  extractRefinePatches,
  extractRefinePlan,
  extractSonicParams,
  findPatchMatch,
} from '../src/ai-provider.js';

describe('Art piece authoring and refinement', () => {
  describe('Patch parsing and extraction', () => {
    it('extracts stated plan from AI output', () => {
      const output = `PLAN: Add rotating particles and adjust ambient lighting.\n\nPATCH js:\n<<<<<<< SEARCH\nconst count = 10;\n=======\nconst count = 50;\n>>>>>>> REPLACE`;
      expect(extractRefinePlan(output)).toBe('Add rotating particles and adjust ambient lighting.');
    });

    it('falls back to default plan when no PLAN header is present', () => {
      const output = `PATCH js:\n<<<<<<< SEARCH\noldCode();\n=======\nnewCode();\n>>>>>>> REPLACE`;
      expect(extractRefinePlan(output)).toBe('Refinement proposal generated.');
    });

    it('extracts scoped patches for html, css, and js', () => {
      const output = `
PLAN: Full overhaul.

PATCH html:
${'<<<<<<< SEARCH'}
<main></main>
${'======='}
<main class="active"></main>
${'>>>>>>> REPLACE'}

PATCH css:
${'<<<<<<< SEARCH'}
body { background: white; }
${'======='}
body { background: black; }
${'>>>>>>> REPLACE'}

PATCH js:
${'<<<<<<< SEARCH'}
function draw() {}
${'======='}
function draw() { circle(10, 10, 10); }
${'>>>>>>> REPLACE'}
`;
      const patches = extractRefinePatches(output);
      expect(patches.html.length).toBe(1);
      expect(patches.html[0].search).toBe('<main></main>');
      expect(patches.html[0].replace).toBe('<main class="active"></main>');

      expect(patches.css.length).toBe(1);
      expect(patches.css[0].search).toBe('body { background: white; }');
      expect(patches.css[0].replace).toBe('body { background: black; }');

      expect(patches.js.length).toBe(1);
      expect(patches.js[0].search).toBe('function draw() {}');
      expect(patches.js[0].replace).toBe('function draw() { circle(10, 10, 10); }');
    });

    it('extracts sonic parameters from code block', () => {
      const output = `
PLAN: Set up generative soundscape.

\`\`\`sonic
{
  "feel": "hypnotic ambient",
  "tempo": 72,
  "reverb": 0.8
}
\`\`\`
`;
      const params = extractSonicParams(output);
      expect(params).toEqual({
        feel: 'hypnotic ambient',
        tempo: 72,
        reverb: 0.8,
      });
    });

    it('returns null when sonic block is invalid or absent', () => {
      expect(extractSonicParams('PLAN: No audio here')).toBeNull();
      expect(extractSonicParams('```sonic\nnot valid json\n```')).toBeNull();
      expect(extractSonicParams('```sonic\n"just a string"\n```')).toBeNull();
    });
  });

  describe('Patch matching and application', () => {
    it('applies exact match patches cleanly', () => {
      const source = 'const x = 1;\nconst y = 2;\nconst z = 3;';
      const patches = [{ search: 'const y = 2;', replace: 'const y = 20;' }];
      const result = applyRefinePatches(source, patches);
      expect(result).toBe('const x = 1;\nconst y = 20;\nconst z = 3;');
    });

    it('matches with whitespace and indentation tolerance', () => {
      const source = 'function setup() {\n    createCanvas(800, 600);\n}';
      // Search has different indentation:
      const patches = [{ search: 'function setup() {\n  createCanvas(800, 600);\n}', replace: 'function setup() {\n  createCanvas(1024, 768);\n}' }];
      const result = applyRefinePatches(source, patches);
      expect(result).toBe('function setup() {\n  createCanvas(1024, 768);\n}');
    });

    it('rejects ambiguous matches where search target occurs multiple times', () => {
      const source = 'let a = 1;\nlet a = 1;';
      const patch = { search: 'let a = 1;', replace: 'let a = 2;' };
      expect(findPatchMatch(source, patch.search)).toBe('ambiguous');
      expect(() => applyRefinePatches(source, [patch])).toThrow('ambiguous_patch_match');
    });

    it('rejects patch when search target is not found in source', () => {
      const source = 'const width = 400;';
      const patch = { search: 'const height = 400;', replace: 'const height = 600;' };
      expect(findPatchMatch(source, patch.search)).toBeNull();
      expect(() => applyRefinePatches(source, [patch])).toThrow('patch_target_not_found');
    });

    it('applies multiple sequential patches in order', () => {
      const source = 'let r = 0;\nlet g = 0;\nlet b = 0;';
      const patches = [
        { search: 'let r = 0;', replace: 'let r = 255;' },
        { search: 'let b = 0;', replace: 'let b = 128;' },
      ];
      const result = applyRefinePatches(source, patches);
      expect(result).toBe('let r = 255;\nlet g = 0;\nlet b = 128;');
    });
  });

  describe('Database draft persistence and atomic promotion', () => {
    it('persists draft attempt with is_draft_attempt = 1 without modifying current_version_id', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('FROM art_pieces')) return [[{ id: 10, engine: 'p5' }], []];
          if (sql.includes('MAX(version_number)')) return [[{ max_version: 2 }], []];
          if (sql.startsWith('INSERT INTO art_piece_versions')) return [{ insertId: 42, affectedRows: 1 }, []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const draftId = await repo.persistDraftAttempt({
        pieceId: 10,
        engine: 'p5',
        generationMode: 'p5',
        prompt: 'test prompt',
        code: { htmlCode: '', cssCode: '', generatedCode: 'setup();' },
        sequenceToken: 'seq-123',
        attemptNumber: 1,
      });

      expect(draftId).toBe(42);
      const insertCall = queries.find((q) => q.sql.startsWith('INSERT INTO art_piece_versions'));
      expect(insertCall).toBeDefined();
      expect(insertCall?.sql).toContain('is_draft_attempt');
      expect(insertCall?.params).toContain(1);
      expect(queries.some((q) => q.sql.startsWith('UPDATE art_pieces'))).toBe(false);
    });

    it('rejects promotion when expectedVersionNumber does not match current version', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('SELECT id, current_version_id FROM art_pieces')) {
            return [[{ id: 10, current_version_id: 20 }], []];
          }
          if (sql.includes('WHERE id = ? AND art_piece_id = ?')) {
            return [[{ id: 42, version_number: 3, is_draft_attempt: 1, attempt_sequence_token: 'tok-1' }], []];
          }
          if (sql.includes('SELECT version_number FROM art_piece_versions WHERE id = ?')) {
            return [[{ version_number: 2 }], []];
          }
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const result = await repo.promoteDraftToCurrent(10, 42, {
        prompt: 'test prompt',
        expectedVersionNumber: 1,
        code: { htmlCode: '', cssCode: '', generatedCode: 'updated();' },
      });

      expect(result).toBe('stale_base_version');
      expect(queries.some((q) => q.sql.startsWith('UPDATE art_piece_versions'))).toBe(false);
      expect(queries.some((q) => q.sql.startsWith('UPDATE art_pieces'))).toBe(false);
    });

    it('promotes draft to current version, updates piece pointer, and cleans up sibling attempts', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('SELECT id, current_version_id FROM art_pieces')) {
            return [[{ id: 10, current_version_id: 20 }], []];
          }
          if (sql.includes('WHERE id = ? AND art_piece_id = ?')) {
            return [[{ id: 42, version_number: 3, is_draft_attempt: 1, attempt_sequence_token: 'seq-tok' }], []];
          }
          if (sql.includes('SELECT version_number FROM art_piece_versions WHERE id = ?')) {
            return [[{ version_number: 2 }], []];
          }
          if (sql.includes('MAX(version_number)')) {
            return [[{ max_ver: 2 }], []];
          }
          if (sql.startsWith('UPDATE art_piece_versions')) return [{ affectedRows: 1 }, []];
          if (sql.startsWith('UPDATE art_pieces')) return [{ affectedRows: 1 }, []];
          if (sql.startsWith('DELETE FROM art_piece_versions')) return [{ affectedRows: 2 }, []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const result = await repo.promoteDraftToCurrent(10, 42, {
        expectedVersionNumber: 2,
        prompt: 'refined piece',
        code: { htmlCode: '', cssCode: '', generatedCode: 'draw();' },
      });

      expect(result).toEqual({ versionId: 42, versionNumber: 3 });

      const updateVer = queries.find((q) => q.sql.startsWith('UPDATE art_piece_versions'));
      expect(updateVer).toBeDefined();
      expect(updateVer?.sql).toContain('is_draft_attempt = 0');

      const updatePiece = queries.find((q) => q.sql.startsWith('UPDATE art_pieces'));
      expect(updatePiece).toBeDefined();
      expect(updatePiece?.sql).toContain('current_version_id = ?');
      expect(updatePiece?.params).toEqual([42, 10]);

      const deleteSiblings = queries.find((q) => q.sql.startsWith('DELETE FROM art_piece_versions'));
      expect(deleteSiblings).toBeDefined();
      expect(deleteSiblings?.sql).toContain('attempt_sequence_token = ?');
      expect(deleteSiblings?.sql).toContain('id != ?');
      expect(deleteSiblings?.sql).toContain('is_draft_attempt = 1');
    });

    it('adminStarterTemplate retrieves template by templateKey or id', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          return [[{
            id: 1,
            template_key: 'p5-blank',
            engine: 'p5',
            generation_mode: 'p5',
            label: 'P5.js Blank',
            description: 'Starter canvas',
            html_code: '',
            css_code: '',
            js_code: 'function setup() {}',
            is_default: 1,
            is_active: 1,
          }], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const template = await repo.adminStarterTemplate('p5-blank');
      expect(template).toBeDefined();
      expect(template?.templateKey).toBe('p5-blank');
      expect(template?.engine).toBe('p5');
      expect(template?.jsCode).toBe('function setup() {}');
    });
  });
});

