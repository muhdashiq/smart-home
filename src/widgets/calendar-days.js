const dayMs = 86400000;

export function dateNumber(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const ms = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().startsWith(day) ? ms / dayMs : null;
}

export function dateFromNumber(number) {
  return new Date(number * dayMs).toISOString().slice(0,10);
}

export function annualDate(monthDay, today) {
  const year = Number(today.slice(0,4));
  // February 29 moves to the next actual leap day.
  for (let i = 0; i <= 8; i++) {
    const day = (year+i) + '-' + monthDay;
    if (day >= today && dateNumber(day) !== null) return day;
  }
  return null;
}

export function collectionDate(first, today, weeks) {
  const start = dateNumber(first);
  if (start === null) return null;
  const period = weeks * 7;
  const cycles = Math.max(0, Math.ceil((dateNumber(today) - start) / period));
  return dateFromNumber(start + cycles * period);
}

export function dayDistance(day, today) {
  const days = dateNumber(day) - dateNumber(today);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return Math.abs(days) + (Math.abs(days) === 1 ? ' day' : ' days') + (days < 0 ? ' ago' : ' to go');
}

export function clockMinutes(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? Number(value.slice(0,2)) * 60 + Number(value.slice(3)) : null;
}
