import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import './pair-display.css';

export default function PairDisplay() {
  const [attempt, setAttempt] = useState(0);
  const [pairing, setPairing] = useState(null);
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now);
  const iPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  useEffect(() => {
    if (!pairing) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pairing]);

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
        const qr = await QRCode.toDataURL(window.location.origin + '/planner/#pair=' + id, { width: 672, margin: 0, color: { dark: '#111614', light: '#ffffff' } });
        if (!active) return;
        setNow(Date.now());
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

  const remaining = pairing ? Math.max(0, pairing.expires - Math.floor(now / 1000)) : 0;
  const code = pairing?.shortCode || '······';
  return <section className="pair-welcome" aria-labelledby="pair-device-title">
    <div className="pair-columns">
      <div className="pair-intro">
        <p className="pair-status" role="status">{connected ? 'Phone connected' : pairing ? 'Waiting for a phone' : 'Connecting…'}</p>
        <h1 id="pair-device-title">{connected ? 'Finish setup on your phone' : 'Set up this display'}</h1>
        <ol>
          <li>Open the Home Display app, or your phone camera</li>
          <li><span>Scan the code <span className="pair-direction">on the right</span><span className="pair-narrow-direction">below</span></span></li>
          <li>Pick a room, a layout and a theme on your phone</li>
        </ol>
        <div className="pair-manual">
          <p>No camera? Go to <a href="/planner/#scan">{window.location.host}/planner#scan</a> and enter</p>
          <strong className="pair-code" aria-label={code.split('').join(' ')}>{code.slice(0,3)}<span aria-hidden="true"> · </span>{code.slice(3)}</strong>
        </div>
        {message && <div className="pair-error"><p role="alert">{message}</p><button onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
      </div>
      <div className="pair-card">
        <div className="pair-qr">{pairing ? <img src={pairing.qr} alt="Scan to pair this display" width="336" height="336" /> : <p>Preparing QR code…</p>}</div>
        {pairing && <p>Code refreshes in {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2,'0')} · {iPad ? 'iPad' : 'This display'}</p>}
        {iPad && <p>Guided Access can keep your board on screen.</p>}
      </div>
    </div>
  </section>;
}
