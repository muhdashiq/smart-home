import React, { useEffect, useState } from 'react';
import { describeWeather, displayTemperature, getWeather, sampleWeather } from './weather';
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

export function WeatherCards({ location, now, demo, widgets, clockFormat, interval = 900, temperatureUnit = 'C', mode = 'Big value', size = 'F' }) {
  const temperature = value => displayTemperature(value, temperatureUnit);
  const { forecast, status } = useForecast(location, demo, interval);
  const data = demo ? sampleWeather(now) : forecast && forecast.data;
  const current = data && data.current;
  const [description, icon] = current ? describeWeather(current.code, current.isDay) : [status==='unavailable' ? 'Weather unavailable' : 'Loading weather…', 'unknown'];
  const hours = data ? data.hours.filter(({ time }) => time * 1000 >= now.getTime()).slice(0, 4) : [];
  const days = data ? data.days.slice(1, 4) : [];
  const stale = forecast && (status === 'unavailable' || now.getTime() - forecast.updatedAt > 30 * 60000);
  const statusLabel = demo ? 'Sample weather' : !data && status==='unavailable' ? 'Live forecast unavailable'
    : stale ? 'Last updated ' + dateLabel(forecast.updatedAt, { now, timeZone: data.timeZone, clockFormat })
      : '';
  if (mode !== 'Big value' && widgets.includes('current')) {
    const futureHours=(data?.hours || []).filter(hour=>hour.time >= Math.floor(now.getTime()/3600000)*3600).slice(0,6);
    const localDate=time=>format(new Date(time*1000), data.timeZone, {year:'numeric',month:'2-digit',day:'2-digit'});
    const today=data && localDate(now.getTime()/1000);
    const start=data?.days.findIndex(day=>localDate(day.time)===today) ?? -1;
    const dayLimit={compact:3,M:3,L:6,W:5,wide:5,XL:4,F:7}[size] || 3;
    const upcoming=start<0 ? [] : data.days.slice(start,start+dayLimit);
    const unavailable=status==='loading' && !data ? 'Loading forecast…' : 'Forecast unavailable';
    return <section className={'panel weather-representation'+(mode==='Ambient' ? ' weather-ambient' : '')} aria-label={mode+' weather'}>
      <h2 className="eyebrow">{location.name} · {mode==='Hourly chart' ? 'Chance of rain' : mode==='7-day list' ? 'Daily forecast' : 'Weather'}</h2>
      {mode==='Hourly chart' ? futureHours.length ? <ul className="weather-rain-chart">{futureHours.map(hour=>
        <li key={hour.time}><strong>{Number.isFinite(hour.rain) ? hour.rain+'%' : '—'}</strong>
          <span className="weather-bar-track" aria-hidden="true"><i style={{height:(Number.isFinite(hour.rain) ? hour.rain : 0)+'%'}}/></span>
          <small>{formatTime(new Date(hour.time*1000),data.timeZone,false,clockFormat)}</small></li>)}</ul> : <p>{unavailable}</p>
      : mode==='7-day list' ? upcoming.length ? <ul className={'weather-week week-'+size}>{upcoming.map(day=>
        <li key={day.time}><span>{format(new Date(day.time*1000),data.timeZone,{weekday:'short'})}</span>
          <strong aria-label={'High '+temperature(day.high)+', low '+temperature(day.low)}>{temperature(day.high)} · {temperature(day.low)}</strong></li>)}</ul> : <p>{unavailable}</p>
      : <><p>{description}</p><strong className="ambient-degrees">{temperature(current?.temperature)}</strong></>}
      {statusLabel && <small className="weather-status">{statusLabel}</small>}
    </section>;
  }
  return <>
    {widgets.includes('current') && <section className="panel current-card" style={{ order: widgets.indexOf('current') }} aria-label="Current weather">
      <h2 className="eyebrow">Current weather <span className="weather-city">· {location.name}</span></h2>
      {statusLabel && !widgets.includes('forecast') && <span className="weather-status">{statusLabel}</span>}
      <div className="conditions">
        <div>
          <div className="temperature">{current ? temperature(current.temperature) : '—'}<span>{current ? temperatureUnit : ''}</span></div>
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
