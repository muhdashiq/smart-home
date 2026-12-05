import React, { useEffect, useState } from 'react';
import './breathe.css';
export default function Breathe({ settings, sampleTime }) {
  const [elapsed,setElapsed] = useState(0);
  const duration = Number(settings.seconds);
  useEffect(()=>{
    setElapsed(0);
    if (sampleTime) return;
    const start = performance.now();
    const timer = setInterval(()=>setElapsed(Math.floor((performance.now()-start)/1000)),250);
    return ()=>clearInterval(timer);
  },[duration,sampleTime]);
  const inhale = Math.floor(elapsed/duration)%2===0;
  return <section className="panel board-widget breathe-tile"><h2>Breathe</h2>
    <i key={duration} aria-hidden="true" style={{animationDuration:(duration*2)+'s', animationPlayState:sampleTime?'paused':'running'}}/>
    <strong>{inhale?'Breathe in':'Breathe out'}</strong><small>{duration-elapsed%duration} s</small>
  </section>;
}
