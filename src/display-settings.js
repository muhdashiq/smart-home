export const viewOptions = [
  ['today', 'Today'], ['tasks', 'Tasks due'], ['photos', 'Photo frame'],
];

export const widgetOptions = [
  ['clock', 'Clock'], ['current', 'Current weather'],
  ['event', 'Next family event'], ['forecast', 'Upcoming weather'],
];

export const rotationOptions = [10, 15, 25, 45, 60];

export const defaultScreen = {
  id: 'default',
  name: 'Default display',
  widgets: ['clock', 'current', 'event', 'forecast'],
  views: ['today'],
  seconds: 25,
  large: false,
  location: null,
  timeZone: null,
};

export function isDisplayId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/.test(id);
}

function validOptions(value, options) {
  return Array.isArray(value) && value.length > 0 && new Set(value).size === value.length
    && value.every((id) => options.some(([key]) => id === key));
}

function validLocation(location) {
  return location === null || (
    typeof location?.name === 'string' && location.name.length > 0 && location.name.length <= 120
    && Number.isFinite(location.latitude) && Math.abs(location.latitude) <= 90
    && Number.isFinite(location.longitude) && Math.abs(location.longitude) <= 180
  );
}

function validTimeZone(timeZone) {
  if (timeZone === null) return true;
  if (typeof timeZone !== 'string' || timeZone.length > 80) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function validScreen(screen) {
  return Boolean(screen && isDisplayId(screen.id)
    && typeof screen.name === 'string' && screen.name.trim().length > 0 && screen.name.length <= 80
    && validOptions(screen.views, viewOptions) && validOptions(screen.widgets, widgetOptions)
    && rotationOptions.includes(screen.seconds) && typeof screen.large === 'boolean'
    && validLocation(screen.location) && validTimeZone(screen.timeZone));
}

export function displayPath(id) {
  return id === 'default' ? '/' : '/?display=' + encodeURIComponent(id);
}
