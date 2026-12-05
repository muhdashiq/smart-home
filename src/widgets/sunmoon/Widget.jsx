import React from 'react';
import { useForecast } from '../../DisplayCards';
import { formatTime } from '../../date-time';
import { householdDate } from '../../household';

const phases = ['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
function SunTimes({ location, demo, now, timeZone, clockFormat, interval }) {
  const { forecast, status } = useForecast(location,demo,interval);
  const day = householdDate(timeZone,now);
  const row = forecast?.data.days.find(item=>Number.isFinite(item.sunrise) && householdDate(timeZone,new Date(item.sunrise*1000))===day);
  if (!row || !Number.isFinite(row.sunset)) return <p>{demo ? 'Sun times appear for the display location.' : status==='loading' ? 'Loading sun times…' : 'Sun times unavailable for today.'}</p>;
  return <p>Rise {formatTime(new Date(row.sunrise*1000),timeZone,true,clockFormat)} · Set {formatTime(new Date(row.sunset*1000),timeZone,true,clockFormat)}</p>;
}
export default function SunMoon({ widget, now, location, demo, timeZone, clockFormat }) {
  // USNO's January 2000 new moon and the mean synodic month give an approximate phase.
  const months = (now.getTime()-Date.UTC(2000,0,6,18,14))/(29.53059*86400000);
  const phase = phases[Math.round((months-Math.floor(months))*8)%8];
  return <section className="panel board-widget"><h2>Sun and moon</h2><strong>{phase}</strong>
    {location ? <SunTimes key={location.latitude+','+location.longitude} {...{location,demo,now,timeZone,clockFormat}} interval={widget.seconds}/>
      : <p>Set the display location for sun times.</p>}</section>;
}
