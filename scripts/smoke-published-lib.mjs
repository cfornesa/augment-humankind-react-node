export function redact(value) {
  return String(value)
    .replace(/(postgres(?:ql)?|mysql):\/\/[^\s]+/giu, '$1://<redacted>')
    .replace(/(authorization\s*[:=]\s*bearer\s+)[^\s,}]+/giu, '$1<redacted>')
    .replace(/([?&](?:password|pass|token|secret|key)=)[^&\s]+/giu, '$1<redacted>');
}
