import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describeWeather, findCities, getWeather, requestJson, sampleWeather } from './weather';
import './styles.css';
import './planner.css';
import { readStorage, saveStorage } from './household';
import { DueBoard, PhotoFrame, ScreenSettings, useDisplayBoard, useScreenSettings } from './DisplayExtras';

const Planner = lazy(() => import('./Planner'));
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
  const key = 'home-display-weather:' + location.latitude + ',' + location.longitude;
  const [forecast, setForecast] = useState(() => readStorage(key));
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (demo) return undefined;
    let active = true;
    let busy = false;

    function refresh() {
      if (busy) return;
      busy = true;
      getWeather(location).then((data) => {
        if (!active) return;
        const result = { data, updatedAt: Date.now() };
        saveStorage(key, result);
        setForecast(result);
        setStatus('live');
      }).catch(() => {
        if (active) setStatus('unavailable');
      }).finally(() => { busy = false; });
    }

    refresh();
    const timer = window.setInterval(refresh, 15 * 60 * 1000);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
    };
  }, [key, location, demo]);

  return { forecast, status };
}

function WeatherIcon({ type, className = '' }) {
  return <span className={'weather-icon icon-' + type + ' ' + className} aria-hidden="true">
    <span className="weather-sun" /><span className="weather-cloud" /><span className="weather-drops" />
  </span>;
}

function Brand() {
  return <div className="brand"><span className="brand-icon" aria-hidden="true"><i /></span>Home Display</div>;
}

function CityPicker({ location, onSelect, onClose, trigger }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');
  const requestId = useRef(0);
  const input = useRef(null);
  const close = useRef(null);
  const resultsList = useRef(null);

  useEffect(() => {
    input.current.focus();
    return () => {
      requestId.current += 1;
      if (trigger.current) trigger.current.focus();
    };
  }, [trigger]);

  async function search(event) {
    event.preventDefault();
    const request = ++requestId.current;
    setResults([]);
    setMessage('Searching…');
    try {
      const cities = await findCities(query.trim());
      if (request !== requestId.current) return;
      setResults(cities);
      setMessage(cities.length ? '' : 'No matching cities. Try a nearby town.');
    } catch {
      if (request === requestId.current) setMessage('City search is unavailable. Try again when connected.');
    }
  }

  function handleKey(event) {
    if (event.key === 'Escape') onClose();
    if (event.key !== 'Tab') return;
    const options = resultsList.current.querySelectorAll('button');
    const last = options[options.length - 1] || input.current.form.querySelector('button');
    if (event.shiftKey && document.activeElement === close.current) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      close.current.focus();
    }
  }

  return <div className="overlay">
    <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="city-title" onKeyDown={handleKey}>
      <div className="dialog-header">
        <h2 id="city-title">Weather location</h2>
        <button ref={close} className="icon-button" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <p>Showing weather for {location.name}. This setting applies to this screen.</p>
      <form onSubmit={search} className="city-search">
        <input ref={input} aria-label="City or postal code" placeholder="City or postal code" value={query}
          minLength={2} required onChange={(event) => setQuery(event.target.value)} />
        <button type="submit">Search</button>
      </form>
      <p role="status" className="search-status">{message}</p>
      <ul ref={resultsList} className="city-results">{results.map((city) =>
        <li key={city.id}><button onClick={() => onSelect(city)}>{city.name}<span>{city.region}</span></button></li>
      )}</ul>
    </section>
  </div>;
}

