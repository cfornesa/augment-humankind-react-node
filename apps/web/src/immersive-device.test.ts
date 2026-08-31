import assert from 'node:assert/strict';
import test from 'node:test';
import { bindStreamLifecycle, deviceAvailability, permissionFailure } from './immersive-device.js';

test('classifies secure-context and media API fallback states', () => {
  assert.equal(deviceAvailability(false, true), 'insecure');
  assert.equal(deviceAvailability(true, false), 'unavailable');
  assert.equal(deviceAvailability(true, true), 'available');
});

test('classifies permission denial separately from unavailable failures', () => {
  assert.equal(permissionFailure('NotAllowedError'), 'denied');
  assert.equal(permissionFailure('SecurityError'), 'denied');
  assert.equal(permissionFailure('NotReadableError'), 'unavailable');
  assert.equal(permissionFailure(undefined), 'unavailable');
});

class FakeTrack {
  stopped = 0;
  private endedListeners = new Set<() => void>();
  addEventListener(type: 'ended', listener: () => void) { if (type === 'ended') this.endedListeners.add(listener); }
  removeEventListener(type: 'ended', listener: () => void) { if (type === 'ended') this.endedListeners.delete(listener); }
  stop() { this.stopped += 1; }
  end() { [...this.endedListeners].forEach((listener) => listener()); }
}

test('release stops every track and is idempotent', () => {
  const tracks = [new FakeTrack(), new FakeTrack()];
  const release = bindStreamLifecycle({ getTracks: () => tracks }, () => undefined);
  release(); release();
  assert.deepEqual(tracks.map((track) => track.stopped), [1, 1]);
});

test('an ended track releases the complete stream and notifies once', () => {
  const tracks = [new FakeTrack(), new FakeTrack()];
  let ended = 0;
  bindStreamLifecycle({ getTracks: () => tracks }, () => { ended += 1; });
  tracks[0].end(); tracks[0].end();
  assert.deepEqual(tracks.map((track) => track.stopped), [1, 1]);
  assert.equal(ended, 1);
});
