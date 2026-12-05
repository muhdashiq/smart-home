import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import './pair-display.css';

// Servers predating expiresIn issue ten-minute pairing challenges.
const legacyPairingSeconds = 10 * 60;

function retryMessage(error) {
  return (error.status ? error.message : 'Waiting for a connection.') + ' We’ll try again automatically.';
}

export default function PairDisplay({ previouslyPaired }) {
  const [attempt, setAttempt] = useState(0);
  const [pairing, setPairing] = useState(null);
  const [qr, setQr] = useState('');
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(() => performance.now());
  const iPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  useEffect(() => {
    if (!pairing) return;
    const timer = window.setInterval(() => setNow(performance.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pairing]);

  useEffect(() => {
    setQr('');
    if (!pairing) return;
    let active = true;
    let timer;
    async function prepareQr() {
      try {
        const { default: QRCode } = await import('qrcode');
        const image = await QRCode.toDataURL(window.location.origin + '/planner/#pair=' + pairing.id, {
          width: 672, margin: 0, color: { dark: '#111614', light: '#ffffff' },
        });
        if (active) setQr(image);
      } catch {
        if (!active) return;
        setQr(null);
        timer = window.setTimeout(prepareQr, 10000);
      }
    }
    prepareQr();
    return () => { active = false; window.clearTimeout(timer); };
  }, [pairing]);

  useEffect(() => {
    let active = true;
    let timer;
    let retryDelay = 3000;
    setPairing(null);
    setConnected(false);
    setMessage('');
    async function start() {
      try {
        const startedAt = performance.now();
        const { id, shortCode, proof, expiresIn = legacyPairingSeconds } = await householdRequest('pair-start', 'POST');
        if (!active) return;
        setNow(performance.now());
        setMessage('');
        setPairing({ id, shortCode, expiresAt: startedAt + expiresIn * 1000 });
        timer = window.setTimeout(check, 1000, id, proof);
      } catch (error) {
        if (!active) return;
        setMessage(retryMessage(error));
        timer = window.setTimeout(start, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      }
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
        if (error.status === 410) {
          setPairing(null);
          setAttempt(value => value + 1);
          return;
        }
        setMessage(retryMessage(error));
      }
      timer = window.setTimeout(check, 1200, id, proof);
    }
    start();
    return () => { active = false; window.clearTimeout(timer); };
  }, [attempt]);

  const remaining = pairing ? Math.max(0, Math.ceil((pairing.expiresAt - now) / 1000)) : 0;
  const code = remaining > 0 ? pairing.shortCode : '';
  const title = connected && code ? 'Finish setup on your phone'
    : previouslyPaired ? 'This display is no longer paired' : 'Set up this display';
  return <section className="pair-welcome" aria-labelledby="pair-device-title">
    <div className="pair-columns">
      <div className="pair-intro">
        <p className="pair-status" role="status">{connected && code ? 'Phone connected' : code ? 'Waiting for a phone' : 'Getting a pairing code…'}</p>
        <h1 id="pair-device-title">{title}</h1>
        <ol>
          <li>Open the Home Display app, or your phone camera</li>
          <li><span>Scan the code <span className="pair-direction">on the right</span><span className="pair-narrow-direction">below</span></span></li>
          <li>Pick a room, a layout and a theme on your phone</li>
        </ol>
        {code && <div className="pair-manual">
          <p>No camera? Go to <a href="/planner/#scan">{window.location.host}/planner#scan</a> and enter</p>
          <strong className="pair-code" aria-label={code.split('').join(' ')}>{code.slice(0,3)}<span aria-hidden="true"> · </span>{code.slice(3)}</strong>
        </div>}
        {message && <div className="pair-error"><p role="alert">{message}</p><button onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
      </div>
      <div className="pair-card">
        <div className="pair-qr">{code && qr ? <img src={qr} alt="Scan to pair this display" width="336" height="336" /> : <p>{code && qr === null ? 'Enter the pairing code on your phone while the QR code is unavailable.' : 'Preparing QR code…'}</p>}</div>
        {code && <p>Code refreshes in {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2,'0')} · {iPad ? 'iPad' : 'This display'}</p>}
        {iPad && <p>Guided Access can keep your board on screen.</p>}
      </div>
    </div>
  </section>;
}
