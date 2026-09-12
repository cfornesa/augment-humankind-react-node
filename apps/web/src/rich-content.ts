const allowedTags = new Set([
  'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'EM', 'FIGCAPTION', 'FIGURE',
  'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'IMG', 'LI', 'OL', 'P', 'PRE',
  'S', 'STRONG', 'U', 'UL',
]);
const allowedAttributes = new Set(['alt', 'href', 'src', 'target', 'title']);

function safeResource(value: string, allowExternal: boolean): { value: string; external: boolean } | null {
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const external = url.origin !== window.location.origin;
    if (external && !allowExternal) return null;
    return { value: external ? url.href : `${url.pathname}${url.search}${url.hash}`, external };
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
      const safeValue = safeResource(value, attribute.name === 'href');
      if (!safeValue) continue;
      target.setAttribute(attribute.name, safeValue.value);
      if (attribute.name === 'href' && safeValue.external) {
        target.setAttribute('target', '_blank');
        target.setAttribute('rel', 'noreferrer noopener');
      }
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
  for (const anchor of Array.from(output.querySelectorAll('a'))) {
    try {
      const href = anchor.getAttribute('href');
      if (href && new URL(href, window.location.origin).pathname === '/contact') anchor.remove();
    } catch {
      // The URL was already validated above; leave malformed values absent.
    }
  }
  return output.innerHTML;
}

export function sanitizePublicRichHtml(value: string): string {
  const sanitized = sanitizeRichHtml(value);
  const documentFragment = new DOMParser().parseFromString(sanitized, 'text/html');
  for (const anchor of Array.from(documentFragment.querySelectorAll('a'))) {
    try {
      const href = anchor.getAttribute('href');
      if (href && new URL(href, window.location.origin).pathname === '/contact') anchor.remove();
    } catch {
      // sanitizeRichHtml already removed unsafe URL schemes.
    }
  }
  return documentFragment.body.innerHTML;
}
