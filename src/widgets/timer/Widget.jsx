import React, { useEffect, useState } from 'react';
import { useClockDate } from '../clock/cities';
import { readStorage, saveStorage } from '../../household';

export default function TimerWidget({ widget, settings, now, screenId, sampleTime, canControl }) {
  const storageKey = 'board-timer-' + screenId + '-' + widget.id + '-' + settings.minutes;
  const [end,setEnd] = useState(()=>sampleTime ? null : readStorage(storageKey));
  useEffect(()=>setEnd(sampleTime ? null : readStorage(storageKey)),[storageKey,sampleTime]);
  const time = useClockDate(now,Boolean(end),sampleTime);
  const seconds = end ? Math.max(0,Math.ceil((end-time.getTime())/1000)) : Number(settings.minutes)*60;
  function change(value) {
    setEnd(value);
    if (!sampleTime) saveStorage(storageKey,value);
  }
  return <section className="panel board-widget"><h2>Timer</h2><strong className="calendar-date">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</strong>
    {end && !seconds && <p role="status">Time is up</p>}
    {canControl && <button type="button" onClick={()=>change(end ? null : Date.now()+seconds*1000)}>{end ? 'Reset' : 'Start timer'}</button>}
  </section>;
}
