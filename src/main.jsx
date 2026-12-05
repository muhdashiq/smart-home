import { packageBoards } from './profile-boards.js';
import { dateLabel, formatTime } from './date-time';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { requestJson } from './weather';
import TodayBoard from './TodayBoard';
import { widgetCatalog } from './widget-catalog';
import WidgetView, { WidgetTile } from './WidgetView';
import useTheme from './useTheme';
import './platform-fonts.css';
import './styles.css';
import FamilyHub from './FamilyHub';
import { showcaseBoard, showcaseNow, showcaseLocation } from './showcase';
import './planner.css';
import { readStorage, saveStorage } from './household';
import { DueBoard, PhotoFrame, useDisplayBoard, useScreenSlide } from './DisplayExtras';
import { useDisplayUpdates } from './useDisplayUpdates';
import { useActiveActions, useDeviceReport } from './useDeviceActions';
import { useScreenWakeLock } from './useScreenWakeLock';
import SleepClock from './SleepClock';
import { initializeInstall } from './AppInstall';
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
  const previewDevice = preview ? new URLSearchParams(window.location.search).get('device') || '' : '';
  const { board, actions, canCheck, deviceId, syncedAt, stale, locked } = useDisplayBoard(screenId, report, preview, previewDevice);
  const active = useActiveActions(actions);
  const settings = board?.screen || defaultScreen;

  const sleep = settings.sleep || defaultSleep;
  const now = useClock();
  const timeZone = settings.timeZone || config.timeZone;
  const location = settings.location || config.location;
  useTheme(settings.theme, location, timeZone);
  const sleeping = active.mode?.value === 'sleep' || (active.mode?.value !== 'wake' && sleepingAt(sleep, now, timeZone));
  const requested = active.view?.value;
  const fullscreenWidget = requested?.startsWith('w-') && packageBoards(settings).flatMap(view => view.widgets).find(widget => widget.id === requested);
  const knownView = ['family', 'today', 'tasks', 'photos'].includes(requested)
    || settings.customViews?.some(view => view.id === requested) || fullscreenWidget;
  const fixedView = knownView ? requested : null;
  const slide = useScreenSlide(settings, board?.photos?.length || 0, sleeping || Boolean(fixedView));
  const view = fixedView || slide.name;
  const [awake, setAwake] = useState(false);
  const touchStart = useRef(null);
  const touchEnabled = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const touch = touchEnabled && !preview ? settings.touch || 'full' : 'off';
  useEffect(() => {
    if (!awake) return;
    const timer = window.setTimeout(() => setAwake(false), 30000);
    return () => window.clearTimeout(timer);
  }, [awake]);
  useEffect(() => {
    if (sleeping || fixedView || locked || !board || settings.views.length < 2) return;
    function key(event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      slide.move(event.key === 'ArrowRight' ? 1 : -1);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [sleeping, fixedView, locked, board, settings.views, slide.move]);
  function endSwipe(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || fixedView || sleeping || touch === 'off' || settings.views.length < 2) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.x;
    if (Math.abs(distance) > 55 && Math.abs(distance) > Math.abs(end.clientY - start.y) * 1.5) slide.move(distance > 0 ? -1 : 1);
  }
  useDeviceReport(report, Boolean(board?.screen && !locked && !preview), sleeping, view, active);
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

  if (locked && preview) return <main className="display-message"><p>Preview unavailable. Reopen the display in Companion.</p></main>;
  if (locked) return <main className="kiosk-pairing">
    <Suspense fallback={<p>Loading device pairing…</p>}><PairDisplay /></Suspense>
  </main>;
  if (board && !board.screen) return <main className="display-message"><p>This display link is no longer assigned.</p></main>;
  if (!board) return <main className="display-message">
    <p>{stale ? 'Waiting for a connection to Home Display.' : 'Loading household display…'}</p>
  </main>;
  if (sleeping && !awake) return <main className="sleep-display" aria-label="Sleep mode"
    onTouchEnd={touch !== 'off' ? () => setAwake(true) : undefined}>
    <SleepClock time={formatTime(now, timeZone, true, settings.clockFormat)} settings={sleep} board={board} now={now} timeZone={timeZone} clockFormat={settings.clockFormat}
      date={new Intl.DateTimeFormat(undefined,{ weekday:'long',month:'long',day:'numeric',timeZone }).format(now)} protectPixels={settings.burnIn !== false} />
  </main>;

  const customView = settings.customViews?.find(item => item.id === view);
  const displayInput = {
    touch: sleeping ? 'off' : touch,
    canCheck: touch === 'full' && !sleeping && !preview && Boolean(canCheck && deviceId),
    stale, deviceId,
  };
  const showWeather = (fullscreenWidget && widgetCatalog[fullscreenWidget.type]?.capabilities.includes('weather')) || view === 'family' || customView?.widgets.some(widget => widgetCatalog[widget.type]?.capabilities.includes('weather')) || view === 'today' && (settings.widgets.includes('current') || settings.widgets.includes('forecast'));
  return <main className={'dashboard clean-display' + (settings.large ? ' large-display' : '') + (view === 'family' ? ' hub-display' : '')}
    onTouchStart={event => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
    onTouchCancel={() => { touchStart.current = null; }} onTouchEnd={endSwipe}>
    {settings.brightness < 100 && <div aria-hidden="true" className="screen-shade" style={{opacity: 1 - settings.brightness / 100}}/>}
    {!preview && <FullscreenButton />}
    {fullscreenWidget && <div className="widget-takeover" aria-label={widgetCatalog[fullscreenWidget.type].title + ' fullscreen'}>
      <WidgetTile widget={widgetCatalog[fullscreenWidget.type].sizes.includes('F') ? { ...fullscreenWidget, size: 'F' } : fullscreenWidget}
        context={{ board, now, timeZone, location, clockFormat: settings.clockFormat, ...displayInput }} />
    </div>}
    {customView && <WidgetView key={settings.id + customView.id} view={customView} board={board} now={now} timeZone={timeZone}
      location={location} clockFormat={settings.clockFormat} {...displayInput} />}
    {active.notice && <p className="display-notice" role="status">{active.notice.value}</p>}
    {view === 'family' && <div className={settings.burnIn !== false ? 'protect-pixels' : undefined}>
      <FamilyHub key={settings.id} board={board} now={now} timeZone={timeZone} location={location}
        clockFormat={settings.clockFormat} touch={sleeping ? 'off' : touch} screenId={settings.id} canCheck={canCheck} deviceId={deviceId} stale={stale} />
    </div>}
    {view === 'today' && <TodayBoard settings={settings} config={config} board={board}
      now={now} timeZone={timeZone} location={location} />}
    {view === 'tasks' && <DueBoard board={board} now={now} timeZone={timeZone} />}
    {view === 'photos' && <PhotoFrame photo={board?.photos?.[fixedView ? 0 : slide.photoIndex]} />}
    {settings.views.length > 1 && settings.views.includes(view) && <div className="board-dots" aria-label={'Board ' + (settings.views.indexOf(view) + 1) + ' of ' + settings.views.length}>
      {settings.views.map(id => <i key={id} className={id === view ? 'active' : ''} />)}
    </div>}
    {(showWeather || stale) && <footer className="footer">
      <span role="status" className={stale ? 'kiosk-offline' : undefined} title={stale && syncedAt ? dateLabel(syncedAt, {now,timeZone}) : undefined}>{stale ? 'Showing saved board · reconnecting' : ''}</span>
      {showWeather && <a href="https://open-meteo.com/">Weather by Open-Meteo</a>}
    </footer>}
  </main>;
}

if (import.meta.env.PROD && window.location.pathname === '/' && !window.location.search.includes('preview') && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/display-sw.js').catch(() => {});
}

const path = window.location.pathname.replace(/\/$/, '');
function Showcase() {
  const { timeZone, clockFormat, theme } = showcaseBoard.screen;
  useTheme(theme, showcaseLocation, timeZone);
  return <main className="dashboard clean-display hub-display">
    <FamilyHub board={showcaseBoard} now={showcaseNow} location={showcaseLocation}
      timeZone={timeZone} clockFormat={clockFormat} demo touch="view" />
    <footer className="footer"><span>Sample household</span></footer>
  </main>;
}

let page = new URLSearchParams(window.location.search).get('demo') === '1' ? <Showcase /> : <App />;
if (path === '/planner' || path === '/planner/index.html') {
  initializeInstall({ scope: '/planner/', registerWorker: import.meta.env.PROD });
  page = <Suspense fallback={<main className="planner" role="status">Loading Companion…</main>}><Planner /></Suspense>;
}
if (path === '/prepare' || path === '/prepare/index.html') {
  if (window.location.pathname === '/prepare') {
    window.location.replace('/prepare/' + window.location.search + window.location.hash);
  } else {
    initializeInstall({ scope: '/prepare/', registerWorker: true });
  }
  page = <Suspense fallback={<main className="planner" role="status">Loading Prepare…</main>}><Planner prepare /></Suspense>;
}
if (path === '' && new URLSearchParams(window.location.search).get('widget-preview') === '1') {
  page = <Suspense fallback={<main>Loading widget preview…</main>}><WidgetPreview /></Suspense>;
}
createRoot(document.getElementById('root')).render(page);
