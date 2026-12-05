import { familyTilesFor, nativeTiles } from './family-tiles.js';
import { widgetCatalog } from './widget-catalog.js';

// Return packaged widget instances, including additions to the responsive Family hub.
export function packageBoards(profile) {
  const boards = profile?.customViews || [];
  if (!profile?.views.includes('family') || !profile.familyTiles) return boards;
  return [...boards, {id:'family', name:'Family hub', widgets:profile.familyTiles.filter(tile => !tile.native)}];
}

export function fullscreenTargets(profile) {
  const targets = packageBoards(profile).filter(board => profile.views.includes(board.id)).flatMap(board =>
    board.widgets.map(widget => ({id:widget.id, label:board.name + ' · ' + widgetCatalog[widget.type].title})));
  if (profile.views.includes('family')) {
    for (const tile of familyTilesFor(profile).filter(tile => tile.native)) {
      targets.push({id:'hub-' + tile.id, label:'Family hub · ' + nativeTiles[tile.id].title});
    }
  }
  return targets;
}

export function availableBoardTarget(profile, target) {
  if (!profile || typeof target !== 'string') return false;
  return profile.views.includes(target) || fullscreenTargets(profile).some(widget => widget.id === target);
}
