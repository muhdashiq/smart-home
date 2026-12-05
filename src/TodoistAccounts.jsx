import React, { useEffect, useState } from 'react';
import { householdRequest, makeId } from './household';

const proofKey = 'todoist-consent-proof';

export default function TodoistAccounts() {
  const [data, setData] = useState(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => householdRequest('todoist-accounts').then(setData);

  useEffect(() => {
    async function initialize() {
      const params = new URLSearchParams(location.search);
      if (params.has('state') && (params.has('code') || params.has('error'))) {
        history.replaceState(null, '', location.pathname + '#accounts');
        const proof = sessionStorage.getItem(proofKey);
        sessionStorage.removeItem(proofKey);
        if (params.has('error')) setMessage('Todoist authorization was cancelled.');
        else {
          const account = await householdRequest('todoist-accounts', 'POST', {
            action: 'finish', state: params.get('state'), code: params.get('code'), proof,
          });
          setMessage(account.name + ' is connected.');
        }
      }
    }
    initialize().catch(error => setMessage(error.message)).finally(() => load().catch(error => setMessage(error.message)));
  }, []);

  async function connect(event, account) {
    event.preventDefault();
    setBusy(true);
    try {
      const proof = makeId() + makeId();
      sessionStorage.setItem(proofKey, proof);
      const { url } = await householdRequest('todoist-accounts', 'POST', { action: 'start', name: account?.name || name, id: account?.id, proof });
      window.location.assign(url);
    } catch (error) { setMessage(error.message); setBusy(false); }
  }

  async function disconnect(account) {
    if (!window.confirm('Disconnect ' + account.name + ' from its to-do widgets?')) return;
    setBusy(true);
    try {
      await householdRequest('todoist-accounts', 'DELETE', { id: account.id });
      await load();
      setMessage(account.name + ' was disconnected.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  return <section className="edit-form"><h3>Todoist accounts</h3>
    <p>Connect an account here, then select it in each to-do widget’s settings.</p>
    {message && <p role="status">{message}</p>}
    {data?.configured && <form className="form-grid" onSubmit={connect}>
      <label>Account name<input required maxLength={60} placeholder="Personal or work" value={name} onChange={event => setName(event.target.value)} /></label>
      <button disabled={busy || !name.trim()}>Connect Todoist account</button>
    </form>}
    {data && !data.configured && <p>Configure the Todoist OAuth app and encryption key on this server to connect accounts.</p>}
    <ul>{data?.accounts.map(account => <li key={account.id}>{account.name} <button type="button" disabled={busy || !data.configured} onClick={event => connect(event, account)}>Reconnect</button> <button type="button" disabled={busy} onClick={() => disconnect(account)}>Disconnect</button></li>)}</ul>
  </section>;
}
