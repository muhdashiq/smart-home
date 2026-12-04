import React, { useEffect, useRef, useState } from 'react';
import DeviceManager from './DeviceManager';
import DisplayManager from './DisplayManager';
import { completeTask, householdRequest, makeId, readStorage, saveStorage } from './household';
import { pairingId } from './tv-pairing';

const repeatOptions = [['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekly', 'Every week'], ['monthly', 'Every month']];
const sections = [
  ['events', 'Calendar'], ['tasks', 'Tasks'], ['shopping', 'Shopping'],
  ['trips', 'Trips'], ['people', 'Family'], ['photos', 'Photos'], ['displays', 'Displays'], ['account', 'Account'],
];

function Field({ name, label, type = 'text', value, required, children, maxLength = 120 }) {
  return <label>{label}
    {children ? <select name={name} aria-label={label} defaultValue={value || ''} required={required}>{children}</select>
      : <input type={type} name={name} defaultValue={value || ''} required={required} maxLength={maxLength} onInput={(event) => event.currentTarget.setCustomValidity('')} />}
  </label>;
}

function Options({ rows, empty, property = 'title' }) {
  return <><option value="">{empty}</option>{rows.map((row) =>
    <option key={row.id} value={row.id}>{row[property]}</option>)}</>;
}

function localDateTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function dateLabel(date) {
  if (!date) return '';
  if (date.length === 10) {
    return new Date(date + 'T12:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
  return new Date(date).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function dataFrom(form) {
  const data = {};
  new FormData(form).forEach((value, key) => { data[key] = typeof value === 'string' ? value.trim() : value; });
  return data;
}

function Editor({ section, state, item, busy, onSave, onCancel }) {
  const row = { ...item };
  const [validation, setValidation] = useState('');
  const title = section === 'people' ? 'Name' : ({
    events: 'Event name', tasks: 'Task name', shopping: 'Item', trips: 'Trip name',
  })[section];
  const dateFields = {
    events: ['startAt', 'Starts (device time)', 'datetime-local', localDateTime(row.startAt), true],
    tasks: ['due', 'Due date', 'date', row.due, false],
    trips: ['startDate', 'Start date', 'date', row.startDate, false],
  };

  function submit(event) {
    event.preventDefault();
    const values = dataFrom(event.currentTarget);
    if (!values.name && !values.title) {
      setValidation('Enter a name before saving.');
      return;
    }
    if (section === 'events') values.startAt = new Date(values.startAt).toISOString();
    if (section === 'events' || section === 'tasks') values.showOnDisplay = Boolean(values.showOnDisplay);
    if (section === 'tasks' && values.repeat && !values.due) {
      setValidation('Set a due date for a repeating task.');
      return;
    }
    if (section === 'tasks' && (values.due !== row.due || values.repeat !== row.repeat)) delete row.anchorDay;
    onSave({ ...row, ...values, id: row.id || makeId() });
  }

  const date = dateFields[section];
  return <form className="edit-form" onSubmit={submit}>
    <div className="form-grid">
      <Field name={section === 'people' ? 'name' : 'title'} label={title} value={row.name || row.title} required />
      {date && <Field name={date[0]} label={date[1]} type={date[2]} value={date[3]} required={date[4]} />}
      {['events', 'tasks', 'shopping'].includes(section) && <Field name="personId" label="Assigned to" value={row.personId}>
        <Options rows={state.people} empty="Unassigned" property="name" />
      </Field>}
      {section === 'events' && <Field name="location" label="Location" value={row.location} />}
      {section === 'tasks' && <Field name="repeat" label="Repeats" value={row.repeat}>
        {repeatOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>}
      {section === 'shopping' && <Field name="quantity" label="Quantity" value={row.quantity} maxLength={40} />}
      {['tasks', 'shopping'].includes(section) && <Field name="tripId" label="Trip" value={row.tripId}>
        <Options rows={state.trips} empty="Household" />
      </Field>}
    </div>
    {['events', 'tasks'].includes(section) && <label className="check-label">
      <input type="checkbox" name="showOnDisplay" defaultChecked={row.showOnDisplay ?? section === 'events'} />
      Show on shared screens
    </label>}
    {validation && <p className="planner-message" role="status">{validation}</p>}
    <div className="form-actions">
      <button className="primary" disabled={busy} type="submit">Save</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function Itinerary({ trip, busy, onSave, items }) {
  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = dataFrom(form);
    if (!values.title) return;
    onSave({ ...trip, itinerary: [...(trip.itinerary || []), { ...values, id: makeId() }] }).then((saved) => {
      if (saved) form.reset();
    });
  }
  return <div className="itinerary">
    <h3>Itinerary</h3>
    <ul>{[...(trip.itinerary || [])].sort((first, second) => first.date.localeCompare(second.date)).map((entry) =>
      <li key={entry.id}><strong>{entry.title}</strong> <span>{dateLabel(entry.date)} {entry.time} {entry.location}</span>
        <button type="button" disabled={busy} aria-label={'Remove ' + entry.title} onClick={() =>
          onSave({ ...trip, itinerary: trip.itinerary.filter((row) => row.id !== entry.id) })}>Remove</button>
      </li>)}</ul>
    <form onSubmit={add} className="form-grid">
      <Field name="title" label="Activity" required />
      <Field name="date" label="Day" type="date" required />
      <Field name="time" label="Local time" type="time" />
      <Field name="location" label="Location" />
      <button type="submit" disabled={busy}>Add activity</button>
    </form>
    <h3>Linked tasks and purchases</h3>
    {items.length ? <ul>{items.map((row) => <li key={row.id}>{row.title}{row.completedAt && ' · Done'}</li>)}</ul>
      : <p className="planner-muted">Choose this trip when adding a task or shopping item.</p>}
  </div>;
}

function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      try {
        const scale = Math.min(1, 960 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#101a2b';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        let encoded = canvas.toDataURL('image/jpeg', 0.78);
        if (encoded.length > 360000) encoded = canvas.toDataURL('image/jpeg', 0.48);
        if (encoded.length > 360000) throw new Error('Choose a smaller photo.');
        resolve(encoded);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That photo could not be opened. Try a JPEG, PNG, or WebP file.'));
    };
    image.src = url;
  });
}

function Photos({ photos, busy, onAdd, onRemove, onError }) {
  const [uploading, setUploading] = useState(false);
  async function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { photo, caption } = dataFrom(form);
    setUploading(true);
    try {
      const image = await compressPhoto(photo);
      if (await onAdd({ id: makeId(), caption, image })) form.reset();
    } catch (error) {
      onError(error.message);
    } finally {
      setUploading(false);
    }
  }
  return <>
    <p className="planner-muted">Add up to five photos for the Photo Frame on shared household screens.</p>
    {photos.length < 5 && <form className="edit-form" onSubmit={upload}>
      <div className="form-grid">
        <label>Photo<input type="file" name="photo" accept="image/*" required /></label>
        <Field name="caption" label="Caption (optional)" />
      </div>
      <button className="primary" disabled={busy || uploading} type="submit">{uploading ? 'Preparing…' : 'Add photo'}</button>
    </form>}
    <ul className="photo-grid">{photos.map((photo) => <li key={photo.id}>
      <img src={photo.image} alt={photo.caption || 'Household photo'} />
      <span>{photo.caption}</span>
      <button disabled={busy} type="button" onClick={() => onRemove(photo)}>Remove photo</button>
    </li>)}</ul>
  </>;
}

export default function Planner() {
  const [state, setState] = useState(null);
  const [access, setAccess] = useState('loading');
  const [section, setSection] = useState(() => pairingId(new URL(window.location.href)) ? 'account' : 'events');
  const [editing, setEditing] = useState(null);
  const [editingDisplay, setEditingDisplay] = useState(null);
  const revision = useRef(-1);
  const [expandedTrip, setExpandedTrip] = useState('');
  const [myTasks, setMyTasks] = useState(false);
  const [actor, setActor] = useState(() => readStorage('home-display-actor') || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const result = await householdRequest('planner');
      revision.current = result.revision;
      setState(result);
      setAccess('unlocked');
      setMessage('');
    } catch (error) {
      setAccess(error.status === 401 ? 'locked' : 'error');
      if (error.status !== 401) setMessage(error.message);
    }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    function openPairing() {
      if (pairingId(new URL(window.location.href))) selectSection('account');
    }

    window.addEventListener('hashchange', openPairing);
    return () => window.removeEventListener('hashchange', openPairing);
  }, []);
  useEffect(() => {
    if (access !== 'unlocked' || busy || editing || editingDisplay || expandedTrip) return undefined;
    let active = true;
    let pending = false;

    function refresh() {
      if (pending) return;
      pending = true;
      householdRequest('planner?since=' + revision.current).then((result) => {
        if (active && !result.unchanged) {
          revision.current = result.revision;
          setState(result);
        }
      }).catch((error) => {
        if (active && error.status === 401) setAccess('locked');
      }).finally(() => { pending = false; });
    }

    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [access, busy, editing, editingDisplay, expandedTrip]);

  async function unlock(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await householdRequest('unlock', 'POST', dataFrom(event.currentTarget));
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    setBusy(true);
    try {
      await householdRequest('lock', 'POST');
      setAccess('locked');
      setEditing(null);
      setEditingDisplay(null);
      setState(null);
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function save(collection, rows) {
    setBusy(true);
    setMessage('');
    try {
      const result = await householdRequest('planner', 'PUT', { ...state, [collection]: rows });
      revision.current = result.revision;
      setState(result);
      return true;
    } catch (error) {
      setMessage(error.message);
      if (error.status === 401) setAccess('locked');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function saveRow(collection, row) {
    const rows = state[collection];
    return save(collection, rows.some((entry) => entry.id === row.id)
      ? rows.map((entry) => entry.id === row.id ? row : entry)
      : [...rows, row]);
  }

  function remove(row) {
    if (!window.confirm('Remove “' + (row.title || row.caption || 'this photo') + '”?')) return;
    save(section, state[section].filter((entry) => entry.id !== row.id));
  }

  function complete(row) {
    if (!actor || !state.people.some((person) => person.id === actor)) {
      setMessage('Choose who is using Planner before checking off an item.');
      return;
    }
    const updated = section === 'tasks'
      ? completeTask(row, actor)
      : { ...row, completedAt: new Date().toISOString(), completedBy: actor };
    saveRow(section, updated);
  }

  function selectSection(key) {
    setSection(key);
    setEditing(null);
    setEditingDisplay(null);
    setExpandedTrip('');
    setMessage('');
  }

  const personName = (id) => state.people.find((person) => person.id === id)?.name;
  const rows = state?.[section]
    ?.filter((row) => section !== 'tasks' || !myTasks || !actor || row.personId === actor)
    .sort((first, second) =>
    Number(Boolean(first.completedAt)) - Number(Boolean(second.completedAt))
    || (first.startAt || first.due || first.startDate || '').localeCompare(second.startAt || second.due || second.startDate || ''));

  return <main className="planner">
    <header className="planner-header">
      <div><a className="planner-muted" href="/">Home Display</a><h1>Household planner</h1></div>
      {access === 'unlocked' && <div className="planner-user">
        <label>Using Planner as <select value={actor} onChange={(event) => {
          setActor(event.target.value);
          saveStorage('home-display-actor', event.target.value);
        }}><Options rows={state.people} empty="Choose a person" property="name" /></select></label>
        <button type="button" onClick={lock} disabled={busy}>Lock Planner</button>
      </div>}
    </header>

    {message && <p className="planner-message" role="status">{message}</p>}
    {access === 'loading' && <p>Loading household…</p>}
    {access === 'error' && <button type="button" onClick={load}>Try again</button>}
    {access === 'locked' && <form className="edit-form unlock" onSubmit={unlock}>
      <h2>Unlock Planner</h2>
      <p className="planner-muted">Enter the household’s Planner code.</p>
      <label>Planner code<input name="code" type="password" required autoComplete="off" /></label>
      <button className="primary" disabled={busy} type="submit">Unlock</button>
    </form>}

    {access === 'unlocked' && <>
      {state.people.length === 0 && section !== 'people' && section !== 'account' && <p className="planner-notice">Add household members to assign items and record who checks them off. <button onClick={() => selectSection('people')}>Add family members</button></p>}
      <nav className="planner-tabs" aria-label="Planner sections">
        {sections.map(([key, label]) => <button key={key} type="button" aria-current={section === key ? 'page' : undefined}
          onClick={() => selectSection(key)}>{label}</button>)}
      </nav>
      <section className="planner-section" aria-labelledby="section-title">
        <div className="section-heading">
          <h2 id="section-title">{sections.find(([key]) => key === section)[1]}</h2>
          {section !== 'account' && <div className="form-actions">
            <button type="button" onClick={load} disabled={busy}>Reload household data</button>
            {section === 'displays' && <button className="primary" type="button" onClick={() => setEditingDisplay({})} disabled={busy}>Add display</button>}
            {section !== 'photos' && section !== 'displays' && <button className="primary" type="button" onClick={() => setEditing({})} disabled={busy}>Add {({
              events: 'event', tasks: 'task', shopping: 'item', trips: 'trip', people: 'person',
            })[section]}</button>}
          </div>}
        </div>

        {section === 'tasks' && actor && <label className="check-label">
          <input type="checkbox" checked={myTasks} onChange={(event) => setMyTasks(event.target.checked)} /> My tasks
        </label>}
        {section === 'account' ? <DeviceManager onAccessChange={setAccess} />
          : section === 'displays' ? <DisplayManager displays={state.displays} editing={editingDisplay}
          setEditing={setEditingDisplay} busy={busy} onSave={(screen) => saveRow('displays', screen)}
          onRemove={(screen) => save('displays', state.displays.filter(({ id }) => id !== screen.id))} />
          : section === 'photos' ? <Photos photos={state.photos} busy={busy} onAdd={(photo) => saveRow('photos', photo)}
          onRemove={remove} onError={setMessage} /> : <>
          {editing && <Editor key={section + (editing.id || 'new')} section={section} state={state} item={editing} busy={busy}
            onCancel={() => setEditing(null)} onSave={async (row) => {
              const createdBy = row.createdBy || (['tasks', 'shopping'].includes(section) && actor) || undefined;
              if (await saveRow(section, { ...row, createdBy })) setEditing(null);
            }} />}
          {!rows.length && !editing && <p className="planner-muted">Nothing here yet.</p>}
          <ul className="record-list">{rows.map((row) => {
            const latest = row.history?.[row.history.length - 1];
            const meta = [
              dateLabel(row.startAt || row.due || row.startDate),
              personName(row.personId), row.location, row.quantity,
              state.trips.find((trip) => trip.id === row.tripId)?.title,
              repeatOptions.find(([key]) => key && key === row.repeat)?.[1],
            ].filter(Boolean).join(' · ');
            return <li key={row.id}>
              <div className="record">
                <div><h3>{row.name || row.title}</h3>{meta && <p>{meta}</p>}
                  {row.createdBy && <p>Added by {personName(row.createdBy) || 'Household member'}</p>}
                  {latest && <p>Last completed {dateLabel(latest.completedAt)} by {personName(latest.personId) || 'Household member'}</p>}
                  {section === 'shopping' && row.completedAt && <p>Bought by {personName(row.completedBy) || 'Household member'}</p>}
                  {row.showOnDisplay === false && section === 'events' && <p>Planner only</p>}
                </div>
                <div className="record-actions">
                  {section === 'trips' && <button onClick={() => setExpandedTrip(expandedTrip === row.id ? '' : row.id)} aria-expanded={expandedTrip === row.id}>Itinerary</button>}
                  {['tasks', 'shopping'].includes(section) && !row.completedAt &&
                    <button className="primary" onClick={() => complete(row)} disabled={busy}>{section === 'shopping' ? 'Mark bought' : 'Complete'}</button>}
                  <button onClick={() => setEditing(row)} disabled={busy}>Edit</button>
                  {section !== 'people' && <button onClick={() => remove(row)} disabled={busy}>Remove</button>}
                </div>
              </div>
              {section === 'trips' && expandedTrip === row.id && <Itinerary trip={row} busy={busy}
                onSave={(trip) => saveRow('trips', trip)}
                items={[...state.tasks, ...state.shopping].filter((item) => item.tripId === row.id)} />}
            </li>;
          })}</ul>
        </>}
      </section>
    </>}
  </main>;
}
