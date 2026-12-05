import React, { useEffect, useState } from 'react';
import { describeWeather, getWeather, sampleWeather } from './weather';
import { readStorage, saveStorage } from './household';

import { dateLabel, format, formatTime } from './date-time';

export function useForecast(location, demo, interval) {
  const { latitude, longitude } = location;
  const key = 'home-display-weather:' + latitude + ',' + longitude;
  const [forecast, setForecast] = useState(() => demo ? null : readStorage(key));
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (demo) return undefined;
    let active = true;
    let busy = false;

    function refresh() {
      if (busy) return;
      busy = true;
      getWeather({ latitude, longitude }).then((data) => {
        if (!active) return;
        const result = { data, updatedAt: Date.now() };
        saveStorage(key, result);
        setForecast(result);
        setStatus('live');
      }).catch(() => {
        if (active) setStatus('unavailable');
      }).finally(() => { busy = false; });
    }

    const cached = readStorage(key);
    if (!cached || Date.now() - cached.updatedAt >= interval * 1000) refresh();
    const timer = window.setInterval(refresh, interval * 1000);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('online', refresh);
    };
  }, [key, latitude, longitude, demo, interval]);

  return { forecast, status };
}

function WeatherIcon({ type, className = '' }) {
  return <span className={'weather-icon icon-' + type + ' ' + className} aria-hidden="true">
    <span className="weather-sun" /><span className="weather-cloud" /><span className="weather-drops" />
  </span>;
}

export function ClockCard({ now, timeZone, order, clockFormat, showDate = true }) {
  const time = formatTime(now, timeZone, true, clockFormat);
  const period = / [AP]M$/.exec(time);
  return <section className="panel clock-card" style={{ order }} aria-label="Clock">
    {showDate && <p className="date-label">{format(now, timeZone, { weekday: 'long', month: 'long', day: 'numeric' })}</p>}
    <time className="clock-time" dateTime={now.toISOString()}>
      {period ? time.slice(0, -period[0].length) : time}
      {period && <span>{period[0].trim()}</span>}
    </time>
  </section>;
}

export function EventCard({ now, timeZone, events, showSample, people, order, clockFormat }) {
  const next = events
    .map((event) => ({ ...event, start: new Date(event.startAt) }))
    .filter((event) => event.title && event.start > now)
    .sort((first, second) => first.start - second.start)[0];
  const sample = !next && showSample;
  const event = (next && { ...next, person: people.find((person) => person.id === next.personId)?.name || next.person }) || (sample && { title: 'School pickup', person: 'Parent', location: 'School gate' });
  const when = next ? dateLabel(next.start, { now, timeZone, clockFormat })
    : clockFormat === '24' ? 'Tomorrow at 16:30' : 'Tomorrow at 4:30 PM';
  return <section className="panel event-card" style={{ order }} aria-labelledby="event-heading">
    <div className="event-heading">
      <span className="calendar-icon" aria-hidden="true" />
      <h2 id="event-heading" className="eyebrow">Next family event</h2>
      {sample && <span className="sample-tag">Sample event</span>}
    </div>
    <div>
      <h3>{event ? event.title : 'Nothing scheduled'}</h3>
      {event && <p className="event-time">{when}</p>}
    </div>
    {event && (event.person || event.location) && <p className="event-meta">
      {[event.person, event.location].filter(Boolean).join('  ·  ')}
    </p>}
  </section>;
}

function temperature(value) {
  return Number.isFinite(value) ? Math.round(value) + '°' : '—';
}

export function WeatherCards({ location, now, demo, widgets, clockFormat, interval = 900 }) {
  const { forecast, status } = useForecast(location, demo, interval);
  const sample = demo || (!forecast && status === 'unavailable');
  const data = sample ? sampleWeather(now) : forecast && forecast.data;
  const current = data && data.current;
  const [description, icon] = current ? describeWeather(current.code, current.isDay) : ['Loading weather…', 'unknown'];
  const hours = data ? data.hours.filter(({ time }) => time * 1000 >= now.getTime()).slice(0, 4) : [];
  const days = data ? data.days.slice(1, 4) : [];
  const stale = forecast && (status === 'unavailable' || now.getTime() - forecast.updatedAt > 30 * 60000);
  const statusLabel = demo ? 'Sample weather' : sample ? 'Sample weather · live feed unavailable'
    : stale ? 'Last updated ' + dateLabel(forecast.updatedAt, { now, timeZone: data.timeZone, clockFormat })
      : '';
  return <>
    {widgets.includes('current') && <section className="panel current-card" style={{ order: widgets.indexOf('current') }} aria-label="Current weather">
      <h2 className="eyebrow">Current weather <span className="weather-city">· {location.name}</span></h2>
      {statusLabel && !widgets.includes('forecast') && <span className="weather-status">{statusLabel}</span>}
      <div className="conditions">
        <div>
          <div className="temperature">{current ? temperature(current.temperature) : '—'}<span>{current ? 'C' : ''}</span></div>
          <p className="condition-label">{description}</p>
        </div>
        {current && <WeatherIcon type={icon} className="current-icon" />}
      </div>
      <div className="weather-summary">
        {current && Number.isFinite(current.feelsLike) && <span>Feels like {temperature(current.feelsLike)}</span>}
        {data && data.days.length > 0 && <span>High {temperature(data.days[0].high)} <span className="low">Low {temperature(data.days[0].low)}</span></span>}
      </div>
    </section>}
    {widgets.includes('forecast') && <section className="panel forecast-card" style={{ order: widgets.indexOf('forecast') }} aria-label="Upcoming weather">
      <div className="forecast-heading">
        <h2 className="eyebrow">Upcoming weather</h2>
        {statusLabel && <span className="weather-status">{statusLabel}</span>}
      </div>
      {hours.length ? <ul className="hourly">
        {hours.map((hour) => {
          const [label, type] = describeWeather(hour.code, hour.isDay);
          return <li key={hour.time}>
            <span className="hour-label">{formatTime(new Date(hour.time * 1000), data.timeZone, false, clockFormat)}</span>
            <span className="hour-condition"><WeatherIcon type={type} /><span className="sr-only">{label}</span>{temperature(hour.temperature)}</span>
            <span className="rain">{Number.isFinite(hour.rain) ? hour.rain + '% rain' : '—'}</span>
          </li>;
        })}
      </ul> : <p className="no-forecast">{data ? 'Hourly forecast unavailable' : 'Loading forecast…'}</p>}
      {days.length > 0 && <ul className="daily" aria-label="Next three days">{days.map((day) => {
        const [label] = describeWeather(day.code);
        return <li key={day.time}>
          <span>{format(new Date(day.time * 1000), data.timeZone, { weekday: 'short' })}</span>
          <span className="sr-only">{label}.</span>
          <strong><span className="sr-only">High </span>{temperature(day.high)} <span className="low"><span className="sr-only">Low </span>{temperature(day.low)}</span></strong>
        </li>;
      })}</ul>}
    </section>}
  </>;
}
