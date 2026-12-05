import { Sample } from '../sample.js';

export const css = `.act{height:44px;padding:0 14px;border-radius:12px;border:0;font:600 14px Inter,sans-serif;cursor:pointer}`;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppLayoutPicker" style="font-size: 16px; color: #1B1F1D; text-decoration: none; padding: 10px 0">Cancel</a>
<span style="font-size: 16px; font-weight: 600">Build a layout</span>
<a href="?screen=AppFillSlots" style="font-size: 16px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 10px 0">Save</a>
</div>
<label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: #3D4440">Name<span style="height: 44px; display: flex; align-items: center; padding: 0 14px; border-radius: 12px; background: #FFFFFF; font-size: 16px; font-weight: 500; color: #1B1F1D">Weekend kitchen</span></label>

<div style="border-radius: 16px; background: #1B1F1D; padding: 7px">
<div style="position: relative; width: 336px; height: 168px; background-image: linear-gradient(#2A302D 1px, transparent 1px), linear-gradient(90deg, #2A302D 1px, transparent 1px); background-size: 28px 28px">
<sc-for list="{{blocks}}" as="b" hint-placeholder-count="5">
<button type="button" data-action="{{b.pick}}" aria-label="{{b.aria}}" style="position: absolute; left: {{b.x}}; top: {{b.y}}; width: {{b.w}}; height: {{b.h}}; border-radius: 7px; border: 0; outline: {{b.ring}}; outline-offset: 1px; background: {{b.c}}; font: 600 12px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{b.k}}</button>
</sc-for>
<sc-for list="{{spots}}" as="p" hint-placeholder-count="2">
<button type="button" data-action="{{p.place}}" aria-label="{{p.aria}}" style="position: absolute; left: {{p.x}}; top: {{p.y}}; width: 28px; height: 28px; border-radius: 99px; border: 2px dashed #FF8A5B; background: rgba(255, 138, 91, 0.15); color: #FF8A5B; font: 600 16px Inter, sans-serif; line-height: 1; cursor: pointer">+</button>
</sc-for>
</div>
</div>
<div style="display: flex; justify-content: space-between; font-size: 13px; color: #565D59"><span>{{used}}</span><span style="color: {{gapC}}">{{gaps}}</span></div>

