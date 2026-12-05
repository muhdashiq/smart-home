import React, { useEffect, useRef, useState } from 'react';
import { format, formatTime } from './date-time';
import { householdDate, householdRequest, makeId } from './household';
import { queuedChecks, queueCheck } from './display-check-queue';
import { useForecast } from './DisplayCards';
import { describeWeather, sampleWeather } from './weather';
import './family-hub.css';

const cities = [
  ['New York', 'America/New_York'], ['Dubai', 'Asia/Dubai'], ['Tokyo', 'Asia/Tokyo'],
];
const memberColors = ['#2458c6', '#a33d26', '#157343', '#7047ba', '#80531c', '#006b78'];

function memberDot(person) {
  if (!person) return null;
  const hash = Array.from(person.id).reduce((n, c) => n + c.charCodeAt(0), 0);
  return <span className="hub-member" title={person.name} style={{ backgroundColor: memberColors[hash % memberColors.length] }}>
    {person.name?.trim().charAt(0)}
  </span>;
}

function Tile({ name, label, expanded, onExpand, children }) {
  return <section className={'hub-tile hub-' + name + (expanded ? ' hub-expanded' : '')} aria-label={label}>
    {children}
    {onExpand && <button type="button" className="hub-expand" aria-label={(expanded ? 'Close ' : 'Expand ') + label}
      aria-expanded={expanded} onClick={() => onExpand(expanded ? null : name)} />}
  </section>;
}

function WorldClock({ now, clockFormat }) {
  return <><h2>World clock</h2><ul className="hub-cities">{cities.map(([name, zone]) => {
    const hour = Number(formatTime(now, zone, false, '24'));
    return <li key={zone}><span className="hub-daynight" aria-label={hour >= 6 && hour < 18 ? 'Day' : 'Night'}>{hour >= 6 && hour < 18 ? '☀' : '☾'}</span>
      <span>{name}</span><time>{formatTime(now, zone, true, clockFormat)}</time></li>;
  })}</ul></>;
}

function Weather({ location, now, demo }) {
  const { forecast, status } = useForecast(location, demo, 900);
  const data = demo ? sampleWeather(now) : forecast?.data;
  const weather = data?.current;
  const [description, icon] = weather ? describeWeather(weather.code, weather.isDay) : [];
  const degree = value => Number.isFinite(value) ? Math.round(value) + '°' : '—';
  return <><h2>Weather</h2>
    <div className="hub-degrees"><span aria-hidden="true">{({ sun: '☀', moon: '☾', cloud: '☁', partly: '⛅', rain: '☂', snow: '❄', storm: 'ϟ' })[icon]}</span>{degree(weather?.temperature)}</div>
    <div><strong>{description || (status === 'unavailable' ? 'Unavailable' : 'Loading…')}</strong>
      <p>{demo ? 'Sample weather' : forecast && (status === 'unavailable' || now - forecast.updatedAt > 1800000) ? 'Saved weather' : location.name}</p></div>
  </>;
}

function Month({ day, eventsByDate, now, timeZone }) {
  const date = new Date(day + 'T12:00:00Z');
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const count = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return <><h3>{format(now, timeZone, { month: 'long', year: 'numeric' })}</h3>
    <div className="hub-month-grid">{['M','T','W','T','F','S','S'].map((label,i) => <b key={i}>{label}</b>)}
      {Array.from({ length: count }, (_, i) => {
        const d = day.slice(0, 8) + String(i + 1).padStart(2, '0');
        return <span key={d} style={!i ? { gridColumn: (start.getUTCDay() + 6) % 7 + 1 } : undefined}
          aria-current={d === day ? 'date' : undefined} className={eventsByDate[d] ? 'has-events' : ''}>{i + 1}</span>;
      })}</div></>;
}

function Agenda({ now, timeZone, clockFormat, board }) {
  const today = householdDate(timeZone, now);
  const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
  const groups = {};
  for (const event of board?.events || []) {
    const date = new Date(event.startAt);
    if (!Number.isFinite(date.getTime())) continue;
    const day = householdDate(timeZone, date);
    (groups[day] ||= []).push(event);
  }
  return <>
    <div className="hub-agenda-landscape">
      <header><h3>Schedule</h3><span>Family calendar</span></header>
      <div className="hub-schedule-days">{[[today, 'Today'], [tomorrow, 'Tomorrow']].map(([date,label]) => {
        const events = (groups[date] || []).sort((a,b) => new Date(a.startAt) - new Date(b.startAt));
        const firstUpcoming = events.findIndex(event => new Date(event.startAt) >= now);
        const start = date === today ? Math.max(0, (firstUpcoming < 0 ? events.length : firstUpcoming) - 1) : 0;
        const visible = events.slice(start, start + 5);
        const timeline = [...visible];
        if (date === today) {
          const next = visible.findIndex(event => new Date(event.startAt) >= now);
          timeline.splice(next < 0 ? timeline.length : next, 0, null);
        }
        return <div key={date}><h4>{label}</h4>
          <ul>{timeline.map(event => {
            if (!event) return <li key="now" className="hub-now">Now {formatTime(now,timeZone,true,clockFormat)}</li>;
            const person = board.people?.find(p => p.id === event.personId);
            return <li key={event.id}><time>{formatTime(new Date(event.startAt),timeZone,true,clockFormat)}</time>
              <div><strong>{event.title}</strong>{(event.location || person) && <p>{[person?.name,event.location].filter(Boolean).join(' · ')}</p>}</div>
              {memberDot(person)}</li>;
          })}</ul>
          {!events.length && <p className="hub-empty">No events scheduled</p>}
          {events.length > start + visible.length && <p>+{events.length - start - visible.length} more</p>}</div>;
      })}</div>
    </div>
    <div className="hub-month"><Month day={today} now={now} timeZone={timeZone} eventsByDate={groups} />
      <p>{(groups[today] || []).map(e => e.title).slice(0,2).join(' · ') || 'No events today'}</p></div>
  </>;
}

