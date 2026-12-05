import { citiesFitSize } from './widgets/clock/capacity.js';
import { dimensions, placeWidgets, validPosition } from './board-layout.js';
import { allowedSizes, validCustomViews, widgetCatalog } from './widget-catalog.js';
import { validWidgetSettings } from './widget-manifest.js';

export const nativeTiles = {
  clock: { title: 'Clock', kind: 'Clock', type: 'clock', size: 'M', sizes: ['S','M','L','W','F'], styles: ['Minimal','Bold numerals','Ambient'] },
  world: { title: 'World clock', kind: 'Clock', type: 'clock', size: 'M', sizes: ['M','L','W'], styles: ['Minimal','Outline'] },
  weather: { title: 'Weather', kind: 'Weather', type: 'current', size: 'S', sizes: ['S','M','W','F'], styles: ['Minimal','Illustrated'] },
  date: { title: 'Date', kind: 'Calendar, date mode', type: 'calendar', size: 'S', sizes: ['S','M'], styles: ['Solid accent','Quiet'] },
  agenda: { title: 'Schedule', kind: 'Calendar, schedule mode', type: 'calendar', size: 'XL', sizes: ['M','L','W','XL','F'], styles: ['Classic','Soft cards','Timeline'] },
  groceries: { title: 'Groceries', kind: 'List, shopping', type: 'list', size: 'L', sizes: ['S','M','L','W','XL','F'], styles: ['Paper','Clean','Checklist bold'] },
};

export const defaultFamilyTiles = Object.entries(nativeTiles).map(([id, spec]) => ({
  id, native: true, type: spec.type, size: spec.size,
}));
export const familyTilesFor = profile => profile.familyTiles ?? defaultFamilyTiles;

export function familyPlacement(tiles, portrait = false) {
  if (!portrait) return placeWidgets(tiles);
  // Reserve the large portrait cards first so smaller clocks can share the remaining rows.
  const ordered = [...tiles].sort((left,right) => {
    const area = tile => dimensions[tile.size][0] * dimensions[tile.size][1];
    return area(right) - area(left);
  });
  const portraitTiles = placeWidgets(ordered,true);
  return portraitTiles && tiles.map(tile => portraitTiles[ordered.indexOf(tile)]);
}

export function familyFits(tiles) {
  return Boolean(familyPlacement(tiles) && familyPlacement(tiles,true));
}

export function validFamilyTiles(tiles, customViews = []) {
  if (tiles === undefined) return true;
  if (!Array.isArray(tiles) || tiles.length > 12) return false;
  const ids = new Set(customViews.flatMap(view => view.widgets.map(widget => widget.id)));
  return tiles.every(tile => {
    if (!tile?.id || ids.has(tile.id) || !validPosition(tile.position)) return false;
    ids.add(tile.id);
    if (!tile.native) {
      return validCustomViews([{ id: 'view-family', name: 'Family hub', layout: 'grid', widgets: [tile] }]);
    }
    const spec = Object.hasOwn(nativeTiles,tile.id) && nativeTiles[tile.id];
    return tile.native === true && spec && spec.type === tile.type && spec.sizes.includes(tile.size)
      && (spec.type !== 'clock' || citiesFitSize(tile.settings, tile.size))
      && (tile.style === undefined || spec.styles.includes(tile.style))
      && (tile.settings === undefined || (spec.type === 'clock' && validWidgetSettings(tile.settings,widgetCatalog.clock.settings)));
  }) && familyFits(tiles);
}

export function tileDefinition(tile) {
  if (tile.native) return nativeTiles[tile.id];
  const spec = widgetCatalog[tile.type];
  return { title: spec.title, kind: spec.title, sizes: allowedSizes(tile), styles: spec.settings.style?.options || [] };
}

export function isOriginalArrangement(tiles) {
  return tiles.length === defaultFamilyTiles.length && tiles.every((tile,i) =>
    tile.native && tile.id === defaultFamilyTiles[i].id && tile.size === defaultFamilyTiles[i].size && !tile.position);
}
