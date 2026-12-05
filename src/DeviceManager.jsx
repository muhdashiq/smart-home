import { dateLabel } from './date-time';
import React, { useState } from 'react';
import { DeviceStatus, Icon, MiniBoard, useDeviceFleet } from './Companion';
import { actionDurations, displayPath, viewOptions } from './display-settings';
import { householdRequest } from './household';
import ScanTv from './ScanTv';
import { widgetCatalog } from './widget-catalog';
import { pairingLabel } from './tv-pairing';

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
  const [view, setView] = useState('today');
  const [notice, setNotice] = useState('');
  const ids = devices.map(({ id }) => id);

  const assigned = displays.find(profile => profile.id === (devices[0]?.profileId || 'default'));
  const boards = devices.every(device => (device.profileId || 'default') === assigned?.id) ? assigned?.customViews || [] : [];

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

function EditDevice({ device, onCancel, onChange, busy }) {
  return <form className="edit-form" onSubmit={async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (await onChange({ type: 'edit', ids: [device.id], name: fields.get('name'), room: fields.get('room') })) onCancel();
  }}>
    <div className="form-grid">
      <label>Device name<input name="name" defaultValue={device.name} maxLength={60} required /></label>
      <label>Room<input name="room" defaultValue={device.room || ''} placeholder="Kitchen" maxLength={60} /></label>
    </div>
    <div className="form-actions">
      <button className="primary" type="submit" disabled={busy}>Save device</button>
      <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export default function DeviceManager({ onAccessChange, displays, startOpen = false, initialId = '', onEditProfile, onPaired }) {
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [room, setRoom] = useState('');
  const [selection, setSelection] = useState([]);
  const [editing, setEditing] = useState(null);

  const [detail, setDetail] = useState(initialId);
  const { account, setAccount, loadError } = useDeviceFleet({onAccessChange, refresh, busy});
  async function changeDevices(change) {
    setBusy(true);
    setMessage('');
    try {
      const { results } = await householdRequest('devices', 'POST', change);
      const unavailable = results.filter(({ status }) => status === 'unavailable').length;
      const finished = results.length - unavailable;
      const outcome = change.type === 'action' ? 'Action queued' : 'Saved changes';
      setMessage((finished ? outcome + ' for ' + finished + (finished === 1 ? ' device.' : ' devices.') : '')
        + (unavailable ? ' ' + unavailable + (unavailable === 1 ? ' device is unavailable.' : ' devices are unavailable.') : ''));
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
    if (!window.confirm('Remove “' + device.name + '”? It will need to pair again to see household updates.')) return;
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
  if (device && !startOpen) return <section className="comp-device-detail">
    <button className="comp-link" onClick={() => setDetail('')}><Icon name="Back" size={16}/>All devices</button>
    <div className="comp-section-title"><h2>{device.name}</h2><DeviceStatus device={device}/></div>
    {device.room && <p className="planner-muted">{device.room}</p>}
    {profile && <>
      <div className="comp-live-preview"><iframe tabIndex={-1} inert title={profile.name + ' board preview'}
        src={displayPath(profile.id) + (profile.id === 'default' ? '?' : '&') + 'preview=1&device=' + encodeURIComponent(device.id)} /></div>
      <div className="comp-section-title"><div><h3>{profile.name}</h3><p className="planner-muted">Assigned board layout</p></div>
      {onEditProfile && <button onClick={() => onEditProfile(profile)}>Edit board</button>}</div>
    </>}
    <SelectedActions key={device.id} devices={[device]} displays={displays} busy={busy} onChange={changeDevices} />
    {device.actions?.length > 0 && <ul className="device-action-status">{device.actions.map(a => <li key={a.kind}>{actionLabel(a)} · {a.status}</li>)}</ul>}
    <details><summary>Device settings</summary><EditDevice device={device} busy={busy} onChange={changeDevices} onCancel={() => setDetail('')} />
      <button disabled={busy} onClick={() => remove(device)}>Remove display</button></details>
    {message && <p className="planner-message" role="status">{message}</p>}
  </section>;

  return <section aria-labelledby="devices-title">
    <h3 id="devices-title">{startOpen ? 'Pair a display' : 'Paired devices'}</h3>
    {loadError && <div className="planner-message">
      <p role="status">{loadError}</p>
      <button type="button" onClick={() => setRefresh((value) => value + 1)}>Try again</button>
    </div>}
    {!account && !loadError && <p role="status">Loading devices…</p>}
    {account && <>
      {account.available ? <>
        <p className="planner-muted device-help">Open Home Display on the TV or iPad you want to add, then scan the QR code it shows.</p>
        <ScanTv startOpen={startOpen} displays={displays} onApproved={() => { setRefresh((value) => value + 1); onPaired?.(); }} onAccessChange={onAccessChange} />
      </> : <p className="planner-muted device-help">Device pairing is unavailable on this server.</p>}
      {message && <p className="planner-message" role="status">{message}</p>}
      {devices.length === 0 && account.available && <p className="planner-muted">No devices yet.</p>}
      {!startOpen && devices.length > 0 && <>
        <div className="form-grid device-filters">
          {(rooms.length > 0 || room) && <label>Room<select value={room} onChange={(event) => { setRoom(event.target.value); setSelection([]); }}>
            <option value="">All rooms</option>
            {room && !rooms.includes(room) && <option>{room}</option>}
            {rooms.map((name) => <option key={name}>{name}</option>)}
          </select></label>}
          {visibleDevices.length > 0 && <button type="button" disabled={busy}
            onClick={() => setSelection(allSelected ? [] : visibleDevices.map(({ id }) => id))}>
            {allSelected ? 'Clear selection' : 'Select visible devices'}
          </button>}
        </div>
        {selectedDevices.length > 0 && <SelectedActions devices={selectedDevices} displays={displays} busy={busy} onChange={changeDevices} />}
        <ul className="record-list">{visibleDevices.map((device) => {
          const recent = device.lastSeen && Date.now() - device.lastSeen < 90_000;
          const profile = displays.find(({ id }) => id === device.profileId);
          const status = !device.connected ? 'Waiting for device' : !device.lastSeen ? 'Paired · waiting for first sync'
            : recent ? 'Online' : 'Last seen ' + dateLabel(device.lastSeen);
          return <li key={device.id}>
            <div className="record device-record">
              <button className="comp-display-card" aria-label={'Open ' + device.name} onClick={() => setDetail(device.id)}><MiniBoard profile={profile}/><strong>{device.name}</strong><DeviceStatus device={device}/></button>
              <div>
                <h4><label><input type="checkbox" checked={selection.includes(device.id)} disabled={busy}
                  aria-label={'Select ' + device.name}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setSelection((current) => checked ? [...current, device.id] : current.filter((id) => id !== device.id));
                  }} /> {device.name}</label></h4>
                <p>{[device.room, profile?.name, pairingLabel(device.id), status].filter(Boolean).join(' · ')}</p>
                {recent && <p>Last check-in · {dateLabel(device.lastSeen)}</p>}
                {device.mode && <p>Last reported · {device.mode === 'sleep' ? 'Sleep mode' : viewNames[device.view] || profile?.customViews?.find(view => view.id === device.view)?.name || 'Awake'}</p>}
                {device.build && <p title={device.build}>Build {device.build.slice(0, 8)}</p>}
                {device.actions?.length > 0 && <ul className="device-action-status" aria-label="Recent actions">
                  {device.actions.map((action) => <li key={action.kind}>{actionLabel(action)} · {action.status}</li>)}
                </ul>}
              </div>
              <div className="record-actions">
                <button type="button" disabled={busy} aria-label={'Remove ' + device.name + ' (' + pairingLabel(device.id) + ')'}
                  onClick={() => remove(device)}>Remove</button>
                <button type="button" disabled={busy} aria-label={'Edit ' + device.name}
                  onClick={() => setEditing(editing === device.id ? null : device.id)}>Edit</button>
              </div>
            </div>
            {editing === device.id && <EditDevice key={device.id} device={device} onChange={changeDevices} onCancel={() => setEditing(null)} busy={busy} />}
          </li>;
        })}</ul>
      </>}
    </>}
  </section>;
}
