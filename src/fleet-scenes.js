export const scenes = ['Morning', 'Day', 'Evening', 'Night', 'Away', 'Guests'];
export const defaultSchedule = {
  Weekdays: ['06:00', '09:00', '17:00', '22:00'],
  Weekend: ['08:00', '11:00', '17:00', '23:00'],
};

export function validSchedule(value) {
  return Boolean(value && Object.keys(value).length === 2 && Object.keys(defaultSchedule).every(day =>
    Array.isArray(value[day]) && value[day].length === 4 && value[day].every((time, index) =>
      typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) && (!index || time > value[day][index - 1]))));
}

export function scheduledScene(schedule, now, timeZone) {
  if (!validSchedule(schedule)) return null;
  const parts = new Intl.DateTimeFormat('en-GB', { weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone }).formatToParts(now);
  const part = name => parts.find(p => p.type === name)?.value;
  const times = schedule[['Sat','Sun'].includes(part('weekday')) ? 'Weekend' : 'Weekdays'];
  const current = part('hour').replace(/^24$/, '00') + ':' + part('minute');
  let result = 'Night';
  times.forEach((time, index) => { if (current >= time) result = scenes[index]; });
  return result;
}

export function sceneSettings(scene, profile) {
  const board = pattern => profile.customViews?.find(view => profile.views.includes(view.id) && pattern.test(view.name))?.id;
  switch (scene) {
    case 'Morning': return { view:board(/morning/i) || profile.views[0], brightness:80 };
    case 'Day': return { view:board(/kitchen/i) || profile.views[0], brightness:80 };
    case 'Evening': return { view:board(/family/i) || (profile.views.includes('family') ? 'family' : profile.views[0]), brightness:60 };
    case 'Night': return { sleep:true, brightness:10 };
    case 'Away': return { off:true };
    case 'Guests': return { clockOnly:true };
    default: return {};
  }
}
