import { displayTemperature } from './weather';
import React from 'react';
import './widgets/clock/cities.css';
import { format, formatTime } from './date-time';
import { describeWeather } from './weather';

import { accentColors, cityZones, clockCities, clockLabel, standardCities, useClockDate, zoneDifference } from './widgets/clock/cities';
const paths = {
  sun:'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
  moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  cloud:'M6 20h12a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1A3.5 3.5 0 0 0 6 20z',
  partly:'M4.8 9.2a3 3 0 1 1 5.5 1M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1M9 20h8a4 4 0 0 0 0-8 5 5 0 0 0-9.5 1.5A3.3 3.3 0 0 0 9 20z',
};
function Icon({type}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d={paths[type] || paths.cloud}/></svg>;
}
export function WorldClock({now,timeZone,settings={},clockFormat='24',sampleTime=false}) {
  const color = accentColors[settings.accent];
  const date = useClockDate(now,settings.showSeconds,sampleTime);
  const mode = settings.format === 'Display setting' ? clockFormat : (settings.format || '24-hour').slice(0,2);
  const cities = clockCities(settings,standardCities);
  return <><h2 style={{color}}>World clock</h2><ul className={'hub-cities'+(cities.length>3 ? ' hub-many-cities':'')}>{cities.map(name => {
    const zone = cityZones[name];
    const hour = Number(formatTime(date,zone,false,'24'));
    const delta = zoneDifference(date,zone,timeZone);
    return <li key={zone}>{settings.dayNight !== false && <span className="hub-city-icon" style={{color}}><Icon type={hour >= 6 && hour < 18 ? 'sun':'moon'}/></span>}
      <div><strong>{name}</strong><p>{delta ? Math.abs(delta)+' h '+(delta > 0 ? 'ahead':'behind') : 'Same time'}</p></div>
      <time>{clockLabel(date,zone,mode,settings.showSeconds)}</time></li>;
  })}</ul>{!cities.length && <p>No additional cities</p>}</>;
}
export function HomeClock({now,timeZone,clockFormat,weather,location,board,worldSettings={}}) {
  const [time,period] = formatTime(now,timeZone,true,clockFormat).split(' ');
  const day = format(now,timeZone,{weekday:'long',day:'numeric',month:'long'}).replace(',','');
  const solar = weather?.days?.[0];
  const cityTime = useClockDate(now,worldSettings.showSeconds,Boolean(board?.showcase));
  const cities = clockCities(worldSettings,standardCities);
  const cityMode = !worldSettings.format || worldSettings.format === 'Display setting' ? clockFormat : worldSettings.format.slice(0,2);
  return <><h2><span className="hub-wide-only">Home</span><span className="hub-tall-only">{board?.showcase ? 'Hallway' : board?.screen?.name || 'Home'}</span> · {day}</h2>
    <div className="hub-clock-line"><time className="hub-time">{time}<small className="hub-wide-only">{period}</small></time>
      <div className="hub-clock-cities hub-tall-only">{cities.slice(0,2).map(name => <div key={name}><strong>{name}</strong> {clockLabel(cityTime,cityZones[name],cityMode,worldSettings.showSeconds)}</div>)}</div>
    </div><p className="hub-wide-only">{solar?.sunrise && solar?.sunset
      ? 'Sunrise '+formatTime(new Date(solar.sunrise*1000),timeZone,true,clockFormat)+' · Sunset '+formatTime(new Date(solar.sunset*1000),timeZone,true,clockFormat)
      : location.name}</p></>;
}
export function WeatherTile({weather,status,location,temperatureUnit}) {
  const current = weather?.current;
  const [description,icon] = current ? describeWeather(current.code,current.isDay) : [status === 'unavailable' ? 'Unavailable':'Loading…',''];
  const day = weather?.days?.[0];
  return <><div className="hub-weather-head"><h2>Weather</h2><span>3P</span></div>
    <div className="hub-degrees">{current && <Icon type={icon}/>}<span>{displayTemperature(current?.temperature, temperatureUnit)}</span></div>
    <div className="hub-weather-caption"><span className="hub-wide-only">{weather?.outlook || description}</span><span className="hub-tall-only">{weather?.shortOutlook || description}</span>
      <p className="hub-wide-only">{day ? 'H '+displayTemperature(day.high,temperatureUnit)+' · L '+displayTemperature(day.low,temperatureUnit) : location.name}{status === 'unavailable' && current && ' · Saved'}</p></div></>;
}
export function TokyoClock({now,clockFormat,settings={},sampleTime=false,timeZone='UTC'}) {
  const cities = clockCities(settings,standardCities);
  const city = cities[2] || cities[cities.length-1];
  const zone = cityZones[city] || timeZone;
  const date = useClockDate(now,settings.showSeconds,sampleTime);
  const mode = !settings.format || settings.format === 'Display setting' ? clockFormat : settings.format.slice(0,2);
  const [h,m] = formatTime(date,zone,true,'24').split(':').map(Number);
  return <><svg viewBox="0 0 100 100" role="img" aria-label={(city || 'Local')+' analog clock'}>
    <circle cx="50" cy="50" r="47" fill="var(--surface)" stroke="var(--line)" strokeWidth="2"/>
    <g fill="none" stroke="currentColor" strokeLinecap="round"><path d="M50 8v7M92 50h-7M50 92v-7M8 50h7" strokeWidth="2.5"/>
      <path d="M50 50V28" strokeWidth="4" transform={'rotate('+(h*30+m/2)+' 50 50)'}/>
      <path d="M50 50V15" strokeWidth="2.5" transform={'rotate('+(m*6)+' 50 50)'}/>
      {settings.showSeconds !== false && <path d="M50 50V14" stroke={accentColors[settings.accent] || 'var(--accent)'} strokeWidth="1.5" transform={'rotate('+(date.getSeconds()*6)+' 50 50)'}/>}</g>
    <circle cx="50" cy="50" r="3" fill="var(--accent)"/></svg>
    <strong>{city || 'Home'} · {clockLabel(date,zone,mode,settings.showSeconds)}</strong></>;
}
export function DateTile({now,timeZone,day}) {
  const weekDate = new Date(day+'T00:00:00Z');
  weekDate.setUTCDate(weekDate.getUTCDate()+4-(weekDate.getUTCDay()||7));
  const week = Math.ceil(((weekDate-Date.UTC(weekDate.getUTCFullYear(),0,1))/86400000+1)/7);
  return <><h2>{format(now,timeZone,{month:'long'})}</h2><strong>{format(now,timeZone,{day:'numeric'})}</strong><span>{format(now,timeZone,{weekday:'long'})} · Week {week}</span></>;
}
