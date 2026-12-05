import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import './pair-display.css';

export default function PairDisplay() {
  const [attempt, setAttempt] = useState(0);
  const [pairing, setPairing] = useState(null);
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    let timer;
    setPairing(null);
    setConnected(false);
    setMessage('');
    async function start() {
      try {
        const { default: QRCode } = await import('qrcode');
        if (!active) return;
        const { id, shortCode, proof, expires } = await householdRequest('pair-start', 'POST');
        const qr = await QRCode.toDataURL(window.location.origin + '/planner#pair=' + id, { width: 480, margin: 4 });
        if (!active) return;
        setPairing({ shortCode, qr, expires });
        timer = window.setTimeout(check, 1000, id, proof);
      } catch (error) { if (active) setMessage(error.message); }
    }
    async function check(id, proof) {
      try {
        const response = await householdRequest('pair-poll', 'POST', { id, proof });
        if (!active) return;
        if (response.paired) { window.location.reload(); return; }
        setConnected(Boolean(response.connected));
        setMessage('');
      } catch (error) {
        if (!active) return;
        if (error.status === 410) { setAttempt(value => value + 1); return; }
        setMessage(error.message);
      }
      timer = window.setTimeout(check, 1200, id, proof);
    }
    start();
    return () => { active = false; window.clearTimeout(timer); };
  }, [attempt]);

  return <section className="pair-welcome" aria-labelledby="pair-device-title">
    <div className="pair-columns"><div className="pair-intro">
      <p className="pair-status" role="status">{message || (connected ? 'Phone connected' : pairing ? 'Waiting for your phone' : 'Connecting…')}</p>
      <h1 id="pair-device-title">{connected ? 'Finish setup on your phone' : 'Set up this display'}</h1>
      <ol><li>Open Companion or your phone’s camera.</li><li>Scan the QR code on this screen.</li><li>Pick a room, a board and a theme on your phone.</li></ol>
      <div className="pair-manual"><p>Or open <a href="/planner" aria-label="Open Companion">{window.location.host}/planner</a> and enter</p>
        <strong className="pair-code">{pairing?.shortCode || '······'}</strong></div>
      {message && <button onClick={() => setAttempt(value => value + 1)}>Try again</button>}
    </div><div className="pair-card">
      <div className="pair-qr">{pairing ? <img src={pairing.qr} alt="Scan to pair this display" width="400" height="400" /> : <p>Preparing QR code…</p>}</div>
      {pairing && <p>Code refreshes at {new Date(pairing.expires * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>}
    </div></div>
    <footer>On iPad, Guided Access can keep your board on screen.</footer>
  </section>;
}
