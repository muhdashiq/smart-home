import React from 'react';
import { householdDate } from '../../household';
import { clockMinutes } from '../calendar-days';
const prayers = ['Fajr','Dhuhr','Asr','Maghrib','Isha'];

export default function PrayerTimes({ settings, now, timeZone, widget }) {
  const today = householdDate(timeZone,now);
  const row = settings.times.split('\n').map(line=>line.trim().split(/\s+/)).find(parts=>parts[0]===today);
  const times = row?.slice(1) || [];
  const valid = times.length===5 && times.every((t,i)=>clockMinutes(t)!==null && (!i || t>times[i-1]));
  const current = new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now).replace(/^24:/,'00:');
  const next = times.findIndex(t=>t>=current);
  return <section className="panel board-widget"><h2>Prayer times</h2>{valid
    ? <>{next>=0 ? <strong>{prayers[next]} · {times[next]}</strong> : <strong>Today’s timetable is complete</strong>}
      {widget.size!=='S' && <p>{prayers.map((p,i)=>p+' '+times[i]).join(' · ')}</p>}</>
    : <p>Add your local timetable for {today}.</p>}</section>;
}
