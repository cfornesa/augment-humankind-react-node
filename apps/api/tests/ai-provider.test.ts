import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseStructuredAiPieceResult, parseStructuredAiThemeResult, runAiOperation } from '../src/ai-provider.js';

describe('AI provider boundary', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns bounded provider content without exposing credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: 'generated result' } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(runAiOperation({ endpoint: 'https://ai.example.test/v1/chat/completions', apiKey: 'secret', model: 'test-model' }, 'piece', 'make a piece')).resolves.toEqual({ text: 'generated result', model: 'test-model' });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    expect(String(fetchMock.mock.calls[0][1].body)).not.toContain('secret');
  });

  it('parses only complete bounded structured piece output', () => {
    expect(parseStructuredAiPieceResult('```json\n{"htmlCode":"<canvas>","cssCode":"","generatedCode":"setup();"}\n```')).toEqual({ htmlCode: '<canvas>', cssCode: '', generatedCode: 'setup();' });
    expect(parseStructuredAiPieceResult('{"htmlCode":"","cssCode":"","generatedCode":""}')).toBeNull();
    expect(parseStructuredAiPieceResult('{"htmlCode":"ok","cssCode":1,"generatedCode":"draw();"}')).toBeNull();
  });

  it('parses bounded structured theme output for explicit acceptance', () => {
    expect(parseStructuredAiThemeResult('```json\n{"css":"body{}","js":"","html":"<main></main>"}\n```')).toEqual({ css: 'body{}', js: '', html: '<main></main>' });
    expect(parseStructuredAiThemeResult('{"cssCode":"body{}","jsCode":"","htmlCode":"<main></main>"}')).toEqual({ css: 'body{}', js: '', html: '<main></main>' });
    expect(parseStructuredAiThemeResult('{"css":"","js":"","html":""}')).toBeNull();
  });

  it('fails closed on provider errors and malformed responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'nope' }) }));
    await expect(runAiOperation({ endpoint: 'https://ai.example.test', apiKey: 'secret', model: 'test-model' }, 'text', 'hello')).rejects.toThrow('ai_provider_failed');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [] }) }));
    await expect(runAiOperation({ endpoint: 'https://ai.example.test', apiKey: 'secret', model: 'test-model' }, 'text', 'hello')).rejects.toThrow('ai_provider_invalid_response');
  });

  it('retries transient provider failures but does not retry malformed success payloads', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: 'busy' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'recovered' } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(runAiOperation({ endpoint: 'https://ai.example.test', apiKey: 'secret', model: 'test-model' }, 'text', 'hello')).resolves.toEqual({ text: 'recovered', model: 'test-model' });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const malformed = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ choices: [] }) });
    vi.stubGlobal('fetch', malformed);
    await expect(runAiOperation({ endpoint: 'https://ai.example.test', apiKey: 'secret', model: 'test-model' }, 'text', 'hello')).rejects.toThrow('ai_provider_invalid_response');
    expect(malformed).toHaveBeenCalledTimes(1);
  });

  it('propagates caller cancellation without leaking the provider credential', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    }));
    vi.stubGlobal('fetch', fetchMock);
    const operation = runAiOperation({ endpoint: 'https://ai.example.test', apiKey: 'secret', model: 'test-model' }, 'text', 'hello', { signal: controller.signal });
    controller.abort();
    await expect(operation).rejects.toThrow('ai_provider_cancelled');
    expect(String(fetchMock.mock.calls[0]?.[1]?.body)).not.toContain('secret');
  });
});
