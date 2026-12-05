import { PresenceMonitor } from './HouseholdPreferences';
import { CompanionFrame, CompanionHome, tabSections } from './Companion';
import { CompanionContent, CompanionHousehold } from './CompanionCollections';
import { subscribeChanges } from './live-changes';
import TaskLists, { MemberAccess } from './TaskLists';
import { dateLabel, wallTime } from './date-time';
import useTheme from './useTheme';
import LaunchScreen from './LaunchScreen';
import { defaultTheme, findTheme, migrateThemeId } from './themes';
import TodoistAccounts from './TodoistAccounts';
import ThemePicker from './ThemePicker';
import AppInstall from './AppInstall';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import DeviceManager from './DeviceManager';
import DisplayManager from './DisplayManager';
import { completeTask, householdRequest, makeId, readStorage, saveStorage } from './household';
import { pairingId } from './tv-pairing';

const repeatOptions = [['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekly', 'Every week'], ['monthly', 'Every month']];
const sections = [
  ['events', 'Calendar'], ['tasks', 'Tasks'], ['shopping', 'Shopping'],
  ['trips', 'Trips'], ['people', 'Family'], ['photos', 'Photos'], ['displays', 'Displays'], ['account', 'Account'],
];

function routeSection(prepare) {
  const url = new URL(window.location.href);
  if (pairingId(url)) return prepare ? 'account' : 'scan';
  if (url.searchParams.has('state') || url.hash === '#accounts') return 'account';
  const route = url.hash.slice(1);
  if (route === 'devices' || /^display\/[a-f0-9-]+$/.test(route)) return 'displays';
  if (!prepare && Object.values(tabSections).flat().includes(route)) return route;
  return prepare ? 'tasks' : 'home';
}

