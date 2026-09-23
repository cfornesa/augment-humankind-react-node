import { buildZipArchive, type ArchiveFile } from './archive.js';

export type ArtifactMedia = {
  id: number;
  filename: string;
  mimeType: string;
  data: Uint8Array;
  sourcePaths: string[];
};

export type PieceArtifact = {
  id: number;
  title: string;
  versionNumber: number;
  engine?: string | null;
  /** Public capability contract for the stored-piece runtime. */
  cameraOverlay?: boolean;
  /** Public regular-surface hand steering capability. */
  handControl?: boolean;
  /** Public camera placement contract for the stored-piece runtime. */
  cameraPlacement?: 'background' | 'overlay';
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
  media: ArtifactMedia[];
};

function safeFilename(filename: string, fallback: string): string {
  const cleaned = filename.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function rewriteMediaReferences(source: string, replacements: Map<string, string>): string {
  let result = source;
  for (const [from, to] of replacements) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`${escaped}(?![0-9])`, 'g'), to);
  }
  return result;
}

export function pieceArtifactFiles(piece: PieceArtifact, pathPrefix = ''): ArchiveFile[] {
  const replacements = new Map<string, string>();
  const mediaFiles: ArchiveFile[] = [];
  const usedPaths = new Set<string>();
  const prefix = pathPrefix ? `${pathPrefix.replace(/\/+$/g, '')}/` : '';
  for (const media of piece.media) {
    const path = `${prefix}assets/media-${media.id}-${safeFilename(media.filename, 'asset')}`;
    if (usedPaths.has(path)) throw new Error('duplicate_archive_path');
    usedPaths.add(path);
    mediaFiles.push({ path, data: media.data });
    const localPath = path;
    for (const sourcePath of media.sourcePaths) replacements.set(sourcePath, localPath);
  }

  return [
    {
      path: `${prefix}index.html`,
      data: rewriteMediaReferences(piece.htmlCode, replacements),
    },
    {
      path: `${prefix}style.css`,
      data: rewriteMediaReferences(piece.cssCode, replacements),
    },
    {
      path: `${prefix}script.js`,
      data: rewriteMediaReferences(piece.generatedCode, replacements),
    },
    {
      path: `${prefix}README.txt`,
      data: `Piece: ${piece.title}\nVersion: ${piece.versionNumber}\nEntry point: index.html\n`,
    },
    ...mediaFiles,
  ];
}

/** Assemble a complete, self-contained piece bundle without database or HTTP side effects. */
export function buildPieceArtifactArchive(piece: PieceArtifact): Buffer {
  return buildZipArchive(pieceArtifactFiles(piece));
}

/** Assemble multiple complete pieces under isolated paths in one collection bundle. */
export function buildCollectionArtifactArchive(
  collectionName: string,
  pieces: PieceArtifact[],
  extraFiles: ArchiveFile[] = [],
): Buffer {
  if (pieces.length === 0) throw new Error('empty_collection_archive');
  const files: ArchiveFile[] = [{
    path: 'README.txt',
    data: `Collection: ${collectionName}\nPieces: ${pieces.length}\n`,
  }];
  files.push(...extraFiles);
  for (const piece of pieces) {
    files.push(...pieceArtifactFiles(piece, `pieces/${piece.id}`));
  }
  return buildZipArchive(files);
}
