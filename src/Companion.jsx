import React, { useEffect, useState } from 'react';
import { householdDate, householdRequest } from './household';
import { findTheme, defaultTheme } from './themes';
import { viewOptions } from './display-settings';
import './companion.css';

const paths = {
  Home: 'M3 10.5 12 3l9 7.5v9.3a1 1 0 0 1-1 1h-5.5v-6.5h-5v6.5H4a1 1 0 0 1-1-1z',
  Displays: 'M3 4.5h18v13H3z M8 21h8 M12 17.5V21',
  Content: 'M8 6h13 M8 12h13 M8 18h13 M3.5 6h.01 M3.5 12h.01 M3.5 18h.01',
  Household: 'M15 20v-2a5 5 0 0 0-10 0v2 M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 M17 5a3 3 0 0 1 0 6 M18 14a5 5 0 0 1 3 5',
  Lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3',
  Scan: 'M3 8V4h5 M16 4h5v4 M21 16v4h-5 M8 20H3v-4 M7 12h10',
  Add: 'M12 5v14 M5 12h14',
  Calendar: 'M3.5 6h17v15h-17z M3.5 10.5h17 M8 3v6 M16 3v6',
  Night: 'M20.5 14a8.8 8.8 0 0 1-11-11 9.2 9.2 0 1 0 11 11z',
  Arrow: 'm9 5 7 7-7 7',
  Back: 'm14 5-7 7 7 7',
  Settings: 'M9 3h6l.8 3 2.8.6 2 3-2 2.4.4 2.9-2.8 2.3-2.8-.5L12 21l-2.5-3.3-2.8.5-2.8-2.3.4-2.9-2-2.4 2-3 2.8-.6z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  Switch: 'M3 7h15l-4-4 M21 17H6l4 4',
  Expand: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  Sun: 'M12 2v2 M12 20v2 M2 12h2 M20 12h2 M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  Brand: 'M3 3.5h8v7H3z M14 3.5h7v7h-7z M3 13.5h13v7H3z M19 13.5h2v7h-2z',
};
export function Icon({ name, size = 22 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export const tabSections = {
  Home: ['home'],
  Displays: ['displays', 'layouts', 'scan'],
  Content: ['content', 'events', 'tasks', 'shopping', 'trips', 'photos'],
  Household: ['household', 'people', 'account'],
};

export function deviceOnline(device) {
  return Boolean(device.connected && device.lastSeen && Date.now() - device.lastSeen < 90000);
}

export function DeviceStatus({ device }) {
  const online = deviceOnline(device);
  return <span className={'comp-status' + (online ? ' online' : '')}>
    {online ? 'Online' : !device.connected ? 'Waiting for display' : device.lastSeen ? 'Offline' : 'Awaiting first sync'}
  </span>;
}

export function MiniBoard({ profile }) {
  const theme = findTheme(profile?.theme) || findTheme(defaultTheme);
  const active = profile?.customViews?.find(v => v.id === profile?.views?.[0]);
  const count = active?.widgets?.length || (profile?.views?.[0] === 'photos' ? 1 : 5);
  return <span aria-hidden="true" className={'comp-mini' + (count === 1 ? ' single' : '')}
    style={{background: theme.canvas, '--tile-color': theme.surface}}>
    {Array.from({length: Math.min(6, count)}, (_, i) => <i key={i} />)}
  </span>;
}

export function CompanionFrame({ section, title, subtitle, select, onScan, authenticated, disabled, hideHeader, editor, children }) {
  const current = Object.keys(tabSections).find(tab => tabSections[tab].includes(section)) || 'Home';
  return <main className={'planner companion' + (!authenticated ? ' companion-entry' : '') + (editor ? ' comp-board-editing' : '')}>
    <div className="comp-rail">
      <a className="comp-brand" href="/planner/" aria-label="Home Display Companion"><i><Icon name="Brand" size={23}/></i>Home Display</a>
      {authenticated && <nav className="comp-nav" aria-label="Main">{Object.entries(tabSections).map(([tab, keys]) =>
        <button key={tab} disabled={disabled} aria-current={tab === current ? 'page' : undefined} onClick={() => select(keys[0])}>
          <Icon name={tab}/><span>{tab}</span>
        </button>)}</nav>}
    </div>
    <div className="comp-main">
      {!hideHeader && <header className="comp-head"><div><p>{subtitle}</p><h1>{title}</h1></div>
        {onScan && <button className="comp-scan" onClick={onScan} disabled={disabled} aria-label="Scan a display QR code"><Icon name="Scan"/><span>Scan</span></button>}
      </header>}
      {children}
    </div>
  </main>;
}

export function useDeviceFleet({ enabled = true, refresh = 0, busy = false, onAccessChange }) {
  const [account, setAccount] = useState(null);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    if (!enabled || busy) return;
    let active = true, pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const result = await householdRequest('devices');
        if (active) { setAccount(result); setLoadError(''); }
      } catch (error) {
        if (active && error.status === 401) onAccessChange();
        else if (active) setLoadError(error.message);
      } finally { pending = false; }
    }
    load();
    const timer = window.setInterval(load, 8000);
    window.addEventListener('focus', load);
    window.addEventListener('online', load);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('online', load);
    };
  }, [enabled, refresh, busy, onAccessChange]);
  return { account, setAccount, loadError };
}

