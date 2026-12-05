import React from 'react';
import { format, formatTime } from '../../date-time';
import { householdDate } from '../../household';

function CalendarGrid({ day, events, timeZone, week }) {
  const current = new Date(day + 'T12:00:00Z');
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const start = week ? new Date(current) : new Date(Date.UTC(year, month, 1, 12));
  const offset = (start.getUTCDay() + 6) % 7;
  start.setUTCDate(start.getUTCDate() - offset);
  const count = week ? 7 : Math.ceil((new Date(Date.UTC(year, month + 1, 0)).getUTCDate() + offset) / 7) * 7;
  const dates = new Set(events.map(event => householdDate(timeZone, new Date(event.startAt))));
  return <div className="calendar-grid" aria-label={format(current, 'UTC', { month: 'long', year: 'numeric' })}>
    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => <small key={i}>{label}</small>)}
    {Array.from({ length: count }, (_, i) => {
      const d = new Date(start.getTime() + i * 86400000);
      const key = d.toISOString().slice(0, 10);
      return <span key={key} aria-current={key === day ? 'date' : undefined} className={dates.has(key) ? 'has-events' : ''}>
        {(week || d.getUTCMonth() === month) && d.getUTCDate()}
      </span>;
    })}
  </div>;
}

export default function CalendarWidget({ board, settings, now = new Date(), timeZone, clockFormat, widget }) {
  const day = householdDate(timeZone, now);
  const owner = board.people.find(person=>person.id===widget.personId);
  const events = board.events.filter(event => Number.isFinite(Date.parse(event.startAt)) && (!widget.personId || event.personId===widget.personId));
  const end = new Date(Date.parse(day) + Number(settings.days) * 86400000).toISOString().slice(0, 10);
  const upcoming = events.filter(event => {
    const start = new Date(event.startAt);
    const activeOrFuture = start >= now || Date.parse(event.endAt) > now.getTime();
    return activeOrFuture && householdDate(timeZone, start) < end;
  }).sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  const small = ['S', 'M', 'W'].includes(widget.size);
  if (settings.mode==='Week agenda') {
    return <section className="panel board-widget calendar-widget"><h2>This week</h2><ul>{Array.from({length:7},(_,index)=>{
      const date = new Date(Date.parse(day)+index*86400000);
      const key = date.toISOString().slice(0,10);
      const titles = events.filter(event=>householdDate(timeZone,new Date(event.startAt))===key)
        .sort((a,b)=>Date.parse(a.startAt)-Date.parse(b.startAt)).map(event=>event.title);
      return <li key={key}><time>{index===0 ? 'Today' : format(date,'UTC',{weekday:'short'})}</time><span>{titles.join(' · ') || 'No shared events'}</span></li>;
    })}</ul></section>;
  }
  if (settings.mode==='Timeline') {
    const today = events.filter(event=>householdDate(timeZone,new Date(event.startAt))===day)
      .sort((a,b)=>Date.parse(a.startAt)-Date.parse(b.startAt));
    return <section className="panel board-widget calendar-widget"><h2>Today</h2>{today.length ? <ol className="day-timeline">
      {today.slice(0,6).map(event=><li key={event.id}><time>{formatTime(new Date(event.startAt),timeZone,true,clockFormat)}</time>
        <strong>{event.title}</strong></li>)}</ol> : <p>No shared events today.</p>}</section>;
  }
  return <section className={'panel board-widget calendar-widget style-' + settings.style.toLowerCase().replace(/ /g, '-')}>
    <h2>{settings.mode === 'Schedule' ? (owner ? owner.name+' · Schedule' : 'Schedule') : format(now, timeZone, { month: 'long', year: 'numeric' })}</h2>
    {settings.mode === 'Date' && <><strong className="calendar-date">{format(now, timeZone, {day:'numeric'})}</strong><p>{format(now, timeZone, { weekday: 'long' })}</p></>}
    {['Week','Month'].includes(settings.mode) && <CalendarGrid day={day} events={events} timeZone={timeZone} week={settings.mode === 'Week'} />}
    {settings.mode === 'Schedule' && (upcoming.length ? <ul>{upcoming.slice(0, small ? 1 : 5).map(event => {
      const date = new Date(event.startAt);
      const personIndex = board.people.findIndex(person => person.id === event.personId);
      return <li key={event.id}><time>{householdDate(timeZone, date) !== day && format(date, timeZone, { weekday: 'short' }) + ' '}{formatTime(date, timeZone, true, clockFormat)}</time>
        <span><strong>{event.title}</strong>{!small && board.people[personIndex] && <small><i className={'member-color member-' + (personIndex % 4)} />{board.people[personIndex].name}</small>}</span>
      </li>;
    })}</ul> : <p>No upcoming shared events.</p>)}
  </section>;
}
