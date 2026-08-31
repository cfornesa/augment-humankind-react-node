const MAX_QUERY_LENGTH = 200;
const SNIPPET_RADIUS = 80;
const SNIPPET_MAX_LENGTH = 220;

export type ParsedSearchQuery = {
  boolean: string;
  terms: string[];
  likeTerms: string[];
};

export function parseSearchQuery(raw: string): ParsedSearchQuery | null {
  const input = raw.slice(0, MAX_QUERY_LENGTH);
  if (input.trim() === '') return null;

  const phrases: string[] = [];
  const remainder = input.replace(/"([^"]*)"/gu, (_match, phrase: string) => {
    const cleaned = phrase.replace(/[+\-><()~@*"]/gu, ' ').replace(/\s+/gu, ' ').trim().toLowerCase();
    if (cleaned) phrases.push(cleaned);
    return ' ';
  });
  const cleaned = remainder.replace(/[+\-><()~@*"]/gu, ' ').replace(/\s+/gu, ' ').trim().toLowerCase();
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const word of [...phrases.flatMap((phrase) => phrase.split(' ')), ...cleaned.split(' ')]) {
    if (word && !seen.has(word)) {
      seen.add(word);
      terms.push(word);
    }
  }
  if (terms.length === 0) return null;

  const unquoted = cleaned.split(' ').filter(Boolean).filter((word) => !phrases.some((phrase) => phrase.split(' ').includes(word)));
  const booleanParts = phrases.map((phrase) => `+"${phrase}"`);
  const likeTerms: string[] = [];
  for (const term of unquoted) {
    if (term.length >= 3) booleanParts.push(`+${term}*`);
    if (term.length <= 3) likeTerms.push(term);
  }
  return { boolean: booleanParts.join(' '), terms, likeTerms };
}

export function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/gu, (character) => `\\${character}`)}%`;
}

export function snippet(text: string | null | undefined, terms: string[]): string {
  const source = String(text ?? '').trim();
  if (!source) return '';
  let firstIndex = -1;
  for (const term of terms) {
    const index = source.toLocaleLowerCase().indexOf(term.toLocaleLowerCase());
    if (index >= 0 && (firstIndex < 0 || index < firstIndex)) firstIndex = index;
  }
  let start = 0;
  let end = Math.min(source.length, SNIPPET_MAX_LENGTH);
  if (firstIndex >= 0) {
    start = Math.max(0, firstIndex - SNIPPET_RADIUS);
    end = Math.min(source.length, start + SNIPPET_MAX_LENGTH);
    if (end - start < SNIPPET_MAX_LENGTH) start = Math.max(0, end - SNIPPET_MAX_LENGTH);
  }
  let result = source.slice(start, end);
  for (const term of [...terms].sort((a, b) => b.length - a.length)) {
    if (!term) continue;
    result = result.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), 'igu'), (match) => `\u0000${match}\u0000`);
  }
  result = result.replace(/\u0000([^\u0000]+)\u0000/gu, '<mark>$1</mark>');
  return `${start > 0 ? '…' : ''}${result}${end < source.length ? '…' : ''}`;
}
