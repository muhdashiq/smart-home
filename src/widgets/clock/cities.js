import { useEffect, useState } from 'react';
import { formatTime } from '../../date-time';

export const cityZones = {
  'New York':'America/New_York', Dubai:'Asia/Dubai', Tokyo:'Asia/Tokyo', London:'Europe/London', Paris:'Europe/Paris',
  Sydney:'Australia/Sydney', Bengaluru:'Asia/Kolkata', Singapore:'Asia/Singapore', Berlin:'Europe/Berlin',
  'Los Angeles':'America/Los_Angeles', Chicago:'America/Chicago', Toronto:'America/Toronto', Auckland:'Pacific/Auckland',
};
export const standardCities = ['New York','Dubai','Tokyo'];
export const accentColors = { Theme:'', Coral:'#b8432a', Blue:'#2458c6', Green:'#157a42', Violet:'#7047d6' };
export { maxCities } from './capacity.js';

export function clockCities(settings = {}, fallback = []) {
  return settings.cities ?? (cityZones[settings.city] ? [settings.city] : fallback);
}

export function clockLabel(date, zone, mode, seconds = false) {
  const time = formatTime(date,zone,true,mode).replace(/^0(?=\d:)/,'');
  return seconds ? time.replace(/(:\d\d)/,'$1:'+String(date.getSeconds()).padStart(2,'0')) : time;
}

export function zoneDifference(date, zone, home) {
  const stamp = timeZone => {
    const [hours,minutes] = formatTime(date,timeZone,true,'24').split(':').map(Number);
    const [month,day,year] = new Intl.DateTimeFormat('en-US',{timeZone,year:'numeric',month:'numeric',day:'numeric'}).format(date).split('/');
    return Date.UTC(+year,+month-1,+day,hours,minutes);
  };
  return (stamp(zone)-stamp(home))/3600000;
}

export function useClockDate(now, seconds, sampleTime) {
  const [live,setLive] = useState(null);
  useEffect(() => {
    if (!seconds || sampleTime) return;
    setLive(new Date());
    const timer = setInterval(() => setLive(new Date()),1000);
    return () => clearInterval(timer);
  },[seconds,sampleTime]);
  return seconds && !sampleTime && live ? live : now;
}
