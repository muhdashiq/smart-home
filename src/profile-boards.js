// Return packaged widget instances, including additions to the responsive Family hub.
export function packageBoards(profile) {
  const boards = profile?.customViews || [];
  if (!profile?.views.includes('family') || !profile.familyTiles) return boards;
  return [...boards, {id:'family', name:'Family hub', widgets:profile.familyTiles.filter(tile => !tile.native)}];
}
