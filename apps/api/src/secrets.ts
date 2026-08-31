import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function encryptionKey(raw: string): Buffer {
  const value = raw.trim();
  if (/^[0-9a-f]+$/i.test(value) && value.length % 2 === 0) {
    const decoded = Buffer.from(value, 'hex');
    if (decoded.length === 32) return decoded;
  }
  try {
    const decoded = Buffer.from(value, 'base64');
    if (decoded.length === 32) return decoded;
  } catch { /* fall through */ }
  const decoded = Buffer.from(value, 'utf8');
  if (decoded.length === 32) return decoded;
  throw new Error('invalid_ai_encryption_key');
}

export function encryptSecret(plaintext: string, rawKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(rawKey), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return `${iv.toString('base64')}.${cipher.getAuthTag().toString('base64')}.${ciphertext.toString('base64')}`;
}

export function decryptSecret(encoded: string, rawKey: string): string {
  const [ivText, tagText, ciphertextText] = encoded.split('.', 3);
  if (!ivText || !tagText || !ciphertextText) throw new Error('invalid_secret_encoding');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(rawKey), Buffer.from(ivText, 'base64'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextText, 'base64')), decipher.final()]).toString('utf8');
}
