import React, {useEffect, useState} from 'react';
import { Icon, DeviceStatus } from './Companion';
import { defaultSchedule, scenes, sceneSettings, validSchedule } from './fleet-scenes';
import { viewOptions } from './display-settings';
import { fullscreenTargets } from './profile-boards';
import { compressPhoto } from './photo-upload';
import './fleet-panels.css';

const titles = {remote:'Remote control',moment:'Send a moment',scenes:'All screens',health:'Display health',schedule:'Schedule',copy:'Copy settings'};
const copyLabels = {boards:'Boards and layouts',theme:'Theme',large:'Text size',brightness:'Brightness',burnIn:'Burn-in protection'};
const names = Object.fromEntries(viewOptions);

function DeviceChecks({devices, selected, setSelected, disabled}) {
  return <fieldset><legend>Send to</legend>{devices.map(d => <label className="fleet-check" key={d.id}>
    <input type="checkbox" disabled={disabled?.(d)} checked={selected.includes(d.id) && !disabled?.(d)}
      onChange={e => setSelected(e.target.checked ? [...selected,d.id] : selected.filter(id => id !== d.id))}/>
    <span>{d.name}<small>{disabled?.(d) ? 'Kids mode · photos unavailable' : d.room}</small></span><DeviceStatus device={d}/></label>)}</fieldset>;
}

