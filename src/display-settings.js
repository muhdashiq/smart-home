import { earlierRelease } from './widget-library.js';
import { validSchedule } from './fleet-scenes.js';
import { validFamilyTiles } from './family-tiles.js';
import { validCustomViews, validWidgetLibrary } from './widget-catalog.js';

import { defaultTheme, findTheme } from './themes.js';

export const viewOptions = [['family', 'Family hub']];

export const rotationOptions = [10, 15, 25, 45, 60, 300, 600];
export const sleepColors = { red: '#e85757', amber: '#e4a34d' };
export const clockFormats = ['12', '24'];
export const defaultSleep = { enabled: false, start: '22:30', end: '06:30', color: 'red', dimness: 0 };
export const actionDurations = [15, 30, 60, 120];
export const actionModes = ['sleep', 'wake', 'schedule'];

export const defaultScreen = {
  layoutRevision: 3,
  id: 'default',
  name: 'Default display',
  views: ['family'],
  seconds: 25,
  large: false,
  theme: defaultTheme,
  location: null,
  timeZone: null,
  keepAwake: false,
  clockFormat: '12',
  sleep: defaultSleep,
};

export function upgradeScreenLayout(screen) {
  if (screen.layoutRevision === defaultScreen.layoutRevision) return screen;
  const { widgets, customViews: oldViews, familyTiles, ...settings } = screen;
  const customViews = (oldViews || []).filter(view => view?.layout === 'slots');
  const supported = new Set(['family', ...customViews.map(view => view.id)]);
  const views = [...new Set((screen.views || []).filter(id => supported.has(id)))];
  const sleep = screen.sleep || defaultSleep;
  return { ...settings, layoutRevision: defaultScreen.layoutRevision,
    ...(customViews.length && { customViews }), views: views.length ? views : ['family'],
    theme: settings.theme || defaultScreen.theme,
    sleep: screen.layoutRevision === undefined && sleep.dimness === 65 && sleep.color === 'red' ? { ...sleep, dimness: 0 } : sleep };
}

export function validSleep(sleep) {
  const validTime = (time) => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  return sleep && typeof sleep.enabled === 'boolean' && validTime(sleep.start) && validTime(sleep.end)
    && (!sleep.enabled || sleep.start !== sleep.end) && Object.hasOwn(sleepColors, sleep.color)
    && Number.isInteger(sleep.dimness) && sleep.dimness >= 0 && sleep.dimness <= 90;
}

export function sleepingAt(sleep, date, timeZone) {
  if (!sleep?.enabled || sleep.start === sleep.end) return false;
  const options = { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  const time = new Intl.DateTimeFormat('en-GB', options).format(date).replace(/^24:/, '00:');
  return sleep.start < sleep.end ? time >= sleep.start && time < sleep.end : time >= sleep.start || time < sleep.end;
}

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
  return Boolean(screen && screen.layoutRevision === defaultScreen.layoutRevision && screen.widgets === undefined && isDisplayId(screen.id)
    && typeof screen.name === 'string' && screen.name.trim().length > 0 && screen.name.length <= 80
    && validWidgetLibrary(screen.widgetLibrary)
    && (screen.autoWidgetUpdates === undefined || typeof screen.autoWidgetUpdates === 'boolean')
    && (screen.widgetPins === undefined || (screen.widgetPins && typeof screen.widgetPins === 'object'
      && !Array.isArray(screen.widgetPins) && Object.entries(screen.widgetPins).every(([type,version]) =>
        !!earlierRelease(type,version) && screen.widgetLibrary?.[type] === version)))
    && (screen.widgetGrants === undefined || (screen.widgetGrants && typeof screen.widgetGrants === 'object'
      && !Array.isArray(screen.widgetGrants) && Object.entries(screen.widgetGrants).every(([type,caps]) =>
        Object.hasOwn(screen.widgetLibrary || {},type) && Array.isArray(caps) && caps.length <= 32
        && caps.every(cap => typeof cap === 'string' && /^[a-zA-Z][a-zA-Z0-9]{0,48}$/.test(cap)))))
    && (screen.customViews === undefined || validCustomViews(screen.customViews))
    && validFamilyTiles(screen.familyTiles, screen.customViews)
    && validOptions(screen.views, [...viewOptions, ...(screen.customViews || []).map(view => [view.id, view.name])])
    && (screen.kidsMode === undefined || typeof screen.kidsMode === 'boolean')
    && (screen.schedule === undefined || validSchedule(screen.schedule))
    && (screen.brightness === undefined || Number.isInteger(screen.brightness) && screen.brightness >= 10 && screen.brightness <= 100)
    && rotationOptions.includes(screen.seconds) && typeof screen.large === 'boolean'
    && (screen.theme === undefined || findTheme(screen.theme))
    && (screen.touch === undefined || ['full', 'view', 'off'].includes(screen.touch))
    && (screen.burnIn === undefined || typeof screen.burnIn === 'boolean')
    && (screen.temperatureUnit === undefined || ['C', 'F'].includes(screen.temperatureUnit))
    && (screen.locale === undefined || ['en-IN', 'en-GB', 'en-US'].includes(screen.locale))
    && validLocation(screen.location) && validTimeZone(screen.timeZone)
    && (screen.keepAwake === undefined || typeof screen.keepAwake === 'boolean')
    && (screen.clockFormat === undefined || clockFormats.includes(screen.clockFormat))
    && (screen.sleep === undefined || validSleep(screen.sleep)));
}

export function displayPath(id) {
  return id === 'default' ? '/' : '/?display=' + encodeURIComponent(id);
}

export function sharedDisplayPhoto(photo) {
  return photo.visibility !== 'private' && photo.showOnDisplay !== false;
}
