import React, { useEffect, useRef, useState } from 'react';
import { format, formatTime } from './date-time';
import { householdDate, householdRequest, makeId } from './household';
import { queuedChecks, queueCheck } from './display-check-queue';
import { useForecast } from './DisplayCards';
import { HomeClock, WorldClock, TokyoClock, DateTile, WeatherTile } from './HubClockWeather';
import { familyPlacement, familyTilesFor, isOriginalArrangement } from './family-tiles';
import { WidgetTile } from './WidgetView';
import { sampleWeather } from './weather';
import './family-hub.css';
import './family-overrides.css';

const memberColors = ['#2458c6', '#b8432a', '#157a42', '#7047d6', '#80531c', '#006b78'];
function memberColor(person) {
  if (!person) return '#1b1f1d';
  if (/^#[a-f0-9]{6}$/i.test(person.color)) return person.color;
  const hash = Array.from(person.id).reduce((n,c) => n + c.charCodeAt(0),0);
  return memberColors[hash % memberColors.length];
}
function memberDot(person) {
  return <span className="hub-member" title={person?.name || 'Everyone'} style={{backgroundColor:memberColor(person)}}>
    {person?.name?.trim().charAt(0) || 'All'}</span>;
}

function Tile({ name, label, expanded, onExpand, children, style, variant, size }) {
  return <section className={'hub-tile hub-' + name + (expanded ? ' hub-expanded' : '')} style={style}
    data-variant={variant} data-size={size} aria-label={label}>
    {children}
    {onExpand && <button type="button" className="hub-expand" aria-label={(expanded ? 'Close ' : 'Expand ') + label}
      aria-expanded={expanded} onClick={() => onExpand(expanded ? null : name)} />}
  </section>;
}

function Month({ day, eventsByDate, now, timeZone }) {
  const start = new Date(day.slice(0,7)+'-01T00:00:00Z');
  const offset = (start.getUTCDay()+6)%7;
  const count = new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
  return <><header><h3>{format(now,timeZone,{month:'long',year:'numeric'})}</h3><span>Calendar mode · Month</span></header>
    <div className="hub-weekdays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name => <b key={name}>{name}</b>)}</div>
    <div className="hub-month-grid">{Array.from({length:Math.ceil((count+offset)/7)*7},(_,i) => {
      const date = new Date(start.getTime()+(i-offset)*86400000);
      const key = date.toISOString().slice(0,10);
      return <span key={key} aria-current={key === day ? 'date':undefined}
        className={[(key.slice(0,7)!==day.slice(0,7) ? 'outside':''),
          eventsByDate[key] ? 'has-events':''].join(' ')}>{date.getUTCDate()}<i/></span>;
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
  const upcoming = Object.values(groups).flat().filter(event => new Date(event.startAt) >= now)
    .sort((a,b) => new Date(a.startAt)-new Date(b.startAt))[0];
  const nextPerson = board?.people?.find(person => person.id === upcoming?.personId);
  return <>
    <div className="hub-agenda-landscape">
      <header><h3>Schedule</h3><span>Family calendar · shared</span>
        <div className="hub-people">{board?.people?.slice(0,4).map(person => <span key={person.id}><i style={{background:memberColor(person)}}/>{person.name}</span>)}</div>
      </header>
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
            if (!event) return <li key="now" className="hub-now">Now {formatTime(now,timeZone,true,'24').replace(/^0/,'')}</li>;
            const person = board.people?.find(p => p.id === event.personId);
            return <li key={event.id} className={new Date(event.startAt) < now ? 'elapsed' : ''}><time>{formatTime(new Date(event.startAt),timeZone,true,'24').replace(/^0/,'')}</time>
              <div><strong>{event.title}</strong><p>{event.description || [person?.name || 'Everyone',event.location].filter(Boolean).join(' · ')}</p></div>
              {memberDot(person)}</li>;
          })}</ul>
          {!events.length && <p className="hub-empty">No events scheduled</p>}
          {events.length > start + visible.length && <p>+{events.length - start - visible.length} more</p>}</div>;
      })}</div>
    </div>
    <div className="hub-month"><Month day={today} now={now} timeZone={timeZone} eventsByDate={groups} />
      <p>{upcoming ? <><strong>Next</strong> · {formatTime(new Date(upcoming.startAt),timeZone,true,'24')} {upcoming.title}{nextPerson && ' · '+nextPerson.name}</> : 'No upcoming events'}</p></div>
  </>;
}