function ClockCard({ now, timeZone }) {
  const time = formatTime(now, timeZone);
  const period = / [AP]M$/.exec(time);
  return <section className="panel clock-card" aria-label="Clock">
    <p className="date-label">{format(now, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    <time className="clock-time" dateTime={now.toISOString()}>
      {period ? time.slice(0, -period[0].length) : time}
      {period && <span>{period[0].trim()}</span>}
    </time>
  </section>;
}

function EventCard({ now, timeZone, events, showSample, people }) {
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
  return <section className="panel event-card" aria-labelledby="event-heading">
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
    {widgets.includes('current') && <section className="panel current-card" aria-labelledby="current-heading">
      <h2 id="current-heading" className="eyebrow">Current weather</h2>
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
    {widgets.includes('forecast') && <section className="panel forecast-card" aria-labelledby="forecast-heading">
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

function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [savedLocation, setSavedLocation] = useState(() => readStorage('home-display-location'));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [displayOptionsOpen, setDisplayOptionsOpen] = useState(false);
  const { board, stale } = useDisplayBoard();
  const { settings, slide, update } = useScreenSettings(settingsOpen || displayOptionsOpen, board?.photos.length || 0);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenMessage, setFullscreenMessage] = useState('');
  const trigger = useRef(null);
  const now = useClock();
  const location = savedLocation || config.location;
  const demo = /(?:^|[?&])demo=1(?:&|$)/.test(window.location.search);

  useEffect(() => {
    let active = true;
    requestJson('/household.json').then((data) => {
      if (active) setConfig({ ...DEFAULT_CONFIG, ...data });
    }).catch(() => {});
    const update = () => setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    return () => {
      active = false;
      document.removeEventListener('fullscreenchange', update);
      document.removeEventListener('webkitfullscreenchange', update);
    };
  }, []);

  function toggleFullscreen() {
    const method = fullscreen
      ? document.exitFullscreen || document.webkitExitFullscreen
      : document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
    if (!method) return;
    setFullscreenMessage('');
    Promise.resolve().then(() => method.call(fullscreen ? document : document.documentElement))
      .catch(() => setFullscreenMessage('Full screen is unavailable in this browser.'));
  }

  return <main className={'dashboard' + (settings.large ? ' large-display' : '')}>
    <header className="topbar">
      <Brand />
      <div className="display-tools">
        <a className="planner-link" href="/planner">Planner</a>
        <ScreenSettings value={settings} onChange={update} onToggle={setDisplayOptionsOpen} />
        <button ref={trigger} className="location-button" onClick={() => setSettingsOpen(true)} aria-label={'Change weather location. Current city: ' + location.name}>
          <span className="pin-icon" aria-hidden="true" />{location.name}
        </button>
        {(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) &&
          <button className="icon-button fullscreen-button" aria-label={fullscreen ? 'Exit full screen' : 'Enter full screen'}
            title={fullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={toggleFullscreen}>
            <span className="fullscreen-icon" aria-hidden="true" />
          </button>}
      </div>
    </header>
    {slide.name === 'today' && <div className="board">
      {settings.widgets.includes('clock') && <ClockCard now={now} timeZone={config.timeZone} />}
      {settings.widgets.includes('event') && <EventCard now={now} timeZone={config.timeZone}
        events={board?.events || config.events} people={board?.people || []} showSample={config.showSampleEvent && !board?.revision} />}
      {(settings.widgets.includes('current') || settings.widgets.includes('forecast')) &&
        <WeatherCards key={location.latitude + ',' + location.longitude} widgets={settings.widgets} location={location} now={now} demo={demo} />}
    </div>}
    {slide.name === 'tasks' && <DueBoard board={board} now={now} timeZone={config.timeZone} />}
    {slide.name === 'photos' && <PhotoFrame photo={board?.photos[slide.photoIndex]} />}
    <footer className="footer">
      <span role="status">{fullscreenMessage || (stale ? 'Household updates unavailable' : '')}</span>
      <a href="https://open-meteo.com/">Weather by Open-Meteo</a>
    </footer>
    {settingsOpen && <CityPicker trigger={trigger} location={location}
      onClose={() => setSettingsOpen(false)} onSelect={(city) => {
        saveStorage('home-display-location', city);
        setSavedLocation(city);
        setSettingsOpen(false);
      }} />}
  </main>;
}

createRoot(document.getElementById('root')).render(window.location.pathname.replace(/\/$/, '') === '/planner' ? <Suspense fallback={<main className="planner">Loading Planner…</main>}><Planner /></Suspense> : <App />);