function Moment({devices, device, photos, busy, onChange}) {
  const [kind,setKind] = useState('note');
  const [text,setText] = useState('');
  const [duration,setDuration] = useState(12);
  const [photo,setPhoto] = useState(photos[0]?.id || '');
  const [photoSource,setPhotoSource] = useState('phone');
  const [image,setImage] = useState('');
  const [preparing,setPreparing] = useState(false);
  const [photoError,setPhotoError] = useState('');
  const [minutes,setMinutes] = useState(10);
  const [selected,setSelected] = useState([device.id]);
  const ids = devices.filter(d => selected.includes(d.id) && !(kind === 'photo' && d.kidsMode)).map(d => d.id);
  const previewImage = photoSource === 'phone' ? image : photos.find(p => p.id === photo)?.image;
  async function preparePhoto(event) {
    const file = event.target.files?.[0];
    setPhotoError('');
    setImage('');
    if (!file) return;
    setPreparing(true);
    try { setImage(await compressPhoto(file)); }
    catch (error) { setPhotoError(error.message); }
    finally { setPreparing(false); }
  }
  function send(event) {
    event.preventDefault();
    const value = kind === 'photo' ? (photoSource === 'phone' ? {kind,image} : {kind,photo}) : {kind,text,duration};
    onChange({type:'action',ids,kind:'moment',value,minutes});
  }
  return <form onSubmit={send}>
    <div className="fleet-tabs">{['note','photo','timer'].map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
    {kind === 'photo' ? <fieldset disabled={preparing || busy}><legend>Photo</legend>
      <label>Photo source<select value={photoSource} onChange={e => setPhotoSource(e.target.value)}>
        <option value="phone">From your phone</option><option value="album">Household album</option></select></label>
      {photoSource === 'phone' ? <><label>Choose a photo<input type="file" accept="image/*" onChange={preparePhoto}/></label>
        <small>Shared with the selected screens for this moment only.</small>
        {preparing && <p role="status">Preparing photo…</p>}{photoError && <p role="alert">{photoError}</p>}</>
      : <label>Household photo<select value={photo} onChange={e => setPhoto(e.target.value)}>
      {!photos.length && <option value="">Add a photo in Content first</option>}
      {photos.map((p,i) => <option key={p.id} value={p.id}>{p.caption || 'Photo '+(i+1)}</option>)}</select></label>}</fieldset>
      : <label>{kind === 'note' ? 'Your note' : 'Timer label'}<input required={kind === 'note'} maxLength={kind === 'note' ? 180 : 100}
        value={text} onChange={e => setText(e.target.value)}/></label>}
    {kind === 'timer' ? <label>Timer length in minutes<input type="number" min="1" max="180" required value={duration} onChange={e => setDuration(Number(e.target.value))}/></label> :
      <label>Show for<select value={minutes} onChange={e => setMinutes(e.target.value === 'until-cleared' ? e.target.value : Number(e.target.value))}>
        {[5,10,30].map(n => <option key={n} value={n}>{n} minutes</option>)}<option value="until-cleared">Until I clear it</option></select></label>}
    <div className={'fleet-sample '+kind}>{kind === 'note' ? text || 'Your note' : kind === 'timer' ? duration + ':00' :
      previewImage && <img alt="Selected photo preview" src={previewImage}/>}</div>
    <DeviceChecks {...{devices,selected,setSelected}} disabled={d => kind === 'photo' && d.kidsMode}/>
    <button className="primary" disabled={busy || !ids.length || (kind === 'note' && !text.trim()) || (kind === 'photo' && (preparing || !previewImage))}>Send to {ids.length} {ids.length === 1 ? 'screen' : 'screens'}</button>
    <button type="button" disabled={busy || !ids.length} onClick={() => onChange({type:'action',ids,kind:'clearMoment'})}>Clear moment on selected screens</button>
  </form>;
}

function Scenes({devices,displays,onChange,busy}) {
  const [scene,setScene] = useState('Evening');
  const [selected,setSelected] = useState(devices.map(d => d.id));
  const targets = devices.filter(d => selected.includes(d.id));
  return <><div className="fleet-tabs">{scenes.map(s => <button key={s} aria-pressed={scene === s} onClick={() => setScene(s)}>{s}</button>)}</div>
    <DeviceChecks {...{devices,selected,setSelected}}/>
    <ul className="fleet-results">{targets.map(d => {
      const profile = displays.find(p => p.id === (d.profileId || 'default'));
      if (!profile) return null;
      const settings = sceneSettings(scene,profile);
      const board = profile.customViews?.find(b => b.id === settings.view)?.name || names[settings.view];
      return <li key={d.id}><strong>{d.name}</strong><span>{settings.off ? 'Black screen' : settings.clockOnly ? 'Clock only' : settings.sleep ? 'Night clock' : board}{settings.brightness && ' · '+settings.brightness+'%'}</span></li>;
    })}</ul>
    <button className="primary" disabled={busy || !targets.length} onClick={() => onChange({type:'action',ids:targets.map(d=>d.id),kind:'scene',value:scene})}>Apply {scene} for 2 hours</button></>;
}

function clockMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function ScheduleTimeline({ times, sleep }) {
  const minutes = times.map(clockMinutes);
  const boundaries = [0, ...minutes, 1440];
  const labels = ['Night', ...scenes.slice(0,4)];
  const start = sleep?.enabled ? clockMinutes(sleep.start) : 0;
  const end = sleep?.enabled ? clockMinutes(sleep.end) : 0;
  const quiet = start > end ? [[0,end],[start,1440]] : [[start,end]];
  return <figure className="fleet-timeline">
    <figcaption>Daily schedule</figcaption>
    <div className="fleet-axis" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
    <div className="fleet-dayparts" aria-hidden="true">{labels.map((name,i) =>
      <span className={'part-'+name.toLowerCase()} key={i} style={{width:(boundaries[i+1]-boundaries[i])/14.4+'%'}}/>)}</div>
    {sleep?.enabled && <div className="fleet-quiet" aria-hidden="true">{quiet.map(([from,to]) =>
      <span key={from} style={{left:from/14.4+'%',width:(to-from)/14.4+'%'}}/>)}</div>}
    <small>{sleep?.enabled ? 'Quiet hours · '+sleep.start+'–'+sleep.end : 'Quiet hours off'}</small>
  </figure>;
}

function Schedule({device,profile,onChange,busy}) {
  const [day,setDay] = useState('Weekdays');
  const scheduleKey = JSON.stringify(profile.schedule || defaultSchedule);
  const [times,setTimes] = useState(() => JSON.parse(scheduleKey));
  useEffect(() => { setTimes(JSON.parse(scheduleKey)); }, [scheduleKey]);
  const save = settings => onChange({type:'appearance',ids:[device.id],settings});
  const valid = validSchedule(times);
  return <><p>{device.appearanceSources?.schedule ? 'Times from '+device.appearanceSources.schedule : profile.schedule ? 'Using board schedule' : 'Daily scenes are off'} · {profile.timeZone || 'household time zone'}</p>
    <div className="fleet-tabs">{Object.keys(defaultSchedule).map(k => <button key={k} aria-pressed={day === k} onClick={() => setDay(k)}>{k}</button>)}</div>
    {valid && <ScheduleTimeline times={times[day]} sleep={profile.sleep}/>}
    <form onSubmit={e => {e.preventDefault();save({schedule:times});}}>
      {times[day].map((time,index) => {
        const scene = scenes[index];
        const settings = sceneSettings(scene,profile);
        const board = settings.sleep ? 'Night clock' : profile.customViews?.find(b => b.id === settings.view)?.name || names[settings.view];
        return <label key={scene} className="fleet-daypart-row">
          <strong><i aria-hidden="true" className={'part-'+scene.toLowerCase()}/>{scene}</strong>
          <input aria-label={scene+' start'} type="time" required value={time} onChange={e =>
            setTimes({...times,[day]:times[day].map((t,i) => index === i ? e.target.value : t)})}/>
          <small>{board} · {settings.brightness}%</small></label>;
      })}
      {!valid && <p role="status">Set the four times in order from morning to night.</p>}
      <button className="primary" disabled={busy || !valid}>Save display schedule</button>
      <button type="button" disabled={busy || !device.overrides?.schedule} onClick={() => save({schedule:null})}>Follow inherited times</button>
    </form></>;
}

function HealthHistory({ health }) {
  const interval = 30 * 60 * 1000;
  const format = time => new Date(time).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
  const duration = ms => ms > 0 && ms < 60000 ? '<1 min' : Math.round(ms/60000)+' min';
  return <figure className="fleet-timeline"><figcaption>Last 24 hours</figcaption>
    {health.history ? <>
      <div className="fleet-health-bars" aria-hidden="true">{health.history.map(([awake,night],i) =>
        <span key={i}><i className="activity-awake" style={{height:100*awake/interval+'%'}}/>
          <i className="activity-night" style={{height:100*night/interval+'%'}}/></span>)}</div>
      <div className="fleet-axis"><span>{format(health.historyStart)} yesterday</span><span>Now</span></div>
      <div className="fleet-key">{[['awake','Awake'],['night','Night'],['unknown','No report']].map(([key,label]) =>
        <span key={key}><i className={'activity-'+key}/>{label}</span>)}</div>
      <details><summary>Half-hour readings</summary><table className="fleet-readings"><thead><tr>
        {['From','Awake','Night','No report'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{health.history.map(([awake,night],i) => <tr key={i}><th scope="row">{format(health.historyStart+i*interval)}</th>
          <td>{duration(awake)}</td><td>{duration(night)}</td><td>{duration(interval-awake-night)}</td></tr>)}</tbody></table></details>
    </> : <p>Awaiting the first display report.</p>}
  </figure>;
}

function Health({device,busy,onChange}) {
  const command = kind => onChange({type:'action',kind,ids:[device.id]});
  const identify = device.actions?.find(a => a.kind === 'identify' && a.expires > Date.now());
  const health = device.health || {};
  const diagnostics = {health, build:device.build || null, lastSeen:device.lastSeen ? new Date(device.lastSeen).toISOString() : null,
    mode:device.mode || null, actions:device.actions?.map(a => ({kind:a.kind,status:a.status})) || []};
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(diagnostics,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href=url; link.download='display-diagnostics.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url),5000);
  }
  return <><DeviceStatus device={device}/><dl><dt>Last check-in</dt><dd>{device.lastSeen ? new Date(device.lastSeen).toLocaleString() : 'Awaiting first report'}</dd>
    <dt>App build</dt><dd>{device.build || 'Awaiting first report'}</dd><dt>Current mode</dt><dd>{device.mode || 'Unknown'}</dd>
    <dt>Connection estimate</dt><dd>{health.connection || 'Unavailable on this browser'}</dd>
    <dt>App session started</dt><dd>{health.boot ? new Date(health.boot).toLocaleString() : 'Awaiting app report'}</dd>
    <dt>Observed awake time · last 24 hours</dt><dd>{health.awake != null ? Math.floor(health.awake / 60000)+' min' : 'Awaiting check-ins'}</dd>
    <dt>Wi-Fi signal strength</dt><dd>Unavailable on this browser</dd></dl>
    <HealthHistory health={health}/>
    {identify && <p role="status">Identify code {identify.value} · {identify.status}</p>}
    <button disabled={busy} onClick={() => command('identify')}>Identify this display</button>
    <button disabled={busy} onClick={() => command('sync')}>Sync now</button>
    <button disabled={busy} onClick={() => {if (window.confirm('Restart Home Display on '+device.name+'?')) command('reload');}}>Restart the app</button>
    <button onClick={download}>Download diagnostics</button>
    <ul className="fleet-results">{diagnostics.actions.map(a => <li key={a.kind}>{a.kind}<span>{a.status}</span></li>)}</ul></>;
}

function Remote({device,profile,busy,onChange,open,preview}) {
  const command = (kind,value) => onChange({type:'action',ids:[device.id],kind,value,minutes:30});
  const boards = profile.views;
  const active = kind => device.actions?.find(a => a.kind === kind && a.expires > Date.now() && ['pending','applied'].includes(a.status));
  const index = Math.max(0,boards.indexOf(active('view')?.value || device.view));
  const [widget,setWidget] = useState('');
  const fullscreen = fullscreenTargets(profile);
  const full = fullscreen.some(target => target.id === (active('view')?.value || device.view));
  const night = active('mode') ? active('mode').value === 'sleep' : device.mode === 'sleep';
  const selection = fullscreen.find(target => target.id === widget)?.id || fullscreen.find(target => target.id === 'hub-agenda')?.id || fullscreen[0]?.id;
  return <>{preview}<div className="fleet-tabs">
    {[-1,1].map(n => <button key={n} disabled={busy || boards.length < 2} onClick={() => command('view',boards[(index+n+boards.length)%boards.length])}>{n === 1 ? 'Next board' : 'Previous'}</button>)}
    <button disabled={busy} aria-pressed={night} onClick={() => command('mode',night ? 'wake' : 'sleep')}>Toggle night</button>
    </div><label>Fullscreen widget<select value={selection || ''} onChange={e=>setWidget(e.target.value)}>{!selection && <option value="">No widgets available</option>}
      {fullscreen.map(w => <option key={w.id} value={w.id}>{w.label}</option>)}</select></label>
    <button disabled={busy || !selection} aria-pressed={full} onClick={() => command('view',full ? 'rotation' : selection)}>{full ? 'Exit fullscreen' : 'Show fullscreen'}</button>
    <label>Brightness</label><div className="fleet-tabs">{[20,40,60,80,100].map(n => <button key={n} disabled={busy}
      aria-pressed={Number(active('brightness')?.value || profile.brightness || 100) === n} onClick={() => command('brightness',n)}>{n}%</button>)}</div>
    <button onClick={() => open('scenes')}>All screens</button><button onClick={() => open('moment')}>Send a moment</button></>;
}

function describe(key,profile) {
  if (key === 'boards') return profile.views.map(id => profile.customViews?.find(b=>b.id===id)?.name || names[id] || id).join(', ');
  if (key === 'brightness') return (profile.brightness ?? 100)+'%';
  if (key === 'large') return profile.large ? 'Large' : 'Standard';
  if (key === 'burnIn') return profile.burnIn !== false ? 'On' : 'Off';
  return profile[key] || 'daylight';
}

function CopySettings({device,devices,profile,displays,busy,onChange}) {
  const options = devices.filter(d => d.id !== device.id);
  const [id,setId] = useState(options[0]?.id || '');
  const [checked,setChecked] = useState(Object.keys(copyLabels));
  const target = options.find(d => d.id === id);
  if (!target) return <p>Pair another display to copy settings.</p>;
  const to = {...displays.find(p => p.id === (target.profileId || 'default')),...target.appearance};
  if (!to.views) return <p>Refresh the display list to load this profile.</p>;
  const different = key => key === 'boards' ? ['views','customViews','familyTiles'].some(k => JSON.stringify(to[k]) !== JSON.stringify(profile[k])) : describe(key,to) !== describe(key,profile);
  const fields = checked.filter(different);
  return <><label>Copy from {device.name} to<select value={id} onChange={e=>setId(e.target.value)}>
    {options.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
    <fieldset><legend>Changes on {target.name}</legend>{Object.entries(copyLabels).map(([k,label]) =>
      <label className="fleet-check" key={k}><input type="checkbox" checked={fields.includes(k)} disabled={!different(k)}
        onChange={e=>setChecked(e.target.checked ? [...checked,k] : checked.filter(key=>key!==k))}/><span>{label}
        <small>{different(k) ? describe(k,to)+' → '+describe(k,profile) : 'Already the same'}</small></span></label>)}</fieldset>
    <button className="primary" disabled={busy || !fields.length} onClick={()=>onChange({type:'copy',source:device.id,ids:[target.id],fields})}>Copy {fields.length} settings to {target.name}</button></>;
}

export default function FleetPanel({panel,open,back,undo,onUndo,message,...context}) {
  const Panel = {remote:Remote,scenes:Scenes,moment:Moment,schedule:Schedule,health:Health,copy:CopySettings}[panel];
  return <section className="fleet-panel"><header><button aria-label="Back" onClick={back}><Icon name="Back"/></button><div>
    <small>{context.device.name}</small><h1>{titles[panel]}</h1></div></header>
    {message && <p role="status">{message} {undo && <button disabled={context.busy} onClick={onUndo}>Undo</button>}</p>}
    <Panel {...context} open={open}/></section>;
}
