// The 6 × 10 Status wall contains fifteen 2 × 2 tiles.
export function widgetLimit(layout) {
  return layout === 'board' ? 15 : 12;
}

export const dimensions = {
  S: [2, 2], M: [4, 2], L: [4, 4], W: [8, 2], XL: [8, 4], F: [12, 6],
  compact: [4, 2], wide: [8, 2], full: [12, 6],
};
const portraitDimensions = {
  S: [2, 2], M: [3, 2], L: [3, 4], W: [6, 2], XL: [6, 4], F: [6, 10],
  compact: [3, 2], wide: [6, 2], full: [6, 10],
};

export function validPosition(position) {
  return position === undefined || (Number.isInteger(position?.col) && position.col >= 1 && position.col <= 12
    && Number.isInteger(position?.row) && position.row >= 1 && position.row <= 6);
}

export function placeWidgets(widgets, portrait = false) {
  const cols = portrait ? 6 : 12;
  const rows = portrait ? 10 : 6;
  const result = [];
  const occupied = Array.from({ length: rows }, () => Array(cols).fill(false));
  // Reserve explicit landscape positions first. The portrait grid reflows in reading order.
  const order = widgets.map((widget, index) => ({ widget, index }));
  if (!portrait) order.sort((a,b) => Number(Boolean(b.widget.position)) - Number(Boolean(a.widget.position)));
  for (const { widget, index } of order) {
    const [width, height] = (portrait ? portraitDimensions : dimensions)[widget.size] || dimensions.M;
    const pinned = !portrait && widget.position;
    let placed;
    for (let row = 0; row <= rows - height && !placed; row++) {
      for (let col = 0; col <= cols - width; col++) {
        if (pinned && (row + 1 !== pinned.row || col + 1 !== pinned.col)) continue;
        if (occupied.slice(row, row + height).some(line => line.slice(col, col + width).some(Boolean))) continue;
        for (let y = row; y < row + height; y++) occupied[y].fill(true, col, col + width);
        placed = { col: col + 1, row: row + 1, width, height };
        break;
      }
    }
    if (!placed) return null;
    result[index] = placed;
  }
  return result;
}

export function boardFits(widgets) {
  return Boolean(placeWidgets(widgets) && placeWidgets(widgets, true));
}

export function availablePositions(widgets, id) {
  const positions = [];
  for (let row = 1; row <= 6; row++) {
    for (let col = 1; col <= 12; col++) {
      const position = { col, row };
      if (boardFits(widgets.map(widget => widget.id === id ? { ...widget, position } : widget))) positions.push(position);
    }
  }
  return positions;
}

export function sizeName(size) {
  return dimensions[size] && size.length <= 2 ? size + ' · ' + dimensions[size].join(' × ') : size;
}
