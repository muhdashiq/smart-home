import { defaultFamilyTiles } from './family-tiles.js';
import { widgetCatalog } from './widget-catalog.js';
import { makeSlotBoard, suggestedFill, updateSlots } from './slot-boards.js';

const entry = (key, type, label, match) => ({ key, type, label, match });
const clock = entry('clock','clock','Clock', widget => widget.type === 'clock' && !widget.settings?.cities);
const world = entry('world','clock','World clock', widget => widget.type === 'clock' && !!widget.settings?.cities);
const pack = (type,label) => entry(type,type,label || widgetCatalog[type].title,widget => widget.type === type);

export const widgetCollections = {
  'Family hub': {template:'family-hub', items:[clock,world,pack('current','Weather'),pack('calendar'),pack('groceries','Lists · Groceries'),pack('note')]},
  'Kitchen essentials': {template:'kitchen', items:[clock,pack('calendar'),pack('groceries'),pack('mealplan'),pack('note'),pack('timer')]},
  'Calm bedroom': {template:'ambient', items:[clock,pack('breathe'),pack('sunmoon'),pack('artwall')]},
  'Morning brief': {template:'morning-brief', items:[clock,pack('calendar'),pack('routines'),pack('groceries'),pack('chores'),pack('current'),pack('note')]},
};

export function collectionBoard(name, keys) {
  const collection = widgetCollections[name];
  const selected = collection.items.filter(item => keys.includes(item.key));
  let board = makeSlotBoard(collection.template);
  for (const side of Object.keys(board.slots)) {
    board = suggestedFill(board,side);
    const slots = board.slots[side].map(slot => {
      const widget = board.widgets.find(w => w.id === slot.widgetId);
      if (selected.some(item => item.match(widget))) return slot;
      const { widgetId, ...empty } = slot;
      return empty;
    });
    board = updateSlots(board,side,slots);
  }
  return board;
}

export function placedPackageTypes(profile) {
  const widgets = [...(profile.familyTiles || []).filter(tile => !tile.native),
    ...(profile.customViews || []).flatMap(board => board.widgets)];
  return new Set(widgets.map(widget => widget.type));
}

export function memberPackageTypes(profile) {
  return new Set([...defaultFamilyTiles.map(tile => tile.type),
    ...Object.keys(profile.widgetLibrary || {}), ...placedPackageTypes(profile)]);
}

// Adopt packages used by previously saved boards and capture operator placements at publication.
export function recordPlacements(profile) {
  const missing = [...placedPackageTypes(profile)].filter(type => widgetCatalog[type] && !profile.widgetLibrary?.[type]);
  if (!missing.length) return profile;
  const library = {...profile.widgetLibrary};
  for (const type of missing) library[type] = widgetCatalog[type].version;
  return approveLibrary(profile,library);
}

export function approveLibrary(profile,library) {
  const grants = {};
  for (const [type,version] of Object.entries(library)) {
    if (widgetCatalog[type]?.version === version) grants[type] = widgetCatalog[type].capabilities;
    else if (profile.widgetGrants?.[type]) grants[type] = profile.widgetGrants[type];
  }
  const pins = Object.fromEntries(Object.entries(profile.widgetPins || {}).filter(([type,version])=>library[type]===version));
  const next={...profile, widgetLibrary:library, widgetGrants:grants};
  if (Object.keys(pins).length) next.widgetPins=pins;
  else delete next.widgetPins;
  return next;
}

export function extraCapabilities(profile,type) {
  const previous = profile.widgetGrants?.[type] ?? earlierRelease(type,profile.widgetLibrary?.[type])?.capabilities ?? [];
  return widgetCatalog[type].capabilities.filter(cap => !previous.includes(cap));
}

// The previous weather release is still bundled as the original Big value card.
export const earlierReleases = {current:{'1.0.0':{capabilities:['weather']}}};
export function earlierRelease(type,version) {
  if (!Object.hasOwn(earlierReleases,type) || !Object.hasOwn(earlierReleases[type],version)) return undefined;
  return earlierReleases[type][version];
}

// Record the capabilities of currently installed releases so later releases can
// be compared against what the household originally installed.
export function reconcileLibrary(profile) {
  if (!profile.widgetLibrary) return profile;
  const library = {...profile.widgetLibrary};
  for (const [type,version] of Object.entries(library)) {
    const spec = widgetCatalog[type];
    if (!spec || version === spec.version || profile.autoWidgetUpdates === false) continue;
    if (!profile.widgetPins?.[type] && !extraCapabilities(profile,type).length) library[type] = spec.version;
  }
  return approveLibrary(profile,library);
}
