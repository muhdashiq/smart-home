import { themes } from './themes';
import PairingBoards from './PairingBoards';
import { layoutChoices } from './layout-catalog';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { householdRequest } from './household';
import './phone-device.css';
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

export default function ScanTv({ onApproved, onAccessChange, onClose, displays = [], people = [], lists = [], startOpen = false }) {
  const [id, setId] = useState(() => pairingId(new URL(window.location.href)));
  const [name, setName] = useState('');
  const [scanning, setScanning] = useState(startOpen && !id);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [confirmedCode, setConfirmedCode] = useState('');
  const [room, setRoom] = useState('');
  const [step, setStep] = useState(1);
  const [boards, setBoards] = useState([]);
  const [recognizedQr, setRecognizedQr] = useState('');
  const [profile, setProfile] = useState('template-family');
  const [theme, setTheme] = useState('daylight');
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

  useEffect(() => {
    setStep(1);
    setBoards([]);
    setTheme('daylight');
    setProfile('template-family');
    setConfirmedCode('');
    setRecognizedQr('');
    if (!id) return;
    let current = true;
    householdRequest('pair-lookup', 'POST', { id }).then(result => {
      if (!current) return;
      setConfirmedCode(result.shortCode);
      import('qrcode').then(({default: QRCode}) => QRCode.toDataURL(window.location.origin + '/planner/#pair=' + id, {width:190, margin:2})).then(image => {
        if (current) setRecognizedQr(image);
      }).catch(() => {});
    }).catch(error => { if (current) { if (error.status === 410) clearPairing(); setMessage(error.message); } });
    return () => { current = false; };
  }, [id]);

  async function lookup(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const found = await householdRequest('pair-lookup', 'POST', { shortCode: code.trim().toUpperCase() });
      setId(found.id);
      setManual(false);
      setScanning(false);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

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
    setManual(true);
    setMessage(error);
  }, []);

  function clearPairing() {
    setId(null);
    setName('');
    setScanning(false);
    setCode('');
    setConfirmedCode('');
    setRoom('');
    setManual(false);
    const url = new URL(window.location.href);
    if (pairingId(url)) window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }

  async function cancelSetup() {
    setBusy(true);
    try {
      await householdRequest('pair-cancel', 'POST', { id });
      clearPairing();
      setMessage('Setup cancelled.');
      onClose?.();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  async function approve(event) {
    event?.preventDefault();
    const hash = window.location.hash;
    setBusy(true);
    setMessage('');
    try {
      await householdRequest('pair-approve', 'POST', { id, name, room,
        ...(step === 3 ? { boards, theme } : profile.startsWith('template-') ? { template: profile.slice(9), theme } : { profileId: profile.slice(8) }),
      });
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

  function close() {
    if (id && confirmedCode) { cancelSetup(); return; }
    clearPairing();
    onClose?.();
  }

  return <section className="planner-tv-scan phone-scan" aria-label="Device pairing">
    <header><button type="button" disabled={busy} onClick={close}>Cancel</button><strong>Scan display code</strong></header>
    {step === 1 && <div className="phone-camera">
      {scanning && !id && <Camera onCode={onCode} onError={onCameraError}/>}
      <div className="camera-frame" aria-hidden="true"><i/><i/><i/><i/>
        {recognizedQr && <img src={recognizedQr} alt="" />}
      </div>
      <p role="status">{confirmedCode ? 'Code recognised' : id ? 'Checking code…' : scanning ? 'Point your camera at the TV code' : 'Pair your display'}</p>
    </div>}
    <div className="scan-sheet">
      {message && <p className="planner-message" role="status">{message}</p>}
      {!id && <>
        {manual ? <form onSubmit={lookup}>
          <label>Six-character pairing code<input autoFocus required minLength={6} maxLength={6} value={code} autoCapitalize="characters"
            onChange={event => setCode(event.target.value.toUpperCase())}/></label>
          <button className="primary" disabled={busy || code.trim().length !== 6}>Find display</button>
          <button type="button" onClick={() => {setManual(false);setScanning(true);setMessage('');}}>Use camera</button>
        </form> : <><h2>Scan the code on your TV</h2>
          {!scanning && <button className="primary" onClick={() => setScanning(true)}>Open camera</button>}
          <button onClick={() => {setScanning(false);setManual(true);setMessage('');}}>Enter pairing code</button></>}
      </>}
      {id && step === 3 && <PairingBoards {...{boards,setBoards,theme,setTheme,people,lists,busy}}
        onBack={() => setStep(2)} onApprove={() => approve()}/>}
      {id && step <= 2 && <form className="tv-scan-panel" onSubmit={event => {
        if (step === 1) { event.preventDefault(); setStep(2); } else approve(event);
      }}>
        <div className="scan-device-id"><span aria-hidden="true">▣</span><div><small>Step {step} of 2 · {step === 1 ? 'Display setup' : 'Starting board'}</small>
          <h2>{name || 'New display'}</h2><small>Code · {confirmedCode || pairingLabel(id)}</small></div></div>
        {step === 1 ? <>
          <label>Device name (optional)<input value={name} placeholder="Kitchen TV" maxLength={60} onChange={e => setName(e.target.value)}/></label>
          <label>Room<input value={room} placeholder="Choose or enter a room" maxLength={60} onChange={e => setRoom(e.target.value)}/></label>
          <div className="room-chips">{['Living room','Kitchen','Bedroom','Hallway','Office'].map(option =>
            <button key={option} type="button" aria-pressed={room === option} onClick={() => setRoom(option)}>{option}</button>)}</div>
          <button className="primary" disabled={!confirmedCode || busy}>Continue · choose layout</button>
        </> : <>
          <button type="button" onClick={() => setStep(3)}>{boards.length ? 'Continue editing boards' : 'Choose layouts and fill boards'}</button>
          <label>Starting board<select value={profile} onChange={e => setProfile(e.target.value)}>
            <optgroup label="New display layout"><option value="template-family">Family hub</option>{layoutChoices.filter(([id])=>id!=='family-hub').map(([id,layout])=><option key={id} value={'template-'+id}>
              {layout.name}{layout.orientation==='portrait' ? ' (portrait)' : ''}</option>)}</optgroup>
            {displays.length > 0 && <optgroup label="Use existing layout">{displays.map(display => <option key={display.id} value={'profile-' + display.id}>{display.name}</option>)}</optgroup>}
          </select></label>
          {profile.startsWith('template-') && <label>Display theme<select value={theme} onChange={e => setTheme(e.target.value)}>
            {themes.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>}
          <button className="primary" disabled={busy || !confirmedCode}>Approve device</button>
          <button type="button" disabled={busy} onClick={() => setStep(1)}>Back</button></>}
      </form>}
    </div>
  </section>;
}
