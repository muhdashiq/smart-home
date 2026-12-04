import React, { useState } from 'react';
import { defaultScreen, displayPath, rotationOptions, viewOptions, widgetOptions } from './display-settings';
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

function DisplayEditor({ display, displays, busy, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => display || { ...defaultScreen, id: '', name: '' });
  const [validation, setValidation] = useState('');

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
    setValidation('');
    onSave({ ...draft, id: draft.id || nextId(name, displays), name, timeZone: zone });
  }

  return <form className="edit-form display-editor" onSubmit={submit}>
    <div className="form-grid">
      <label>Display name<input value={draft.name} maxLength={80} required
        onChange={(event) => update('name', event.target.value)} /></label>
      <label>Clock time zone<input value={draft.timeZone || ''} maxLength={80} placeholder="Household default"
        onChange={(event) => update('timeZone', event.target.value)} /></label>
      <label>Time per view<select value={draft.seconds} onChange={(event) => update('seconds', Number(event.target.value))}>
        {rotationOptions.map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
      </select></label>
    </div>
    <label className="check-label"><input type="checkbox" checked={draft.large}
      onChange={(event) => update('large', event.target.checked)} /> Larger text for TV</label>
    <div className="display-fields">
      <OptionList label="Views" options={viewOptions} selected={draft.views} onChange={(value) => update('views', value)} />
      <OptionList label="Today widgets" options={widgetOptions} selected={draft.widgets} onChange={(value) => update('widgets', value)} />
    </div>
    <LocationPicker location={draft.location} onChange={(value) => update('location', value)} />
    {validation && <p className="planner-message" role="status">{validation}</p>}
    <div className="form-actions">
      <button className="primary" type="submit" disabled={busy}>Save display</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export default function DisplayManager({ displays, editing, setEditing, busy, onSave, onRemove }) {
  return <>
    <p className="planner-muted">Open a display’s link once on its TV or iPad. Future changes appear on that screen automatically. Existing bookmarks use the default display.</p>
    {editing && <DisplayEditor key={editing.id || 'new'} display={editing.id ? editing : null} displays={displays}
      busy={busy} onCancel={() => setEditing(null)} onSave={async (display) => {
        if (await onSave(display)) setEditing(null);
      }} />}
    <ul className="record-list managed-displays">
      {displays.map((display) => <li key={display.id}>
        <div className="record">
          <div>
            <h3>{display.name}</h3>
            <p>{display.views.map((id) => viewOptions.find(([key]) => key === id)[1]).join(' · ')}</p>
            <input readOnly aria-label={display.name + ' link'} value={window.location.origin + displayPath(display.id)}
              onFocus={(event) => event.target.select()} />
          </div>
          <div className="record-actions">
            <a href={displayPath(display.id)} target="_blank" rel="noopener noreferrer">Open display</a>
            <button type="button" disabled={busy} onClick={() => setEditing(display)}>Edit display</button>
            {display.id !== defaultScreen.id && <button type="button" disabled={busy} onClick={() => {
              if (window.confirm('Remove “' + display.name + '”? Its display link will stop working.')) onRemove(display);
            }}>Remove</button>}
          </div>
        </div>
      </li>)}
    </ul>
  </>;
}
