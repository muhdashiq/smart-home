import React, {useState} from 'react';
import {householdRequest} from './household';

export default function HouseholdInvite({people, addPerson, back}) {
  const [selected,setSelected] = useState(people[0]?.id || '');
  const [issued,setIssued] = useState(null);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const person = people.find(item => item.id === selected);

  async function invite(event) {
    event.preventDefault();
    if (!person || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const {code} = await householdRequest('member','POST',{action:'invite',person:person.id});
      setIssued({code,name:person.name});
    } catch (error) {
      setMessage(error.status === 409 ? 'This person already has a member code or is no longer on the roster.' : error.message);
    } finally { setBusy(false); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(issued.code);
      setMessage('Member code copied.');
    } catch { setMessage('Select the member code and copy it to share.'); }
  }

  return <section className="house-settings"><header><button type="button" onClick={back} disabled={busy}
    aria-label="Back to household">‹</button><h1>Invite someone</h1></header>
    {issued ? <div className="edit-form"><h2>Invite {issued.name}</h2>
      <p>Share this code privately with {issued.name}. They can open Companion and choose “Sign in with member code”.</p>
      <label>Member code<input readOnly value={issued.code} onFocus={e => e.target.select()} /></label>
      <div className="form-actions"><button type="button" className="primary" onClick={copy}>Copy member code</button>
        <button type="button" onClick={back}>Done</button></div></div>
    : <form onSubmit={invite} className="edit-form"><fieldset disabled={busy}>
        {people.length ? <label>Household member<select value={selected} onChange={e => {setSelected(e.target.value);setMessage('');}}>
          {people.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        : <p>Add a person to your household to invite them.</p>}
        <div className="form-actions">{people.length > 0 && <button className="primary" disabled={!person || busy}>Create invitation code</button>}
          <button type="button" onClick={addPerson}>Add a new person</button></div>
      </fieldset></form>}
    {message && <p role="status">{message}</p>}
  </section>;
}
