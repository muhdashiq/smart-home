import React, { useCallback, useEffect, useRef, useState } from 'react';
import { householdRequest } from './household';
import { pairingId, pairingLabel } from './tv-pairing';

function Camera({ onCode, onError }) {
  const videoRef = useRef(null);

  useEffect(() => {
    let active = true;
    let stream;
    let timer;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !context) throw new Error('Camera unavailable');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        const { default: decode } = await import('jsqr');
        if (!active) return;
        await video.play();
        if (active) timer = window.setInterval(scan, 150, decode);
      } catch {
        if (active) onError('Camera unavailable. You can scan the device’s QR code with your phone’s Camera app instead.');
      }
    }

    function scan(decode) {
      if (!video.videoWidth || !video.videoHeight) return;
      const width = Math.min(640, video.videoWidth);
      const height = Math.round(video.videoHeight * width / video.videoWidth);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.drawImage(video, 0, 0, width, height);
      const frame = context.getImageData(0, 0, width, height);
      const code = decode(frame.data, width, height, { inversionAttempts: 'dontInvert' });
      if (code) onCode(code.data);
    }

    start();
    return () => {
      active = false;
      window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    };
  }, [onCode, onError]);

  return <video ref={videoRef} className="tv-scan-video" autoPlay muted playsInline aria-label="QR code camera preview" />;
}

export default function ScanTv({ onApproved, onAccessChange }) {
  const [id, setId] = useState(() => pairingId(new URL(window.location.href)));
  const [name, setName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function openPairing() {
      setId(pairingId(new URL(window.location.href)));
      setName('');
      setScanning(false);
      setMessage('');
    }
    window.addEventListener('hashchange', openPairing);
    return () => window.removeEventListener('hashchange', openPairing);
  }, []);

  const onCode = useCallback((text) => {
    try {
      const candidate = pairingId(new URL(text));
      if (candidate) {
        setId(candidate);
        setName('');
        setScanning(false);
        setMessage('');
      }
    } catch {
      // Keep scanning when the camera sees an unrelated QR code.
    }
  }, []);

  const onCameraError = useCallback((error) => {
    setScanning(false);
    setMessage(error);
  }, []);

  function clearPairing() {
    setId(null);
    setName('');
    setScanning(false);
    const url = new URL(window.location.href);
    if (pairingId(url)) window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }

  async function approve(event) {
    event.preventDefault();
    const hash = window.location.hash;
    setBusy(true);
    setMessage('');
    try {
      await householdRequest('pair-approve', 'POST', { id, name });
      onApproved();
      if (hash === window.location.hash) {
        clearPairing();
        setMessage('Device approved. It will open Home Display automatically.');
      }
    } catch (error) {
      if (error.status === 401) onAccessChange('locked');
      if (hash !== window.location.hash) return;
      if (error.status === 410) clearPairing();
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="planner-tv-scan" aria-label="Device pairing">
    {!id && !scanning && <button className="primary" type="button" disabled={busy} onClick={() => { setMessage(''); setScanning(true); }}>Add device</button>}
    {scanning && <div className="edit-form tv-scan-panel">
      <h3>Scan the device’s QR code</h3>
      <Camera onCode={onCode} onError={onCameraError} />
      <button type="button" onClick={clearPairing}>Cancel</button>
    </div>}
    {id && <form className="edit-form tv-scan-panel" onSubmit={approve}>
      <h3>Pair device {pairingLabel(id)}?</h3>
      <p>Check that this ID matches the one shown on the device.</p>
      <div className="form-grid"><label>Device name (optional)
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Kitchen TV" maxLength={60} disabled={busy} />
      </label></div>
      <div className="form-actions">
        <button className="primary" type="submit" disabled={busy}>Approve device</button>
        <button type="button" disabled={busy} onClick={() => { clearPairing(); setMessage(''); }}>Cancel</button>
      </div>
    </form>}
    {message && <p className="planner-message" role="status">{message}</p>}
  </section>;
}
