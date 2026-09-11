import { BufferAttribute } from '../three.module.js';

// Keep the one GLTFLoader helper used by the bundled runtime local to the
// opaque frame. This avoids a bare `three` import and keeps the published
// module graph self-contained.
export function toTrianglesDrawMode(geometry, drawMode) {
  if (drawMode !== 4 && drawMode !== 5) {
    throw new Error('Can only convert triangle strip or triangle fan geometry.');
  }
  const index = geometry.getIndex();
  const indices = index ? index.array : Array.from({ length: geometry.attributes.position.count }, (_, i) => i);
  const output = [];
  if (drawMode === 4) {
    for (let i = 0; i + 2 < indices.length; i += 1) {
      if (i % 2 === 0) output.push(indices[i], indices[i + 1], indices[i + 2]);
      else output.push(indices[i + 1], indices[i], indices[i + 2]);
    }
  } else {
    for (let i = 1; i + 1 < indices.length; i += 1) output.push(indices[0], indices[i], indices[i + 1]);
  }
  const attribute = new BufferAttribute(new (indices.constructor)(output), 1);
  geometry.setIndex(attribute);
  geometry.clearGroups();
  return geometry;
}
