import crypto from 'node:crypto';
import {
  AiProviderConfig,
  applyRefinePatches,
  extractRefinePatches,
  extractRefinePlan,
  extractSonicParams,
  RefinePatches,
  runAiOperation,
  StructuredAiPieceResult,
} from './ai-provider.js';
import type { PublicReadRepository } from './database.js';
import { requirePieceEngine } from './piece-engine.js';

export const ALLOWED_TARGETS = [
  'background',
  'visual-object',
  'audio',
  'overlay',
  'settings',
  'html',
  'css',
  'js',
] as const;

export type AllowedTarget = typeof ALLOWED_TARGETS[number];

export type AgenticBudget = {
  maxSteps: number;
  timeoutMs: number;
  maxCharsPerField: number;
  maxRetries: number;
};

export const DEFAULT_AGENTIC_BUDGET: AgenticBudget = {
  maxSteps: 3,
  timeoutMs: 30_000,
  maxCharsPerField: 500_000,
  maxRetries: 1,
};

export type TargetDetectionResult = {
  targets: AllowedTarget[];
  clarificationNeeded?: string;
  forbidden?: string;
};

const FORBIDDEN_PATTERNS = [
  /\b(?:process\.env|credentials|private_key|api_key|password|secret_token)\b/i,
  /\b(?:child_process|execSync|spawn|execFile|rm\s+-rf|DROP\s+TABLE|DELETE\s+FROM|ALTER\s+TABLE)\b/i,
  /\b(?:curl|wget|axios|require\(['"]fs['"]\)|import\s+['"]fs['"])\b/i,
];

export function detectTargets(instruction: string, requestedTargets?: string[]): TargetDetectionResult {
  const trimmed = instruction.trim();

  // 1. Check for malicious / disallowed operations
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        targets: [],
        forbidden: 'Disallowed operation: security policy forbids system commands, credential access, external network egress, or arbitrary database manipulation.',
      };
    }
  }

  // 2. Validate explicitly requested targets if provided
  const detected = new Set<AllowedTarget>();
  if (Array.isArray(requestedTargets) && requestedTargets.length > 0) {
    for (const t of requestedTargets) {
      const lower = t.toLowerCase().trim() as AllowedTarget;
      if (ALLOWED_TARGETS.includes(lower)) {
        detected.add(lower);
      }
    }
  }

  // 3. Natural language keyword detection
  const lowerPrompt = trimmed.toLowerCase();
  if (/\b(?:background|bg|backdrop|clear\s*color|gradient|canvas\s*background)\b/i.test(lowerPrompt)) {
    detected.add('background');
  }
  if (/\b(?:particle|object|shape|animation|visual|draw|geometry|mesh|speed|color|star|circle|wave|oscillation|movement|motion)\b/i.test(lowerPrompt)) {
    detected.add('visual-object');
  }
  if (/\b(?:audio|sound|synth|sonic|oscillator|bpm|tempo|frequency|note|pitch|synthline|beat)\b/i.test(lowerPrompt)) {
    detected.add('audio');
  }
  if (/\b(?:overlay|camera|hud|frame|watermark|viewfinder)\b/i.test(lowerPrompt)) {
    detected.add('overlay');
  }
  if (/\b(?:title|description|prompt|setting|settings|metadata)\b/i.test(lowerPrompt)) {
    detected.add('settings');
  }
  if (/\b(?:html|dom|markup)\b/i.test(lowerPrompt)) {
    detected.add('html');
  }
  if (/\b(?:css|styles|stylesheet)\b/i.test(lowerPrompt)) {
    detected.add('css');
  }
  if (/\b(?:javascript|js|script|code|function)\b/i.test(lowerPrompt)) {
    detected.add('js');
  }

  // If prompt is empty or completely vague and no targets detected
  if (detected.size === 0 || trimmed.length < 3 || /^(?:make\s+it\s+better|do\s+something|update|cool|fix)$/i.test(trimmed)) {
    return {
      targets: [],
      clarificationNeeded: 'The instruction is ambiguous or did not specify any recognized target layer. Supported targets include: background, visual-object, audio, overlay, settings, or explicit code (html, css, js).',
    };
  }

  return {
    targets: Array.from(detected),
  };
}

