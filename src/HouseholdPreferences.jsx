import React, { useEffect, useState } from 'react';
import { householdRequest, readStorage, saveStorage } from './household';
import { defaultSchedule as defaultTimes } from './fleet-scenes';
import ThemePicker from './ThemePicker';
import { defaultSleep } from './display-settings';
import './household-preferences.css';

const scenes = ['Morning', 'Day', 'Evening', 'Night'];
const defaultValues = { locale: 'en-IN', temperatureUnit: 'C', theme: 'auto', brightness: 80, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  sleep: defaultSleep, clockFormat: '12', large: false, kidsMode: false, burnIn: true, schedule: defaultTimes };
const fieldNames = { locale: 'Language and region', temperatureUnit: 'Temperature units', theme: 'Theme', brightness: 'Brightness', timeZone: 'Time zone', sleep: 'Quiet hours',
  clockFormat: 'Time format', large: 'Large text', kidsMode: 'Kids mode', burnIn: 'Burn-in protection', schedule: 'Scene times' };

function Page({ title, back, children }) {
  return <section className="house-settings"><header><button type="button" onClick={back} aria-label="Back to household">‹</button><h1>{title}</h1></header>{children}</section>;
}

function SettingInput({ field, value, change }) {
  if (field === 'locale' || field === 'temperatureUnit') {
    const options = field === 'locale' ? [['en-IN', 'English (India)'], ['en-GB', 'English (UK)'], ['en-US', 'English (US)']] : [['C', 'Celsius'], ['F', 'Fahrenheit']];
    return <label>{fieldNames[field]}<select value={value} onChange={e => change(e.target.value)}>
      {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>;
  }
  if (field === 'theme') return <ThemePicker label="Choose theme" value={value} onChange={change}/>;
  if (field === 'sleep') return <fieldset><legend>Quiet hours</legend>
    <label><input type="checkbox" checked={value.enabled} onChange={e => change({ ...value, enabled: e.target.checked })}/> Enabled</label>
    {['start', 'end'].map(key => <label key={key}>{key === 'start' ? 'Start' : 'End'}<input type="time" required value={value[key]}
      onChange={e => change({ ...value, [key]: e.target.value })}/></label>)}</fieldset>;
  if (field === 'schedule') return Object.entries(value).map(([day, times]) => <fieldset key={day}><legend>{day}</legend>
    {times.map((time, i) => <label key={i}>{scenes[i]}<input type="time" required value={time}
      onChange={e => change({ ...value, [day]: times.map((t, j) => i === j ? e.target.value : t) })}/></label>)}</fieldset>);
  if (field === 'clockFormat') return <label>Time format<select value={value} onChange={e => change(e.target.value)}>
    <option value="12">12 hour</option><option value="24">24 hour</option></select></label>;
  if (field === 'brightness') return <label>Brightness · {value}%<input type="range" min="10" max="100" value={value} onChange={e => change(Number(e.target.value))}/></label>;
  if (field === 'timeZone') return <label>Time zone<input required maxLength={80} value={value} onChange={e => change(e.target.value)}/></label>;
  return <label><input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/> {fieldNames[field]}</label>;
}

export function AppearancePresets({ back }) {
  const [data, setData] = useState(null);
  const [room, setRoom] = useState('');
  const [field, setField] = useState('theme');
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    Promise.all([householdRequest('appearance-presets'), householdRequest('devices')]).then(([res, fleet]) => {
      if (alive) setData({ presets: res.presets, devices: fleet.devices });
    }).catch(error => { if (alive) setMessage(error.message); });
    return () => { alive = false; };
  }, [retry]);
  const own = data?.presets.find(preset => preset.room === room)?.settings || {};
  const base = data?.presets.find(preset => !preset.room)?.settings || {};
  const initial = own[field] ?? base[field] ?? defaultValues[field];
  const value = draft?.room === room && draft?.field === field ? draft.value : initial;
  const setValue = next => setDraft({ room, field, value: next });
  async function save(next) {
    setBusy(true);
    try {
      const res = await householdRequest('appearance-presets', 'POST', { room, key: field, value: next });
      setDraft(null);
      setData({ ...data, presets: res.presets });
      setMessage(next === null ? 'Override removed.' : 'Settings saved.');
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  const rooms = [...new Set([...(data?.devices || []).map(device => device.room), ...(data?.presets || []).map(preset => preset.room)].filter(Boolean))].sort();
  return <Page back={back} title="Household settings">{message && <p role="status">{message}</p>}
    {data ? <form onSubmit={e => { e.preventDefault(); save(value); }}><fieldset disabled={busy}>
      <label>Applies to<select value={room} onChange={e => { setDraft(null); setRoom(e.target.value); }}><option value="">Household</option>{rooms.map(r => <option key={r}>{r}</option>)}</select></label>
      <p>{data.devices.filter(d => !room || d.room === room).length} paired displays in this {room ? 'room' : 'household'}</p>
      <label>Setting<select value={field} onChange={e => { setDraft(null); setField(e.target.value); }}>{Object.entries(fieldNames).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
      <p>{own[field] !== undefined ? 'Set here' : room && base[field] !== undefined ? 'From household' : 'Uses display profile defaults'}</p>
      <SettingInput key={field} field={field} value={value ?? initial} change={setValue}/>
      <div className="pref-actions"><button className="primary">Save setting</button>
        {own[field] !== undefined && <button type="button" onClick={() => save(null)}>Reset to inherited</button>}</div>
    </fieldset></form> : <button onClick={() => setRetry(retry + 1)}>{message ? 'Retry' : 'Loading settings…'}</button>}
  </Page>;
}

function devicePosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Location is unavailable in this browser. You can check in manually.')); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (coords.accuracy > 150) reject(new Error('Location is too imprecise. Try again or check in manually.'));
      else resolve([coords.latitude, coords.longitude]);
    }, error => reject(new Error(error.message)), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

function nearHome(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b[0] - a[0]) * rad / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin((b[1] - a[1]) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h))) <= 150;
}