function Field({ name, label, type = 'text', value, required, children, autoFocus, maxLength = 120 }) {
  return <label>{label}
    {children ? <select name={name} aria-label={label} defaultValue={value || ''} required={required}>{children}</select>
      : <input autoFocus={autoFocus} type={type} name={name} defaultValue={value || ''} required={required} maxLength={maxLength} onInput={(event) => event.currentTarget.setCustomValidity('')} />}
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

function dataFrom(form) {
  const data = {};
  new FormData(form).forEach((value, key) => { data[key] = typeof value === 'string' ? value.trim() : value; });
  return data;
}

function Editor({ section, state, item, busy, autoFocus, onSave, onCancel }) {
  const row = { ...item };
  const [validation, setValidation] = useState('');
  const [scope, setScope] = useState(row.visibility || (state.member && !row.id ? 'private' : 'shared'));
  const [taskList, setTaskList] = useState(row.listId || state.lists[0]?.id);
  const personalTask = section === 'tasks' && state.lists.find(list => list.id === taskList)?.visibility === 'personal';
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
    if (['events', 'tasks', 'shopping'].includes(section)) values.showOnDisplay = Boolean(values.showOnDisplay);
    if (section === 'events' && values.visibility === 'private') values.showOnDisplay = false;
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
      <Field autoFocus={autoFocus} name={section === 'people' ? 'name' : 'title'} label={title} value={row.name || row.title} required />
      {date && <Field name={date[0]} label={date[1]} type={date[2]} value={date[3]} required={date[4]} />}
      {['events', 'tasks', 'shopping'].includes(section) && <Field name="personId" label="Assigned to" value={row.personId}>
        <Options rows={state.people} empty="Unassigned" property="name" />
      </Field>}
      {section === 'events' && <Field name="location" label="Location" value={row.location} />}
      {section === 'tasks' && !row.id && <label>List<select name="listId" value={taskList} onChange={event => setTaskList(event.target.value)}>
        {state.lists.map(list => <option key={list.id} value={list.id}>{list.title} · {list.visibility === 'personal' ? 'Private' : 'Shared'}</option>)}
      </select></label>}
      {section === 'tasks' && <Field name="repeat" label="Repeats" value={row.repeat}>
        {repeatOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>}
      {section === 'shopping' && <Field name="quantity" label="Quantity" value={row.quantity} maxLength={40} />}
      {['tasks', 'shopping'].includes(section) && <Field name="tripId" label="Trip" value={row.tripId}>
        <Options rows={state.trips} empty="Household" />
      </Field>}
    </div>
    {section === 'events' && state.member && (!row.id || row.ownerId === state.member) && <label>Event visibility
      <select name="visibility" value={scope} onChange={event => setScope(event.target.value)}>
        <option value="private">Private · Only me</option><option value="shared">Shared · Household</option>
      </select></label>}
    {((section === 'events' && scope !== 'private') || (section === 'tasks' && !personalTask) || section === 'shopping') && <label className="check-label">
      <input type="checkbox" name="showOnDisplay" defaultChecked={row.showOnDisplay ?? (section === 'events' || !row.id)} />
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
      <li key={entry.id}><strong>{entry.title}</strong> <span>{dateLabel(entry.date)} {entry.time && 'at ' + wallTime(entry.time)} {entry.location}</span>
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

export default function Planner({ prepare = false }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const editorTrigger = useRef(null);
  const addButton = useRef(null);
  const settings = useRef(null);
  useEffect(() => {
    if (!prepare) return;
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, [prepare]);

  const [theme, setTheme] = useState(() => {
    const stored = readStorage('home-display-planner-theme');
    const migrated = migrateThemeId(stored);
    const value = findTheme(migrated) ? migrated : defaultTheme;
    if (stored && stored !== value) saveStorage('home-display-planner-theme', value);
    return value;
  });
  useTheme(theme);
  const [state, setState] = useState(null);
  const [access, setAccess] = useState('loading');
  const [section, setSection] = useState(() => routeSection(prepare));
  const [deviceId, setDeviceId] = useState(() => location.hash.match(/^#display\/([a-f0-9-]+)$/)?.[1] || '');
  const [initialBoard, setInitialBoard] = useState('');
  const [editing, setEditing] = useState(null);
  const [editingDisplay, setEditingDisplay] = useState(null);
  const returnDevice = useRef('');
  const [calendarScope, setCalendarScope] = useState('');
  const revision = useRef(-1);
  const loadGeneration = useRef(0);
  const [expandedTrip, setExpandedTrip] = useState('');
  const [myTasks, setMyTasks] = useState(false);
  const [listId, setListId] = useState('family');
  const [showDone, setShowDone] = useState(false);
  const activeList = state?.lists.find(list => list.id === listId) || state?.lists[0];
  const [chosenActor, setActor] = useState(() => readStorage('home-display-actor') || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const actor = state?.member || chosenActor;

  const clearSession = useCallback(() => {
    ++loadGeneration.current;
    revision.current = -1;
    setAccess('locked');
    setState(null);
    setEditing(null);
    setEditingDisplay(null);
    setExpandedTrip('');
    setListId('family');
    setMyTasks(false);
    setShowDone(false);
  }, []);

  async function load() {
    const generation = ++loadGeneration.current;
    try {
      const result = await householdRequest('planner');
      if (generation !== loadGeneration.current) return;
      revision.current = result.revision;
      setState(result);
      setAccess('unlocked');
      setMessage('');
    } catch (error) {
      if (generation !== loadGeneration.current) return;
      if (error.status === 401) clearSession();
      else {
        setAccess('error');
        setMessage(error.message);
      }
    }
  }

  useEffect(() => {
    load();
    function sessionChanged(event) {
      if (event.key === 'planner-session-change') window.location.reload();
    }
    window.addEventListener('storage', sessionChanged);
    return () => window.removeEventListener('storage', sessionChanged);
  }, []);
  useEffect(() => {
    function openPairing() {
      selectSection(routeSection(prepare), false);
      setDeviceId(location.hash.match(/^#display\/([a-f0-9-]+)$/)?.[1] || '');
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
      const generation = loadGeneration.current;
      householdRequest('planner?since=' + revision.current + '&member=' + encodeURIComponent(state?.member || '')).then((result) => {
        if (active && generation === loadGeneration.current && !result.unchanged) {
          revision.current = result.revision;
          setState(result);
        }
      }).catch((error) => {
        if (active && generation === loadGeneration.current && error.status === 401) clearSession();
      }).finally(() => { pending = false; });
    }

    const unsubscribe = subscribeChanges(state?.transport, refresh);
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [access, busy, editing, editingDisplay, expandedTrip, state?.member, state?.transport]);

  async function unlock(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await householdRequest('unlock', 'POST', dataFrom(event.currentTarget));
      saveStorage('planner-session-change', makeId());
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
      saveStorage('planner-session-change', makeId());
      clearSession();
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function save(collection, rows) {
    if (prepare && !online) {
      setMessage('Reconnect to save your changes.');
      return false;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await householdRequest('planner', 'PUT', { ...state, [collection]: rows });
      revision.current = result.revision;
      setState(result);
      return true;
    } catch (error) {
      if (error.status === 409) { setEditing(null); await load(); }
      setMessage(error.message);
      if (error.status === 401) clearSession();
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

  function reopen(row) {
    const history = [...(row.history || [])];
    const last = history.pop();
    const restored = { ...row, history };
    delete restored.completedAt;
    if (row.repeat && last?.due) restored.due = last.due;
    saveRow('tasks', restored);
  }

  function complete(row) {
    if (!actor || !state.people.some((person) => person.id === actor)) {
      if (prepare && !state.people.length) {
        selectSection('people');
        setMessage('Add a family member to record who checks off items.');
      } else {
        setMessage('Choose who is using Planner before checking off an item.');
        if (prepare && settings.current) {
          settings.current.open = true;
          settings.current.querySelector('select')?.focus();
        }
      }
      return;
    }
    const updated = section === 'tasks'
      ? completeTask(row, actor)
      : { ...row, completedAt: new Date().toISOString(), completedBy: actor };
    saveRow(section, updated);
  }

  function openEditor(event, row) {
    editorTrigger.current = event.currentTarget;
    setEditing(row);
  }

  function dismissEditor() {
    setEditing(null);
    requestAnimationFrame(() => {
      const trigger = editorTrigger.current;
      (trigger?.isConnected ? trigger : addButton.current)?.focus();
    });
  }

  function selectSection(key, updateUrl = true) {
    returnDevice.current = '';
    setCalendarScope('');
    if (!prepare && updateUrl && location.hash !== '#' + key) history.pushState(null, '', location.pathname + '#' + key);
    setDeviceId('');
    setInitialBoard('');
    if (!prepare) window.scrollTo(0,0);
    setMoreOpen(false);
    setSection(key);
    setEditing(null);
    setEditingDisplay(null);
    setExpandedTrip('');
    setMessage('');
  }

  function openProfile(profile, boardId) {
    selectSection('layouts');
    returnDevice.current = deviceId;
    setInitialBoard(boardId || '');
    setEditingDisplay(profile);
  }
  if (access === 'loading') return <LaunchScreen>{prepare ? 'Loading Prepare…' : 'Loading Companion…'}</LaunchScreen>;

  const boardSection = section === 'layouts' || section === 'displays' && (prepare || Boolean(state?.member));

  const personName = (id) => state.people.find((person) => person.id === id)?.name;
  const rows = state?.[section]
    ?.filter(row => section !== 'events' || !calendarScope || (row.visibility === 'private') === (calendarScope === 'private'))
    .filter((row) => section !== 'tasks' || (row.listId === activeList?.id && (!myTasks || !actor || row.personId === actor)))
    .sort((first, second) =>
    Number(Boolean(first.completedAt)) - Number(Boolean(second.completedAt))
    || (first.startAt || first.due || first.startDate || '').localeCompare(second.startAt || second.due || second.startDate || ''));

  const completedTasks = section === 'tasks' ? (rows || []).filter(row => {
    if (row.completedAt) return true;
    const last = row.history?.[row.history.length - 1];
    return row.repeat && last?.due && completeTask({ ...row, due: last.due, history: [] }, actor).due === row.due;
  }) : [];

  const personControls = access === 'unlocked' && <div className="planner-user">
    <label>Using Planner as <select disabled={Boolean(state.member) || busy} value={actor} onChange={(event) => {
      setActor(event.target.value);
      saveStorage('home-display-actor', event.target.value);
    }}><Options rows={state.people} empty="Choose a person" property="name" /></select></label>
    <button type="button" onClick={lock} disabled={busy}>Lock Planner</button>
  </div>;
  const appearance = <ThemePicker label="Planner appearance" value={theme} onChange={value => {
    setTheme(value);
    saveStorage('home-display-planner-theme', value);
  }} />;
  const memberAccess = access === 'unlocked' && <MemberAccess people={state.people} actor={actor} signedIn={Boolean(state.member)} onLogin={() => {
    selectSection('tasks');
    return load();
  }} />;
  const visibleRows = (rows || []).filter(row => section !== 'tasks' || !row.completedAt);
  const emptyMessage = {
    tasks: myTasks && actor ? 'No open tasks assigned to you in this list.'
      : completedTasks.length ? 'All tasks in this list are complete.' : 'No tasks in this list yet. Add a task to get started.',
    shopping: 'Your shopping list is empty. Add an item for the next shop.',
    events: 'No events yet. Add an event to the household calendar.',
    trips: 'No trips yet. Add a trip to plan its itinerary.',
    people: 'No family members yet. Add a person to assign items.',
  }[section];
  const sectionButton = ([key, label]) => <button key={key} type="button" disabled={busy}
    aria-current={section === key ? 'page' : undefined} onClick={() => selectSection(key)}>{label}</button>;
  const primarySections = ['tasks', 'shopping'];

  const records = access === 'unlocked' && (
      <section className="planner-section" aria-labelledby="section-title">
        <div className="section-heading">
          <h2 id="section-title">{boardSection && !prepare ? 'Board layouts' : sections.find(([key]) => key === section)?.[1]}</h2>
          {section !== 'account' && !(state.member && section === 'people') && <div className="form-actions">

            {boardSection && !state.member && <button className="primary" type="button" onClick={() => setEditingDisplay({})} disabled={busy}>Add display</button>}
            {section !== 'photos' && !boardSection && <button className="primary" ref={addButton} type="button" onClick={event => openEditor(event, section === 'tasks' ? { listId: activeList.id, personId: prepare && myTasks ? actor : '' } : {})} disabled={busy}>Add {({
              events: 'event', tasks: 'task', shopping: 'item', trips: 'trip', people: 'person',
            })[section]}</button>}
          </div>}
        </div>

        {section === 'tasks' && <>
          {!prepare && !state.member && <details className="comp-account-tools"><summary>Task identity</summary>{personControls}{memberAccess}</details>}
          <TaskLists prepare={prepare} state={state} selected={activeList.id} busy={busy} save={save} onSelect={id => { setListId(id); setEditing(null); setShowDone(false); }} />
        </>}
        {section === 'tasks' && actor && <label className="check-label">
          <input type="checkbox" checked={myTasks} onChange={(event) => setMyTasks(event.target.checked)} /> My tasks
        </label>}
        {section === 'account' ? <>{prepare && !state.member && <DeviceManager photos={state.photos} displays={state.displays} onAccessChange={clearSession} />}
          {!prepare && <>{personControls}{memberAccess}{appearance}<a className="comp-action-link" href="/prepare/">Open Prepare</a></>}
          {!state.member && <TodoistAccounts />}</>
          : boardSection ? <DisplayManager people={state.people} initialView={initialBoard} lists={state.lists} member={state.member} displays={state.displays} editing={editingDisplay}
          setEditing={profile => { if (!profile && returnDevice.current) openDevice(returnDevice.current); else setEditingDisplay(profile); }} busy={busy} onSave={(screen) => saveRow('displays', screen)}
          onRemove={(screen) => save('displays', state.displays.filter(({ id }) => id !== screen.id))} />
          : section === 'photos' ? <Photos photos={state.photos} busy={busy} onAdd={(photo) => saveRow('photos', photo)}
          onRemove={remove} onError={setMessage} /> : <>
          {editing && <Editor key={section + (editing.id || 'new')} section={section} state={state} item={editing} autoFocus busy={busy || (prepare && !online)}
            onCancel={dismissEditor} onSave={async (row) => {
              const createdBy = row.createdBy || (['tasks', 'shopping'].includes(section) && actor) || undefined;
              if (await saveRow(section, { ...row, createdBy })) {
                if (section === 'tasks' && row.listId) setListId(row.listId);
                dismissEditor();
              }
            }} />}
          {!visibleRows.length && !editing && <p className={prepare ? 'prepare-empty' : 'planner-muted'}>{emptyMessage}</p>}
          {section === 'tasks' && busy && <p role="status">Saving…</p>}
          <ul className="record-list">{visibleRows.map((row) => {
            const latest = row.history?.[row.history.length - 1];
            const meta = [
              dateLabel(row.startAt || row.due || row.startDate),
              personName(row.personId), row.location, row.quantity,
              state.trips.find((trip) => trip.id === row.tripId)?.title,
              repeatOptions.find(([key]) => key && key === row.repeat)?.[1],
            ].filter(Boolean).join(' · ');
            return <li key={row.id}>
              <div className="record">
                <div>{section === 'people' && !prepare && <span className="comp-avatar" aria-hidden="true">{row.name?.trim().slice(0,1)}</span>}<h3>{row.name || row.title}</h3>{meta && <p>{meta}</p>}
                  {row.createdBy && <p>Added by {personName(row.createdBy) || 'Household member'}</p>}
                  {latest && <p>Last completed {dateLabel(latest.completedAt)} {latest.deviceName ? 'on ' + latest.deviceName : 'by ' + (personName(latest.personId) || 'Household member')}</p>}
                  {section === 'shopping' && row.completedAt && <p>Bought by {personName(row.completedBy) || 'Household member'}</p>}
                  {section === 'events' && <p>{row.visibility === 'private' ? 'Private · Only you' : row.showOnDisplay === false ? 'Shared · Companion only' : 'Shared · Household displays'}</p>}
                </div>
                <div className="record-actions">
                  {section === 'trips' && <button onClick={() => setExpandedTrip(expandedTrip === row.id ? '' : row.id)} aria-expanded={expandedTrip === row.id}>Itinerary</button>}
                  {section === 'tasks' && <label className="check-label"><input type="checkbox" aria-label={'Complete ' + row.title}
                    checked={false} disabled={busy} onChange={() => complete(row)} />Done</label>}
                  {section === 'shopping' && !row.completedAt &&
                    <button className="primary" onClick={() => complete(row)} disabled={busy}>Mark bought</button>}
                  {!(section === 'people' && state.member) && <button onClick={event => openEditor(event, row)} disabled={busy}>Edit</button>}
                  {section !== 'people' && <button onClick={() => remove(row)} disabled={busy}>Remove</button>}
                </div>
              </div>
              {section === 'trips' && expandedTrip === row.id && <Itinerary trip={row} busy={busy}
                onSave={(trip) => saveRow('trips', trip)}
                items={[...state.tasks, ...state.shopping].filter((item) => item.tripId === row.id)} />}
            </li>;
          })}</ul>
          {section === 'tasks' && <>
            <button aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>Completed ({completedTasks.length})</button>
            {prepare && showDone && !completedTasks.length && <p className="prepare-empty">No completed tasks in this view.</p>}
            {showDone && <ul className="record-list">{completedTasks.map(row => {
              const due = row.completedAt ? '' : dateLabel(row.history[row.history.length - 1].due);
              return <li key={row.id}><div className="record"><label className="check-label">
                <input type="checkbox" checked disabled={busy} onChange={() => reopen(row)}
                  aria-label={(prepare ? 'Reopen ' : 'Complete ') + row.title + (due ? ' ' + due : '')} />
                {row.title}{due && ' · ' + due}
              </label>{row.completedAt && <div className="record-actions">
                {!(section === 'people' && state.member) && <button onClick={event => openEditor(event, row)} disabled={busy}>Edit</button>}
                <button onClick={() => remove(row)} disabled={busy}>Remove</button>
              </div>}</div></li>;
            })}</ul>}
          </>}
        </>}
      </section>
  );
  const sessionControls = <>
    {message && <p className="planner-message" role="status">{message}</p>}
    {access === 'error' && <button type="button" onClick={load}>Try again</button>}
    {access === 'locked' && <div className="comp-signin"><form className="edit-form unlock" onSubmit={unlock}>
      <h2>{prepare ? 'Unlock Prepare' : 'Household access'}</h2>
      <p className="planner-muted">Enter the household’s Planner code.</p>
      <label>Planner code<input name="code" type="password" required autoComplete="current-password" /></label>
      <button className="primary" disabled={busy} type="submit">Unlock</button>
    </form><MemberAccess onLogin={() => { if (prepare) selectSection('tasks'); return load(); }} /></div>}
  </>;
  if (prepare) return <main className="planner prepare">
    <header className="planner-header">
      <div className="prepare-brand"><img src="/prepare/icon-192.png" alt="" width="42" height="42" /><h1>Prepare</h1></div>
      <details ref={settings} className="prepare-settings"><summary>Settings</summary>
        <div className="prepare-settings-body">{personControls}{memberAccess}{appearance}
          {access === 'unlocked' && <button type="button" onClick={load} disabled={busy || Boolean(editing)}>Reload household data</button>}
          <AppInstall name="Prepare" /></div></details>
    </header>
    {!online && <p className="planner-notice" role="status">You’re offline. Reconnect to save changes.</p>}
    {sessionControls}
    {access === 'unlocked' && <><nav className="prepare-nav" aria-label="Prepare sections">
      <div className="prepare-nav-main">{sections.filter(([key]) => primarySections.includes(key)).map(sectionButton)}
        <button type="button" aria-expanded={moreOpen} aria-controls="prepare-more" onClick={() => setMoreOpen(!moreOpen)}
          className={primarySections.includes(section) ? undefined : 'selected'}>More</button></div>
      <div id="prepare-more" className="prepare-nav-more" hidden={!moreOpen}>
        {sections.filter(([key]) => !primarySections.includes(key)).map(sectionButton)}</div></nav>{records}</>}
  </main>;

  const tab = Object.keys(tabSections).find(label => tabSections[label].includes(section)) || 'Home';
  const labels = { content: 'Content overview', household: 'Household overview', ...Object.fromEntries(sections), displays: 'Paired displays', layouts: 'Board layouts', people: 'People' };
  const unlocked = access === 'unlocked';
  const now = new Date();
  const greet = now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening';
  const name = unlocked && actor && personName(actor)?.split(' ')[0];
  const title = !unlocked ? 'Home Display' : section === 'home' ? greet + (name ? ', ' + name : '') : tab;
  const subtitle = !unlocked ? 'Companion' : 'Our home · ' + now.toLocaleDateString(undefined, { weekday: 'long' });
  const openDevice = id => {
    selectSection('displays', false);
    history.pushState(null, '', location.pathname + (id ? '#display/' + encodeURIComponent(id) : '#displays'));
    setDeviceId(id);
  };
  const detail = unlocked && section === 'displays' && !state.member && Boolean(deviceId);
  const landing = section === 'content' || section === 'household';
  const editor = section === 'layouts' && Boolean(initialBoard && editingDisplay);
  const addContent = (key, list) => {
    selectSection(key);
    if (list) setListId(list.id);
    setEditing(list ? { listId: list.id } : {});
  };
  return <CompanionFrame section={section} title={title} subtitle={subtitle} authenticated={unlocked} hideHeader={detail || landing || editor} editor={editor}
    disabled={busy} select={selectSection} onScan={unlocked && !state.member && ['Home','Displays'].includes(tab) && section !== 'scan' ? () => selectSection('scan') : null}>
    {unlocked && <PresenceMonitor member={state.member}/>}
    {sessionControls}
    {unlocked && <>
      {tab !== 'Home' && !detail && !landing && !editor && !(tab === 'Displays' && state.member) && <nav className="comp-subnav" aria-label={tab + ' sections'}>
        {tabSections[tab].filter(key => key !== 'scan' && !(key === 'displays' && state.member)).map(key =>
          <button key={key} disabled={busy} aria-current={key === section ? 'page' : undefined}
            onClick={() => selectSection(key)}>{labels[key]}</button>)}</nav>}
      {section === 'home' ? <CompanionHome state={state} select={selectSection} openDevice={openDevice}
        openProfile={openProfile} onAccessChange={clearSession} add={addContent} />
        : section === 'content' ? <CompanionContent state={state} busy={busy} save={save} create={addContent}
          openList={id => { selectSection('tasks'); setListId(id); }} select={(key, scope) => { selectSection(key); if (scope) setCalendarScope(scope); }}/>
        : section === 'household' ? <CompanionHousehold onSave={profile => saveRow('displays', profile)} onEdit={openProfile} state={state} select={selectSection} addPerson={() => addContent('people')}/>
        : !boardSection && ['displays','scan'].includes(section) ? state.member ? <p>Use a household operator code to manage devices.</p>
          : <div className="comp-devices"><DeviceManager photos={state.photos} key={section} initialId={deviceId} onOpenDevice={openDevice} onScan={() => selectSection('scan')} startOpen={section === 'scan'}
            displays={state.displays} onSaveProfile={profile => saveRow('displays', profile)} onEditProfile={openProfile} onPaired={() => { selectSection('displays'); load(); }} onAccessChange={clearSession}/></div>
        : records}
    </>}
    {!unlocked && <div className="comp-entry-options"><AppInstall name="Companion" />{appearance}<a href="/">Open the display app</a><a href="/screens/">Explore sample screens</a></div>}
  </CompanionFrame>;
}
