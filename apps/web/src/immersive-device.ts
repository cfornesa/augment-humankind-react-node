export type ImmersiveTrack = {
  addEventListener: (type: 'ended', listener: () => void, options?: { once?: boolean }) => void;
  removeEventListener: (type: 'ended', listener: () => void) => void;
  stop: () => void;
};

export type ImmersiveStream = { getTracks: () => ImmersiveTrack[] };

export type DeviceAvailability = 'available' | 'insecure' | 'unavailable';

export function deviceAvailability(isSecureContext: boolean, hasMediaDevices: boolean): DeviceAvailability {
  if (!isSecureContext) return 'insecure';
  return hasMediaDevices ? 'available' : 'unavailable';
}

export function permissionFailure(errorName: string | undefined): 'denied' | 'unavailable' {
  return errorName === 'NotAllowedError' || errorName === 'SecurityError' ? 'denied' : 'unavailable';
}

export function bindStreamLifecycle(stream: ImmersiveStream, onEnded: () => void): () => void {
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    stream.getTracks().forEach((track) => {
      track.removeEventListener('ended', handleEnded);
      track.stop();
    });
  };
  const handleEnded = () => {
    release();
    onEnded();
  };
  stream.getTracks().forEach((track) => track.addEventListener('ended', handleEnded, { once: true }));
  return release;
}
