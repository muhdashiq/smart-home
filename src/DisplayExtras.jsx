import React, { useEffect, useRef, useState } from 'react';
import { householdDate, householdRequest, readStorage, saveStorage } from './household';

const cacheKey = 'home-display-cached-board';

function readBoard(screenId) {
  const cached = readStorage(cacheKey);
  return cached?.screenId === screenId && cached.board?.screen ? cached : null;
}

function cacheBoard(snapshot) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(snapshot));
  } catch {
    // Some TV browsers have small quotas. Keep the schedule and settings even without photos.
    saveStorage(cacheKey, { ...snapshot, board: { ...snapshot.board, photos: [] } });
  }
}

export function useDisplayBoard(screenId) {
  const [snapshot, setSnapshot] = useState(() => readBoard(screenId));
  const [stale, setStale] = useState(false);
  const [locked, setLocked] = useState(false);
  const revision = useRef(-1);

  useEffect(() => {
    let active = true;
    let busy = false;
    function refresh() {
      if (busy) return;
      busy = true;
      const query = 'display?screen=' + encodeURIComponent(screenId) + '&since=' + revision.current;
      householdRequest(query).then((result) => {
        if (!active) return;
        if (!result.unchanged) {
          revision.current = result.revision;
          const next = { screenId, board: result, syncedAt: Date.now() };
          setSnapshot(next);
          if (result.screen) cacheBoard(next);
          else clearCache();
        }
        setLocked(false);
        setStale(false);
      }).catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          revision.current = -1;
          setSnapshot(null);
          clearCache();
          setLocked(true);
          setStale(false);
          return;
        }
        setStale(true);
      }).finally(() => { busy = false; });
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
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [screenId]);

  return { board: snapshot?.board, syncedAt: snapshot?.syncedAt, stale, locked };
}

export function useScreenSlide(settings, photoCount) {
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
    if (slides.length < 2) return undefined;
    const timer = window.setInterval(() => setPosition((index) => (index + 1) % slides.length), settings.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [views, settings.seconds, slides.length]);

  return slides[position % slides.length];
}

export function DueBoard({ board, now, timeZone }) {
  const today = householdDate(timeZone, now);
  const due = (board?.tasks || []).filter((task) => task.due <= today);
  due.sort((first, second) => first.due.localeCompare(second.due));
  return <section className="panel due-board" aria-labelledby="due-heading">
    <h2 id="due-heading">Tasks due</h2>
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
