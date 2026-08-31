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
