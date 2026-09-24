import { describe, expect, it } from 'vitest';
import { buildCollectionArtifactArchive, buildPieceArtifactArchive, standalonePieceArtifactFiles } from '../src/artifact-export.js';

describe('buildPieceArtifactArchive', () => {
  it('includes complete source files and rewrites referenced binary assets', () => {
    const archive = buildPieceArtifactArchive({
      id: 123,
      title: 'Demo piece',
      versionNumber: 2,
      engine: 'p5',
      htmlCode: '<img src="/image/9"><audio src="/media/10"></audio><main></main>',
      cssCode: 'main { background: url(/api/media-assets/11); }',
      generatedCode: "load('/image/9'); play('/media/10');",
      media: [
        {
          id: 9,
          filename: 'texture.png',
          mimeType: 'image/png',
          data: new Uint8Array([137, 80, 78, 71]),
          sourcePaths: ['/image/9'],
        },
        {
          id: 10,
          filename: 'sound.ogg',
          mimeType: 'audio/ogg',
          data: new Uint8Array([79, 103, 103, 83]),
          sourcePaths: ['/media/10'],
        },
        {
          id: 11,
          filename: 'model.glb',
          mimeType: 'model/gltf-binary',
          data: new Uint8Array([103, 108, 84, 70]),
          sourcePaths: ['/api/media-assets/11'],
        },
      ],
    });

    const text = archive.toString('utf8');
    expect(text).toContain('index.html');
    expect(text).toContain('style.css');
    expect(text).toContain('script.js');
    expect(text).toContain('README.txt');
    expect(text).toContain('assets/media-9-texture.png');
    expect(text).toContain('assets/media-10-sound.ogg');
    expect(text).toContain('assets/media-11-model.glb');
    expect(text).not.toContain('/image/9');
    expect(text).not.toContain('/media/10');
    expect(text).not.toContain('/api/media-assets/11');
    expect(archive.includes(Buffer.from([137, 80, 78, 71]))).toBe(true);
    expect(archive.includes(Buffer.from([79, 103, 103, 83]))).toBe(true);
    expect(archive.includes(Buffer.from([103, 108, 84, 70]))).toBe(true);
  });

  it('isolates every piece when building a collection archive', () => {
    const archive = buildCollectionArtifactArchive('Selected work', [
      {
        id: 1,
        title: 'One',
        versionNumber: 1,
        engine: 'p5',
        htmlCode: '<main>one<img src="/image/21"></main>',
        cssCode: '',
        generatedCode: '',
        media: [{ id: 21, filename: 'one.png', mimeType: 'image/png', data: new Uint8Array([1, 2, 3]), sourcePaths: ['/image/21'] }],
      },
      {
        id: 2,
        title: 'Two',
        versionNumber: 3,
        engine: 'p5',
        htmlCode: '<main>two</main>',
        cssCode: '',
        generatedCode: '',
        media: [],
      },
    ], [{ path: 'assets/collection-media-7-reference.glb', data: new Uint8Array([1, 2, 3]) }]);

    const text = archive.toString('utf8');
    expect(text).toContain('pieces/1/index.html');
    expect(text).toContain('pieces/2/index.html');
    expect(text).toContain('Collection: Selected work');
    expect(text).toContain('assets/collection-media-7-reference.glb');
    expect(text).toContain('pieces/1/assets/media-21-one.png');
    expect(text).toContain('src="pieces/1/assets/media-21-one.png"');
    expect(text).not.toContain('src="assets/media-21-one.png"');
  });

  it('does not rewrite a shorter asset id inside a longer asset path', () => {
    const archive = buildPieceArtifactArchive({
      id: 9,
      title: 'Boundary test',
      versionNumber: 1,
      engine: 'p5',
      htmlCode: '<img src="/image/9"><img src="/image/90">',
      cssCode: '',
      generatedCode: '',
      media: [{ id: 9, filename: 'one.png', mimeType: 'image/png', data: new Uint8Array([1]), sourcePaths: ['/image/9'] }],
    });
    const text = archive.toString('utf8');
    expect(text).toContain('src="assets/media-9-one.png"');
    expect(text).toContain('src="/image/90"');
  });

  it('ships the offline runtime and full toolset in the extracted entry document', () => {
    const files = standalonePieceArtifactFiles({
      id: 123,
      title: 'Portable piece',
      versionNumber: 1,
      engine: 'aframe',
      cameraOverlay: true,
      handControl: true,
      sonicParams: { enabled: true },
      htmlCode: '<a-scene></a-scene>',
      cssCode: '',
      generatedCode: '',
      media: [],
    });
    const index = String(files.find((file) => file.path === 'index.html')?.data);
    expect(index).toContain('Piece controls');
    expect(index).toContain('Show camera');
    expect(index).toContain('Steer the piece');
    expect(index).toContain("aria-label','Take screenshot'");
    expect(index).toContain("aria-label','Expand piece to fullscreen'");
    expect(index).toContain('portable-icon-button');
    expect(index).toContain('soundAllowed=true');
    expect(index).toContain("role','dialog'");
    expect(index).toContain('.portable-dialog-backdrop[hidden]{display:none}');
    expect(index).toContain("['Safe stopping'");
    expect(index).toContain("event.key==='Escape'");
    expect(index).toContain("window.__creatrSonicGesture?.resetView?.()");
    expect(index.indexOf("aria-label','Take screenshot'")).toBeLessThan(index.indexOf("aria-label','Piece controls'"));
    expect(index.indexOf("aria-label','Piece controls'")).toBeLessThan(index.indexOf("aria-label','Expand piece to fullscreen'"));
    expect(index.indexOf("aria-label','Expand piece to fullscreen'")).toBeLessThan(index.indexOf("aria-label','Show hand gesture guide'"));
    expect(index).toContain('cameraFeed.release');
    expect(index).not.toContain('stream.getTracks');
    expect(files.some((file) => file.path === 'runtime/piece-runtime.js')).toBe(true);
    expect(files.some((file) => file.path === 'runtime/mediapipe-hands/hand_landmarker.task')).toBe(true);
  });

  it('removes camera and steering controls from a non-camera export', () => {
    const files = standalonePieceArtifactFiles({
      id: 123,
      title: 'Non-camera piece',
      versionNumber: 1,
      engine: 'p5',
      cameraOverlay: false,
      handControl: false,
      htmlCode: '<main></main>',
      cssCode: '',
      generatedCode: '',
      media: [],
    });
    const index = String(files.find((file) => file.path === 'index.html')?.data);
    expect(index).toContain('cameraAllowed=false');
    expect(index).toContain('handAllowed=false');
    expect(index).toContain('"cameraOverlay":false');
    expect(index).toContain('"handControl":false');
    expect(index).toContain('if(soundAllowed||cameraAllowed||handAllowed)');
    expect(index).toContain('if(handAllowed){');
  });

  it('adds session-only visitor drawing controls to c2 interactive exports', () => {
    const files = standalonePieceArtifactFiles({
      id: 124,
      title: 'Interactive drawing piece',
      versionNumber: 1,
      engine: 'c2_interactive',
      cameraOverlay: false,
      handControl: false,
      htmlCode: '<canvas></canvas>',
      cssCode: '',
      generatedCode: '',
      media: [],
    });
    const index = String(files.find((file) => file.path === 'index.html')?.data);
    expect(index).toContain('drawingAllowed=true');
    expect(index).toContain('Pencil');
    expect(index).toContain('Brush');
    expect(index).toContain('Eraser');
    expect(index).toContain('Undo');
    expect(index).toContain('Redo');
    expect(index).toContain('Clear');
    expect(index).toContain('portable-drawing-overlay');
    expect(index).toContain('drawingFuture');
  });
});