export function Checklist({ board, now, timeZone, screenId, deviceId, canCheck, stale, expanded,
  title = 'Household list', limit = 6, showAssignee = true }) {
  const [pending, setPending] = useState(null);
  const [hidden, setHidden] = useState(null);
  const [undo, setUndo] = useState(null);
  const [message, setMessage] = useState('');
  const rows = board?.sharedItems || board?.tasks || [];
  const [queued, setQueued] = useState(() => queuedChecks(deviceId, screenId));
  useEffect(() => {
    const update = () => setQueued(queuedChecks(deviceId, screenId));
    update();
    window.addEventListener('display-queue-changed', update);
    return () => window.removeEventListener('display-queue-changed', update);
  }, [deviceId,screenId]);
  const sameOccurrence = (row, entry) => row.id === entry.id && (row.due || '') === entry.expectedDue;
  const items = rows.filter(row => !(hidden && sameOccurrence(row, hidden))
    && !queued.some(entry => entry.completed && sameOccurrence(row, entry)));
  useEffect(() => {
    if (hidden && !rows.some(row => sameOccurrence(row, hidden))) setHidden(null);
  }, [rows, hidden]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);
  async function check(item, completed) {
    setPending(item.id);
    setMessage('');
    try {
      const operation = completed ? makeId() : undo.operation;
      const input = { screen: screenId, deviceId, id: item.id, expectedDue: item.due || '', completed, operation };
      if (stale || !navigator.onLine) {
        queueCheck(input);
      } else {
        try { await householdRequest('display-check', 'POST', input); }
        catch (error) {
          if (error.status) throw error;
          queueCheck(input);
        }
      }
      setHidden(completed ? input : null);
      setUndo(completed ? { ...item, operation } : null);
      window.dispatchEvent(new Event('home-display-refresh'));
    } catch (error) { setMessage(error.message); }
    finally { setPending(null); }
  }
  const visible = expanded ? items : items.slice(0,limit);
  return <><header><h3>{title}</h3><span>{items.length} open</span></header>
    {items.length ? <ul className="hub-items">{visible.map(item => {
      const person = board.people?.find(p => p.id === item.personId);
      return <li key={item.id}>
        {canCheck ? <button className="hub-check" disabled={Boolean(pending)} aria-label={'Complete ' + item.title} onClick={() => check(item,true)}><i /></button> : <i aria-hidden="true" />}
        <div><strong>{item.title}</strong>{item.due && <p>{item.due === householdDate(timeZone,now) ? 'Due today' : item.due}</p>}</div>{showAssignee && memberDot(person)}
      </li>;
    })}</ul> : <p className="hub-empty">No open items to show</p>}
    {items.length > visible.length && <p>+{items.length - visible.length} more</p>}
    {undo && <button className="hub-undo" disabled={Boolean(pending)} onClick={() => check(undo,false)}>Checked {undo.title} · Undo</button>}
    {queued.length > 0 && <p role="status">Waiting to sync {queued.length} {queued.length === 1 ? 'change' : 'changes'}</p>}
    {message && <p role="alert">{message}</p>}
  </>;
}

export default function FamilyHub({ board, now, timeZone, clockFormat, location, demo = false, touch = 'off', screenId, deviceId, canCheck = false, stale }) {
  const [expanded, setExpanded] = useState(null);
  const origin = useRef(null);
  useEffect(() => {
    if (!expanded) return;
    function close() {
      setExpanded(null);
      requestAnimationFrame(() => origin.current?.focus({ preventScroll:true }));
    }
    const timer = setTimeout(close,30000);
    const escape = e => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown',escape);
    return () => { clearTimeout(timer); window.removeEventListener('keydown',escape); };
  }, [expanded]);
  function tile(name,label,children) {
    const onExpand = touch !== 'off' ? value => {
      if (value) origin.current = document.activeElement;
      setExpanded(value);
    } : null;
    return <Tile key={name} name={name} label={label} expanded={expanded === name} onExpand={onExpand}>{children}</Tile>;
  }
  const [time, period] = formatTime(now,timeZone,true,clockFormat).split(' ');
  return <div className={'family-hub' + (expanded ? ' has-expanded' : '')} aria-label="Family hub">
    {tile('clock','Local clock',<><h2>Home · {format(now,timeZone,{weekday:'long'})}</h2>
      <time className="hub-time">{time}<small>{period}</small></time><p>{location.name}</p></>)}
    {tile('world','World clock',<WorldClock now={now} clockFormat={clockFormat} />)}
    {tile('weather','Weather',<Weather key={location.latitude + ',' + location.longitude} location={location} now={now} demo={demo} />)}
    {tile('date','Date',<><h2>{format(now,timeZone,{month:'long'})}</h2><strong>{format(now,timeZone,{day:'numeric'})}</strong><span>{format(now,timeZone,{weekday:'long'})}</span></>)}
    {tile('agenda','Family calendar',<Agenda board={board} now={now} timeZone={timeZone} clockFormat={clockFormat} />)}
    {tile('list','Household list',<Checklist board={board} now={now} timeZone={timeZone} screenId={screenId} expanded={expanded === 'list'}
      deviceId={deviceId} stale={stale} canCheck={touch === 'full' && !demo && canCheck && Boolean(deviceId)} />)}
  </div>;
}
