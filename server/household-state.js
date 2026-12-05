import { packageBoards } from '../src/profile-boards.js';
import { migrateLists } from './task-lists.js';
import { defaultScreen, upgradeScreenLayout, validScreen } from '../src/display-settings.js';

import { allowedSizes, widgetCatalog } from '../src/widget-catalog.js';
import { placeWidgets } from '../src/board-layout.js';

export const collections = ['people', 'events', 'tasks', 'shopping', 'trips', 'photos', 'displays'];
export const maxBody = 2_500_000;

function validCollection(rows) {
  return Array.isArray(rows) && rows.length <= 1000
    && rows.every((row) => row && typeof row.id === 'string');
}

export function normalizeState(state) {
  state = migrateLists(state);
  const displays = (Array.isArray(state.displays) ? state.displays : []).map(upgradeScreenLayout);
  return displays.some((screen) => screen.id === defaultScreen.id)
    ? { ...state, displays }
    : { ...state, displays: [defaultScreen, ...displays] };
}

export function validState(state) {
  return state && collections.every((name) => validCollection(state[name]))
    && state.displays.length <= 50
    && state.displays.some((screen) => screen.id === defaultScreen.id)
    && new Set(state.displays.map((screen) => screen.id)).size === state.displays.length
    && state.displays.every(validScreen)
    && state.photos.length <= 5
    && state.photos.every((photo) => typeof photo.image === 'string' && photo.image.length <= 360_000
      && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(photo.image));
}

export function displayState(state, screenId = 'default', includePhotos = false, appearance = {}) {
  const screen = state.displays.find(({ id }) => screenId === id);
  if (!screen) return { revision: state.revision, screen: null };
  const family = new Set((state.lists || []).filter(list => list.visibility === 'family').map(list => list.id));
  const sharedItems = state.tasks.filter(task => family.has(task.listId || 'family') && task.showOnDisplay)
    .map(({ id, title, due, personId, listId, repeat, completedAt }) => ({
      id, title, due, personId, listId, repeat, completedAt,
      listTitle: state.lists?.find(list => list.id === listId)?.title,
    }));
  return {
    revision: state.revision,
    screen: { ...screen, ...appearance },
    people: state.people.map(({ id, name }) => ({ id, name })),
    events: state.events.filter(event => event.visibility !== 'private' && event.showOnDisplay !== false)
      .map(({ id, title, startAt, endAt, personId, person, location }) => ({ id, title, startAt, endAt, personId, person, location })),
    shopping: (state.shopping || []).filter(item => item.showOnDisplay === true && item.visibility !== 'private')
      .map(({ id, title, quantity, completedAt, personId }) => ({ id, title, quantity, completedAt, personId })),
    sharedItems: sharedItems.filter(item => !item.completedAt),
    completedSharedItems: sharedItems.filter(item => Date.parse(item.completedAt) >= Date.now() - 8 * 86400000),
    tasks: state.tasks.filter((task) => (!task.listId || family.has(task.listId)) && task.showOnDisplay && task.due && !task.completedAt)
      .map(({ id, title, due, personId }) => ({ id, title, due, personId })),
    photos: includePhotos || screen.views.includes('photos') || packageBoards(screen).some(view => screen.views.includes(view.id) && view.widgets.some(widget => widgetCatalog[widget.type]?.capabilities.includes('photos'))) ? state.photos : [],
  };
}

// Native clients use Companion’s slot geometry and manifest titles for standard boards.
// Project only the active board; persisted layouts keep their original placement rules.
export function withBoardGeometry(projection) {
  const screen = projection.screen;
  const board = screen?.customViews?.find(view => view.id === screen.views[0]);
  if (board?.layout !== 'board') return projection;
  const landscape = placeWidgets(board.widgets);
  const portrait = placeWidgets(board.widgets, true);
  if (!landscape || !portrait || !board.widgets.every(widget =>
    Object.hasOwn(widgetCatalog, widget.type) && allowedSizes(widget).includes(widget.size))) return projection;

  const slots = board.widgets.map((widget, index) => ({
    title: widgetCatalog[widget.type].title, landscape: landscape[index], portrait: portrait[index],
  }));
  return { ...projection, screen: { ...screen, customViews: screen.customViews.map(view =>
    view === board ? { ...view, slots } : view) } };
}
