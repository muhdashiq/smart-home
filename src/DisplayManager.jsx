import { wallTime } from './date-time';
import ThemePicker from './ThemePicker';
import React, { useEffect, useState } from 'react';
import { defaultScreen, defaultSleep, displayPath, rotationOptions, validSleep, viewOptions, widgetOptions } from './display-settings';
import { householdRequest } from './household';
import { upgradeDisplayInstances } from './widget-catalog';
import ViewBuilder from './ViewBuilder';
import SleepClock from './SleepClock';
import { findCities } from './weather';

function OptionList({ label, options, selected, onChange }) {
  function move(index, step) {
    const next = [...selected];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  }

  return <fieldset className="screen-checks">
    <legend>{label}</legend>
    <div className="display-checks">
      {options.map(([id, name]) => <label className="check-label" key={id}>
        <input type="checkbox" checked={selected.includes(id)}
          disabled={selected.length === 1 && selected.includes(id)} onChange={({ target }) => {
            onChange(target.checked ? [...selected, id] : selected.filter((value) => value !== id));
          }} />
        {name}
      </label>)}
    </div>
    {selected.length > 1 && <ol className="display-order" aria-label={label + ' order'}>
      {selected.map((id, index) => {
        const name = options.find(([value]) => value === id)[1];
        return <li key={id}>
          <span>{name}</span>
          <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={'Move ' + name + ' earlier'}>Earlier</button>
          <button type="button" disabled={index === selected.length - 1} onClick={() => move(index, 1)} aria-label={'Move ' + name + ' later'}>Later</button>
        </li>;
      })}
    </ol>}
  </fieldset>;
}

function LocationPicker({ location, onChange }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');
  const [searching, setSearching] = useState(false);

  async function search() {
    if (query.trim().length < 2 || searching) return;
    setSearching(true);
    setResults([]);
    setMessage('');
    try {
      const cities = await findCities(query.trim());
      setResults(cities);
      if (!cities.length) setMessage('No cities matched that search.');
    } catch {
      setMessage('City search is unavailable right now.');
    } finally {
      setSearching(false);
    }
  }

  return <fieldset className="screen-checks">
    <legend>Weather city</legend>
    <p>{location ? location.name : 'Household default'}
      {location && <button type="button" className="location-reset" onClick={() => onChange(null)}>Use household default</button>}
    </p>
    <div className="manager-search">
      <input aria-label="Search weather cities" placeholder="City or postal code" value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            search();
          }
        }} />
      <button type="button" onClick={search} disabled={searching || query.trim().length < 2}>{searching ? 'Searching…' : 'Search'}</button>
    </div>
    {message && <p role="status">{message}</p>}
    <ul>{results.map((city) => <li key={city.id}><button type="button" onClick={() => {
      onChange({ name: city.name, latitude: city.latitude, longitude: city.longitude });
      setResults([]);
      setQuery('');
    }}>{city.name} · {city.region}</button></li>)}</ul>
  </fieldset>;
}

function nextId(name, displays) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 37) || 'display';
  let id = base;
  for (let suffix = 2; displays.some((screen) => screen.id === id); suffix += 1) id = base + '-' + suffix;
  return id;
}

