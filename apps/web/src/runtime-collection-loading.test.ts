import assert from 'node:assert/strict';
import test from 'node:test';
import { CollectionRequestError, loadRuntimeCollection, type JsonReader } from './runtime-collection-loading.js';

type Piece = { id: number; title: string };
type PlatformCollection = { slug: string; name: string; items: Array<{ itemType: string; itemId: number; sortOrder: number }> };
type NativeCollection = { slug: string; name: string };

const platform: PlatformCollection = {
  slug: 'painful-growth-mistral-vibe',
  name: 'Painful Growth',
  items: [
    { itemType: 'art_piece', itemId: 4, sortOrder: 4 },
    { itemType: 'art_piece', itemId: 1, sortOrder: 1 },
    { itemType: 'art_piece', itemId: 3, sortOrder: 3 },
    { itemType: 'art_piece', itemId: 2, sortOrder: 2 },
  ],
};

function reader(respond: (path: string) => unknown | Error, requests: string[]): JsonReader {
  return async <T>(path: string) => {
    requests.push(path);
    const response = respond(path);
    if (response instanceof Error) throw response;
    return response as T;
  };
}

test('platform collection loads its ordered four-piece label projection without public-shell reads', async () => {
  const requests: string[] = [];
  const result = await loadRuntimeCollection<PlatformCollection, NativeCollection, Piece>(platform.slug, reader((path) => {
    if (path === `/api/collections/${platform.slug}`) return { collection: platform };
    const id = Number(path.match(/\/api\/art-pieces\/(\d+)/u)?.[1]);
    return { piece: { id, title: `Piece ${id}` } };
  }, requests));

  assert.equal(result.collection?.name, 'Painful Growth');
  assert.deepEqual(result.pieces.map((piece) => piece.id), [4, 1, 3, 2]);
  assert.equal(result.unavailableName, null);
  assert.deepEqual(requests, ['/api/collections/painful-growth-mistral-vibe', '/api/art-pieces/4', '/api/art-pieces/1', '/api/art-pieces/3', '/api/art-pieces/2']);
  assert.equal(requests.some((path) => /^\/api\/(?:site|navigation|pages|posts|categories|exhibits)/u.test(path)), false);
});

test('a platform 404 falls back once to the established native collection stage', async () => {
  const requests: string[] = [];
  const result = await loadRuntimeCollection<PlatformCollection, NativeCollection, Piece>('historic-liberation', reader((path) => {
    if (path === '/api/collections/historic-liberation') return new CollectionRequestError('not_found', 404);
    if (path === '/api/exhibit-collections/historic-liberation') return { collection: { slug: 'historic-liberation', name: 'Historic Liberation' } };
    throw new Error(`unexpected request ${path}`);
  }, requests));

  assert.equal(result.collection, null);
  assert.equal(result.nativeCollection?.name, 'Historic Liberation');
  assert.equal(result.unavailableName, null);
  assert.deepEqual(requests, ['/api/collections/historic-liberation', '/api/exhibit-collections/historic-liberation']);
});

test('both collection repositories returning 404 produce a retryable unavailable result', async () => {
  const requests: string[] = [];
  const result = await loadRuntimeCollection<PlatformCollection, NativeCollection, Piece>('missing-collection', reader(() => new CollectionRequestError('not_found', 404), requests));

  assert.equal(result.collection, null);
  assert.equal(result.nativeCollection, null);
  assert.equal(result.unavailableName, 'missing-collection');
  assert.deepEqual(requests, ['/api/collections/missing-collection', '/api/exhibit-collections/missing-collection']);
});

test('a platform 500 or network failure never probes the native collection endpoint', async () => {
  for (const failure of [new CollectionRequestError('server_error', 500), new Error('network failed')]) {
    const requests: string[] = [];
    const result = await loadRuntimeCollection<PlatformCollection, NativeCollection, Piece>('unavailable-collection', reader(() => failure, requests));
    assert.equal(result.unavailableName, 'unavailable-collection');
    assert.deepEqual(requests, ['/api/collections/unavailable-collection']);
  }
});

test('missing required stage-label data preserves the platform collection name for recovery', async () => {
  const requests: string[] = [];
  const result = await loadRuntimeCollection<PlatformCollection, NativeCollection, Piece>(platform.slug, reader((path) => {
    if (path === `/api/collections/${platform.slug}`) return { collection: platform };
    if (path === '/api/art-pieces/3') return new CollectionRequestError('not_found', 404);
    const id = Number(path.match(/\/api\/art-pieces\/(\d+)/u)?.[1]);
    return { piece: { id, title: `Piece ${id}` } };
  }, requests));

  assert.equal(result.collection?.name, 'Painful Growth');
  assert.deepEqual(result.pieces, []);
  assert.equal(result.unavailableName, 'Painful Growth');
  assert.equal(requests.includes('/api/exhibit-collections/painful-growth-mistral-vibe'), false);
});
