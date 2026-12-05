import React from 'react';
import { householdDate } from '../../household';
import { annualDate, dayDistance } from '../calendar-days';

export default function Birthdays({ settings, board, now, timeZone, widget }) {
  const today = householdDate(timeZone,now);
  const dates = [];
  for (const line of settings.birthdays.split('\n')) {
    const entry = /^(\d{2}-\d{2})\s+(.+)$/.exec(line.trim());
    const day = entry && annualDate(entry[1],today);
    if (day) dates.push({ name:entry[2], day });
  }
  for (const event of board.events) {
    if (!/\bbirthday\b/i.test(event.title) || !Number.isFinite(Date.parse(event.startAt))) continue;
    const day = householdDate(timeZone,new Date(event.startAt));
    if (day >= today) dates.push({name:event.title,day});
  }
  dates.sort((a,b) => a.day.localeCompare(b.day));
  return <section className="panel board-widget"><h2>Birthdays</h2>{dates.length ? <ul>
    {dates.slice(0,widget.size==='S'?1:4).map((entry,i) => <li key={i}><strong>{entry.name}</strong><small>{dayDistance(entry.day,today)}</small></li>)}
  </ul> : <p>Add birthday dates or share a birthday calendar event.</p>}</section>;
}
