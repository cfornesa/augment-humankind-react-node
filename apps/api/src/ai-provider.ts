export type AiOperation = 'piece' | 'theme' | 'text' | 'image-description';

export type AiProviderConfig = {
  endpoint: string;
  apiKey: string;
  model: string;
};

export type AiOperationOptions = { signal?: AbortSignal; maxRetries?: number; timeoutMs?: number };

export type StructuredAiPieceResult = {
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
};

export type StructuredAiThemeResult = {
  css: string;
  js: string;
  html: string;
};

export function parseStructuredAiThemeResult(value: string): StructuredAiThemeResult | null {
  const source = value.trim().replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '').trim();
  let parsed: unknown;
  try { parsed = JSON.parse(source); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const read = (key: string, fallback: string): string | null => {
    const candidate = record[key] ?? record[`${key}Code`];
    return candidate === undefined ? fallback : typeof candidate === 'string' && candidate.length <= 750_000 ? candidate : null;
  };
  const css = read('css', ''); const js = read('js', ''); const html = read('html', '');
  return css === null || js === null || html === null || !(css || js || html) ? null : { css, js, html };
}

export function parseStructuredAiPieceResult(value: string): StructuredAiPieceResult | null {
  const source = value.trim().replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '').trim();
  let parsed: unknown;
  try { parsed = JSON.parse(source); } catch { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const code = (key: keyof StructuredAiPieceResult): string | null => {
    const candidate = record[key];
    return typeof candidate === 'string' && candidate.length <= 500_000 ? candidate : null;
  };
  const htmlCode = code('htmlCode'); const cssCode = code('cssCode'); const generatedCode = code('generatedCode');
  if (htmlCode === null || cssCode === null || generatedCode === null || !(htmlCode || cssCode || generatedCode)) return null;
  return { htmlCode, cssCode, generatedCode };
}

export type RefinePatch = { search: string; replace: string };
export type RefinePatches = { html: RefinePatch[]; css: RefinePatch[]; js: RefinePatch[] };

export function extractRefinePlan(raw: string): string {
  const match = raw.match(/PLAN\s*:\s*([\s\S]*?)(?=\n\s*PATCH\s+(?:html|css|js|javascript)\s*:|\n\s*```sonic|$)/i);
  const plan = match ? match[1].trim() : '';
  return plan || 'Refinement proposal generated.';
}

export function extractRefinePatches(raw: string): RefinePatches {
  const patches: RefinePatches = { html: [], css: [], js: [] };
  const sectionRegex = /PATCH\s+(html|css|js|javascript)\s*:\s*\n?([\s\S]*?)(?=\n\s*PATCH\s+(?:html|css|js|javascript)\s*:|$)/gi;
  let sectionMatch: RegExpExecArray | null;
  while ((sectionMatch = sectionRegex.exec(raw)) !== null) {
    let target = sectionMatch[1].toLowerCase();
    if (target === 'javascript') target = 'js';
    const body = sectionMatch[2];
    const pairRegex = /<<<<<<<\s*SEARCH\s*\n([\s\S]*?)\n=======\s*\n([\s\S]*?)\n>>>>>>>\s*REPLACE/gi;
    let pairMatch: RegExpExecArray | null;
    while ((pairMatch = pairRegex.exec(body)) !== null) {
      if (target === 'html' || target === 'css' || target === 'js') {
        patches[target].push({ search: pairMatch[1], replace: pairMatch[2] });
      }
    }
  }
  return patches;
}

export function findPatchMatch(code: string, search: string): { start: number; length: number } | 'ambiguous' | null {
  if (!search) return null;
  const exactCount = code.split(search).length - 1;
  if (exactCount === 1) {
    return { start: code.indexOf(search), length: search.length };
  }
  if (exactCount > 1) {
    return 'ambiguous';
  }

  const tokenMatches = search.match(/[A-Za-z0-9_$]+|[^\sA-Za-z0-9_$]/gu);
  if (!tokenMatches || tokenMatches.length === 0) return null;
  const escapedTokens = tokenMatches.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(escapedTokens.join('\\s*'), 'gsu');
  const matches = [...code.matchAll(pattern)];
  if (matches.length === 1 && matches[0].index !== undefined) {
    return { start: matches[0].index, length: matches[0][0].length };
  }
  if (matches.length > 1) {
    return 'ambiguous';
  }
  return null;
}

export function applyRefinePatches(originalCode: string, patches: RefinePatch[]): string {
  let code = originalCode;
  for (const patch of patches) {
    if (!patch.search.trim()) {
      throw new Error('invalid_patch: A patch had an empty SEARCH block — every patch must target specific existing text.');
    }
    const match = findPatchMatch(code, patch.search);
    if (match === null) {
      throw new Error(`patch_target_not_found: A patch's SEARCH text did not match the current code: ${patch.search.slice(0, 300)}`);
    }
    if (match === 'ambiguous') {
      throw new Error(`ambiguous_patch_match: A patch's SEARCH text matched more than one place in the current code: ${patch.search.slice(0, 300)}`);
    }
    code = code.slice(0, match.start) + patch.replace + code.slice(match.start + match.length);
  }
  return code;
}

export function extractSonicParams(raw: string): Record<string, unknown> | null {
  const match = raw.match(/```(?:sonic|json)\s*\n([\s\S]*?)\n```/i);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1].trim());
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function runAiOperation(config: AiProviderConfig, operation: AiOperation, prompt: string, options: AiOperationOptions = {}): Promise<{ text: string; model: string }> {
  const retries = Math.max(0, Math.min(Math.trunc(options.maxRetries ?? 1), 2));
  const timeoutMs = Math.max(100, Math.min(Math.trunc(options.timeoutMs ?? 30_000), 120_000));
  const body = JSON.stringify({ model: config.model, temperature: 0.2, messages: [
    { role: 'system', content: `You are the ${operation} assistant for a CMS. Return only the requested result, with no preamble.` },
    { role: 'user', content: prompt },
  ] });
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (options.signal?.aborted) throw new Error('ai_provider_cancelled');
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    const abortFromCaller = () => controller.abort();
    options.signal?.addEventListener('abort', abortFromCaller, { once: true });
    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: { authorization: `Bearer ${config.apiKey}`, 'content-type': 'application/json' },
        body,
        signal: controller.signal,
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
        if (retryable && attempt < retries) continue;
        throw new Error('ai_provider_failed');
      }
      const content = payload && typeof payload === 'object' && !Array.isArray(payload)
        ? (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0]?.message?.content
        : undefined;
      if (typeof content !== 'string' || !content.trim()) throw new Error('ai_provider_invalid_response');
      return { text: content.slice(0, 750_000), model: config.model };
    } catch (error) {
      if (options.signal?.aborted) throw new Error('ai_provider_cancelled');
      if (timedOut) throw error;
      if (attempt < retries && (error instanceof TypeError || error instanceof Error && error.name === 'AbortError')) continue;
      throw error;
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener('abort', abortFromCaller);
    }
  }
  throw new Error('ai_provider_failed');
}