export function Checklist({ board, now, timeZone, screenId, deviceId, canCheck, stale, expanded,
  title = 'Household list', limit = 6, showAssignee = true, chores = false }) {
  const [pending, setPending] = useState(null);
  const [hidden, setHidden] = useState(null);
  const [undo, setUndo] = useState(null);
  const [message, setMessage] = useState('');
  const openRows = board?.sharedItems || board?.tasks || [];
  const weekStart = new Date(householdDate(timeZone, now) + 'T00:00:00Z');
  weekStart.setUTCDate(weekStart.getUTCDate() - (weekStart.getUTCDay() + 6) % 7);
  const monday = weekStart.toISOString().slice(0, 10);
  const completed = (board?.completedSharedItems || []).filter(item =>
    householdDate(timeZone, new Date(item.completedAt)) >= monday
  ).sort((a,b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const rows = chores ? [...openRows, ...completed] : openRows;
  const [queued, setQueued] = useState(() => queuedChecks(deviceId, screenId));
  useEffect(() => {
    const update = () => setQueued(queuedChecks(deviceId, screenId));
    update();
    window.addEventListener('display-queue-changed', update);
    return () => window.removeEventListener('display-queue-changed', update);
  }, [deviceId,screenId]);
  const sameOccurrence = (row, entry) => row.id === entry.id && (row.due || '') === entry.expectedDue;
  const items = rows.filter(row => !(hidden && !row.completedAt && sameOccurrence(row, hidden))
    && !queued.some(entry => entry.completed && sameOccurrence(row, entry)));
  useEffect(() => {
    if (hidden && !openRows.some(row => sameOccurrence(row, hidden))) setHidden(null);
  }, [openRows, hidden]);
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
  return <><header><h3>{title}</h3><span>{chores ? 'Shared list · '+items.filter(item=>item.completedAt).length+' of '+items.length+' done'+(canCheck || board.showcase ? ' · tap to check' : '') : items.length+' open'}</span></header>
    {items.length ? <ul className="hub-items">{visible.map(item => {
      const person = board.people?.find(p => p.id === item.personId);
      return <li key={item.id} className={item.completedAt ? 'completed' : ''}>
        {canCheck && !item.completedAt ? <button className="hub-check" disabled={Boolean(pending)} aria-label={'Complete ' + item.title} onClick={() => check(item,true)}><i /></button> : <i aria-hidden="true">{item.completedAt ? '✓' : ''}</i>}
        <div><strong>{item.title}</strong>{chores
          ? <p>{item.schedule || ({daily:'Daily',weekdays:'Weekdays',weekly:'Every week',monthly:'Every month'})[item.repeat]
            || (item.due ? format(new Date(item.due+'T12:00:00Z'),'UTC',{weekday:'long'}) : '')}</p>
          : item.due && <p>{item.due === householdDate(timeZone,now) ? 'Due today' : item.due}</p>}</div>{showAssignee && memberDot(person)}
      </li>;
    })}</ul> : <p className="hub-empty">No open items to show</p>}
    {items.length > visible.length && <p>+{items.length - visible.length} more</p>}
    {undo && <button className="hub-undo" disabled={Boolean(pending)} onClick={() => check(undo,false)}>Checked {undo.title} · Undo</button>}
    {queued.length > 0 && <p role="status">Waiting to sync {queued.length} {queued.length === 1 ? 'change' : 'changes'}</p>}
    {message && <p role="alert">{message}</p>}
  </>;
}

function Groceries({rows,people}) {
  const open = rows.filter(item => !item.completedAt);
  const bought = rows.filter(item => item.completedAt).sort((a,b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const visible = [...open, ...bought].slice(0, 7);
  const owners = [...new Set(rows.map(item => item.personId).filter(Boolean))].slice(0,2);
  return <><header><div><h3>Groceries</h3><p>Shared list · {open.length} to get</p></div>
    <span className="hub-grocery-owners">{owners.map(id => <i key={id} style={{background:memberColor(people.find(person => person.id === id))}}/>)}</span></header>
    <ul>{visible.map(item => <li key={item.id} className={item.completedAt ? 'completed':''}>
      <i aria-hidden="true">{item.completedAt ? '✓':''}</i><span>{item.title}</span><small>{item.quantity}</small>
    </li>)}</ul>{!rows.length && <p className="hub-empty">No shared groceries yet</p>}
    <p className="hub-grocery-foot">{open.length > 7 ? '+' + (open.length - 7) + ' more to get in Companion' : 'Add items from the Companion app'}</p></>;
}

export default function FamilyHub({ remoteTile, board, now, timeZone, clockFormat, location, demo = false, touch = 'off', screenId, deviceId, canCheck = false, stale }) {
  const [localTile, setExpanded] = useState(null);
  const expanded = remoteTile || localTile;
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
  function toggle(name) {
    if (name) origin.current = document.activeElement;
    setExpanded(name);
  }
  const {forecast,status} = useForecast(location,demo,900);
  const weather = demo ? (board?.weather || sampleWeather(now)) : forecast?.data;
  const groceryRows = board?.shopping || [];
  const openGroceries = groceryRows.filter(item => !item.completedAt);
  const rows = board?.sharedItems || board?.tasks || [];
  const checklistProps = {board,now,timeZone,screenId,deviceId,stale,canCheck:touch === 'full' && !demo && canCheck && Boolean(deviceId)};
  const tiles = familyTilesFor(board?.screen || {});
  const original = isOriginalArrangement(tiles);
  const worldSettings = tiles.find(tile => tile.native && tile.id === 'world')?.settings;
  const context = { board, now, timeZone, clockFormat, location, demo, deviceId, canCheck: checklistProps.canCheck, stale };
  const contents = {
    clock: <HomeClock {...{now,timeZone,clockFormat,weather,location,board,worldSettings}}/>,
    world: <WorldClock {...{now,timeZone,clockFormat}} settings={worldSettings} sampleTime={demo}/>,
    weather: <WeatherTile temperatureUnit={board?.screen?.temperatureUnit} {...{weather,status,location}}/>,
    date: <DateTile {...{now,timeZone}} day={householdDate(timeZone,now)}/>,
    agenda: <Agenda {...{board,now,timeZone,clockFormat}}/>,
    groceries: groceryRows.length || !rows.length ? <Groceries rows={groceryRows} people={board?.people || []}/>
      : <Checklist {...checklistProps} expanded={expanded === 'groceries'}/>,
    tokyo: <TokyoClock {...{now,clockFormat}} settings={worldSettings}/>,
    'grocery-count': <><h2>Groceries</h2><strong>{openGroceries.length}</strong><span>to get{openGroceries[0] && ' · '+openGroceries[0].title+' next'}</span></>,
    list: <Checklist {...checklistProps} chores title="Chores this week" limit={8} expanded={expanded === 'list'}/>,
  };
  const labels = { clock:'Local clock',world:'World clock',weather:'Weather',date:'Date',agenda:'Family calendar',
    groceries:groceryRows.length || !rows.length ? 'Groceries' : 'Household list',tokyo:'Tokyo clock','grocery-count':'Grocery count',list:'Chores this week' };
  const landscape = !original && familyPlacement(tiles);
  const portrait = !original && familyPlacement(tiles,true);
  const classes = ['family-hub',!original ? 'hub-arranged':'',expanded ? 'has-expanded':'',board?.showcase ? 'hub-showcase':''].join(' ');
  return <div className={classes} data-theme={board?.screen?.theme} aria-label="Family hub">
    {tiles.map((tile,i) => {
      const full = tile.id === expanded;
      const slot = landscape?.[i], tall = portrait?.[i];
      const style = slot && tall ? {
        '--tile-col':slot.col,'--tile-row':slot.row,'--tile-w':slot.width,'--tile-h':slot.height,
        '--tall-col':tall.col,'--tall-row':tall.row,'--tall-w':tall.width,'--tall-h':tall.height,
      } : undefined;
      if (!tile.native) return <div key={tile.id} className={'hub-tile hub-package' + (full ? ' hub-expanded' : '')} style={style}>
        <WidgetTile widget={tile} context={context} expanded={full} onExpand={touch !== 'off' ? () => toggle(full ? null : tile.id) : undefined}/>
      </div>;
      const customizedClock = tile.id === 'clock' && tile.settings && Object.keys(tile.settings).length > 0;
      return <Tile key={tile.id} name={tile.id} label={labels[tile.id]} variant={tile.style} size={tile.size}
        style={style} expanded={full} onExpand={touch !== 'off' && !remoteTile ? toggle : null}>
        {customizedClock ? <WidgetTile widget={{...tile,motion:'none',seconds:60,
          settings:{...tile.settings,style:tile.style === 'Bold numerals' ? 'Bold' : tile.style || tile.settings.style}}} context={context}/> : contents[tile.id]}
      </Tile>;
    })}
    {original && ['tokyo','grocery-count','list'].map(id => <Tile key={id} name={id} label={labels[id]}
      expanded={expanded===id} onExpand={touch !== 'off' && !remoteTile ? toggle : null}>{contents[id]}</Tile>)}
  </div>;
}
