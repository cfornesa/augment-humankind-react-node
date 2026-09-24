import { describe, expect, it } from 'vitest';
import { buildZipArchive } from '../src/archive.js';

describe('buildZipArchive', () => {
  it('creates a deterministic archive containing text and binary assets', () => {
    const first = buildZipArchive([
      { path: 'assets/model.glb', data: new Uint8Array([0, 1, 2, 255]) },
      { path: 'index.html', data: '<canvas></canvas>' },
      { path: 'style.css', data: 'canvas { display: block; }' },
    ]);
    const second = buildZipArchive([
      { path: 'style.css', data: 'canvas { display: block; }' },
      { path: 'index.html', data: '<canvas></canvas>' },
      { path: 'assets/model.glb', data: new Uint8Array([0, 1, 2, 255]) },
    ]);

    expect(first.equals(second)).toBe(true);
    expect(first.readUInt32LE(0)).toBe(0x04034b50);
    expect(first.readUInt32LE(first.length - 22)).toBe(0x06054b50);
    expect(first.toString('utf8')).toContain('index.html');
    expect(first.toString('utf8')).toContain('assets/model.glb');
    expect(first.includes(Buffer.from([0, 1, 2, 255]))).toBe(true);
  });

  it('rejects traversal, absolute, duplicate, and empty paths', () => {
    expect(() => buildZipArchive([{ path: '../secret.txt', data: 'no' }])).toThrow('unsafe_archive_path');
    expect(() => buildZipArchive([{ path: '/absolute.txt', data: 'no' }])).toThrow('unsafe_archive_path');
    expect(() => buildZipArchive([{ path: 'folder//file.txt', data: 'no' }])).toThrow('unsafe_archive_path');
    expect(() => buildZipArchive([
      { path: 'same.txt', data: 'one' },
      { path: 'same.txt', data: 'two' },
    ])).toThrow('duplicate_archive_path');
    expect(() => buildZipArchive([])).toThrow('invalid_archive_file_count');
  });

  it('compresses large repetitive entries to keep published downloads bounded', () => {
    const payload = Buffer.from('portable-runtime\n'.repeat(100_000));
    const archive = buildZipArchive([{ path: 'runtime/piece-runtime.js', data: payload }]);
    expect(archive.length).toBeLessThan(payload.length / 10);
  });
});