export function PresenceMonitor({ member }) {
  useEffect(() => {
    if (!member) return;
    let mounted = true;
    let pending = false;
    async function refresh() {
      const mode = readStorage('home-display-monitor-' + member);
      if (pending || !mode || document.hidden) return;
      pending = true;
      try {
        const res = await householdRequest('presence');
        const self = res.people.find(person => person.id === member);
        if (res.member !== member || !self?.enrolled || self.pausedUntil > Date.now() || !mounted) return;
        let home;
        if (mode === 'location') {
          const center = readStorage('home-display-presence-center-' + member);
          if (!center) return;
          home = nearHome(center, await devicePosition());
        } else {
          const reference = readStorage('home-display-presence-network-' + member);
          if (!reference) return;
          home = reference === (await householdRequest('presence-network')).network;
        }
        if (mounted && !document.hidden && readStorage('home-display-monitor-' + member) === mode)
          await householdRequest('presence', 'POST', { action: 'refresh', status: home ? 'Home' : 'Away' });
      } catch { /* A failed observation leaves the last check-in to expire. */ }
      finally { pending = false; }
    }
    refresh();
    const timer = setInterval(refresh, 300000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => { mounted = false; clearInterval(timer); document.removeEventListener('visibilitychange', refresh); window.removeEventListener('online', refresh); };
  }, [member]);
  return null;
}

export function HouseholdPresence({ back, member, profiles }) {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [devices, setDevices] = useState([]);
  const [useDraft, setUseDraft] = useState(null);
  useEffect(() => {
    let current = true;
    if (member) householdRequest('devices').then(res => { if (current) setDevices(res.devices); })
      .catch(error => { if (current) setMessage(error.message); });
    return () => { current = false; };
  }, [member]);
  const storageKey = 'home-display-presence-center-' + member;
  const networkKey = 'home-display-presence-network-' + member;
  const monitorKey = 'home-display-monitor-' + member;
  const [monitor, setMonitor] = useState(() => readStorage(monitorKey) || '');
  const [network, setNetwork] = useState(() => readStorage(networkKey));
  const [center, setCenter] = useState(() => readStorage(storageKey));
  useEffect(() => {
    let active = true;
    async function load() {
      try { const res = await householdRequest('presence'); if (active) setData(res); }
      catch (error) { if (active) setMessage(error.message); }
    }
    if (!busy) load();
    const timer = setInterval(() => { if (!busy) load(); }, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [busy, retry]);
  async function submit(action, status) {
    setBusy(true);
    setMessage('');
    try {
      if (action === 'network') {
        const current = await householdRequest('presence-network');
        if (!network) {
          setNetwork(current.network); saveStorage(networkKey, current.network);
          setMessage('Home network remembered on this device. Check again to share your status.'); return;
        }
        status = current.network === network ? 'Home' : 'Away';
        action = 'check';
      }
      if (action === 'locate') {
        const position = await devicePosition();
        if (!center) {
          setCenter(position); saveStorage(storageKey, position);
          setMessage('Home area saved on this device. Check your location to share your status.'); return;
        }
        status = nearHome(center, position) ? 'Home' : 'Away';
        action = 'check';
      }
      const res = await householdRequest('presence', 'POST', action === 'uses' ? { action, ...uses } : { action, status });
      setData(res);
      if (action === 'stop') { setCenter(null); saveStorage(storageKey, null); setNetwork(null); saveStorage(networkKey, null); setMonitor(''); saveStorage(monitorKey, null); }
      setUseDraft(null);
      setMessage(action === 'uses' ? 'Display preferences saved.' : action === 'pause' ? 'Sharing paused for two hours.' : action === 'stop' ? 'Sharing stopped.' : 'Status shared for up to 12 hours.');
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  const uses = useDraft || { device: data?.uses?.device || '', board: data?.uses?.board || '', greet: Boolean(data?.uses?.greet), away: Boolean(data?.uses?.away) };
  const device = devices.find(item => item.id === uses.device);
  const profile = profiles.find(item => item.id === (device?.profileId || 'default'));
  const self = data?.people.find(person => person.id === member);
  return <Page title="Who’s home" back={back}>
    <p>Choose when to share Home or Away with your household. A check-in expires after 12 hours.</p>
    {message && <p role="status">{message}</p>}
    {data ? <ul>{data.people.map(person => <li key={person.id}><strong>{person.name}{person.id === member ? ' (you)' : ''}</strong>
      <span>{person.status}{person.updated && ' · ' + new Date(person.updated).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></li>)}</ul> : <button onClick={() => setRetry(retry + 1)}>Refresh status</button>}
    {member && self ? <fieldset disabled={busy}><legend>Your status</legend>
      {self.pausedUntil > Date.now() && <p>Paused until {new Date(self.pausedUntil).toLocaleTimeString()}.</p>}
      <div className="pref-actions"><button onClick={() => submit('check', 'Home')}>Share Home</button><button onClick={() => submit('check', 'Away')}>Share Away</button></div>
      <button onClick={() => submit('network')}>{network ? 'Check my network and share status' : 'Remember my home network'}</button>
      <button onClick={() => submit('locate')}>{center ? 'Check my location and share status' : 'Set my home area on this device'}</button>
      {self.enrolled && <button onClick={() => submit('pause')}>Pause for two hours</button>}
      {(self.enrolled || center || network) && <button onClick={() => submit('stop')}>Stop sharing and clear home settings</button>}
      {self.enrolled && <fieldset><legend>Use my status on displays</legend>
        {(network || center) && <label>Automatic updates while Companion is open<select value={monitor} onChange={e => { setMonitor(e.target.value); saveStorage(monitorKey, e.target.value); }}>
          <option value="">Off</option>{network && <option value="network">Check home network</option>}{center && <option value="location">Check near home</option>}</select></label>}
        <label>Display<select value={uses.device} onChange={e => setUseDraft({ ...uses, device: e.target.value, board: '', greet: false })}>
          <option value="">Choose a display</option>{devices.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label><input type="checkbox" disabled={!device} checked={uses.greet} onChange={e => setUseDraft({ ...uses, greet: e.target.checked })}/> Greet me when I arrive</label>
        <label>Board on arrival<select disabled={!device} value={uses.board} onChange={e => setUseDraft({ ...uses, board: e.target.value })}>
          <option value="">Keep current board</option>{profile?.views.map(id => <option value={id} key={id}>{profile.customViews?.find(v => v.id === id)?.name || id}</option>)}</select></label>
        <label><input type="checkbox" checked={uses.away} onChange={e => setUseDraft({ ...uses, away: e.target.checked })}/> Use Away when every member opts in and shares Away</label>
        <button disabled={!useDraft} onClick={() => submit('uses')}>Save display preferences</button></fieldset>}
      <small>Automatic checks run every five minutes while Companion is visible. Your home area stays on this device. A VPN or a changed internet address can affect network checks.</small>
    </fieldset> : <p>Use your member code to share your own status.</p>}
  </Page>;
}
