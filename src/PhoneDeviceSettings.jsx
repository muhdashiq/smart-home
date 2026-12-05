import React, { useEffect, useState } from 'react';
import { defaultSleep, rotationOptions, sharedDisplayPhoto, validSleep } from './display-settings';
import { findTheme } from './themes';
import ThemePicker from './ThemePicker';
import { Icon } from './Companion';
import './phone-device.css';

export default function PhoneDeviceSettings({device, profile, photos, busy, message, onBack, onChange, onRemove, onEditProfile, openPanel, children}) {
  const [edit, setEdit] = useState('');
  const [value, setValue] = useState('');
  const [sleep, setSleep] = useState({...defaultSleep, ...profile.sleep});
  const [brightness, setBrightness] = useState(profile.brightness ?? 100);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setBrightness(profile.brightness ?? 100); }, [profile.brightness]);
  const [draftTheme, setDraftTheme] = useState(null);
  const locked = saving || busy;
  async function save(patch) {
    if (locked) return false;
    setSaving(true);
    try { return await onChange({type:'appearance', ids:[device.id], settings:patch}); }
    finally { setSaving(false); }
  }
  function field(key, label) {
    return <div key={key} className="phone-setting-row">
      {edit === key ? <form onSubmit={async event => {
        event.preventDefault();
        if (await onChange({type:'edit',ids:[device.id],name:device.name,room:device.room || '',[key]:value.trim()})) setEdit('');
      }}><label>{label}<input autoFocus required={key === 'name'} maxLength={60} value={value} onChange={e => setValue(e.target.value)}/></label>
        <button disabled={locked}>Save</button><button type="button" onClick={() => setEdit('')}>Cancel</button></form>
        : <button disabled={locked} onClick={() => {setEdit(key);setValue(device[key] || '');}}><strong>{label}</strong><span>{device[key] || 'Choose room'} ›</span></button>}
    </div>;
  }
  const currentSleep = {...defaultSleep,...profile.sleep};
  const schedule = { ...currentSleep, start:sleep.start, end:sleep.end };
  const themes = [...new Set(['daylight','midnight','garden','auto',profile.theme || 'daylight'])];
  return <section className="phone-settings">
    <header><button type="button" aria-label="Back to display" onClick={onBack}><Icon name="Back"/></button><h1>{device.name} settings</h1></header>
    {message && <p role="status">{message}</p>}
    <div className="setting-card">{field('name','Name')}{field('room','Room')}
      <label className="setting-line">Rotate boards<select value={profile.seconds} disabled={locked} onChange={e => save({seconds:Number(e.target.value)})}>
        {rotationOptions.map(n => <option value={n} key={n}>Every {n >= 60 ? n/60+' min' : n+' sec'}</option>)}</select></label>
    </div>
    <div className="setting-card theme-strip"><header><strong>Theme</strong><small>Applies to this display</small></header>
      <div>{themes.map(id => {const t=findTheme(id);return t && <button key={id} disabled={locked} aria-pressed={profile.theme === id} onClick={() => save({theme:id})}>
        <i style={{background:t.canvas}}><b style={{background:t.surface}}/></i><span>{t.name}</span></button>;})}</div>
    </div>
    <ThemePicker label="Choose display theme" value={draftTheme ?? profile.theme} onChange={setDraftTheme}
      photo={photos?.find(sharedDisplayPhoto)?.image}>
      <div className="palette-actions"><button type="button" className="primary" disabled={locked || !draftTheme || draftTheme === profile.theme}
        onClick={async () => { if (await save({theme:draftTheme})) setDraftTheme(null); }}>Save theme</button>
        <button type="button" disabled={locked || !draftTheme} onClick={() => setDraftTheme(null)}>Discard changes</button></div>
    </ThemePicker>
    <div className="setting-card">
      <label className="screen-brightness"><span>Brightness <small>{brightness}%</small></span>
        <input type="range" min="10" max="100" step="5" value={brightness} onChange={e => setBrightness(Number(e.target.value))}/>
      </label>
      {brightness !== (profile.brightness ?? 100) && <button disabled={locked} onClick={() => save({brightness})}>Save brightness</button>}
      <div className="setting-line"><button type="button" onClick={() => {setEdit(edit === 'night' ? '' : 'night');setSleep(currentSleep);}}>
        <strong>Night mode</strong><small>{currentSleep.start} to {currentSleep.end} · Ambient clock</small></button>
        <input type="checkbox" role="switch" aria-label="Night mode" checked={currentSleep.enabled} disabled={locked} onChange={e => save({sleep:{...currentSleep,enabled:e.target.checked}})}/></div>
      {edit === 'night' && <form className="night-window" onSubmit={async e => {e.preventDefault();if (validSleep(schedule) && await save({sleep:schedule})) setEdit('');}}>
        <label>Sleep time<input type="time" required value={sleep.start} onChange={e=>setSleep({...sleep,start:e.target.value})}/></label>
        <label>Wake time<input type="time" required value={sleep.end} onChange={e=>setSleep({...sleep,end:e.target.value})}/></label>
        <button disabled={locked || !validSleep(schedule)}>Save schedule</button></form>}
      <label className="setting-line"><span><strong>Burn-in protection</strong><small>Shift the board a few pixels periodically</small></span>
        <input type="checkbox" role="switch" checked={profile.burnIn !== false} disabled={locked} onChange={e => save({burnIn:e.target.checked})}/></label>
      <label className="setting-line">Touch input<select disabled={locked} value={profile.touch || 'full'} onChange={e => save({touch:e.target.value})}>
        <option value="full">Full</option><option value="view">View only</option><option value="off">Off</option></select></label>
    </div>
    <div className="setting-card">
      <label className="setting-line">Kids mode<input type="checkbox" role="switch" disabled={locked} checked={Boolean(profile.kidsMode)} onChange={e=>save({kidsMode:e.target.checked})}/></label>
      <label className="setting-line">Large text<input type="checkbox" role="switch" disabled={locked} checked={Boolean(profile.large)} onChange={e=>save({large:e.target.checked})}/></label>
      {openPanel && <nav className="fleet-links">{[['schedule','Schedule'],['copy','Copy settings'],['health','Display health']].map(([key,label]) =>
        <button key={key} onClick={()=>openPanel(key)}>{label}</button>)}</nav>}
    </div>
    <details className="device-more"><summary>Where these settings come from</summary>
      {Object.entries({theme:'Theme',brightness:'Brightness',sleep:'Night mode',seconds:'Board rotation',burnIn:'Burn-in protection',large:'Text size',touch:'Touch input',kidsMode:'Kids mode',schedule:'Schedule'}).map(([key,label]) =>
        <div key={key} className="setting-line"><span>{label}<small>{device.appearanceSources?.[key] || 'Board profile'}</small></span>
          {Object.hasOwn(device.overrides || {},key) && <button disabled={locked} aria-label={'Reset '+label} onClick={()=>save({[key]:null})}>Reset</button>}</div>)}</details>
    <button className="remove-screen" disabled={locked} onClick={() => onRemove(device)}>Remove display</button>
    <details className="device-more"><summary>More controls</summary><p>This display uses the {profile.name} board layout.</p>
      {onEditProfile && <button onClick={() => onEditProfile(profile)}>Edit display profile</button>}{children}</details>
  </section>;
}