export type AgenticPlan = {
  baseVersionNumber: number | null;
  targets: AllowedTarget[];
  summary: string;
  budget: AgenticBudget;
};

export type AgenticProposal = {
  status: 'proposal_ready';
  proposalId: number;
  pieceId: number;
  plan: string;
  targets: AllowedTarget[];
  baseVersionNumber: number | null;
  proposedCode: {
    htmlCode: string;
    cssCode: string;
    generatedCode: string;
  };
  originalCode: {
    htmlCode: string;
    cssCode: string;
    generatedCode: string;
  };
  proposedSettings: {
    engine: string;
    sonicParams?: unknown | null;
    cameraOverlay?: string | null;
  };
  budget: AgenticBudget;
  sequenceToken: string;
};

export type AgenticClarification = {
  status: 'needs_clarification';
  message: string;
  suggestedTargets: readonly AllowedTarget[];
};

export type AgenticForbidden = {
  status: 'forbidden';
  message: string;
};

export type AgenticResult = AgenticProposal | AgenticClarification | AgenticForbidden;

export class AgenticPieceOrchestrator {
  constructor(
    private readonly repo: PublicReadRepository,
    private readonly aiConfig?: AiProviderConfig | null,
    private readonly budget: AgenticBudget = DEFAULT_AGENTIC_BUDGET,
  ) {}

