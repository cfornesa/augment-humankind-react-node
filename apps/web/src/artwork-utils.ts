export function computeDiffLines(oldText: string, newText: string): Array<{ type: 'add' | 'del' | 'same'; text: string }> {
  if (oldText === newText) {
    return [{ type: 'same', text: '  (No changes)' }];
  }
  const oldLines = oldText ? oldText.split('\n') : [];
  const newLines = newText ? newText.split('\n') : [];
  const result: Array<{ type: 'add' | 'del' | 'same'; text: string }> = [];
  let i = 0;
  let j = 0;
  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      result.push({ type: 'same', text: '  ' + oldLines[i] });
      i++;
      j++;
    } else {
      let foundOld = -1;
      let foundNew = -1;
      for (let look = 1; look < 5; look++) {
        if (i + look < oldLines.length && oldLines[i + look] === newLines[j]) {
          foundOld = look;
          break;
        }
        if (j + look < newLines.length && oldLines[i] === newLines[j + look]) {
          foundNew = look;
          break;
        }
      }
      if (foundOld !== -1) {
        for (let k = 0; k < foundOld; k++) {
          result.push({ type: 'del', text: '- ' + oldLines[i++] });
        }
      } else if (foundNew !== -1) {
        for (let k = 0; k < foundNew; k++) {
          result.push({ type: 'add', text: '+ ' + newLines[j++] });
        }
      } else {
        if (i < oldLines.length) result.push({ type: 'del', text: '- ' + oldLines[i++] });
        if (j < newLines.length) result.push({ type: 'add', text: '+ ' + newLines[j++] });
      }
    }
  }
  return result;
}

/** Return a bounded, readable card summary from plain text or stored HTML. */
export function excerptText(value: string | null | undefined, maxLength = 180): string {
  const text = (value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}
