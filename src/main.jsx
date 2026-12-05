import { dateLabel, formatTime } from './date-time';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { requestJson } from './weather';
import { ClockCard, EventCard, WeatherCards } from './DisplayCards';
import { widgetCatalog } from './widget-catalog';
import WidgetView from './WidgetView';
import useTheme from './useTheme';
import './styles.css';
import './planner.css';
import { readStorage, saveStorage } from './household';
import { DueBoard, PhotoFrame, useDisplayBoard, useScreenSlide } from './DisplayExtras';
import { useDisplayUpdates } from './useDisplayUpdates';
import { useActiveActions, useDeviceReport } from './useDeviceActions';
import { useScreenWakeLock } from './useScreenWakeLock';
import SleepClock from './SleepClock';
import { defaultScreen, defaultSleep, sleepingAt } from './display-settings';

const WidgetPreview = lazy(() => import('./WidgetPreview'));
const Planner = lazy(() => import('./Planner'));
const PairDisplay = lazy(() => import('./PairDisplay'));

const DEFAULT_CONFIG = {
  timeZone: 'Asia/Kolkata',
  location: { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata' },
  events: [],
  showSampleEvent: true,
};

function useClock() {
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const tick = () => setMinute(Math.floor(Date.now() / 60000));
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return new Date(minute * 60000);
}

function TodayBoard({ settings, config, board, now, timeZone, location, demo }) {
  const { widgets } = settings;
  return <div className={'board' + (widgets.length === 1 ? ' single-widget' : '')}>
    {widgets.includes('clock') && <ClockCard now={now} timeZone={timeZone} order={widgets.indexOf('clock')} clockFormat={settings.clockFormat} />}
    {widgets.includes('event') && <EventCard now={now} timeZone={timeZone} order={widgets.indexOf('event')}
      events={board?.events || []} people={board?.people || []} showSample={config.showSampleEvent && !board?.revision} clockFormat={settings.clockFormat} />}
    {(widgets.includes('current') || widgets.includes('forecast')) &&
      <WeatherCards key={location.latitude + ',' + location.longitude}
        widgets={widgets} location={location} now={now} demo={demo} clockFormat={settings.clockFormat} />}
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
  const preview = /(?:^|[?&])preview=1(?:&|$)/.test(window.location.search);
  const [config, setConfig] = useState(() => readStorage('home-display-config') || DEFAULT_CONFIG);
  const report = useRef({});
  const { board, actions, syncedAt, stale, locked } = useDisplayBoard(screenId, report, preview);
  const active = useActiveActions(actions);
  const settings = board?.screen || defaultScreen;
  useTheme(settings.theme);
  const sleep = settings.sleep || defaultSleep;
  const now = useClock();
  const timeZone = settings.timeZone || config.timeZone;
  const location = settings.location || config.location;
  const demo = /(?:^|[?&])demo=1(?:&|$)/.test(window.location.search);
  const sleeping = active.mode?.value === 'sleep' || (active.mode?.value !== 'wake' && sleepingAt(sleep, now, timeZone));
  const fixedView = active.view?.value !== 'rotation' ? active.view?.value : null;
  const slide = useScreenSlide(settings, board?.photos?.length || 0, sleeping || Boolean(fixedView));
  const view = fixedView || slide.name;
  useDeviceReport(report, Boolean(board?.screen && !locked), sleeping, view, active);
  useScreenWakeLock(Boolean(!preview && board?.screen?.keepAwake && !locked));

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
  if (sleeping) return <main className="sleep-display" aria-label="Sleep mode">
    <SleepClock time={formatTime(now, timeZone, true, settings.clockFormat)} settings={sleep} />
  </main>;

  const customView = settings.customViews?.find(item => item.id === view);
  const showWeather = customView?.widgets.some(widget => widgetCatalog[widget.type]?.capabilities.includes('weather')) || view === 'today' && (settings.widgets.includes('current') || settings.widgets.includes('forecast'));
  return <main className={'dashboard clean-display' + (settings.large ? ' large-display' : '')}>
    <FullscreenButton />
    {customView && <WidgetView key={settings.id + customView.id} view={customView} board={board} now={now} timeZone={timeZone}
      location={location} demo={demo} clockFormat={settings.clockFormat} />}
    {active.notice && <p className="display-notice" role="status">{active.notice.value}</p>}
    {view === 'today' && <TodayBoard settings={settings} config={config} board={board}
      now={now} timeZone={timeZone} location={location} demo={demo} />}
    {view === 'tasks' && <DueBoard board={board} now={now} timeZone={timeZone} />}
    {view === 'photos' && <PhotoFrame photo={board?.photos?.[fixedView ? 0 : slide.photoIndex]} />}
    {(showWeather || stale) && <footer className="footer">
      <span role="status">{stale ? (syncedAt ? 'Offline · Saved ' + dateLabel(syncedAt, { now, timeZone, clockFormat: settings.clockFormat }) : 'Offline') : ''}</span>
      {showWeather && <a href="https://open-meteo.com/">Weather by Open-Meteo</a>}
    </footer>}
  </main>;
}

const path = window.location.pathname.replace(/\/$/, '');
let page = <App />;
if (path === '/planner') page = <Suspense fallback={<main className="planner">Loading Planner…</main>}><Planner /></Suspense>;
if (path === '' && new URLSearchParams(window.location.search).get('widget-preview') === '1') {
  page = <Suspense fallback={<main>Loading widget preview…</main>}><WidgetPreview /></Suspense>;
}
createRoot(document.getElementById('root')).render(page);
