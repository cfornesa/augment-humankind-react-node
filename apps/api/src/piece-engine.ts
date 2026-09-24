export const SUPPORTED_PIECE_ENGINES = [
  'p5',
  'c2',
  'c2_interactive',
  'three',
  'svg',
  'aframe',
] as const;

export type PieceEngine = (typeof SUPPORTED_PIECE_ENGINES)[number];

export type PieceEngineResolution = {
  engine: PieceEngine | null;
  status: 'explicit' | 'inferred' | 'ambiguous';
  reason: string;
  candidates: PieceEngine[];
  rawEngine: string | null;
};

export function normalizePieceEngine(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : null;
}

export function isSupportedPieceEngine(value: unknown): value is PieceEngine {
  return SUPPORTED_PIECE_ENGINES.includes(normalizePieceEngine(value) as PieceEngine);
}

export function requirePieceEngine(value: unknown): PieceEngine {
  const normalized = normalizePieceEngine(value);
  if (!isSupportedPieceEngine(normalized)) {
    throw new Error(`Unsupported or missing piece engine: ${String(value ?? '')}`);
  }
  return normalized;
}

function candidatesForSource(htmlCode: string, generatedCode: string): PieceEngine[] {
  const source = `${htmlCode}\n${generatedCode}`;
  const candidates: PieceEngine[] = [];
  if (/<a-scene\b|AFRAME\b/i.test(source)) candidates.push('aframe');
  if (/\bTHREE\b|three\.module|OrbitControls|GLTFLoader/i.test(source)) candidates.push('three');
  if (/<svg\b|createElementNS\s*\(/i.test(source)) candidates.push('svg');
  if (/c2\.min|\bC2\b|new\s+Canvas\s*\(/i.test(source)) {
    candidates.push(/addEventListener|pointer|touch|mouse/i.test(source) ? 'c2_interactive' : 'c2');
  }
  if (/createCanvas\s*\(|function\s+(setup|draw)\s*\(/i.test(source)) candidates.push('p5');
  return [...new Set(candidates)];
}

export function resolvePieceEngine(input: {
  engine?: unknown;
  htmlCode?: unknown;
  cssCode?: unknown;
  generatedCode?: unknown;
}): PieceEngineResolution {
  const rawEngine = normalizePieceEngine(input.engine);
  if (isSupportedPieceEngine(rawEngine)) {
    return { engine: rawEngine, status: 'explicit', reason: 'explicit_engine', candidates: [rawEngine], rawEngine };
  }
  const candidates = candidatesForSource(String(input.htmlCode ?? ''), String(input.generatedCode ?? ''));
  if (candidates.length === 1) {
    return {
      engine: candidates[0],
      status: 'inferred',
      reason: rawEngine ? 'legacy_engine_inferred_from_source' : 'legacy_missing_engine_inferred_from_source',
      candidates,
      rawEngine,
    };
  }
  return {
    engine: null,
    status: 'ambiguous',
    reason: candidates.length ? 'conflicting_source_signals' : rawEngine ? 'unsupported_legacy_engine' : 'missing_engine_signal',
    candidates,
    rawEngine,
  };
}
