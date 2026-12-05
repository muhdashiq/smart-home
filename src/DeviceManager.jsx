import { fullscreenTargets, packageBoards } from './profile-boards.js';
import { dateLabel } from './date-time';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { findTheme, defaultTheme } from './themes';
import { deviceOnline, DeviceStatus, Icon, MiniBoard, useDeviceFleet } from './Companion';
import { actionDurations, defaultSleep, displayPath, viewOptions } from './display-settings';
import { householdRequest } from './household';
import FleetPanel from './FleetPanels';
import PhoneDeviceSettings from './PhoneDeviceSettings';
import GuestNetworkSettings from './GuestNetworkSettings';
import ScanTv from './ScanTv';
import { widgetCatalog } from './widget-catalog';

const viewNames = Object.fromEntries([...viewOptions, ['rotation', 'Resume rotation']]);
const actionLabels = {
  'mode:sleep': 'Sleep now', 'mode:wake': 'Wake dashboard', 'mode:schedule': 'Resume schedule',
  'notice': 'Display message', 'reload': 'Reload dashboard',
};

function actionLabel(action) {
  return actionLabels[action.kind + ':' + action.value] || actionLabels[action.kind] || viewNames[action.value] || action.kind;
}

function SelectedActions({ devices, displays, busy, onChange }) {
  const [profileId, setProfileId] = useState(devices[0]?.profileId || 'default');
  const [minutes, setMinutes] = useState(30);
  const [view, setView] = useState('rotation');
  const [notice, setNotice] = useState('');
  const ids = devices.map(({ id }) => id);

  const assigned = displays.find(profile => profile.id === (devices[0]?.profileId || 'default'));
  const boards = devices.every(device => (device.profileId || 'default') === assigned?.id) ? packageBoards(assigned) : [];

  function command(kind, value) {
    return onChange({ ids, type: 'action', kind, value, minutes });
  }

  return <fieldset className="edit-form device-actions" disabled={busy}>
    <legend>Actions for {devices.length === 1 ? devices[0].name : devices.length + ' devices'}</legend>
    {devices.length > 1 && <p className="planner-muted">{devices.map(({ name }) => name).join(', ')}</p>}
    <div className="form-grid">
      <label>Display profile<select value={profileId} onChange={(event) => setProfileId(event.target.value)}>
        {displays.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label>
      <button type="button" onClick={() => onChange({ type: 'assign', ids, profileId })}>Assign profile</button>
      <label>Override duration<select value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>
        {actionDurations.map((duration) => <option value={duration} key={duration}>{duration} minutes</option>)}
      </select></label>
    </div>
    <div className="form-actions">
      <button type="button" onClick={() => command('mode', 'sleep')}>Sleep now</button>
      <button type="button" onClick={() => command('mode', 'wake')}>Wake dashboard</button>
      <button type="button" onClick={() => command('mode', 'schedule')}>Resume schedule</button>
      <button type="button" onClick={() => command('reload', '')}>Reload now</button>
    </div>
    <div className="form-grid">
      <label>Temporary view<select value={view} onChange={(event) => setView(event.target.value)}>
        {Object.entries(viewNames).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
        {boards.map(board => <optgroup key={board.id} label={board.name}>
          <option value={board.id}>{board.name}</option>
          {board.widgets.filter(widget => widget.id).map((widget, index) => <option key={widget.id} value={widget.id}>
            {widgetCatalog[widget.type].title} {index + 1} · Fullscreen
          </option>)}
        </optgroup>)}
      </select></label>
      <button type="button" onClick={() => command('view', view)}>Set view</button>
    </div>
    <form className="form-grid" onSubmit={async (event) => {
      event.preventDefault();
      if (await command('notice', notice)) setNotice('');
    }}>
      <label>Display message<input value={notice} required maxLength={180} onChange={(event) => setNotice(event.target.value)} /></label>
      <button type="submit" disabled={!notice.trim()}>Send message</button>
    </form>
  </fieldset>;
}

function BoardPreview({ device, profile, caption }) {
  const previewLabel = deviceOnline(device) ? 'Live preview' : 'Board preview';
  const container = useRef(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setScale(container.current.clientWidth / 1280);
    measure();
    const observer = window.ResizeObserver && new ResizeObserver(measure);
    observer?.observe(container.current);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  const url = new URL(displayPath(profile.id), window.location.origin);
  url.searchParams.set('preview', '1');
  url.searchParams.set('device', device.id);
  return <figure className="device-preview">
    <div ref={container} className="device-preview-glass">
      <iframe title={device.name + ' ' + previewLabel.toLowerCase()} width="1280" height="720" tabIndex={-1} inert
        style={{transform: 'scale(' + scale + ')'}} src={url.href} />
    </div>
    <figcaption><span>{previewLabel}</span><span>{caption}</span></figcaption>
  </figure>;
}

function DeviceDetail({ remoteOnly, device, devices, profile, photos, displays, busy, message, undo, onUndo, onBack, onChange, onEditProfile, onSaveProfile, onRemove }) {
  const [panel, setPanel] = useState(remoteOnly ? 'remote' : '');
  const [dimness, setDimness] = useState(profile.sleep?.dimness ?? defaultSleep.dimness);
  const boards = profile.views.map(id => {
    const custom = profile.customViews?.find(board => board.id === id);
    return { id, title: custom?.name || viewNames[id] || id,
      subtitle: custom ? custom.widgets.length + (custom.widgets.length === 1 ? ' widget' : ' widgets') : 'Clock, calendar and lists' };
  });
  const requested = device.actions?.find(action => action.kind === 'view' && action.expires > Date.now()
    && ['pending', 'applied'].includes(action.status));
  const activeId = boards.some(board => board.id === requested?.value) ? requested.value : device.view;
  const active = Math.max(0, boards.findIndex(board => board.id === activeId));
  const selected = boards[active];
  const theme = findTheme(profile.theme || defaultTheme);
  const command = (kind, value) => onChange({type:'action', ids:[device.id], kind, value, minutes:30});
  const fullWidgets = fullscreenTargets(profile);
  const [history,setHistory] = useState([]);
  function open(key) { setHistory(pages => [...pages,panel]); setPanel(key); }
  function back() { if (remoteOnly && !history.length) { onBack(); return; } setPanel(history.at(-1) || ''); setHistory(pages => pages.slice(0,-1)); }
  if (['remote','moment','scenes','health','schedule','copy'].includes(panel)) return <FleetPanel key={panel}
    {...{panel,open,back,undo,onUndo,message,device,devices,profile,photos,displays,busy,onChange}}
    preview={panel === 'remote' && <BoardPreview profile={profile} device={device} caption={selected.title}/>}/>;
  if (panel === 'settings') return <PhoneDeviceSettings photos={photos} openPanel={open} {...{device,profile,busy,message,onChange,onEditProfile,onSaveProfile,onRemove}} onBack={back}>
    <GuestNetworkSettings key={device.id} device={device}/>
    <SelectedActions devices={[device]} displays={displays} busy={busy} onChange={onChange}/>
  </PhoneDeviceSettings>;
  return <section className="comp-device-detail">
    <div className="device-toolbar"><button aria-label="Back to displays" onClick={onBack}><Icon name="Back"/></button>
      <button aria-label="Device settings" onClick={() => open('settings')}><Icon name="Settings"/></button></div>
    <header className="device-detail-name"><h1>{device.name}</h1><p><DeviceStatus device={device}/>
      {theme && ' · ' + theme.name + ' theme'}{device.room && ' · ' + device.room}</p></header>
    {message && <p className="planner-message" role="status">{message} {undo && <button disabled={busy} onClick={onUndo}>Undo</button>}</p>}
      <BoardPreview profile={profile} device={device} caption={selected.title + ' · board ' + (active + 1) + ' of ' + boards.length}/>
      <div className="device-quick-controls">
        <button disabled={busy || boards.length < 2} onClick={() => command('view', boards[(active+1)%boards.length].id)}><Icon name="Switch"/>Next board</button>
        <button disabled={busy} aria-expanded={panel === 'fullscreen'} onClick={() => setPanel(panel === 'fullscreen' ? '' : 'fullscreen')}><Icon name="Expand"/>Fullscreen</button>
        <button disabled={busy} onClick={() => command('mode', device.mode === 'sleep' ? 'wake' : 'sleep')}><Icon name="Night"/>{device.mode === 'sleep' ? 'Wake' : 'Night'}</button>
        <button disabled={busy || !onSaveProfile} aria-label={'Night clock dimness, ' + (profile.sleep?.dimness ?? defaultSleep.dimness) + '%'} aria-expanded={panel === 'dimness'} onClick={() => { setDimness(profile.sleep?.dimness ?? defaultSleep.dimness); setPanel(panel === 'dimness' ? '' : 'dimness'); }}><Icon name="Sun"/>{profile.sleep?.dimness ?? defaultSleep.dimness}% dim</button>
      </div>
      {panel === 'fullscreen' && <div className="device-sheet"><h3>Send fullscreen</h3>
        <button onClick={async () => { if (await command('mode','sleep')) setPanel(''); }}>Ambient clock</button>
        {fullWidgets.map(widget => <button key={widget.id} onClick={async () => { if (await command('view',widget.id)) setPanel(''); }}>{widget.label}</button>)}</div>}
      {panel === 'dimness' && <form className="device-sheet" onSubmit={async event => {
        event.preventDefault();
        if (await onChange({type:'appearance', ids:[device.id], settings:{sleep:{ ...defaultSleep, ...profile.sleep, dimness }}})) setPanel('');
      }}><label>Night clock dimness · {dimness}%<input type="range" min="0" max="90" step="5" value={dimness} onChange={e => setDimness(Number(e.target.value))}/></label>
        <button className="primary" disabled={busy}>Save dimness</button></form>}
      <nav className="fleet-links" aria-label="Display tools">{[['remote','Remote control'],['scenes','All screens'],['moment','Send a moment'],['health','Display health']].map(([key,label]) => <button key={key} onClick={() => open(key)}>{label}</button>)}</nav>
      <section className="device-boards"><header><h2>Boards</h2><span>{boards.length > 1 ? 'Rotate every ' + profile.seconds + ' sec' : 'One board'}</span></header>
        {boards.map((board,index) => <button key={board.id} onClick={() => onEditProfile?.(profile,board.id)} disabled={!onEditProfile}>
          <i aria-hidden="true" style={{background:theme?.canvas}}/><span><strong>{board.title}</strong><small>{board.subtitle}</small></span>
          {index === active && device.view === board.id && <em>Showing</em>}<Icon name="Arrow" size={17}/></button>)}</section>
      <details className="device-more"><summary>More controls</summary>
        <SelectedActions devices={[device]} displays={displays} busy={busy} onChange={onChange}/>
        {device.lastSeen && <p>Last check-in · {dateLabel(device.lastSeen)}</p>}
        {device.actions?.length > 0 && <ul className="device-action-status">{device.actions.map(a => <li key={a.kind}>{actionLabel(a)} · {a.status}</li>)}</ul>}
      </details>
  </section>;
}

export default function DeviceManager({ remoteOnly = false, lists = [], people = [], onAccessChange, displays, photos = [], startOpen = false, initialId = '', onOpenDevice, onScan, onEditProfile, onSaveProfile, onPaired }) {
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [room, setRoom] = useState('');
  const [selection, setSelection] = useState([]);
  const [bulk, setBulk] = useState(false);

  const [localDetail, setLocalDetail] = useState('');
  const detail = onOpenDevice ? initialId : localDetail;
  const setDetail = onOpenDevice || setLocalDetail;
  const { account, setAccount, loadError } = useDeviceFleet({onAccessChange, refresh, busy});
  const [undo,setUndo] = useState(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null),Math.max(0,undo.until-Date.now()));
    return () => clearTimeout(timer);
  },[undo]);
  function onUndo() {
    if (undo) return changeDevices({type:'undo',ids:undo.ids,token:undo.token});
  }
  async function changeDevices(change) {
    setBusy(true);
    setMessage('');
    try {
      const { results } = await householdRequest('devices', 'POST', change);
      const unavailable = results.filter(({ status }) => status === 'unavailable').length;
      const finished = results.length - unavailable;
      const queued = results.filter(result => result.undoToken);
      setUndo(queued.length ? {ids:queued.map(r => r.id),token:queued[0].undoToken,until:queued[0].undoUntil} : null);
      const outcome = change.type === 'undo' ? 'Restored previous controls' : change.type === 'action' ? 'Action queued' : 'Saved changes';
      setMessage((finished ? outcome + ' for ' + finished + (finished === 1 ? ' device.' : ' devices.') : '')
        + (unavailable ? ' ' + unavailable + (unavailable === 1 ? ' device is unavailable.' : ' devices are unavailable.') : ''));
      if (finished) {
        try { setAccount(await householdRequest('devices')); }
        catch { setRefresh(value => value + 1); }
      }
      if (finished && change.type === 'edit') setRoom('');
      return finished > 0;
    } catch (error) {
      if (error.status === 401) onAccessChange('locked');
      else setMessage(error.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function remove(device) {
    if (!window.confirm('Remove “' + device.name + '”? When it’s online, this display will return to setup. You can pair it again.')) return;
    setBusy(true);
    setMessage('');
    try {
      await householdRequest('devices?id=' + encodeURIComponent(device.id), 'DELETE');
      setDetail('');
      setAccount((current) => ({ ...current, devices: current.devices.filter(({ id }) => id !== device.id) }));
      setSelection((current) => current.filter((id) => id !== device.id));
      setMessage(device.name + ' was removed.');
    } catch (error) {
      if (error.status === 401) onAccessChange('locked');
      else setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const devices = account?.devices || [];
  const rooms = [...new Set(devices.map((device) => device.room).filter(Boolean))].sort();
  const visibleDevices = room ? devices.filter((device) => device.room === room) : devices;
  const selectedDevices = visibleDevices.filter((device) => selection.includes(device.id));
  const allSelected = visibleDevices.length > 0 && selectedDevices.length === visibleDevices.length;

  const device = devices.find(item => item.id === detail);
  const profile = device && displays.find(p => p.id === (device.profileId || 'default'));
  if (detail && !startOpen) {
    if (device && profile) return <DeviceDetail remoteOnly={remoteOnly} key={device.id} {...{undo,onUndo,devices,photos}} device={device} profile={{...profile,...device.appearance}} displays={displays} busy={busy}
      message={message || loadError} onBack={() => setDetail('')} onChange={changeDevices} onEditProfile={onEditProfile && ((_, boardId) => onEditProfile(profile, boardId))}
      onSaveProfile={onSaveProfile} onRemove={remove}/>;
    return <div className="device-sheet"><p role="status">{loadError || (account ? 'This display is no longer available.' : 'Loading display…')}</p>
      <button onClick={() => setDetail('')}>Back to displays</button></div>;
  }

  return <section aria-labelledby="devices-title">
    <div className="comp-section-title"><h2 id="devices-title">{startOpen ? 'Pair a display' : 'Paired displays'}</h2>
      {!startOpen && devices.length > 0 && <button className="comp-link" aria-expanded={bulk} onClick={() => {setBulk(!bulk); setSelection([]);}}>{bulk ? 'Done' : 'Select'}</button>}</div>
    {loadError && <p className="planner-message" role="status">{loadError} <button onClick={() => setRefresh(r => r+1)}>Retry</button></p>}
    {!account && !loadError && <p role="status">Loading displays…</p>}
    {message && <p className="planner-message" role="status">{message} {undo && <button disabled={busy} onClick={onUndo}>Undo</button>}</p>}
    {account && <>
      {startOpen ? account.available ? <ScanTv lists={lists} people={people} startOpen onClose={() => setDetail('')} displays={displays} onApproved={() => { setRefresh(r => r+1); onPaired?.(); }} onAccessChange={onAccessChange}/>
        : <p>Device pairing is unavailable on this server.</p> : <>
        {!devices.length && <div className="device-empty"><Icon name="Displays" size={40}/><h3>No paired displays</h3>
          <p>{account.available ? 'Open Home Display on your screen, then scan its pairing code.' : 'Device pairing is unavailable on this server.'}</p>
          {account.available && onScan && <button className="primary" onClick={onScan}>Pair a display</button>}</div>}
        {account.available && !onScan && <ScanTv lists={lists} people={people} displays={displays} onApproved={() => setRefresh(r => r+1)} onAccessChange={onAccessChange}/>}
        {!!rooms.length && <label className="device-room-filter">Room<select value={room} onChange={event => { setRoom(event.target.value); setSelection([]); }}>
          <option value="">All rooms</option>{rooms.map(name => <option key={name}>{name}</option>)}</select></label>}
        {bulk && visibleDevices.length > 0 && <button className="comp-link" onClick={() => setSelection(allSelected ? [] : visibleDevices.map(d=>d.id))}>{allSelected ? 'Clear selection' : 'Select visible devices'}</button>}
        {bulk && selectedDevices.length > 0 && <SelectedActions devices={selectedDevices} displays={displays} busy={busy} onChange={changeDevices}/>}
        <ul className="device-list">{visibleDevices.map(device => {
          const assigned = displays.find(p => p.id === (device.profileId || 'default'));
          return <li className="device-record" key={device.id}>
            {bulk && <label className="device-select"><input type="checkbox" checked={selection.includes(device.id)}
              aria-label={'Select ' + device.name} onChange={event => setSelection(ids => event.target.checked ? [...ids,device.id] : ids.filter(id => id !== device.id))}/></label>}
            <button className="device-list-row" aria-label={'Open ' + device.name} onClick={() => { setMessage(''); setDetail(device.id); }}>
              <MiniBoard profile={{...assigned,...device.appearance}}/><span><strong>{device.name}</strong><DeviceStatus device={device}/><small>{[device.room,assigned?.name].filter(Boolean).join(' · ')}</small></span><Icon name="Arrow" size={18}/></button>
            {bulk && device.actions?.length > 0 && <ul className="device-action-status">{device.actions.map(a => <li key={a.kind}>{actionLabel(a)} · {a.status}</li>)}</ul>}
          </li>;
        })}</ul>
      </>}
    </>}
  </section>;
}
