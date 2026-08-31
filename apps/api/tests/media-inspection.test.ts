import { describe, expect, it } from 'vitest';
import { fetchRemoteImage, inspectMediaUpload, MediaInspectionError } from '../src/media-inspection.js';

describe('inspectMediaUpload', () => {
  it('accepts content whose detected type matches the client claim', () => {
    const result = inspectMediaUpload('photo.png', 'image/png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(result).toMatchObject({ mimeType: 'image/png', extension: 'png', byteSize: 8 });
  });

  it('rejects a filename or claimed MIME type that disguises content', () => {
    expect(() => inspectMediaUpload('photo.jpg', 'image/jpeg', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toThrow(MediaInspectionError);
    expect(() => inspectMediaUpload('photo.png', 'image/jpeg', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toThrow('content_type_mismatch');
  });

  it('inspects formats whose type is not reliably determined by extension alone', () => {
    expect(inspectMediaUpload('scene.glb', 'model/gltf-binary', new Uint8Array([0x67, 0x6c, 0x54, 0x46]))).toMatchObject({ mimeType: 'model/gltf-binary' });
    expect(inspectMediaUpload('scene.gltf', 'model/gltf+json', new TextEncoder().encode('{"asset":{"version":"2.0"}}'))).toMatchObject({ mimeType: 'model/gltf+json' });
  });

  it('rejects empty and unsupported content', () => {
    expect(() => inspectMediaUpload('empty.png', 'image/png', new Uint8Array())).toThrow('invalid_upload');
    expect(() => inspectMediaUpload('file.bin', 'application/octet-stream', new Uint8Array([1, 2, 3]))).toThrow('unsupported_content');
  });

  it('rejects remote media targets that resolve to local addresses', async () => {
    await expect(fetchRemoteImage('http://127.0.0.1/image.png')).rejects.toThrow('unsafe_remote_url');
  });
});
