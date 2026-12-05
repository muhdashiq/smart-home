import React from 'react';
import { sleepColors } from './display-settings';
import { dateLabel, format, formatTime, wallTime } from './date-time';
import { householdDate } from './household';
import './night-clock.css';

function NextEvent({ board, now, timeZone, clockFormat }) {
  const next = (board?.events || []).reduce((earliest, event) => {
    const start = Date.parse(event.startAt);
    return start >= now.getTime() && (!earliest || start < Date.parse(earliest.startAt)) ? event : earliest;
  }, null);
  if (!next) return null;
  const start = new Date(next.startAt);
  return <span className="night-next">{dateLabel(householdDate(timeZone, start), { now, timeZone })} · {next.title} at {formatTime(start, timeZone, true, clockFormat)}</span>;
}

export default function SleepClock({ time, settings, date, protectPixels, board, now, timeZone, clockFormat }) {
  const color = settings.color === 'amber' ? sleepColors.amber : '#d9774f';
  const style = { color, opacity: 1 - settings.dimness / 100 };
  if (!now && !date) return <div className="sleep-clock" style={style}><time>{time}</time></div>;
  const [digits, period] = time.split(' ');
  const local = now || new Date();
  return <div className={'sleep-clock night-face' + (protectPixels ? ' protect-pixels' : '')} style={style}>
    <header className="night-head"><span>{format(local, timeZone, { weekday: 'long' })} {format(local, timeZone, { day: 'numeric', month: 'long' })}</span>
      {settings.enabled && <span className="night-wake">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 2M5 4L2 7M19 4l3 3"/>
        </svg>Wake {wallTime(settings.end, clockFormat)}
      </span>}
    </header>
    <div className="night-time"><time>{digits}</time>{period && <span>{period}</span>}</div>
    <footer className="night-foot"><NextEvent board={board} now={local} timeZone={timeZone} clockFormat={clockFormat} />
      <div className="night-cities">
        <span>New York {formatTime(local, 'America/New_York', true, clockFormat)}</span>
        <span>Tokyo {formatTime(local, 'Asia/Tokyo', true, clockFormat)}</span>
      </div>
    </footer>
  </div>;
}
