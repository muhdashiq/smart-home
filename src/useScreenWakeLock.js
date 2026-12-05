import { useEffect } from 'react';

export function useScreenWakeLock(enabled) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return undefined;
    let active = true;
    let pending = false;
    let lock;

    async function acquire() {
      if (pending || lock || document.hidden) return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (!active || document.hidden) {
          await next.release();
          return;
        }
        lock = next;
        next.addEventListener('release', () => { if (lock === next) lock = undefined; });
      } catch {
        // The device can decline a screen wake lock based on its current power settings.
      } finally {
        pending = false;
      }
    }

    acquire();
    document.addEventListener('visibilitychange', acquire);
    window.addEventListener('focus', acquire);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', acquire);
      window.removeEventListener('focus', acquire);
      lock?.release().catch(() => {});
    };
  }, [enabled]);
}
