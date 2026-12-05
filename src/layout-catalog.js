// Authored Handoff 2 grids. Coordinates are one-based.
export const layoutCatalog = {
  "family-hub": { name: "Family hub", orientation: "landscape", blocks: [["M",1,1],["M",5,1],["S",9,1],["S",11,1],["XL",1,3],["L",9,3]] },
  "kitchen": { name: "Kitchen", orientation: "landscape", blocks: [["L",1,1],["L",5,1],["L",9,1],["W",1,5],["M",9,5]] },
  "morning-brief": { name: "Morning brief", orientation: "landscape", blocks: [["W",1,1],["M",9,1],["L",1,3],["L",5,3],["L",9,3]] },
  "big-picture": { name: "Big picture", orientation: "landscape", blocks: [["XL",1,1],["M",9,1],["M",9,3],["S",1,5],["S",3,5],["S",5,5],["S",7,5],["S",9,5],["S",11,5]] },
  "per-person": { name: "Per person", orientation: "landscape", blocks: [["L",1,1],["M",1,5],["L",5,1],["M",5,5],["L",9,1],["M",9,5]] },
  "strips": { name: "Strips", orientation: "landscape", blocks: [["W",1,1],["M",9,1],["W",1,3],["M",9,3],["W",1,5],["M",9,5]] },
  "tiles": { name: "Tiles", orientation: "landscape", blocks: [["S",1,1],["S",3,1],["S",5,1],["S",7,1],["S",9,1],["S",11,1],["S",1,3],["S",3,3],["S",5,3],["S",7,3],["S",9,3],["S",11,3],["W",1,5],["M",9,5]] },
  "photo-essentials": { name: "Photo and essentials", orientation: "landscape", blocks: [["XL",1,1],["L",9,1],["S",1,5],["S",3,5],["S",5,5],["S",7,5],["S",9,5],["S",11,5]] },
  "study": { name: "Study", orientation: "landscape", blocks: [["L",1,1],["XL",5,1],["W",1,5],["M",9,5]] },
  "ambient": { name: "Ambient", orientation: "landscape", blocks: [["F",1,1]] },
  "hallway": { name: "Hallway", orientation: "portrait", blocks: [["M",1,1],["S",5,1],["L",1,3],["S",5,3],["S",5,5],["XL",1,7]] },
  "fridge-door": { name: "Fridge door", orientation: "portrait", blocks: [["W",1,1],["XL",1,3],["XL",1,7]] },
  "kids-room": { name: "Kids’ room", orientation: "portrait", blocks: [["W",1,1],["W",1,3],["XL",1,5],["W",1,9]] },
  "desk": { name: "Desk", orientation: "portrait", blocks: [["L",1,1],["S",5,1],["S",5,3],["L",1,5],["S",5,5],["S",5,7],["W",1,9]] },
  "status-wall": { name: "Status wall", orientation: "portrait", blocks: [["S",1,1],["S",3,1],["S",5,1],["S",1,3],["S",3,3],["S",5,3],["S",1,5],["S",3,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]] },
  "ambient-portrait": { name: "Ambient", orientation: "portrait", blocks: [["F",1,1]] },
  "family-hub-adaptation": { name: "Family hub", orientation: "portrait", blocks: [["M",1,1],["S",5,1],["M",1,3],["S",5,3],["XL",1,5],["W",1,9]] },
  "kitchen-adaptation": { name: "Kitchen", orientation: "portrait", blocks: [["M",1,1],["S",5,1],["XL",1,3],["L",1,7],["S",5,7],["S",5,9]] },
  "morning-brief-adaptation": { name: "Morning brief", orientation: "portrait", blocks: [["W",1,1],["M",1,3],["S",5,3],["L",1,5],["S",5,5],["S",5,7],["W",1,9]] },
  "big-picture-adaptation": { name: "Big picture", orientation: "portrait", blocks: [["XL",1,1],["M",1,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]] },
  "per-person-adaptation": { name: "Per person", orientation: "portrait", blocks: [["M",1,1],["S",5,1],["W",1,3],["W",1,5],["W",1,7],["W",1,9]] },
  "strips-adaptation": { name: "Strips", orientation: "portrait", blocks: [["W",1,1],["W",1,3],["W",1,5],["M",1,7],["S",5,7],["M",1,9],["S",5,9]] },
  "tiles-adaptation": { name: "Tiles", orientation: "portrait", blocks: [["W",1,1],["S",1,3],["S",3,3],["S",5,3],["S",1,5],["S",3,5],["S",5,5],["S",1,7],["S",3,7],["S",5,7],["S",1,9],["S",3,9],["S",5,9]] },
  "photo-essentials-adaptation": { name: "Photo and essentials", orientation: "portrait", blocks: [["XL",1,1],["L",1,5],["S",5,5],["S",5,7],["S",1,9],["S",3,9],["S",5,9]] },
  "study-adaptation": { name: "Study", orientation: "portrait", blocks: [["XL",1,1],["L",1,5],["S",5,5],["S",5,7],["W",1,9]] },
  "ambient-adaptation": { name: "Ambient", orientation: "portrait", blocks: [["F",1,1]] },
};

