import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import ScanTv from './ScanTv';
import { pairingLabel } from './tv-pairing';

export default function DeviceManager({ onAccessChange }) {
  const [account, setAccount] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [removing, setRemoving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (removing) return undefined;
    let active = true;
    let pending = false;

    async function load() {
      if (pending) return;
      pending = true;
      try {
        const result = await householdRequest('devices');
        if (!active) return;
        setAccount(result);
        setLoadError('');
      } catch (error) {
        if (!active) return;
        if (error.status === 401) onAccessChange('locked');
        else setLoadError(error.message);
      } finally {
        pending = false;
      }
    }

    load();
    const timer = window.setInterval(load, 8000);
    window.addEventListener('focus', load);
    window.addEventListener('online', load);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('online', load);
    };
  }, [onAccessChange, refresh, removing]);

  async function remove(device) {
    if (!window.confirm('Remove “' + device.name + '”? It will need to pair again to see household updates.')) return;
    setRemoving(true);
    setMessage('');
    try {
      await householdRequest('devices?id=' + encodeURIComponent(device.id), 'DELETE');
      setAccount((current) => ({ ...current, devices: current.devices.filter(({ id }) => id !== device.id) }));
      setMessage(device.name + ' was removed.');
    } catch (error) {
      if (error.status === 401) onAccessChange('locked');
      else setMessage(error.message);
    } finally {
      setRemoving(false);
    }
  }

  return <section aria-labelledby="devices-title">
    <h3 id="devices-title">Display devices</h3>
    {loadError && <div className="planner-message">
      <p role="status">{loadError}</p>
      <button type="button" onClick={() => setRefresh((value) => value + 1)}>Try again</button>
    </div>}
    {!account && !loadError && <p role="status">Loading devices…</p>}
    {account && <>
      {account.available ? <>
        <p className="planner-muted device-help">Open Home Display on the TV or iPad you want to add, then scan the QR code it shows.</p>
        <ScanTv onApproved={() => setRefresh((value) => value + 1)} onAccessChange={onAccessChange} />
      </> : <p className="planner-muted device-help">Device pairing is unavailable on this server.</p>}
      {message && <p className="planner-message" role="status">{message}</p>}
      {account.devices.length === 0 && account.available && <p className="planner-muted">No devices yet.</p>}
      {account.devices.length > 0 && <ul className="record-list">{account.devices.map((device) => <li key={device.id}>
        <div className="record device-record">
          <div>
            <h4>{device.name}</h4>
            <p>{pairingLabel(device.id)} · {device.connected ? 'Paired' : 'Waiting for device'}</p>
          </div>
          <button type="button" disabled={removing} aria-label={'Remove ' + device.name + ' (' + pairingLabel(device.id) + ')'}
            onClick={() => remove(device)}>Remove</button>
        </div>
      </li>)}</ul>}
    </>}
  </section>;
}
