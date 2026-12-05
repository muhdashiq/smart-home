import { householdDate } from './household.js';


export function format(date, timeZone, options) {
  const locale = (typeof document !== 'undefined' && document.documentElement.dataset.displayLocale) || 'en-IN';
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, options).format(date);
  }
}

export function formatTime(date, timeZone, withMinutes = true, clockFormat = '12') {
  const hour = clockFormat === '24' ? { hour12: false } : { hour12: true };
  return format(date, timeZone, { hour: 'numeric', minute: withMinutes ? '2-digit' : undefined, ...hour })
    .replace(/^24(?=:|$)/, '00')
    .replace(/\s*([ap])\.?m\.?$/i, (_, period) => ' ' + period.toUpperCase() + 'M');
}

export function dateLabel(value, { now = new Date(), timeZone, clockFormat } = {}) {
  if (value == null || value === '') return '';
  const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = dateOnly ? new Date(value + 'T00:00:00Z') : new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const day = dateOnly ? value : householdDate(timeZone, date);
  const today = householdDate(timeZone, now);
  const difference = (Date.parse(day) - Date.parse(today)) / 86400000;
  const relative = { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' };
  const label = relative[difference] || format(date, dateOnly ? 'UTC' : timeZone, {
    weekday: 'short', day: 'numeric', month: 'short',
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });
  return dateOnly ? label : label + ' at ' + formatTime(date, timeZone, true, clockFormat);
}

export function wallTime(value, clockFormat) {
  if (!value) return '';
  const date = new Date('2000-01-01T' + value + 'Z');
  return Number.isFinite(date.getTime()) ? formatTime(date, 'UTC', true, clockFormat) : '';
}
