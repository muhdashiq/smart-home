import React, {useEffect, useRef, useState} from 'react';
import './moment-overlay.css';

function Timer({content, quiet, now}) {
  const announced = useRef(Date.now() >= content.endsAt);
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

function MomentCard({moment, quiet}) {
  const [now,setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const {content,expires} = moment;
  const permanent = expires === Number.MAX_SAFE_INTEGER;
  const remaining = Math.max(0, expires - now);
  const minutes = Math.floor(Math.max(0, now - content.sentAt) / 60000);
  const age = minutes < 1 ? 'just now' : minutes < 60 ? minutes+' min ago' : new Date(content.sentAt).toLocaleDateString();
  const duration = permanent ? 'Until cleared' : remaining < 60000 ? Math.ceil(remaining / 1000)+' sec left' : Math.ceil(remaining / 60000)+' min left';
  return <div className="screen-moment-layer">
    <aside aria-label="Household moment" className={'screen-moment '+content.kind}>
      <header><span className="moment-avatar" aria-hidden="true">{Array.from(content.sender || 'H')[0].toUpperCase()}</span>
        <span>{content.sender ? 'From '+content.sender : 'From your household'}</span>
        {content.sentAt && <small>· {age}</small>}</header>
      {content.kind === 'photo' ? <img src={content.image} alt={content.text}/>
        : content.kind === 'timer' ? <Timer content={content} quiet={quiet} now={now}/>
        : <strong>{content.text}</strong>}
      <footer>{!permanent && content.sentAt < expires && <progress aria-label="Moment time remaining"
        max={expires - content.sentAt} value={Math.min(remaining, expires - content.sentAt)}/>}<span>{duration}</span></footer>
    </aside>
    {content.deviceName && <p className="moment-target">Sent to {content.deviceName}{content.singleTarget ? ' only' : ''}</p>}
  </div>;
}

export default function MomentOverlay({moment, identify, quiet}) {
  return <>
    {moment?.content && <MomentCard key={moment.id} moment={moment} quiet={quiet}/>}
    {identify && <aside className="screen-identify" role="status"><small>Identify this display</small><strong>{identify.value}</strong></aside>}
  </>;
}