const landscapeUnits = { S:[2,2], M:[4,2], L:[4,4], W:[8,2], XL:[8,4], F:[12,6] };
const portraitUnits = { ...landscapeUnits, W:[6,2], XL:[6,4], F:[6,10] };

export function slotDimensions(slot, orientation) {
  return (orientation === 'portrait' ? portraitUnits : landscapeUnits)[slot.size];
}

export function newSlot(size, col, row) {
  return { size, col, row };
}

export const layoutChoices = Object.entries(layoutCatalog).filter(([id]) => !id.endsWith('-adaptation'));

export function namedSlots(id) {
  return layoutCatalog[id].blocks.map(([size,col,row]) => newSlot(size,col,row));
}

export function validSlotPlan(view) {
  if (!view.slots || typeof view.slots!=='object' || Array.isArray(view.slots) || !Object.keys(view.slots).length
    || !Object.keys(view.slots).every(key=>key==='landscape' || key==='portrait') || !Array.isArray(view.widgets) || view.widgets.length > 33) return false;
  const used = new Set();
  const byId = new Map(view.widgets.map(widget => [widget?.id,widget]));
  for (const orientation of ['landscape','portrait']) {
    const slots = view.slots[orientation];
    if (slots === undefined) continue;
    const portrait = orientation === 'portrait';
    const cols = portrait ? 6 : 12;
    const rows = portrait ? 10 : 6;
    if (!Array.isArray(slots) || slots.length > cols*rows/4) return false;
    const occupied = new Set();
    const inVariant = new Set();
    for (const slot of slots) {
      if (!slot || !Object.hasOwn(landscapeUnits,slot.size) || !Number.isInteger(slot.col) || !Number.isInteger(slot.row)) return false;
      const [width,height] = slotDimensions(slot,orientation);
      if (slot.col < 1 || slot.row < 1 || slot.col+width > cols+1 || slot.row+height > rows+1) return false;
      for (let row = slot.row; row < slot.row+height; row++) {
        for (let col = slot.col; col < slot.col+width; col++) {
          const key = row*cols + col;
          if (occupied.has(key)) return false;
          occupied.add(key);
        }
      }
      if (slot.widgetId !== undefined) {
        const widget = byId.get(slot.widgetId);
        if (!widget || widget.size !== slot.size || inVariant.has(slot.widgetId)) return false;
        inVariant.add(slot.widgetId);
        used.add(slot.widgetId);
      }
    }
  }
  return used.size === view.widgets.length;
}

export function splitSlot(slot, orientation, direction) {
  const [width,height] = slotDimensions(slot,orientation);
  const horizontal = direction === 'horizontal';
  const w = horizontal ? width/2 : width;
  const h = horizontal ? height : height/2;
  const shape = Object.keys(landscapeUnits).find(size => {
    const dim = slotDimensions({size},orientation);
    return dim[0] === w && dim[1] === h;
  });
  if (!shape) return null;
  return [newSlot(shape,slot.col,slot.row),newSlot(shape,slot.col+(horizontal?w:0),slot.row+(horizontal?0:h))];
}

export function mergedSlot(a,b,orientation) {
  if (a.size !== b.size) return null;
  const [width,height] = slotDimensions(a,orientation);
  const horizontal = a.row === b.row && Math.abs(a.col-b.col) === width;
  const vertical = a.col === b.col && Math.abs(a.row-b.row) === height;
  if (!horizontal && !vertical) return null;
  const shape = Object.keys(landscapeUnits).find(size => {
    const [w,h] = slotDimensions({size},orientation);
    return w === width*(horizontal?2:1) && h === height*(vertical?2:1);
  });
  return shape && newSlot(shape,Math.min(a.col,b.col),Math.min(a.row,b.row));
}

export function availableBlocks(slots, orientation, size) {
  const [width,height] = slotDimensions({size},orientation);
  const cols = orientation==='portrait' ? 6 : 12;
  const rows = orientation==='portrait' ? 10 : 6;
  const choices = [];
  for (let row=1;row+height<=rows+1;row+=2) {
    for (let col=1;col+width<=cols+1;col+=2) {
      const overlaps = slots.some(slot=>{
        const [w,h] = slotDimensions(slot,orientation);
        return col<slot.col+w && col+width>slot.col && row<slot.row+h && row+height>slot.row;
      });
      if (!overlaps) choices.push(newSlot(size,col,row));
    }
  }
  return choices;
}
