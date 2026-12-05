import React, {useEffect, useRef, useState} from 'react';
import './moment-overlay.css';

function Timer({content, quiet}) {
  const [now, setNow] = useState(Date.now);
  const announced = useRef(Date.now() >= content.endsAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((content.endsAt - now) / 1000));
  useEffect(() => {
    if (seconds || announced.current) return;
    announced.current = true;
    if (quiet || !window.AudioContext) return;
    const audio = new AudioContext();
    if (audio.state !== 'running') { audio.close().catch(() => {}); return; }
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
    tone.frequency.value = 660;
    tone.onended = () => audio.close().catch(() => {});
    tone.start();
    tone.stop(audio.currentTime + 0.7);
  }, [seconds, quiet]);
  return <><small>{content.text || 'Household timer'}</small><strong>{seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0') : 'Time’s up'}</strong></>;
}

export default function MomentOverlay({moment, identify, quiet}) {
  const content = moment?.content;
  return <>
    {content && <aside aria-label="Household moment" className={'screen-moment '+content.kind}>
      {content.kind === 'photo' ? <><img src={content.image} alt={content.text}/><small>{content.text}</small></>
        : content.kind === 'timer' ? <Timer key={moment.id} content={content} quiet={quiet}/>
        : <><small>Household note</small><strong>{content.text}</strong></>}
    </aside>}
    {identify && <aside className="screen-identify" role="status"><small>Identify this display</small><strong>{identify.value}</strong></aside>}
  </>;
}
