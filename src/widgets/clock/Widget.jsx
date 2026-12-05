import React from 'react';
import './cities.css';
import { format, formatTime } from '../../date-time';

import { accentColors, cityZones, clockCities, clockLabel, maxCities, useClockDate } from './cities';

const numbers = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const fractions = ["o’clock", 'five past', 'ten past', 'quarter past', 'twenty past', 'twenty-five past', 'half past',
  'twenty-five to', 'twenty to', 'quarter to', 'ten to', 'five to'];

function wordTime(hour, minute) {
  const rounded = Math.round(minute / 5);
  const number = numbers[(hour + (rounded > 6 ? 1 : 0)) % 12];
  return rounded % 12 ? fractions[rounded] + ' ' + number : number + ' ' + fractions[0];
}

export default function ClockWidget({ widget, settings, now = new Date(), timeZone, clockFormat, sampleTime }) {
  const date = useClockDate(now,settings.showSeconds,sampleTime);
  const [hour, minute] = formatTime(date, timeZone, true, '24').split(':').map(Number);
  const mode = settings.format === 'Display setting' ? clockFormat : settings.format.slice(0, 2);
  const time = formatTime(date, timeZone, true, mode);
  const showSeconds = settings.showSeconds && ['Digital', 'Flip'].includes(settings.mode);
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const label = showSeconds ? time.replace(/(:\d\d)/, '$1:' + seconds) : time;
  const words = wordTime(hour, minute);
  // Older saved clocks selected a single city. New clocks retain an ordered list.
  const configured = widget?.settings || {};
  const selectedCities = clockCities(configured);
  const cities = configured.cities === undefined ? selectedCities : selectedCities.slice(0,maxCities(widget?.size));
  const accent = accentColors[settings.accent];
  return <section style={accent ? { '--accent':accent, borderColor:accent } : undefined} className={'panel clock-card board-widget clock-face style-' + settings.style.toLowerCase()}>
    <h2>Clock</h2>
    {settings.mode === 'Analog' ? <div className="analog-clock" role="img" aria-label={label}>
      <i style={{ transform: 'rotate(' + (hour * 30 + minute / 2) + 'deg)' }} />
      <i className="minute" style={{ transform: 'rotate(' + minute * 6 + 'deg)' }} />
      {settings.showSeconds && <i className="second" style={{ transform: 'rotate(' + date.getSeconds() * 6 + 'deg)' }} />}
    </div> : <div className={'clock-time face-' + settings.mode.toLowerCase()}>
      {settings.mode === 'Word' ? words : settings.mode === 'Flip' ? label.split(':').map((part, i) => <span key={i}>{part}</span>) : label}
    </div>}
    {settings.showDate && <p className="date-label">{format(date, timeZone, { weekday: 'short', month: 'short', day: 'numeric' })}</p>}
    {cities.length > 0 && <ul className="clock-city-list">{cities.map(city => {
      const zone = cityZones[city];
      const cityHour = Number(formatTime(date,zone,false,'24'));
      return <li key={city}>{settings.dayNight && <span aria-hidden="true" style={{color:'var(--accent)'}}>{cityHour >= 6 && cityHour < 18 ? '☀' : '☾'}</span>}
        <strong>{city}</strong><time>{clockLabel(date,zone,mode,settings.showSeconds)}</time></li>;
    })}</ul>}
  </section>;
}
