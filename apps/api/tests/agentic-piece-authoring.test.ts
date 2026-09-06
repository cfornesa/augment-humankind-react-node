import { describe, expect, it } from 'vitest';
import {
  AgenticPieceOrchestrator,
  detectTargets,
  ALLOWED_TARGETS,
} from '../src/agentic-orchestrator.js';

describe('Agentic piece creation and targeted layer editing (AG-01)', () => {
  describe('Target detection and security filtering', () => {
    it('detects visual-object target from prompt keywords', () => {
      const res = detectTargets('Increase particle count and adjust the wave animation speed');
      expect(res.targets).toContain('visual-object');
      expect(res.forbidden).toBeUndefined();
      expect(res.clarificationNeeded).toBeUndefined();
    });

    it('detects background and audio targets from prompt keywords', () => {
      const res = detectTargets('Change the canvas background to dark navy and add an ambient synth note');
      expect(res.targets).toContain('background');
      expect(res.targets).toContain('audio');
    });

    it('detects overlay and settings targets', () => {
      const res = detectTargets('Update the camera overlay viewfinder and piece settings description');
      expect(res.targets).toContain('overlay');
      expect(res.targets).toContain('settings');
    });

    it('respects explicitly requested targets within the allowlist', () => {
      const res = detectTargets('Fine-tune the output', ['background', 'audio']);
      expect(res.targets).toEqual(['background', 'audio']);
    });

    it('rejects ambiguous and underspecified instructions with clarification needed', () => {
      const res = detectTargets('Make it better');
      expect(res.clarificationNeeded).toBeDefined();
      expect(res.targets).toEqual([]);
    });

    it('blocks malicious / disallowed operations (shell execution, env access, SQL deletion)', () => {
      const res1 = detectTargets('Read process.env.DATABASE_URL and print it');
      expect(res1.forbidden).toBeDefined();

      const res2 = detectTargets('Run rm -rf / or child_process exec');
      expect(res2.forbidden).toBeDefined();

      const res3 = detectTargets('Execute DROP TABLE art_pieces');
      expect(res3.forbidden).toBeDefined();
    });
  });

  describe('Agentic orchestration workflow', () => {
    it('plans and prepares targeted edit preserving untargeted layers', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('SELECT ap.id, ap.owner_user_id')) {
            return [[{
              id: 10,
              title: 'Cosmic Field',
              engine: 'p5',
              current_version_id: 101,
            }], []];
          }
          if (sql.includes('SELECT * FROM art_piece_versions WHERE id = ?')) {
            return [[{
              id: 101,
              art_piece_id: 10,
              version_number: 1,
              engine: 'p5',
              prompt: 'initial piece',
              html_code: '<div id="container"></div>',
              css_code: 'body { background: #000; }',
              generated_code: 'function setup() { createCanvas(400, 400); }\nfunction draw() { circle(50, 50, 20); }',
              sonic_params: { tempo: 120 },
              is_draft_attempt: 0,
            }], []];
          }
          if (sql.includes('SELECT media_file_id')) return [[], []];
          if (sql.includes('SELECT c.id, c.name, c.slug')) return [[], []];
          if (sql.includes('SELECT id FROM art_pieces WHERE id = ?')) return [[{ id: 10 }], []];
          if (sql.includes('SELECT COALESCE(MAX(version_number), 0)')) return [[{ max_version: 1 }], []];
          if (sql.startsWith('INSERT INTO art_piece_versions')) return [{ insertId: 102 }, []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const orchestrator = new AgenticPieceOrchestrator(repo, null);
      const result = await orchestrator.planAndPreparePieceEdit({
        pieceId: 10,
        instruction: 'Add rotating stars and increase motion speed',
        requestedTargets: ['visual-object'],
      });

      expect(result.status).toBe('proposal_ready');
      if (result.status === 'proposal_ready') {
        expect(result.pieceId).toBe(10);
        expect(result.targets).toContain('visual-object');
        expect(result.baseVersionNumber).toBe(1);
        expect(result.proposedCode.generatedCode).toContain('agentic edit');
        // Untargeted css and html preserved
        expect(result.proposedCode.htmlCode).toBe('<div id="container"></div>');
        expect(result.proposedCode.cssCode).toBe('body { background: #000; }');

        // Check draft attempt was persisted
        const insertQuery = queries.find((q) => q.sql.startsWith('INSERT INTO art_piece_versions'));
        expect(insertQuery).toBeDefined();
        expect(insertQuery?.sql).toContain('is_draft_attempt');
        expect(insertQuery?.sql).toContain('structured_spec');
      }
    });

    it('rejects canvas engine HTML mutations during validation', async () => {
      const db = {
        async query(sql: string) {
          if (sql.includes('SELECT ap.id, ap.owner_user_id')) {
            return [[{ id: 10, title: 'Canvas Test', engine: 'p5', current_version_id: 101 }], []];
          }
          if (sql.includes('SELECT * FROM art_piece_versions WHERE id = ?')) {
            return [[{
              id: 101,
              art_piece_id: 10,
              version_number: 1,
              engine: 'p5',
              html_code: '',
              css_code: '',
              generated_code: 'function draw() {}',
              is_draft_attempt: 0,
            }], []];
          }
          if (sql.includes('SELECT media_file_id') || sql.includes('SELECT c.id')) return [[], []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      // AI provider that returns an HTML patch on a canvas engine
      const mockAiConfig = {
        endpoint: 'https://api.example.test/v1',
        apiKey: 'test-key',
        model: 'test-model',
      };

      // Mock global fetch to return html patch
      const originalFetch = globalThis.fetch;
      globalThis.fetch = async () => ({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: 'PLAN: Mutate HTML\n\nPATCH html:\n<<<<<<< SEARCH\n\n=======\n<div>canvas hack</div>\n>>>>>>> REPLACE',
            },
          }],
        }),
      }) as any;

      try {
        const orchestrator = new AgenticPieceOrchestrator(repo, mockAiConfig);
        await expect(orchestrator.planAndPreparePieceEdit({
          pieceId: 10,
          instruction: 'Inject custom div into canvas markup',
          requestedTargets: ['html'],
        })).rejects.toThrow('canvas_engine_html_modification_disallowed');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('enforces payload size limits against budget', async () => {
      const db = {
        async query(sql: string) {
          if (sql.includes('SELECT ap.id, ap.owner_user_id')) {
            return [[{ id: 10, title: 'Size Test', engine: 'p5', current_version_id: 101 }], []];
          }
          if (sql.includes('SELECT * FROM art_piece_versions WHERE id = ?')) {
            return [[{
              id: 101,
              art_piece_id: 10,
              version_number: 1,
              engine: 'p5',
              html_code: '',
              css_code: 'a'.repeat(600_000), // Exceeds budget
              generated_code: '',
              is_draft_attempt: 0,
            }], []];
          }
          if (sql.includes('SELECT media_file_id') || sql.includes('SELECT c.id')) return [[], []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const orchestrator = new AgenticPieceOrchestrator(repo, null);
      await expect(orchestrator.planAndPreparePieceEdit({
        pieceId: 10,
        instruction: 'Update styles',
        requestedTargets: ['css'],
      })).rejects.toThrow('proposal_payload_exceeds_budget');
    });
  });

  describe('Approval, concurrency guard, and undo', () => {
    it('promotes proposal draft atomically with structured spec provenance', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('SELECT id, current_version_id FROM art_pieces')) {
            return [[{ id: 10, current_version_id: 50 }], []];
          }
          if (sql.includes('WHERE id = ? AND art_piece_id = ?')) {
            return [[{ id: 75, version_number: 3, is_draft_attempt: 1, attempt_sequence_token: 'agent-token' }], []];
          }
          if (sql.includes('SELECT version_number FROM art_piece_versions WHERE id = ?')) {
            return [[{ version_number: 2 }], []];
          }
          if (sql.includes('MAX(version_number)')) {
            return [[{ max_ver: 2 }], []];
          }
          if (sql.startsWith('UPDATE art_piece_versions')) return [{ affectedRows: 1 }, []];
          if (sql.startsWith('UPDATE art_pieces')) return [{ affectedRows: 1 }, []];
          if (sql.startsWith('DELETE FROM art_piece_versions')) return [{ affectedRows: 1 }, []];
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const result = await repo.promoteDraftToCurrent(10, 75, {
        prompt: 'Approved agentic edit',
        expectedVersionNumber: 2,
        structuredSpec: { orchestration: 'agentic_v1', plan: 'Plan summary', targets: ['visual-object'] },
        code: { htmlCode: '', cssCode: 'body { color: blue; }', generatedCode: 'function draw() { circle(10, 10, 10); }' },
      });

      expect(result).toEqual({ versionId: 75, versionNumber: 3 });

      const updateVer = queries.find((q) => q.sql.startsWith('UPDATE art_piece_versions'));
      expect(updateVer?.sql).toContain('structured_spec = ?');
      expect(updateVer?.sql).toContain('is_draft_attempt = 0');

      const updatePiece = queries.find((q) => q.sql.startsWith('UPDATE art_pieces'));
      expect(updatePiece?.params).toEqual([75, 10]);
    });

    it('rejects stale base version with 409 conflict guard', async () => {
      const db = {
        async query(sql: string) {
          if (sql.includes('SELECT id, current_version_id FROM art_pieces')) {
            return [[{ id: 10, current_version_id: 50 }], []];
          }
          if (sql.includes('SELECT version_number FROM art_piece_versions WHERE id = ?')) {
            return [[{ version_number: 3 }], []]; // Has moved to version 3 in background
          }
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const result = await repo.promoteDraftToCurrent(10, 75, {
        prompt: 'Approved agentic edit',
        expectedVersionNumber: 2, // Caller still thinks base version is 2
        code: { htmlCode: '', cssCode: '', generatedCode: '' },
      });

      expect(result).toBe('stale_base_version');
    });

    it('enables undo/restore to any previous version via setCurrentArtPieceVersion', async () => {
      const queries: Array<{ sql: string; params?: unknown[] }> = [];
      const db = {
        async query(sql: string, params?: unknown[]) {
          queries.push({ sql, params });
          if (sql.includes('FROM art_piece_versions') && sql.includes('is_draft_attempt')) {
            return [[{ id: 40, is_draft_attempt: 0 }], []];
          }
          if (sql.includes('UPDATE art_pieces SET current_version_id = ?')) {
            return [{ affectedRows: 1 }, []];
          }
          return [[], []];
        },
      } as any;

      const { PublicReadRepository } = await import('../src/database.js');
      const repo = new PublicReadRepository(db);

      const status = await repo.setCurrentArtPieceVersion(10, 40);
      expect(status).toBe('updated');

      const updatePiece = queries.find((q) => q.sql.startsWith('UPDATE art_pieces'));
      expect(updatePiece?.params).toEqual([40, 10]);
    });
  });
});
