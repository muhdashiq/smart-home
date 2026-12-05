// Return packaged widget instances, including additions to the responsive Family hub.
export function packageBoards(profile) {
  const boards = profile?.customViews || [];
  if (!profile?.views.includes('family') || !profile.familyTiles) return boards;
  return [...boards, {id:'family', name:'Family hub', widgets:profile.familyTiles.filter(tile => !tile.native)}];
}

export function availableBoardTarget(profile, target) {
  if (!profile || typeof target !== 'string') return false;
  return profile.views.includes(target) || packageBoards(profile).some(board =>
    profile.views.includes(board.id) && board.widgets.some(widget => widget.id === target));
}
