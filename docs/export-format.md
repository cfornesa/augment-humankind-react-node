# Artifact export boundary

The rewrite’s piece and collection exports must preserve the complete artifact
rather than only a preview. An export may include HTML, CSS, JavaScript, image
files, 3D models, audio, and other referenced assets from the selected current
or explicitly requested non-draft version.

`apps/api/src/archive.ts` provides the first implementation primitive: a
deterministic ZIP builder with sorted paths, stored binary entries, duplicate
path rejection, traversal/absolute-path rejection, and bounded file/count
limits. `apps/api/src/artifact-export.ts` assembles a selected piece version
into that archive, rewrites same-origin media references in HTML, CSS, and
JavaScript to local archive paths, and preserves binary bytes. The local test
fixture covers image, audio, and GLB assets across those source types.
`PublicReadRepository.pieceArtifact()` connects
that assembly to the live schema through read-only queries.
`PublicReadRepository.collectionArtifact()` packages all active art-piece
items and standalone collection media assets under isolated archive paths.

The remaining export work must resolve unsupported collection item types and
continue verifying media byte fidelity. Binary media HTTP access remains a
separate access-boundary decision.

The dedicated public download routes are `/pieces/{id}/download` and
`/collections/{slug}/download`. They return ZIP attachments assembled from
the read-only repository boundary, with safe filenames and no wildcard CORS.
The ordinary binary media URL policy remains separate.

The live read-only audit currently reports only `art_piece` collection items
(25 rows), so all present collection items are included by the current
assembler. Future item types must be added as explicit archive mappings before
they can be treated as complete.
