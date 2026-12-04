import React, { useEffect, useRef, useState } from 'react';
import { householdDate, householdRequest, readStorage, saveStorage } from './household';

export const defaultScreen = {
  widgets: ['clock', 'event', 'current', 'forecast'],
  views: ['today'],
  seconds: 25,
  large: false,
};

const views = [['today', 'Today'], ['tasks', 'Tasks due'], ['photos', 'Photo frame']];
const widgets = [['clock', 'Clock'], ['event', 'Next family event'], ['current', 'Current weather'], ['forecast', 'Upcoming weather']];

export function useDisplayBoard() {
  const [board, setBoard] = useState(null);
  const [stale, setStale] = useState(false);
  const revision = useRef(-1);

  useEffect(() => {
    let active = true;
    let busy = false;
    function refresh() {
      if (busy) return;
      busy = true;
      householdRequest('display?since=' + revision.current).then((result) => {
        if (!active) return;
        if (!result.unchanged) {
          revision.current = result.revision;
          setBoard(result);
        }
        setStale(false);
      }).catch(() => {
        if (active) setStale(true);
      }).finally(() => { busy = false; });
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
  }, []);

  return { board, stale };
}

export function useScreenSettings(paused, photoCount) {
  const [settings, setSettings] = useState(() => ({
    ...defaultScreen, ...readStorage('home-display-screen'),
  }));
  const [position, setPosition] = useState(0);
  const photoSlots = Math.max(1, photoCount);
  const slides = settings.views.flatMap((name) =>
    name === 'photos'
      ? Array.from({ length: photoSlots }, (_, photoIndex) => ({ name, photoIndex }))
      : [{ name }],
  );

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setPosition((index) => (index + 1) % slides.length), settings.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [paused, settings.seconds, slides.length]);

  return {
    settings,
    slide: slides[position % slides.length],
    update(next) {
      setSettings(next);
      setPosition(0);
      saveStorage('home-display-screen', next);
    },
  };
}

function ToggleList({ label, options, selected, onChange }) {
  return <fieldset className="screen-checks"><legend>{label}</legend>
    {options.map(([key, name]) => <label className="check-label" key={key}>
      <input type="checkbox" checked={selected.includes(key)}
        disabled={selected.length === 1 && selected.includes(key)} onChange={(event) => {
          const next = event.target.checked ? [...selected, key] : selected.filter((value) => value !== key);
          onChange(options.map(([value]) => value).filter((value) => next.includes(value)));
        }} />
      {name}
    </label>)}
  </fieldset>;
}

export function ScreenSettings({ value, onChange, onToggle }) {
  return <details className="screen-settings" onToggle={(event) => onToggle(event.currentTarget.open)}>
    <summary>Display settings</summary>
    <div className="settings-panel">
      <ToggleList label="Views to show" options={views} selected={value.views}
        onChange={(next) => onChange({ ...value, views: next })} />
      <ToggleList label="Widgets on Today" options={widgets} selected={value.widgets}
        onChange={(next) => onChange({ ...value, widgets: next })} />
      <label className="setting-duration">Time per view
        <select value={value.seconds} onChange={(event) => onChange({ ...value, seconds: Number(event.target.value) })}>
          {[10, 15, 25, 45, 60].map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
        </select>
      </label>
      <label className="check-label"><input type="checkbox" checked={value.large}
        onChange={(event) => onChange({ ...value, large: event.target.checked })} /> Larger text for TV</label>
      <p className="settings-note">Settings apply to this screen.</p>
    </div>
  </details>;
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