function DisplayEditor({ display, displays, assigned, busy, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => display ? upgradeDisplayInstances(display) : { ...defaultScreen, id: '', name: '' });
  const [validation, setValidation] = useState('');
  const sleep = draft.sleep || defaultSleep;

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function submit(event) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setValidation('Enter a display name.');
      return;
    }
    const zone = draft.timeZone?.trim() || null;
    try {
      if (zone) new Intl.DateTimeFormat('en', { timeZone: zone });
    } catch {
      setValidation('Enter a time zone such as Asia/Kolkata, or leave it blank.');
      return;
    }
    if (!validSleep(sleep)) {
      setValidation('Choose different start and wake times to enable sleep mode.');
      return;
    }
    setValidation('');
    onSave({ ...draft, id: draft.id || nextId(name, displays), name, timeZone: zone, sleep });
  }

  function updateSleep(key, value) {
    update('sleep', { ...sleep, [key]: value });
  }

  return <form className="edit-form display-editor" onSubmit={submit}>
    {assigned.length > 0 && <p className="planner-muted">Devices using this profile · {assigned.map(({ name }) => name).join(', ')}</p>}
    <div className="form-grid">
      <label>Display name<input value={draft.name} maxLength={80} required
        onChange={(event) => update('name', event.target.value)} /></label>
      <label>Clock time zone<input value={draft.timeZone || ''} maxLength={80} placeholder="Household default"
        onChange={(event) => update('timeZone', event.target.value)} /></label>
      <label>Clock format<select value={draft.clockFormat || defaultScreen.clockFormat}
        onChange={(event) => update('clockFormat', event.target.value)}>
        <option value="12">12-hour</option><option value="24">24-hour</option>
      </select></label>
      <label>Rotate views every<select value={draft.seconds} onChange={(event) => update('seconds', Number(event.target.value))}>
        {rotationOptions.map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
      </select></label>
    </div>
    <label className="check-label"><input type="checkbox" checked={draft.large}
      onChange={(event) => update('large', event.target.checked)} /> Larger text for TV</label>
    <label className="check-label"><input type="checkbox" checked={Boolean(draft.keepAwake)}
      onChange={(event) => update('keepAwake', event.target.checked)} /> Keep screen awake when supported</label>
    <ThemePicker label="Display appearance" value={draft.theme} onChange={value => update('theme', value)} />
    <div className="display-fields">
      <OptionList label="Views" options={[...viewOptions, ...(draft.customViews || []).map(view => [view.id, view.name])]} selected={draft.views} onChange={(value) => update('views', value)} />
      <OptionList label="Today widgets" options={widgetOptions} selected={draft.widgets} onChange={(value) => update('widgets', value)} />
    </div>
    <ViewBuilder views={draft.customViews || []} change={customViews => {
      const enabled = draft.views.filter(id => viewOptions.some(([key]) => key === id) || customViews.some(view => view.id === id));
      for (const view of customViews) {
        if (!draft.customViews?.some(existing => existing.id === view.id)) enabled.push(view.id);
      }
      setDraft({ ...draft, customViews, views: enabled.length ? enabled : ['today'] });
    }} />
    <LocationPicker location={draft.location} onChange={(value) => update('location', value)} />
    <fieldset className="screen-checks sleep-settings">
      <legend>Sleep mode</legend>
      <label className="check-label"><input type="checkbox" checked={sleep.enabled}
        onChange={(event) => updateSleep('enabled', event.target.checked)} /> Run every day</label>
      <p className="planner-muted">Uses this display’s clock time zone. The dashboard dims to a clock during these hours.</p>
      <div className="form-grid">
        <label>Sleep time<input type="time" value={sleep.start} required onChange={(event) => updateSleep('start', event.target.value)} /></label>
        <label>Wake time<input type="time" value={sleep.end} required onChange={(event) => updateSleep('end', event.target.value)} /></label>
        <label>Clock color<select value={sleep.color} onChange={(event) => updateSleep('color', event.target.value)}>
          <option value="red">Red</option><option value="amber">Amber</option>
        </select></label>
        <label>Dimness ({sleep.dimness}%)<input type="range" min="0" max="90" step="5" value={sleep.dimness}
          onChange={(event) => updateSleep('dimness', Number(event.target.value))} /></label>
      </div>
      <div className="sleep-preview" aria-label="Sleep mode preview">
        <SleepClock settings={sleep} time={draft.clockFormat === '24' ? '22:30' : '10:30 PM'} />
      </div>
    </fieldset>
    {validation && <p className="planner-message" role="status">{validation}</p>}
    <div className="form-actions">
      <button className="primary" type="submit" disabled={busy}>Save display</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export default function DisplayManager({ displays, editing, setEditing, busy, onSave, onRemove }) {
  const [devices, setDevices] = useState([]);
  useEffect(() => {
    let active = true;
    function loadDevices() {
      householdRequest('devices').then((account) => {
        if (active) setDevices(account.devices);
      }).catch(() => {});
    }
    loadDevices();
    const timer = window.setInterval(loadDevices, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);
  const assignedTo = (id) => devices.filter(({ profileId }) => profileId === id);

  return <>
    <p className="planner-muted">Manage reusable display profiles here. Assign profiles to paired TVs and iPads under Account.</p>
    {editing && <DisplayEditor key={editing.id || 'new'} display={editing.id ? editing : null} displays={displays} assigned={assignedTo(editing.id)}
      busy={busy} onCancel={() => setEditing(null)} onSave={async (display) => {
        if (await onSave(display)) setEditing(null);
      }} />}
    <ul className="record-list managed-displays">
      {displays.map((display) => {
        const assigned = assignedTo(display.id);
        const hasSleep = display.sleep?.enabled;
        return <li key={display.id}>
        <div className="record">
          <div>
            <h3>{display.name}</h3>
            <p>{display.views.map((id) => display.customViews?.find(view => view.id === id)?.name || viewOptions.find(([key]) => key === id)?.[1]).join(' · ')}</p>
            {hasSleep && <p>Sleep mode · {wallTime(display.sleep.start, display.clockFormat)} to {wallTime(display.sleep.end, display.clockFormat)} · {display.timeZone || 'Household time zone'}</p>}
            {assigned.length > 0 && <p>Devices · {assigned.map(({ name }) => name).join(', ')}</p>}
            <input readOnly aria-label={display.name + ' link'} value={window.location.origin + displayPath(display.id)}
              onFocus={(event) => event.target.select()} />
          </div>
          <div className="record-actions">
            <a href={displayPath(display.id) + (display.id === defaultScreen.id ? '?' : '&') + 'preview=1'} target="_blank" rel="noopener noreferrer">Preview display</a>
            <button type="button" disabled={busy} onClick={() => setEditing(display)}>Edit display</button>
            {display.id !== defaultScreen.id && <button type="button" disabled={busy || assigned.length > 0}
              title={assigned.length > 0 ? 'Reassign these devices in Account before removing the profile.' : undefined} onClick={() => {
              if (window.confirm('Remove “' + display.name + '”? Its display link will stop working.')) onRemove(display);
            }}>Remove</button>}
          </div>
        </div>
        </li>;
      })}
    </ul>
  </>;
}
