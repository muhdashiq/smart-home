import React from 'react';
import { householdDate } from '../../household';
const week = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export default function MealPlan({ settings, board, now, timeZone, widget }) {
  const today = householdDate(timeZone,now);
  const first = new Date(today+'T00:00:00Z').getUTCDay();
  const rows = [];
  for (let i=0; i<7; i++) {
    const day = week[(first+i)%7];
    const date = new Date(Date.parse(today)+i*86400000).toISOString().slice(0,10);
    const event = board.events.find(e => /\b(dinner|meal|supper)\b/i.test(e.title)
      && Number.isFinite(Date.parse(e.startAt)) && householdDate(timeZone,new Date(e.startAt))===date);
    const meal = settings[day.toLowerCase()].trim() || event?.title;
    if (meal) rows.push({day:i===0?'Tonight':day,meal});
  }
  return <section className="panel board-widget"><h2>Meal plan</h2>{rows.length ? <ul>
    {rows.slice(0,widget.size==='M'?1:5).map(row=><li key={row.day}><strong>{row.day}</strong><span>{row.meal}</span></li>)}
  </ul> : <p>Add dinners in board settings or share a dinner event.</p>}</section>;
}
