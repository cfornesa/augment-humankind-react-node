const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_AUDIO_BYTES = 32 * 1024 * 1024;
const MAX_VIDEO_BYTES = 64 * 1024 * 1024;
const MAX_MODEL_BYTES = 64 * 1024 * 1024;

export type InspectedMedia = {
  mimeType: string;
  extension: string;
  byteSize: number;
  filename: string;
  data: Uint8Array;
};

export class MediaInspectionError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
    this.name = 'MediaInspectionError';
  }
}

function startsWithBytes(data: Uint8Array, bytes: number[], offset = 0): boolean {
  return bytes.every((value, index) => data[offset + index] === value);
}

function ascii(data: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...data.slice(start, start + length));
}

function detectMime(data: Uint8Array, filename: string): { mimeType: string; extension: string; maxBytes: number } | null {
  if (startsWithBytes(data, [0xff, 0xd8, 0xff])) return { mimeType: 'image/jpeg', extension: 'jpg', maxBytes: MAX_IMAGE_BYTES };
  if (startsWithBytes(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mimeType: 'image/png', extension: 'png', maxBytes: MAX_IMAGE_BYTES };
  if (startsWithBytes(data, [0x47, 0x49, 0x46, 0x38])) return { mimeType: 'image/gif', extension: 'gif', maxBytes: MAX_IMAGE_BYTES };
  if (ascii(data, 0, 4) === 'RIFF' && ascii(data, 8, 4) === 'WEBP') return { mimeType: 'image/webp', extension: 'webp', maxBytes: MAX_IMAGE_BYTES };
  if (ascii(data, 0, 4) === 'RIFF' && ascii(data, 8, 4) === 'WAVE') return { mimeType: 'audio/wav', extension: 'wav', maxBytes: MAX_AUDIO_BYTES };
  if (ascii(data, 0, 4) === 'OggS') return { mimeType: 'audio/ogg', extension: 'ogg', maxBytes: MAX_AUDIO_BYTES };
  if (ascii(data, 0, 3) === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0)) return { mimeType: 'audio/mpeg', extension: 'mp3', maxBytes: MAX_AUDIO_BYTES };
  if (startsWithBytes(data, [0x1a, 0x45, 0xdf, 0xa3])) return { mimeType: 'video/webm', extension: 'webm', maxBytes: MAX_VIDEO_BYTES };
  if (ascii(data, 4, 4) === 'ftyp' && ['isom', 'iso2', 'mp41', 'mp42'].includes(ascii(data, 8, 4))) return { mimeType: 'video/mp4', extension: 'mp4', maxBytes: MAX_VIDEO_BYTES };
  if (ascii(data, 4, 4) === 'ftyp' && ascii(data, 8, 4) === 'qt  ') return { mimeType: 'video/quicktime', extension: 'mov', maxBytes: MAX_VIDEO_BYTES };
  if (ascii(data, 0, 4) === 'glTF') return { mimeType: 'model/gltf-binary', extension: 'glb', maxBytes: MAX_MODEL_BYTES };

  if (/\.gltf$/i.test(filename)) {
    try {
      JSON.parse(new TextDecoder().decode(data));
      return { mimeType: 'model/gltf+json', extension: 'gltf', maxBytes: MAX_MODEL_BYTES };
    } catch {
      return null;
    }
  }
  return null;
}

export function inspectMediaUpload(filename: string, claimedMimeType: string, data: Uint8Array): InspectedMedia {
  const name = filename.trim();
  if (!name || name.length > 255 || data.length === 0) throw new MediaInspectionError('invalid_upload');
  const detected = detectMime(data, name);
  if (!detected) throw new MediaInspectionError('unsupported_content');
  if (data.length > detected.maxBytes) throw new MediaInspectionError('upload_too_large');
  if (claimedMimeType.trim().toLowerCase() !== detected.mimeType) {
    throw new MediaInspectionError('content_type_mismatch');
  }
  return { mimeType: detected.mimeType, extension: detected.extension, byteSize: data.length, filename: name, data };
}

function privateAddress(address: string): boolean {
  const value = address.toLowerCase();
  if (value === '::1' || value.startsWith('fe80:') || value.startsWith('fc') || value.startsWith('fd')) return true;
  const octets = value.split('.').map(Number);
  return octets.length === 4 && octets.every((octet) => Number.isInteger(octet) && octet >= 0 && octet <= 255)
    && (octets[0] === 0 || octets[0] === 10 || octets[0] === 127 || (octets[0] === 169 && octets[1] === 254)
      || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) || (octets[0] === 192 && octets[1] === 168));
}

export async function fetchRemoteImage(url: string): Promise<InspectedMedia> {
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new MediaInspectionError('invalid_remote_url');
  const addresses = await lookup(parsed.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => privateAddress(entry.address))) throw new MediaInspectionError('unsafe_remote_url');
  const response = await fetch(parsed, { redirect: 'error', signal: AbortSignal.timeout(20_000), headers: { accept: 'image/*', 'user-agent': 'AugmentHumankindMediaImporter/1.0' } });
  if (!response.ok) throw new MediaInspectionError('remote_fetch_failed');
  const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim() || '';
  const buffer = new Uint8Array(await response.arrayBuffer());
  if (buffer.length > MAX_IMAGE_BYTES) throw new MediaInspectionError('upload_too_large');
  const filename = decodeURIComponent(parsed.pathname.split('/').pop() || 'imported-image').slice(0, 255) || 'imported-image';
  const inspected = inspectMediaUpload(filename, contentType, buffer);
  if (!inspected.mimeType.startsWith('image/')) throw new MediaInspectionError('remote_image_required');
  return inspected;
}

export const mediaUploadLimits = {
  imageBytes: MAX_IMAGE_BYTES,
  audioBytes: MAX_AUDIO_BYTES,
  videoBytes: MAX_VIDEO_BYTES,
  modelBytes: MAX_MODEL_BYTES,
} as const;
import { lookup } from 'node:dns/promises';
