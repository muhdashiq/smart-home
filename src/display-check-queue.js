import { householdRequest, readStorage } from './household';

const prefix = 'home-display-check:';
const maximumAge = 72 * 60 * 60 * 1000;

export function queuedChecks(deviceId, screen) {
  if (!deviceId || !screen) return [];
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix)).flatMap(key => {
      const entry = readStorage(key);
      if (!entry || Date.now() - entry.at > maximumAge) {
        localStorage.removeItem(key);
        return [];
      }
      return entry.deviceId === deviceId && entry.screen === screen ? [entry] : [];
    });
  } catch { return []; }
}

export function queueCheck(input) {
  // Reserve a separate key per operation so a second check cannot replace the first one.
  localStorage.setItem(prefix + input.operation, JSON.stringify({ ...input, at: Date.now() }));
  window.dispatchEvent(new Event('display-queue-changed'));
}

export async function flushChecks(deviceId, screen) {
  const entries = queuedChecks(deviceId, screen);
  let saved = false;
  for (const { at, ...input } of entries) {
    try {
      await householdRequest('display-check', 'POST', input);
      saved = true;
    } catch (error) {
      if (!error.status || error.status >= 500) break;
    }
    // An undo can replace the queued value while the request is in flight.
    const key = prefix + input.operation;
    if (readStorage(key)?.completed === input.completed) {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event('display-queue-changed'));
    }
  }
  return saved;
}
