const allowedTags = new Set([
  'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'EM', 'FIGCAPTION', 'FIGURE',
  'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'IMG', 'LI', 'OL', 'P', 'PRE',
  'S', 'STRONG', 'U', 'UL',
]);
const allowedAttributes = new Set(['alt', 'href', 'src', 'target', 'title']);

function sameOriginResource(value: string): string | null {
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin || !['http:', 'https:'].includes(url.protocol)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function sanitizeNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || '');
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const source = node as HTMLElement;
  if (!allowedTags.has(source.tagName)) return document.createTextNode(source.textContent || '');
  const target = document.createElement(source.tagName.toLowerCase());
  for (const attribute of Array.from(source.attributes)) {
    if (!allowedAttributes.has(attribute.name)) continue;
    const value = attribute.value.trim();
    if (attribute.name === 'href' || attribute.name === 'src') {
      const safeValue = sameOriginResource(value);
      if (!safeValue) continue;
      target.setAttribute(attribute.name, safeValue);
    } else if (attribute.name === 'target') {
      if (value === '_blank') {
        target.setAttribute('target', '_blank');
        target.setAttribute('rel', 'noreferrer noopener');
      }
    } else {
      target.setAttribute(attribute.name, value);
    }
  }
  for (const child of Array.from(source.childNodes)) {
    const sanitized = sanitizeNode(child);
    if (sanitized) target.appendChild(sanitized);
  }
  return target;
}

export function sanitizeRichHtml(value: string): string {
  const parser = new DOMParser();
  const documentFragment = parser.parseFromString(value, 'text/html');
  const output = document.createElement('div');
  for (const child of Array.from(documentFragment.body.childNodes)) {
    const sanitized = sanitizeNode(child);
    if (sanitized) output.appendChild(sanitized);
  }
  return output.innerHTML;
}
