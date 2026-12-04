import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describeWeather, getWeather, requestJson, sampleWeather } from './weather';
import './styles.css';
import './planner.css';
import { readStorage, saveStorage } from './household';
import { DueBoard, PhotoFrame, useDisplayBoard, useScreenSlide } from './DisplayExtras';
import { useDisplayUpdates } from './useDisplayUpdates';

import { defaultScreen } from './display-settings';

const Planner = lazy(() => import('./Planner'));
const PairDisplay = lazy(() => import('./PairDisplay'));
const LOCALE = 'en-IN';
const DEFAULT_CONFIG = {
  timeZone: 'Asia/Kolkata',
  location: { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata' },
  events: [],
  showSampleEvent: true,
};

function format(date, timeZone, options) {
  try {
    return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat(LOCALE, options).format(date);
  }
}

function formatTime(date, timeZone, withMinutes = true) {
  return format(date, timeZone, { hour: 'numeric', minute: withMinutes ? '2-digit' : undefined, hour12: true })
    .replace(/\s*([ap])\.?m\.?$/i, (_, period) => ' ' + period.toUpperCase() + 'M');
}

function useClock() {
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const tick = () => setMinute(Math.floor(Date.now() / 60000));
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return new Date(minute * 60000);
}

function useForecast(location, demo) {
  const { latitude, longitude } = location;
  const key = 'home-display-weather:' + latitude + ',' + longitude;
  const [forecast, setForecast] = useState(() => readStorage(key));
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (demo) return undefined;
    let active = true;
    let busy = false;

    function refresh() {
      if (busy) return;
      busy = true;
      getWeather({ latitude, longitude }).then((data) => {
        if (!active) return;
        const result = { data, updatedAt: Date.now() };
        saveStorage(key, result);
        setForecast(result);
        setStatus('live');
      }).catch(() => {
        if (active) setStatus('unavailable');
      }).finally(() => { busy = false; });
    }

    const cached = readStorage(key);
    if (!cached || Date.now() - cached.updatedAt >= 15 * 60 * 1000) refresh();
    const timer = window.setInterval(refresh, 15 * 60 * 1000);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
    };
  }, [key, latitude, longitude, demo]);

  return { forecast, status };
}

function WeatherIcon({ type, className = '' }) {
  return <span className={'weather-icon icon-' + type + ' ' + className} aria-hidden="true">
    <span className="weather-sun" /><span className="weather-cloud" /><span className="weather-drops" />
  </span>;
}

