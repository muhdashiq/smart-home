import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import WidgetView, { WidgetTile } from './WidgetView';
import FamilyHub from './FamilyHub';
import { showcaseBoard, showcaseNow, showcaseLocation } from './showcase';
import TodayBoard from './TodayBoard';
import { DueBoard, PhotoFrame } from './DisplayExtras';
import { widgetCatalog } from './widget-catalog';
import { sample } from './widget-sample';
import { defaultTheme, findTheme, themeStyle } from './themes';
import { viewOptions } from './display-settings';
import './draft-preview.css';

const screens = [
  { name: 'TV', width: 1920, height: 1080 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Phone', width: 390, height: 844 },
];

export function SampleTile({ type, instance }) {
  const spec = widgetCatalog[type];
  const widget = instance || { type, size: spec.sizes[0], seconds: spec.intervals[0], motion: 'none' };
  return <div className="library-sample"><WidgetTile widget={widget} context={sample} /></div>;
}

function SampleDisplay({ draft, view, accounts }) {
  const context = { ...sample, clockFormat: draft.clockFormat || '12', timeZone: draft.timeZone || sample.timeZone };
  // The editor accepts a partially typed time zone until Save validates the profile.
  try { new Intl.DateTimeFormat('en', { timeZone: context.timeZone }); }
  catch { context.timeZone = sample.timeZone; }

  // Keep the private feed identifier out of the sample renderer. Only its
  // editor-visible account label and synthetic tasks enter the preview.
  context.sampleAccounts = new Map();
  const sampleView = typeof view === 'object' ? { ...view, widgets: view.widgets.map(widget => {
    if (!widget.connectionId) return widget;
    const { connectionId, ...sampleWidget } = widget;
    const account = accounts.find(item => item.id === connectionId);
    context.sampleAccounts.set(widget.id, {
      name: account?.name || 'Saved account (unavailable)',
      available: Boolean(account),
    });
    return sampleWidget;
  }) } : null;
  const showWeather = sampleView
    ? sampleView.widgets.some(widget => widgetCatalog[widget.type]?.capabilities.includes('weather'))
    : view === 'today' && draft.widgets.some(type => type === 'current' || type === 'forecast');
  return <main className={'dashboard clean-display' + (view === 'family' ? ' hub-display' : '') + (draft.large ? ' large-display' : '')}>
    <div className="display-controls" aria-hidden="true"><button type="button" tabIndex={-1} disabled>Full screen</button></div>
    {sampleView && <WidgetView view={sampleView} {...context} />}
    {view === 'family' && <FamilyHub board={{ ...showcaseBoard, showcase: false, screen: draft }} now={showcaseNow} location={showcaseLocation} timeZone={context.timeZone} clockFormat={context.clockFormat} demo />}
    {view === 'today' && <TodayBoard settings={draft} config={{ showSampleEvent: true }} {...context} />}
    {view === 'tasks' && <DueBoard {...context} />}
    {view === 'photos' && <PhotoFrame photo={sample.board.photos[0]} />}
    {showWeather && <footer className="footer"><span /><span>Weather by Open-Meteo</span></footer>}
  </main>;
}

export default function DraftPreview({ draft, view, accounts = [], onBack, onEditWidget }) {
  const [target, setTarget] = useState(0);
  const { width, height } = screens[target];
  const [frame, setFrame] = useState(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [fit, setFit] = useState(null);
  const stage = useRef(null);
  const back = useRef(null);
  const scale = Math.min(1, availableWidth / width);
  const viewName = typeof view === 'object' ? view.name : viewOptions.find(([id]) => id === view)?.[1];

  useEffect(() => { back.current?.focus(); }, []);
  useLayoutEffect(() => {
    const update = () => setAvailableWidth(stage.current.clientWidth);
    update();
    // Older display browsers can still use a window resize event.
    const observer = window.ResizeObserver && new ResizeObserver(update);
    observer?.observe(stage.current);
    window.addEventListener('resize', update);
    return () => { observer?.disconnect(); window.removeEventListener('resize', update); };
  }, []);

  async function prepareFrame(event) {
    const element = event.currentTarget;
    const doc = element.contentDocument;
    // Development injects styles; production emits stylesheet links. Preserve cascade order.
    const loads = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'), original => {
      const copy = original.cloneNode(true);
      const loaded = original.tagName === 'LINK'
        ? new Promise(resolve => { copy.onload = resolve; copy.onerror = resolve; }) : Promise.resolve();
      doc.head.appendChild(copy);
      return loaded;
    });
    await Promise.all(loads);
    if (element.isConnected && element.contentDocument === doc) setFrame(doc);
  }

  useLayoutEffect(() => {
    if (!frame) return;
    const theme = findTheme(draft.theme) || findTheme(defaultTheme);
    frame.documentElement.style.colorScheme = theme.mode;
    for (const [key, value] of Object.entries(themeStyle(theme))) frame.documentElement.style.setProperty(key, value);
    const tiles = Array.from(frame.querySelectorAll('.widget-slot, .board > .panel, main > .due-board, main > .photo-frame'));
    function measure() {
      const viewport = frame.defaultView.innerHeight;
      const scrollTop = frame.defaultView.scrollY;
      // Today can order cards with CSS independently of their DOM order.
      const overflowing = tiles.map((tile, index) => ({ index, rect: tile.getBoundingClientRect() }))
        .filter(({ rect }) => rect.bottom + scrollTop > viewport + 1)
        .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
      const index = overflowing[0]?.index ?? -1;
      for (const [i, tile] of tiles.entries()) tile.classList.toggle('preview-overflow', i === index);
      const widget = view.widgets?.[index];
      setFit(index < 0 ? { fits: true } : {
        id: widget?.id,
        title: widget ? widgetCatalog[widget.type].title : tiles[index].getAttribute('aria-label') || tiles[index].querySelector('h2')?.textContent || viewName,
      });
    }
    measure();
    const observer = window.ResizeObserver && new ResizeObserver(measure);
    observer?.observe(frame.body);
    tiles.forEach(tile => observer?.observe(tile));
    frame.defaultView.addEventListener('resize', measure);
    frame.addEventListener('load', measure, true);
    // Measure again after widget entry transitions have settled.
    frame.addEventListener('animationend', measure);
    return () => {
      observer?.disconnect();
      frame.defaultView?.removeEventListener('resize', measure);
      frame.removeEventListener('load', measure, true);
      frame.removeEventListener('animationend', measure);
    };
  }, [frame, draft, view, viewName, width, height]);

  return <section className="draft-preview" aria-label="Preview draft">
    <div className="preview-heading"><div><h3>{viewName}</h3><p>Draft preview · Sample data</p></div>
      <button type="button" ref={back} onClick={onBack}>Back to view</button></div>
    <label>Target screen<select aria-label="Target screen" value={target} onChange={e => setTarget(Number(e.target.value))}>
      {screens.map((screen, i) => <option key={screen.name} value={i}>{screen.name} · {screen.width} × {screen.height}</option>)}
    </select></label>
    <div className="preview-stage" ref={stage} style={{ height: height * scale }}>
      <iframe title="Draft display preview" srcDoc="<!doctype html><html lang='en'><head><title>Draft display preview</title></head><body></body></html>"
        onLoad={prepareFrame} width={width} height={height} style={{ transform: 'scale(' + scale + ')' }} />
      {frame && createPortal(<SampleDisplay draft={draft} view={view} accounts={accounts} />, frame.body)}
    </div>
    <div role="status" className="preview-fit">
      {!fit ? 'Preparing sample…' : fit.fits ? 'The sample fits on this screen.' : fit.title + ' extends below this screen.'}
    </div>
    {fit && !fit.fits && fit.id && <div className="preview-correction">
      <p>Try a smaller size or move this widget to another view.</p>
      <button type="button" onClick={() => onEditWidget(fit.id)}>Edit {fit.title}</button>
    </div>}
  </section>;
}
