import React from 'react';
import { householdDate } from '../household';
import { annualDate, dateNumber, dayDistance } from './calendar-days';

export default function CountdownTile({ widget, settings, board, now, timeZone }) {
  const today = householdDate(timeZone, now);
  const festival = widget.type === 'festivals' ? settings.festival : '';
  const title = festival || settings.title.trim();
  const events = board.events.filter(event => Number.isFinite(Date.parse(event.startAt))
    && (!title || event.title.toLowerCase().includes(title.toLowerCase())))
    .map(event => ({ title:event.title, day:householdDate(timeZone,new Date(event.startAt)) }))
    .filter(event => event.day >= today).sort((a,b) => a.day.localeCompare(b.day));
  let day = dateNumber(settings.date) === null ? null : settings.date;
  let label = title || 'Countdown';
  if (!settings.date) {
    const calendarEvent = events[0];
    day = calendarEvent?.day || (festival === 'Christmas' ? annualDate('12-25', today) : null);
    if (calendarEvent) label = calendarEvent.title;
  }
  return <section className="panel board-widget"><h2>{label}</h2>{day
    ? <><strong className="calendar-date">{dayDistance(day,today)}</strong><p><time dateTime={day}>{day}</time></p></>
    : <p>{settings.date ? 'Enter a valid date in board settings.' : 'Choose a local date or add a matching shared event.'}</p>}</section>;
}