export function CompanionHome({ state, select, add, openDevice, openProfile, onAccessChange }) {
  const manage = !state.member;
  const { account, loadError } = useDeviceFleet({enabled: manage, onAccessChange});
  const devices = account?.devices || [];
  const now = new Date();
  const today = householdDate(undefined, now);
  const events = state.events.filter(e => e.visibility !== 'private' && e.showOnDisplay !== false && e.startAt && householdDate(undefined, new Date(e.startAt)) === today)
    .sort((a,b) => a.startAt.localeCompare(b.startAt));
  const list = state.lists.find(item => item.id === 'family') || state.lists[0];
  const openItems = state.shopping.filter(item => item.showOnDisplay === true && item.visibility !== 'private' && !item.completedAt).length;
  const [night, setNight] = useState(false);
  const [nightId, setNightId] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  async function startNight(event) {
    event.preventDefault();
    const chosen = devices.find(d => d.id === nightId) || devices[0];
    if (!chosen) return;
    setSending(true);
    try {
      const reply = await householdRequest('devices', 'POST', {type:'action', ids:[chosen.id], kind:'mode', value:'sleep', minutes:30});
      setNotice(reply.results?.[0]?.status === 'unavailable' ? 'This display is unavailable.' : 'Night mode queued for ' + chosen.name + '.');
      setNight(false);
    } catch (error) {
      if (error.status === 401) onAccessChange(); else setNotice(error.message);
    } finally { setSending(false); }
  }
  const card = (profile, label, secondary, onClick, key) => <button className="comp-display-card" key={key} onClick={onClick}>
    <MiniBoard profile={profile}/><strong>{label}</strong>{secondary}
  </button>;
  return <div className="comp-home">
    <section><div className="comp-section-title"><h2>{manage ? 'Displays' : 'Board layouts'}</h2>
      <button className="comp-link" onClick={() => select(manage ? 'displays' : 'layouts')}>{manage ? devices.length + ' paired' : state.displays.length + ' layouts'}</button></div>
      {loadError && <p role="status" className="planner-message">{loadError}</p>}
      <div className="comp-display-strip">{manage ? devices.length ? devices.map(device => {
        const profile = {...state.displays.find(p => p.id === (device.profileId || 'default')), ...device.appearance};
        const board = device.view || profile?.views?.[0] || 'family';
        const title = profile?.customViews?.find(v => v.id === board)?.name || viewOptions.find(([id]) => id === board)?.[1] || 'Board';
        return card(profile, device.name, <span className={'comp-status' + (deviceOnline(device) ? ' online' : '')}>{title} · {findTheme(profile?.theme || defaultTheme)?.name}</span>, () => openDevice(device.id), device.id);
      }) : <button className="comp-empty-device" onClick={() => select('scan')}><Icon name="Scan"/>Pair your first display</button>
        : state.displays.map(profile => card(profile, profile.name, <span>Board layout</span>, () => openProfile(profile), profile.id))}</div>
    </section>
    <section aria-label="Quick actions"><div className="comp-quick">
      <button onClick={() => add('tasks', list)}><Icon name="Add"/>Add to list</button>
      <button onClick={() => add('events')}><Icon name="Calendar"/>Add event</button>
      {manage && <button disabled={!devices.length} onClick={() => { setNight(!night); setNotice(''); }} aria-expanded={night}><Icon name="Night"/>Night mode</button>}
    </div>
    {night && <form className="edit-form" onSubmit={startNight}><label>Display for night mode
      <select value={devices.some(d => d.id === nightId) ? nightId : devices[0]?.id || ''} onChange={e => setNightId(e.target.value)}>
        {devices.map(d => <option value={d.id} key={d.id}>{d.name}</option>)}</select></label>
      <div className="form-actions"><button className="primary" disabled={sending || !devices.length}>Start for 30 minutes</button>
        <button type="button" disabled={sending} onClick={() => setNight(false)}>Cancel</button></div></form>}
    {notice && <p role="status" className="planner-message">{notice}</p>}</section>
    <section className="comp-today"><div className="comp-section-title"><h2>Today</h2><span>On shared displays</span></div>{events.length ? events.map(event => <button key={event.id} onClick={() => select('events')}>
        <time dateTime={event.startAt}>{new Date(event.startAt).toLocaleTimeString(undefined, {hour:'2-digit',minute:'2-digit',hour12:false})}</time>
        <strong>{event.title}</strong><i className="comp-event-dot" aria-hidden="true"/></button>) : <p>No shared events today.</p>}
        <button onClick={() => select('shopping')}><span className="comp-count">{openItems}</span><strong>{openItems === 1 ? 'item' : 'items'} on Groceries</strong><Icon name="Arrow" size={16}/></button>
      </section>
  </div>;
}