  async planAndPreparePieceEdit(input: {
    pieceId: number;
    instruction: string;
    requestedTargets?: string[];
    actorId?: string | number;
    timeoutMs?: number;
  }): Promise<AgenticResult> {
    const piece = await this.repo.adminArtPiece(input.pieceId);
    if (!piece) throw new Error('piece_not_found');

    const detection = detectTargets(input.instruction, input.requestedTargets);
    if (detection.forbidden) {
      return { status: 'forbidden', message: detection.forbidden };
    }
    if (detection.clarificationNeeded || detection.targets.length === 0) {
      return {
        status: 'needs_clarification',
        message: detection.clarificationNeeded || 'Please specify which layer or region to modify.',
        suggestedTargets: ALLOWED_TARGETS,
      };
    }

    const currentVersion = piece.currentVersion;
    const baseVersionNumber = currentVersion ? currentVersion.versionNumber : 1;
    const origHtml = currentVersion ? currentVersion.htmlCode : '';
    const origCss = currentVersion ? currentVersion.cssCode : '';
    const origJs = currentVersion ? currentVersion.generatedCode : '';
    const engine = currentVersion ? currentVersion.engine || piece.engine || 'p5' : piece.engine || 'p5';

    // Step 1: Formulate Plan
    const planSummary = `Agentic plan for targets [${detection.targets.join(', ')}]: Modify ${detection.targets.join(', ')} according to instruction: "${input.instruction}". Non-targeted layers and media references will remain untouched.`;
    const plan: AgenticPlan = {
      baseVersionNumber,
      targets: detection.targets,
      summary: planSummary,
      budget: { ...this.budget, timeoutMs: input.timeoutMs ?? this.budget.timeoutMs },
    };

    // Step 2: Prepare Proposed Changes via AI or deterministic transformation
    const sequenceToken = crypto.randomUUID();
    let proposedHtml = origHtml;
    let proposedCss = origCss;
    let proposedJs = origJs;
    let proposedSonicParams = currentVersion?.sonicParams ?? null;

    if (this.aiConfig) {
      const prompt = `You are an agentic creative coding assistant.
TARGETED LAYERS: ${plan.targets.join(', ')}
ENGINE: ${engine}
BASE VERSION: ${baseVersionNumber}
USER INSTRUCTION: ${input.instruction}

CURRENT HTML:
${origHtml}

CURRENT CSS:
${origCss}

CURRENT JAVASCRIPT:
${origJs}

INSTRUCTIONS:
1. Provide a concise PLAN: stating exactly what will change for each targeted layer.
2. Provide SEARCH/REPLACE patches ONLY for the targeted layers using this format:
PATCH <html|css|js>:
${'<<<<<<< SEARCH'}
[exact current text to replace]
${'======='}
[replacement text]
${'>>>>>>> REPLACE'}
3. Do NOT modify layers not in TARGETED LAYERS.
4. For canvas engines (p5, c2, three), NEVER mutate HTML.
5. If audio is targeted, you may provide updated sonic params in a \`\`\`sonic { ... } \`\`\` block.`;

      const aiResponse = await runAiOperation(this.aiConfig, 'piece', prompt, {
        timeoutMs: plan.budget.timeoutMs,
        maxRetries: plan.budget.maxRetries,
      });

      const extractedPlan = extractRefinePlan(aiResponse.text);
      if (extractedPlan) plan.summary = extractedPlan;

      const patches = extractRefinePatches(aiResponse.text);

      // Step 3: Validate
      if (['p5', 'c2', 'three'].includes(engine.toLowerCase()) && patches.html.length > 0) {
        throw new Error('canvas_engine_html_modification_disallowed: Canvas engines cannot alter HTML structure.');
      }

      if (patches.html.length > 0) proposedHtml = applyRefinePatches(origHtml, patches.html);
      if (patches.css.length > 0) proposedCss = applyRefinePatches(origCss, patches.css);
      if (patches.js.length > 0) proposedJs = applyRefinePatches(origJs, patches.js);

      const sonic = extractSonicParams(aiResponse.text);
      if (sonic && plan.targets.includes('audio')) {
        proposedSonicParams = sonic;
      }
    } else {
      // Deterministic fallback / local mock transform
      if (plan.targets.includes('background') || plan.targets.includes('css')) {
        proposedCss = `${origCss}\n/* agentic edit: ${input.instruction} */`;
      }
      if (plan.targets.includes('visual-object') || plan.targets.includes('js')) {
        proposedJs = `${origJs}\n// agentic edit: ${input.instruction}`;
      }
      if (plan.targets.includes('audio')) {
        proposedSonicParams = { note: 'agentic-audio-updated', instruction: input.instruction };
      }
    }

    // Enforce size limits
    if (
      proposedHtml.length > this.budget.maxCharsPerField ||
      proposedCss.length > this.budget.maxCharsPerField ||
      proposedJs.length > this.budget.maxCharsPerField
    ) {
      throw new Error('proposal_payload_exceeds_budget: Generated code exceeds maximum allowed size.');
    }

    // Step 4: Persist proposal as non-current draft with structured provenance
    const structuredSpec = {
      orchestration: 'agentic_v1',
      plan: plan.summary,
      targets: plan.targets,
      baseVersionNumber,
      sequenceToken,
      timestamp: new Date().toISOString(),
      budget: plan.budget,
    };

    const draftVersionId = await this.repo.persistDraftAttempt({
      pieceId: input.pieceId,
      engine,
      prompt: input.instruction,
      code: {
        htmlCode: proposedHtml,
        cssCode: proposedCss,
        generatedCode: proposedJs,
      },
      sequenceToken,
      attemptNumber: (currentVersion?.generationAttemptCount ?? 0) + 1,
      validationStatus: 'validated',
      sonicParams: proposedSonicParams,
      structuredSpec,
      mediaRefs: currentVersion?.mediaRefs,
    });

    return {
      status: 'proposal_ready',
      proposalId: draftVersionId,
      pieceId: input.pieceId,
      plan: plan.summary,
      targets: plan.targets,
      baseVersionNumber,
      proposedCode: {
        htmlCode: proposedHtml,
        cssCode: proposedCss,
        generatedCode: proposedJs,
      },
      originalCode: {
        htmlCode: origHtml,
        cssCode: origCss,
        generatedCode: origJs,
      },
      proposedSettings: {
        engine,
        sonicParams: proposedSonicParams,
        cameraOverlay: currentVersion?.cameraOverlay ?? null,
      },
      budget: plan.budget,
      sequenceToken,
    };
  }

