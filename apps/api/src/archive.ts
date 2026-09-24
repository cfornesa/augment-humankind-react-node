import { Buffer } from 'node:buffer';
import { deflateRawSync } from 'node:zlib';

export type ArchiveFile = {
  path: string;
  data: string | Uint8Array;
};

export const MAX_ARCHIVE_FILES = 200;
export const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;

const CRC32_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  }
  return value >>> 0;
});

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function normalizePath(path: string): string {
  const normalized = path.replaceAll('\\', '/');
  if (
    normalized === ''
    || normalized.startsWith('/')
    || normalized.includes('\0')
    || normalized.split('/').some((part) => part === '..' || part === '')
    || /[\x00-\x1f\x7f]/.test(normalized)
  ) {
    throw new Error('unsafe_archive_path');
  }
  return normalized;
}

function localHeader(name: Buffer, compressedSize: number, size: number, checksum: number, method: number): Buffer {
  const header = Buffer.alloc(30 + name.length);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(method === 8 ? 0x0800 : 0, 6);
  header.writeUInt16LE(method, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt32LE(checksum, 14);
  header.writeUInt32LE(compressedSize, 18);
  header.writeUInt32LE(size, 22);
  header.writeUInt16LE(name.length, 26);
  header.writeUInt16LE(0, 28);
  name.copy(header, 30);
  return header;
}

function centralHeader(name: Buffer, compressedSize: number, size: number, checksum: number, offset: number, method: number): Buffer {
  const header = Buffer.alloc(46 + name.length);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(method === 8 ? 0x0800 : 0, 8);
  header.writeUInt16LE(method, 10);
  header.writeUInt16LE(0, 12);
  header.writeUInt16LE(0, 14);
  header.writeUInt32LE(checksum, 16);
  header.writeUInt32LE(compressedSize, 20);
  header.writeUInt32LE(size, 24);
  header.writeUInt16LE(name.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(0, 38);
  header.writeUInt32LE(offset, 42);
  name.copy(header, 46);
  return header;
}

/** Build a deterministic ZIP archive with bounded per-entry compression. */
export function buildZipArchive(files: ArchiveFile[]): Buffer {
  if (files.length === 0 || files.length > MAX_ARCHIVE_FILES) {
    throw new Error('invalid_archive_file_count');
  }

  const entries = files
    .map((file) => ({ path: normalizePath(file.path), data: Buffer.from(file.data) }))
    .sort((left, right) => left.path.localeCompare(right.path));
  const paths = new Set<string>();
  let totalBytes = 0;
  for (const entry of entries) {
    if (paths.has(entry.path)) throw new Error('duplicate_archive_path');
    paths.add(entry.path);
    totalBytes += entry.data.length;
    if (totalBytes > MAX_ARCHIVE_BYTES) throw new Error('archive_too_large');
  }

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.path, 'utf8');
    const checksum = crc32(entry.data);
    const compressed = entry.data.length >= 32 * 1024 ? deflateRawSync(entry.data, { level: 1 }) : entry.data;
    const method = compressed.length < entry.data.length ? 8 : 0;
    const payload = method === 8 ? compressed : entry.data;
    const header = localHeader(name, payload.length, entry.data.length, checksum, method);
    localParts.push(header, payload);
    centralParts.push(centralHeader(name, payload.length, entry.data.length, checksum, offset, method));
    offset += header.length + payload.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, end]);
}
