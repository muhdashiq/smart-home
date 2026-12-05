import React, { useEffect, useRef, useState } from 'react';
import { householdDate, householdRequest, readStorage, saveStorage } from './household';

const cacheKey = 'home-display-cached-board';

function readBoard(screenId) {
  const cached = readStorage(cacheKey);
  return cached?.screenId === screenId && cached.board?.screen ? cached : null;
}

function cacheBoard(snapshot) {
  const saved = { ...snapshot, actions: snapshot.actions.filter(({ kind }) => kind !== 'reload') };
  try {
    localStorage.setItem(cacheKey, JSON.stringify(saved));
  } catch {
    // Some TV browsers have small quotas. Keep the schedule and settings even without photos.
    saveStorage(cacheKey, { ...saved, board: { ...saved.board, photos: [] } });
  }
}

export function useDisplayBoard(screenId, report, preview = false) {
  const [snapshot, setSnapshot] = useState(() => preview ? null : readBoard(screenId));
  const current = useRef(snapshot);
  const [stale, setStale] = useState(false);
  const [locked, setLocked] = useState(false);
  const revision = useRef(-1);

  useEffect(() => {
    let active = true;
    let busy = false;
    let legacy = preview;
    async function refresh() {
      if (busy) return;
      busy = true;
      const query = 'display?screen=' + encodeURIComponent(screenId) + '&since=' + revision.current;
      try {
        let result;
        if (!legacy) {
          try {
            result = await householdRequest('display-sync', 'POST', {
              screen: screenId, since: revision.current, profile: current.current?.board?.screen?.id,
              photoOverride: current.current?.photoOverride, ...report.current,
            });
          } catch (error) {
            if (error.status !== 404) throw error;
            legacy = true;
          }
        }
        if (legacy) result = await householdRequest(query);
        if (!active) return;
        const { actions = [], photoOverride = false, ...board } = result;
        const previous = current.current;
        if (!result.unchanged) {
          revision.current = result.revision;
        }
        if (!result.unchanged || (previous && JSON.stringify(actions) !== JSON.stringify(previous.actions || []))) {
          const next = result.unchanged ? { ...previous, actions, photoOverride }
            : { screenId, board, actions, photoOverride, syncedAt: Date.now() };
          current.current = next;
          setSnapshot(next);
          if (next.board.screen && !preview) cacheBoard(next);
          else if (!preview) clearCache();
        }
        setLocked(false);
        setStale(false);
      } catch (error) {
        if (!active) return;
        if (error.status === 401) {
          revision.current = -1;
          current.current = null;
          setSnapshot(null);
          if (!preview) clearCache();
          setLocked(true);
          setStale(false);
          return;
        }
        setStale(true);
      } finally {
        busy = false;
      }
    }

    function clearCache() {
      try {
        localStorage.removeItem(cacheKey);
      } catch {
        // This browser does not provide writable local storage.
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    function refreshWhenVisible() {
      if (!document.hidden) refresh();
    }
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [screenId, report, preview]);

  return { board: snapshot?.board, actions: snapshot?.actions, syncedAt: snapshot?.syncedAt, stale, locked };
}

export function useScreenSlide(settings, photoCount, paused) {
  const [position, setPosition] = useState(0);
  const photoSlots = Math.max(1, photoCount);
  const views = settings.views.join(',');
  const slides = settings.views.flatMap((name) =>
    name === 'photos'
      ? Array.from({ length: photoSlots }, (_, photoIndex) => ({ name, photoIndex }))
      : [{ name }],
  );

  useEffect(() => {
    setPosition(0);
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setPosition((index) => (index + 1) % slides.length), settings.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [paused, views, settings.seconds, slides.length]);

  return slides[position % slides.length];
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