  async planAndPreparePieceCreate(input: {
    title: string;
    instruction: string;
    engine?: string;
    templateKey?: string;
    requestedTargets?: string[];
    actorId?: string | number;
    timeoutMs?: number;
  }): Promise<AgenticResult> {
    const detection = detectTargets(input.instruction, input.requestedTargets);
    if (detection.forbidden) {
      return { status: 'forbidden', message: detection.forbidden };
    }

    // Get template if provided
    let starterHtml = '';
    let starterCss = '';
    let starterJs = '';
    let starterEngine = requirePieceEngine(input.engine);

    if (input.templateKey) {
      const template = await this.repo.adminStarterTemplate(input.templateKey);
      if (template) {
        starterHtml = template.htmlCode || '';
        starterCss = template.cssCode || '';
        starterJs = template.jsCode || '';
        starterEngine = requirePieceEngine(template.engine || starterEngine);
      }
    }

    const planSummary = `Agentic creation plan for "${input.title}": Generate artwork using ${starterEngine} engine based on: "${input.instruction}".`;
    const plan: AgenticPlan = {
      baseVersionNumber: null,
      targets: detection.targets.length > 0 ? detection.targets : ['visual-object', 'js'],
      summary: planSummary,
      budget: { ...this.budget, timeoutMs: input.timeoutMs ?? this.budget.timeoutMs },
    };

    let proposedHtml = starterHtml;
    let proposedCss = starterCss;
    let proposedJs = starterJs || '// Starter script\nfunction setup() { createCanvas(400, 400); }\nfunction draw() { background(30); }';
    let proposedSonicParams: Record<string, unknown> | null = null;
    const sequenceToken = crypto.randomUUID();

    if (this.aiConfig) {
      const prompt = `You are an agentic creative coding assistant.
ACTION: CREATE_NEW_PIECE
TITLE: ${input.title}
ENGINE: ${starterEngine}
USER INSTRUCTION: ${input.instruction}

STARTER HTML:
${starterHtml}

STARTER CSS:
${starterCss}

STARTER JS:
${starterJs}

Return a valid JSON object:
{
  "plan": "Summary of created artwork",
  "htmlCode": "...",
  "cssCode": "...",
  "generatedCode": "..."
}`;

      const aiResponse = await runAiOperation(this.aiConfig, 'piece', prompt, {
        timeoutMs: plan.budget.timeoutMs,
        maxRetries: plan.budget.maxRetries,
      });

      try {
        const parsed = JSON.parse(aiResponse.text.replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, ''));
        if (parsed.plan) plan.summary = String(parsed.plan);
        if (typeof parsed.htmlCode === 'string') proposedHtml = parsed.htmlCode;
        if (typeof parsed.cssCode === 'string') proposedCss = parsed.cssCode;
        if (typeof parsed.generatedCode === 'string') proposedJs = parsed.generatedCode;
      } catch {
        // keep starter
      }
    }

    return {
      status: 'proposal_ready',
      proposalId: 0, // Not yet persisted in art_pieces table until approved
      pieceId: 0,
      plan: plan.summary,
      targets: plan.targets,
      baseVersionNumber: null,
      proposedCode: {
        htmlCode: proposedHtml,
        cssCode: proposedCss,
        generatedCode: proposedJs,
      },
      originalCode: {
        htmlCode: starterHtml,
        cssCode: starterCss,
        generatedCode: starterJs,
      },
      proposedSettings: {
        engine: starterEngine,
        sonicParams: proposedSonicParams,
      },
      budget: plan.budget,
      sequenceToken,
    };
  }
}
