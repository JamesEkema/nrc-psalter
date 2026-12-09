export function keepScreenAwake(): () => void {
  const wakeLock = globalThis.navigator?.wakeLock;
  if (!wakeLock) return () => {};

  let lock: WakeLockSentinel | undefined;
  let requestId = 0;

  const release = () => {
    requestId++;
    if (lock && !lock.released) void lock.release();
    lock = undefined;
  };

  const update = async () => {
    if (document.visibilityState !== 'visible') {
      release();
      return;
    }
    if (lock && !lock.released) return;

    const id = ++requestId;
    try {
      const granted = await wakeLock.request('screen');
      // Playback or visibility can change while the browser is granting the lock.
      if (id !== requestId || document.visibilityState !== 'visible') await granted.release();
      else lock = granted;
    } catch {
      // A browser or power policy can deny the lock. Playback can continue.
    }
  };

  document.addEventListener('visibilitychange', update);
  void update();
  return () => {
    document.removeEventListener('visibilitychange', update);
    release();
  };
}
