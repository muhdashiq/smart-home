import React, { useEffect, useRef, useState } from 'react';
import { householdDate, householdRequest, readStorage, saveStorage } from './household';

import { availableBoardTarget } from './profile-boards';
import { migrateThemeSettings } from './themes';
import { sharedDisplayPhoto, upgradeScreenLayout } from './display-settings';
import { subscribeChanges } from './live-changes';
import { flushChecks } from './display-check-queue';

const previousCacheKey = 'home-display-cached-board';
const cacheKey = 'home-display-cached-board-v2';
const offlineLifetime = 72 * 60 * 60 * 1000;
const cacheHeartbeat = 60000;

function cacheIsCurrent(snapshot) {
  return Date.now() - (snapshot?.verifiedAt || snapshot?.syncedAt || 0) < offlineLifetime;
}

function readBoard(screenId) {
  const cached = readStorage(cacheKey) || readStorage(previousCacheKey);
  if (!cached) return null;
  if (!cacheIsCurrent(cached)) { clearCache(); return null; }
  if (cached.screenId !== screenId || !cached.board?.screen) return null;
  const layout = upgradeScreenLayout(cached.board.screen);
  const screen = migrateThemeSettings(layout);
  const photos = cached.board.photos || [];
  const allowedPhotos = photos.filter(sharedDisplayPhoto);
  if (screen === cached.board.screen && allowedPhotos.length === photos.length) return cached;
  const layoutChanged = layout !== cached.board.screen;
  const upgraded = { ...cached, board: { ...cached.board, screen, photos: allowedPhotos }, actions:cached.actions || [] };
  if (layoutChanged) {
    const keepPhotos = screen.customViews?.some(v => screen.views.includes(v.id) && v.widgets.some(w => w.type === 'photos' || w.type === 'artwall'));
    if (!keepPhotos && !screen.theme?.endsWith(':photo')) upgraded.board.photos = [];
    upgraded.actions = upgraded.actions.filter(action => !['view', 'presenceView'].includes(action.kind) || availableBoardTarget(screen, action.value));
    upgraded.photoOverride = false;
  }
  cacheBoard(upgraded, !layoutChanged);
  return upgraded;
}

function clearCache() {
  try {
    localStorage.removeItem(cacheKey);
    localStorage.removeItem(previousCacheKey);
  } catch {
    // Some TV browsers do not provide writable storage.
  }
}

function cacheBoard(snapshot, preserveExisting = false) {
  const saved = { ...snapshot, actions: snapshot.actions.filter(({ kind, content }) =>
    kind !== 'reload' && !kind.startsWith('presence') && !content?.temporary) };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(saved));
    localStorage.removeItem(previousCacheKey);
  } catch {
    // Some TV browsers have small quotas. Keep the schedule and settings even without photos.
    if (!preserveExisting) saveStorage(cacheKey, { ...saved, board: { ...saved.board, photos: [] } });
  }
}