function ClockCard({ now, timeZone, order }) {
  const time = formatTime(now, timeZone);
  const period = / [AP]M$/.exec(time);
  return <section className="panel clock-card" style={{ order }} aria-label="Clock">
    <p className="date-label">{format(now, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    <time className="clock-time" dateTime={now.toISOString()}>
      {period ? time.slice(0, -period[0].length) : time}
      {period && <span>{period[0].trim()}</span>}
    </time>
  </section>;
}

function EventCard({ now, timeZone, events, showSample, people, order }) {
  const next = events
    .map((event) => ({ ...event, start: new Date(event.startAt) }))
    .filter((event) => event.title && event.start > now)
    .sort((first, second) => first.start - second.start)[0];
  const sample = !next && showSample;
  const event = (next && { ...next, person: people.find((person) => person.id === next.personId)?.name || next.person }) || (sample && { title: 'School pickup', person: 'Parent', location: 'School gate' });
  let when = 'Tomorrow · 4:30 PM';
  if (next) {
    const sameDay = format(now, timeZone, { year: 'numeric', month: 'numeric', day: 'numeric' }) ===
      format(next.start, timeZone, { year: 'numeric', month: 'numeric', day: 'numeric' });
    when = (sameDay ? 'Today' : format(next.start, timeZone, { weekday: 'short', month: 'short', day: 'numeric' }))
      + ' · ' + formatTime(next.start, timeZone);
  }
  return <section className="panel event-card" style={{ order }} aria-labelledby="event-heading">
    <div className="event-heading">
      <span className="calendar-icon" aria-hidden="true" />
      <h2 id="event-heading" className="eyebrow">Next family event</h2>
      {sample && <span className="sample-tag">Sample event</span>}
    </div>
    <div>
      <h3>{event ? event.title : 'Nothing scheduled'}</h3>
      {event && <p className="event-time">{when}</p>}
    </div>
    {event && (event.person || event.location) && <p className="event-meta">
      {[event.person, event.location].filter(Boolean).join('  ·  ')}
    </p>}
  </section>;
}

function temperature(value) {
  return Number.isFinite(value) ? Math.round(value) + '°' : '—';
}

function WeatherCards({ location, now, demo, widgets }) {
  const { forecast, status } = useForecast(location, demo);
  const sample = demo || (!forecast && status === 'unavailable');
  const data = sample ? sampleWeather(now) : forecast && forecast.data;
  const current = data && data.current;
  const [description, icon] = current ? describeWeather(current.code, current.isDay) : ['Loading weather…', 'unknown'];
  const hours = data ? data.hours.filter(({ time }) => time * 1000 >= now.getTime()).slice(0, 4) : [];
  const days = data ? data.days.slice(1, 4) : [];
  const stale = forecast && (status === 'unavailable' || now.getTime() - forecast.updatedAt > 30 * 60000);
  const statusLabel = demo ? 'Sample weather' : sample ? 'Sample weather · live feed unavailable'
    : stale ? 'Last updated ' + formatTime(new Date(forecast.updatedAt), data.timeZone)
      : '';
  return <>
    {widgets.includes('current') && <section className="panel current-card" style={{ order: widgets.indexOf('current') }} aria-labelledby="current-heading">
      <h2 id="current-heading" className="eyebrow">Current weather <span className="weather-city">· {location.name}</span></h2>
      <div className="conditions">
        <div>
          <div className="temperature">{current ? temperature(current.temperature) : '—'}<span>{current ? 'C' : ''}</span></div>
          <p className="condition-label">{description}</p>
        </div>
        {current && <WeatherIcon type={icon} className="current-icon" />}
      </div>
      <div className="weather-summary">
        {current && Number.isFinite(current.feelsLike) && <span>Feels like {temperature(current.feelsLike)}</span>}
        {data && data.days.length > 0 && <span>High {temperature(data.days[0].high)} <span className="low">Low {temperature(data.days[0].low)}</span></span>}
      </div>
    </section>}
    {widgets.includes('forecast') && <section className="panel forecast-card" style={{ order: widgets.indexOf('forecast') }} aria-labelledby="forecast-heading">
      <div className="forecast-heading">
        <h2 id="forecast-heading" className="eyebrow">Upcoming weather</h2>
        {statusLabel && <span className="weather-status">{statusLabel}</span>}
      </div>
      {hours.length ? <ul className="hourly">
        {hours.map((hour) => {
          const [label, type] = describeWeather(hour.code, hour.isDay);
          return <li key={hour.time}>
            <span className="hour-label">{formatTime(new Date(hour.time * 1000), data.timeZone, false)}</span>
            <span className="hour-condition"><WeatherIcon type={type} /><span className="sr-only">{label}</span>{temperature(hour.temperature)}</span>
            <span className="rain">{Number.isFinite(hour.rain) ? hour.rain + '% rain' : '—'}</span>
          </li>;
        })}
      </ul> : <p className="no-forecast">{data ? 'Hourly forecast unavailable' : 'Loading forecast…'}</p>}
      {days.length > 0 && <ul className="daily" aria-label="Next three days">{days.map((day) => {
        const [label] = describeWeather(day.code);
        return <li key={day.time}>
          <span>{format(new Date(day.time * 1000), data.timeZone, { weekday: 'short' })}</span>
          <span className="sr-only">{label}.</span>
          <strong><span className="sr-only">High </span>{temperature(day.high)} <span className="low"><span className="sr-only">Low </span>{temperature(day.low)}</span></strong>
        </li>;
      })}</ul>}
    </section>}
  </>;
}

function TodayBoard({ settings, config, board, now, timeZone, location, demo }) {
  const { widgets } = settings;
  return <div className={'board' + (widgets.length === 1 ? ' single-widget' : '')}>
    {widgets.includes('clock') && <ClockCard now={now} timeZone={timeZone} order={widgets.indexOf('clock')} />}
    {widgets.includes('event') && <EventCard now={now} timeZone={timeZone} order={widgets.indexOf('event')}
      events={board?.events || []} people={board?.people || []} showSample={config.showSampleEvent && !board?.revision} />}
    {(widgets.includes('current') || widgets.includes('forecast')) &&
      <WeatherCards key={location.latitude + ',' + location.longitude}
        widgets={widgets} location={location} now={now} demo={demo} />}
  </div>;
}

function FullscreenButton() {
  const root = document.documentElement;
  const requestFullscreen = root.requestFullscreen || root.webkitRequestFullscreen;
  const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement || document.webkitFullscreenElement));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!requestFullscreen || !exitFullscreen || enabled === false) return undefined;
    function syncFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
      setError('');
    }
    function showError() {
      setError('Could not change full-screen mode.');
    }
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    document.addEventListener('fullscreenerror', showError);
    document.addEventListener('webkitfullscreenerror', showError);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      document.removeEventListener('fullscreenerror', showError);
      document.removeEventListener('webkitfullscreenerror', showError);
    };
  }, [requestFullscreen, exitFullscreen, enabled]);

  if (!requestFullscreen || !exitFullscreen || enabled === false) return null;

  async function toggleFullscreen() {
    setError('');
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await exitFullscreen.call(document);
      } else {
        await requestFullscreen.call(root);
      }
    } catch {
      setError('Could not change full-screen mode.');
    }
  }

  return <div className="display-controls">
    <button type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit full screen' : 'Full screen'}</button>
    {error && <p role="status">{error}</p>}
  </div>;
}