<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Add a block · tap a + to place it</span>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{tools}}" as="t" hint-placeholder-count="6"><button type="button" data-action="{{t.pick}}" aria-pressed="{{t.on}}" disabled="{{t.off}}" style="height: 52px; border-radius: 12px; border: 1.5px solid {{t.line}}; background: {{t.bg}}; color: {{t.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px">{{t.k}}<span style="font-size: 11px; font-weight: 500; opacity: 0.75">{{t.d}}</span></button></sc-for>
</div>
</div>

<div style="background: #FFFFFF; border-radius: 20px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px">
<span style="font-size: 15px; font-weight: 600">{{selTitle}}</span>
<div style="display: flex; flex-wrap: wrap; gap: 8px">
<sc-for list="{{actions}}" as="a" hint-placeholder-count="3"><button type="button" class="act" data-action="{{a.run}}" style="background: {{a.bg}}; color: {{a.fg}}">{{a.label}}</button></sc-for>
</div>
<span style="font-size: 13px; color: #565D59">{{selHint}}</span>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) {
    super(props);
    this.state = { tool: 'W', sel: 2, next: 6, blocks: [{ id: 1, k: 'XL', c: 0, r: 0 }, { id: 2, k: 'M', c: 8, r: 0 }, { id: 3, k: 'M', c: 8, r: 2 }, { id: 4, k: 'S', c: 0, r: 4 }, { id: 5, k: 'S', c: 2, r: 4 }] };
  }
  renderVals() {
    const D = { S: [2, 2], M: [4, 2], L: [4, 4], W: [8, 2], XL: [8, 4], F: [12, 6] };
    const C = { S: '#F3D7CC', M: '#D3E0F7', L: '#D5EBDC', W: '#E6DDF7', XL: '#F7E6C4', F: '#DADFDB' };
    const U = 28;
    const blocks = this.state.blocks;
    const sizeOf = (w, h) => Object.keys(D).find((k) => D[k][0] === w && D[k][1] === h);
    const occ = {};
    blocks.forEach((b) => { for (let x = 0; x < D[b.k][0]; x++) for (let y = 0; y < D[b.k][1]; y++) occ[(b.c + x) + ',' + (b.r + y)] = true; });
    const free = (c, r, w, h) => { if (c + w > 12 || r + h > 6) return false; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (occ[(c + x) + ',' + (r + y)]) return false; return true; };
    const tw = D[this.state.tool];
    const spots = [];
    for (let r = 0; r <= 6 - tw[1]; r += 2) for (let c = 0; c <= 12 - tw[0]; c += 2) if (free(c, r, tw[0], tw[1])) spots.push({ c, r });
    const place = (c, r) => () => this.setState({ blocks: blocks.concat([{ id: this.state.next, k: this.state.tool, c, r }]), next: this.state.next + 1, sel: this.state.next });
    const used = blocks.reduce((n, b) => n + D[b.k][0] * D[b.k][1], 0);
    const sel = blocks.find((b) => b.id === this.state.sel);
    const replace = (remove, add) => { let n = this.state.next; const added = add.map((a) => ({ ...a, id: n++ })); this.setState({ blocks: blocks.filter((b) => remove.indexOf(b.id) < 0).concat(added), next: n, sel: added.length ? added[0].id : null }); };
    const actions = [];
    if (sel) {
      const [w, h] = D[sel.k];
      const splits = { M: [['S', 'S', 'row']], L: [['M', 'M', 'col']], W: [['M', 'M', 'row']], XL: [['L', 'L', 'row'], ['W', 'W', 'col']] }[sel.k] || [];
      splits.forEach((s) => {
        const d = D[s[0]];
        const second = s[2] === 'row' ? { c: sel.c + d[0], r: sel.r } : { c: sel.c, r: sel.r + d[1] };
        actions.push({ label: 'Split into 2 ' + s[0], bg: '#F0F1EE', fg: '#1B1F1D', run: () => replace([sel.id], [{ k: s[0], c: sel.c, r: sel.r }, { k: s[1], ...second }]) });
      });
      blocks.filter((b) => b.id !== sel.id).forEach((b) => {
        const c0 = Math.min(sel.c, b.c), r0 = Math.min(sel.r, b.r);
        const c1 = Math.max(sel.c + w, b.c + D[b.k][0]), r1 = Math.max(sel.r + h, b.r + D[b.k][1]);
        const k = sizeOf(c1 - c0, r1 - r0);
        if (k && (c1 - c0) * (r1 - r0) === w * h + D[b.k][0] * D[b.k][1]) actions.push({ label: 'Merge with ' + b.k + ' → ' + k, bg: '#1B1F1D', fg: '#FFFFFF', run: () => replace([sel.id, b.id], [{ k, c: c0, r: r0 }]) });
      });
      actions.push({ label: 'Remove', bg: '#F8E4DE', fg: '#9A3520', run: () => replace([sel.id], []) });
    }
    return {
      blocks: blocks.map((b) => ({ k: b.k, aria: b.k + ' block', x: (b.c * U + 2) + 'px', y: (b.r * U + 2) + 'px', w: (D[b.k][0] * U - 4) + 'px', h: (D[b.k][1] * U - 4) + 'px', c: C[b.k], ring: b.id === this.state.sel ? '2.5px solid #FF8A5B' : 'none', pick: () => this.setState({ sel: b.id }) })),
      spots: spots.map((p) => ({ aria: 'Place ' + this.state.tool + ' here', x: (p.c * U + 14) + 'px', y: (p.r * U + 14) + 'px', place: place(p.c, p.r) })),
      used: used + ' of 72 cells used',
      gaps: used === 72 ? 'Layout complete' : (72 - used) + ' empty cells show the background',
      gapC: used === 72 ? '#157A42' : '#565D59',
      tools: Object.keys(D).map((k) => { const on = k === this.state.tool; const off = k === 'F' && blocks.length > 0; return { k, d: D[k][0] + '×' + D[k][1], on, off, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : (off ? '#B9BFBB' : '#1B1F1D'), line: on ? '#1B1F1D' : '#D5DAD4', pick: () => { if (!off) this.setState({ tool: k }); } }; }),
      selTitle: sel ? sel.k + ' block selected · ' + D[sel.k][0] + ' × ' + D[sel.k][1] : 'No block selected',
      selHint: sel ? 'Merges and splits only appear when the result is a standard size.' : 'Tap a block to merge, split or remove it.',
      actions
    };
  }
}