export function useDisplayBoard(screenId, report, preview = false, previewDevice = '') {
  const [snapshot, setSnapshot] = useState(() => preview ? null : readBoard(screenId));
  const current = useRef(snapshot);
  const hadPairedDevice = useRef(Boolean(snapshot?.deviceId));
  const [stale, setStale] = useState(() => navigator.onLine === false);
  const [synced, setSynced] = useState(false);
  const [pairingReason, setPairingReason] = useState(null);
  const revision = useRef(-1);

  useEffect(() => {
    let active = true;
    let busy = false;
    let again = false;
    let legacy = preview;
    let unsubscribe;
    async function refresh() {
      if (busy) { again = true; return; }
      busy = true;
      const query = 'display?screen=' + encodeURIComponent(screenId) + '&since=' + revision.current;
      try {
        let result;
        if (!legacy) {
          try {
            result = await householdRequest('display-sync', 'POST', {
              screen: screenId, since: revision.current, profile: current.current?.board?.screen?.id,
              appearanceRevision: current.current?.board?.appearanceRevision,
              photoOverride: current.current?.photoOverride, ...report.current,
            });
          } catch (error) {
            if (error.status !== 404) throw error;
            legacy = true;
          }
        }
        if (legacy) {
          result = preview && previewDevice
            ? await householdRequest('display-preview?device=' + encodeURIComponent(previewDevice))
            : await householdRequest(query);
        }
        if (!active) return;
        const { actions = [], photoOverride = false, canCheck = false, deviceId = '', transport, ...board } = result;
        if (deviceId) hadPairedDevice.current = true;
        const previous = current.current;
        if (!result.unchanged) {
          revision.current = result.revision;
        }
        const authorizationChanged = previous && (canCheck !== previous.canCheck || deviceId !== previous.deviceId);
        const heartbeatDue = previous && Date.now() - (previous.verifiedAt || 0) > cacheHeartbeat;
        const actionsChanged = previous && JSON.stringify(actions) !== JSON.stringify(previous.actions || []);
        if (!result.unchanged || authorizationChanged || heartbeatDue || actionsChanged) {
          const next = result.unchanged ? { ...previous, actions, photoOverride, canCheck, deviceId }
            : { screenId, board, actions, photoOverride, canCheck, deviceId, syncedAt: Date.now() };
          next.verifiedAt = Date.now();
          current.current = next;
          setSnapshot(next);
          if (next.board.screen && !preview) cacheBoard(next);
          else if (!preview) clearCache();
        }
        if (transport && !unsubscribe) unsubscribe = subscribeChanges(transport, refresh);
        setPairingReason(null);
        setSynced(true);
        setStale(false);
        if (!preview && canCheck && await flushChecks(deviceId, current.current?.board?.screen?.id)) again = true;
      } catch (error) {
        if (!active) return;
        if (error.status === 401 || error.status === 403 || (preview && error.status === 404)) {
          unsubscribe?.();
          unsubscribe = null;
          revision.current = -1;
          setPairingReason(hadPairedDevice.current ? 'unpaired' : 'setup');
          current.current = null;
          setSnapshot(null);
          if (!preview) clearCache();
          setStale(false);
          return;
        }
        if (current.current && !cacheIsCurrent(current.current)) {
          revision.current = -1;
          current.current = null;
          setSnapshot(null);
          if (!preview) clearCache();
        }
        setStale(true);
      } finally {
        busy = false;
        if (active && again) { again = false; refresh(); }
      }
    }

    refresh();
    window.addEventListener('home-display-refresh', refresh);
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    function refreshWhenVisible() {
      if (!document.hidden) refresh();
    }
    return () => {
      active = false;
      unsubscribe?.();
      window.removeEventListener('home-display-refresh', refresh);
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [screenId, report, preview, previewDevice]);

  // Only use the saved assignment on startup when the server cannot be reached.
  const visible = synced || stale ? snapshot : null;
  return { board: visible?.board, actions: visible?.actions, canCheck: visible?.canCheck, deviceId: visible?.deviceId, syncedAt: visible?.syncedAt, stale, pairingReason };
}

export function useScreenSlide(settings, paused) {
  const [position, setPosition] = useState(0);
  const views = settings.views.join(',');
  const slides = settings.views;
  useEffect(() => {
    setPosition(0);
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setPosition((index) => (index + 1) % slides.length), settings.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [paused, views, settings.seconds, slides.length]);

  const move = React.useCallback(step => setPosition(index => (index + step + slides.length) % slides.length), [slides.length]);
  return { name: slides[position % slides.length], move };

}

export function DueBoard({ board, now, timeZone }) {
  const today = householdDate(timeZone, now);
  const due = (board?.tasks || []).filter((task) => task.due <= today);
  due.sort((first, second) => first.due.localeCompare(second.due));
  return <section className="panel due-board" aria-label="Tasks due">
    <h2>Tasks due</h2>
    {due.length === 0 ? <p>Nothing due on this display.</p> : <ul>
      {due.slice(0, 6).map((task) => <li key={task.id}>
        <strong>{task.title}</strong>
        <span>{[board.people.find((person) => person.id === task.personId)?.name,
          task.due === today ? 'Today' : 'Overdue'].filter(Boolean).join(' · ')}</span>
      </li>)}
    </ul>}
  </section>;
}

export function PhotoFrame({ photo }) {
  if (!photo) return <section className="panel photo-frame empty-photo"><h2>Photo frame</h2><p>Add a photo in Planner to show it here.</p></section>;
  return <figure className="panel photo-frame"><img src={photo.image} alt={photo.caption || 'Household photo'} />
    {photo.caption && <figcaption>{photo.caption}</figcaption>}
  </figure>;
}
