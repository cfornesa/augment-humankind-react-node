import { describe, expect, it } from 'vitest';
import { isSupportedPieceEngine, requirePieceEngine, resolvePieceEngine } from '../src/piece-engine.js';

describe('piece engine resolution', () => {
  it('honors supported explicit engines', () => {
    expect(resolvePieceEngine({ engine: 'THREE', htmlCode: '<main />' }).engine).toBe('three');
  });

  it('infers legacy source deterministically', () => {
    expect(resolvePieceEngine({ engine: null, htmlCode: '<a-scene></a-scene>' }).engine).toBe('aframe');
    expect(resolvePieceEngine({ engine: 'custom', generatedCode: 'const mesh = new THREE.Mesh();' }).engine).toBe('three');
    expect(resolvePieceEngine({ engine: null, generatedCode: 'function setup(){ createCanvas(100,100); }' }).engine).toBe('p5');
  });

  it('surfaces ambiguous legacy source instead of guessing', () => {
    expect(resolvePieceEngine({ htmlCode: '<svg></svg>', generatedCode: 'const x = THREE.Mesh;' }).status).toBe('ambiguous');
    expect(resolvePieceEngine({ engine: 'custom', htmlCode: '<main></main>' }).engine).toBeNull();
  });

  it('rejects unsupported new write engines', () => {
    expect(isSupportedPieceEngine('custom')).toBe(false);
    expect(() => requirePieceEngine(undefined)).toThrow();
    expect(requirePieceEngine('c2_interactive')).toBe('c2_interactive');
  });
});