function App() {
  useDisplayUpdates();
  const [screenId] = useState(() => {
    const match = /(?:^|[?&])display=([a-z0-9-]+)(?:&|$)/.exec(window.location.search);
    return match ? match[1] : 'default';
  });
  const [config, setConfig] = useState(() => readStorage('home-display-config') || DEFAULT_CONFIG);
  const { board, syncedAt, stale, locked } = useDisplayBoard(screenId);
  const settings = board?.screen || defaultScreen;
  const slide = useScreenSlide(settings, board?.photos?.length || 0);
  const now = useClock();
  const timeZone = settings.timeZone || config.timeZone;
  const location = settings.location || config.location;
  const demo = /(?:^|[?&])demo=1(?:&|$)/.test(window.location.search);

  useEffect(() => {
    let active = true;
    requestJson('/household.json').then((data) => {
      if (!active) return;
      const next = { ...DEFAULT_CONFIG, ...data, events: [] };
      setConfig(next);
      saveStorage('home-display-config', next);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (locked) return <main className="planner display-message">
    <Suspense fallback={<p>Loading device pairing…</p>}><PairDisplay /></Suspense>
  </main>;
  if (board && !board.screen) return <main className="display-message"><p>This display link is no longer assigned.</p></main>;
  if (!board && !demo) return <main className="display-message">
    <p>{stale ? 'Waiting for a connection to Home Display.' : 'Loading household display…'}</p>
  </main>;

  const showWeather = slide.name === 'today' && (settings.widgets.includes('current') || settings.widgets.includes('forecast'));
  return <main className={'dashboard clean-display' + (settings.large ? ' large-display' : '')}>
    <FullscreenButton />
    {slide.name === 'today' && <TodayBoard settings={settings} config={config} board={board}
      now={now} timeZone={timeZone} location={location} demo={demo} />}
    {slide.name === 'tasks' && <DueBoard board={board} now={now} timeZone={timeZone} />}
    {slide.name === 'photos' && <PhotoFrame photo={board?.photos[slide.photoIndex]} />}
    {(showWeather || stale) && <footer className="footer">
      <span role="status">{stale ? 'Offline · Saved at ' + formatTime(new Date(syncedAt || now), timeZone) : ''}</span>
      {showWeather && <a href="https://open-meteo.com/">Weather by Open-Meteo</a>}
    </footer>}
  </main>;
}

createRoot(document.getElementById('root')).render(window.location.pathname.replace(/\/$/, '') === '/planner' ? <Suspense fallback={<main className="planner">Loading Planner…</main>}><Planner /></Suspense> : <App />);
