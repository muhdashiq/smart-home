import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import { pairingLabel } from './tv-pairing';

export default function PairDisplay() {
  const [attempt, setAttempt] = useState(0);
  const [pairing, setPairing] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    let timer;
    setPairing(null);
    setMessage('');

    async function start() {
      try {
        const { default: QRCode } = await import('qrcode');
        if (!active) return;
        const { id, proof } = await householdRequest('pair-start', 'POST');
        const qr = await QRCode.toDataURL(window.location.origin + '/planner#pair=' + id, {
          errorCorrectionLevel: 'M', width: 320,
        });
        if (!active) return;
        setPairing({ id, qr });
        timer = window.setTimeout(check, 2000, id, proof);
      } catch (error) {
        if (active) setMessage(error.message);
      }
    }

    async function check(id, proof) {
      try {
        const response = await householdRequest('pair-poll', 'POST', { id, proof });
        if (!active) return;
        if (response.paired) {
          window.location.reload();
          return;
        }
        setMessage('');
      } catch (error) {
        if (!active) return;
        if (error.status === 410) {
          setAttempt((previous) => previous + 1);
          return;
        }
        setMessage(error.message);
      }
      timer = window.setTimeout(check, 2000, id, proof);
    }

    start();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [attempt]);

  return <section className="edit-form tv-pairing" aria-labelledby="pair-device-title">
    <h1 id="pair-device-title">Pair this device</h1>
    <p>In Planner on your phone, open <strong>Account → Add device</strong> and scan this QR code.</p>
    {pairing && <>
      <img className="tv-pairing-qr" src={pairing.qr} alt="QR code to pair this device with Planner" width="320" height="320" />
      <p>Device ID <strong>{pairingLabel(pairing.id)}</strong></p>
    </>}
    <p role="status">{message || (pairing ? 'Waiting for approval in Planner…' : 'Generating a QR code…')}</p>
    {message && <button type="button" onClick={() => setAttempt((previous) => previous + 1)}>Generate new QR code</button>}
  </section>;
}
