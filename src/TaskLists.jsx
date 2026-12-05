import React, { useState } from 'react';
import { householdRequest, makeId, saveStorage } from './household';

export function MemberAccess({ people, actor, signedIn, onLogin }) {
  const [code, setCode] = useState('');
  const [issued, setIssued] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(input) {
    setBusy(true);
    setError('');
    try {
      const result = await householdRequest('member', 'POST', input);
      saveStorage('planner-session-change', makeId());
      if (result.code) setIssued(result.code);
      else await onLogin();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  if (issued) return <div className="edit-form"><h3>Save your member code</h3>
    <p>Keep this code in your password manager. It opens your personal lists on another phone.</p>
    <input aria-label="Your member code" readOnly value={issued} onFocus={event => event.target.select()} />
    <button onClick={async () => { await onLogin(); setIssued(''); }}>I saved my code</button>
  </div>;
  if (signedIn) return null;
  return <details className="edit-form"><summary>Member sign-in for personal lists</summary>
    <form onSubmit={event => { event.preventDefault(); submit({ code: code.trim() }); }}>
      <label>Member code<input required type="password" autoComplete="current-password" value={code} onChange={event => setCode(event.target.value)} /></label>
      <button disabled={busy}>Sign in with member code</button>
    </form>
    {people && <p>For first-time setup, select yourself under “Using Planner as.”{' '}
      <button disabled={busy || !people.some(person => person.id === actor)} onClick={() => submit({ action: 'enroll', person: actor })}>Create my member code</button></p>}
    {error && <p role="alert">{error}</p>}
  </details>;
}

export default function TaskLists({ state, selected, onSelect, save, busy, prepare = false }) {
  const [creating, setCreating] = useState(false);
  const active = state.lists.find(list => list.id === selected);
  async function create(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = data.get('title').trim();
    if (!title) return;
    const list = { id: makeId(), title, visibility: data.get('visibility'), owner: state.member };
    if (await save('lists', [...state.lists, list])) {
      setCreating(false);
      onSelect(list.id);
    }
  }
  async function changeVisibility() {
    const makeShared = active.visibility === 'personal';
    const message = makeShared
      ? 'Share “' + active.title + '”? Everyone in the household will be able to see and edit its items.'
      : 'Make “' + active.title + '” private? Only you will be able to see its items.';
    if (window.confirm(message)) {
      await save('lists', state.lists.map(list => list.id === active.id ? { ...list, visibility: makeShared ? 'family' : 'personal' } : list));
    }
  }
  return <div className={prepare ? 'task-list-controls' : 'edit-form'}>
    <label>Task list<select value={selected} onChange={event => onSelect(event.target.value)}>
      {['personal', 'family'].map(scope => <optgroup key={scope} label={scope === 'family' ? 'Family lists' : 'Personal lists'}>
        {state.lists.filter(list => list.visibility === scope).map(list => <option key={list.id} value={list.id}>
          {list.title} ({state.tasks.filter(task => task.listId === list.id && !task.completedAt).length} open)
        </option>)}
      </optgroup>)}
    </select></label>
    <div className="form-actions"><button disabled={busy} onClick={() => setCreating(true)}>New list</button>
      {state.member && active?.owner === state.member && <button disabled={busy} onClick={changeVisibility}>
        {active.visibility === 'personal' ? 'Share with family' : 'Make private'}</button>}</div>
    {creating && <form onSubmit={create} className="form-grid"><label>List name<input name="title" required maxLength="120" autoFocus /></label>
      <label>Who can see this list?<select name="visibility" defaultValue={state.member ? 'personal' : 'family'}>
        {state.member && <option value="personal">Personal · Only me</option>}<option value="family">Family · Everyone in this household</option>
      </select></label><button disabled={busy}>Create list</button><button type="button" onClick={() => setCreating(false)}>Cancel</button></form>}
  </div>;
}
