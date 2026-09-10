export class CollectionRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'CollectionRequestError';
  }
}

export type RuntimeCollectionItem = { itemType: string; itemId: number; sortOrder: number };
export type RuntimePlatformCollection = { slug: string; name: string; items?: RuntimeCollectionItem[] };
export type RuntimeNativeCollection = { slug: string; name: string };
export type RuntimePiece = { id: number };
export type RuntimeCollectionLoad<Collection extends RuntimePlatformCollection, NativeCollection extends RuntimeNativeCollection, Piece extends RuntimePiece> = {
  collection: Collection | null;
  nativeCollection: NativeCollection | null;
  pieces: Piece[];
  unavailableName: string | null;
};

export type JsonReader = <T>(path: string) => Promise<T>;

// Isolated collection runtimes have a primary read and a narrow label
// projection. Public-shell reads are intentionally absent from this boundary.
export async function loadRuntimeCollection<Collection extends RuntimePlatformCollection, NativeCollection extends RuntimeNativeCollection, Piece extends RuntimePiece>(slug: string, getJson: JsonReader): Promise<RuntimeCollectionLoad<Collection, NativeCollection, Piece>> {
  let collection: Collection;
  try {
    collection = (await getJson<{ collection: Collection }>(`/api/collections/${slug}`)).collection;
  } catch (error) {
    if (!(error instanceof CollectionRequestError) || error.status !== 404) {
      return { collection: null, nativeCollection: null, pieces: [], unavailableName: slug };
    }
    try {
      const nativeCollection = (await getJson<{ collection: NativeCollection }>(`/api/exhibit-collections/${slug}`)).collection;
      return { collection: null, nativeCollection, pieces: [], unavailableName: null };
    } catch {
      return { collection: null, nativeCollection: null, pieces: [], unavailableName: slug };
    }
  }

  const pieceIds = [...new Set((collection.items || [])
    .filter((item) => item.itemType === 'art_piece')
    .map((item) => item.itemId))];
  try {
    const pieces = await Promise.all(pieceIds.map(async (id) => (await getJson<{ piece: Piece }>(`/api/art-pieces/${id}`)).piece));
    return { collection, nativeCollection: null, pieces, unavailableName: null };
  } catch {
    return { collection, nativeCollection: null, pieces: [], unavailableName: collection.name || slug };
  }
}
