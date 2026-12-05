import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppLayoutPicker" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<button type="button" data-action="{{suggest}}" style="height: 36px; padding: 0 12px; border: 0; border-radius: 99px; background: #E6E9E3; font: 600 13px Inter, sans-serif; color: #1B1F1D; cursor: pointer">Suggested fill</button>
<a href="?screen=AppDisplay" style="font-size: 16px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 10px 0">Done</a>
</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Fill your boards</h1>
<div role="tablist" style="display: flex; gap: 8px">
<sc-for list="{{boards}}" as="b" hint-placeholder-count="2"><button type="button" role="tab" aria-selected="{{b.on}}" data-action="{{b.pick}}" style="height: 38px; padding: 0 14px; border-radius: 12px; border: 1.5px solid {{b.line}}; background: {{b.bg}}; color: {{b.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{b.label}}</button></sc-for>
</div>
<div style="border-radius: 16px; background: #1B1F1D; padding: 6px">
<div style="height: 169px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{slots}}" as="s" hint-placeholder-count="5">
<button type="button" data-action="{{s.pick}}" aria-label="{{s.aria}}" style="grid-column: {{s.col}}; grid-row: {{s.row}}; border-radius: 8px; border: {{s.border}}; outline: {{s.ring}}; outline-offset: 1px; background: {{s.bg}}; color: {{s.fg}}; font: 600 11px Inter, sans-serif; padding: 5px; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; text-align: left; cursor: pointer; min-width: 0; overflow: hidden">
<span style="opacity: 0.7">{{s.k}}</span><span>{{s.label}}</span>
</button>
</sc-for>
</div>
</div>
<div style="display: flex; justify-content: space-between; font-size: 13px; color: #565D59"><span>{{progress}}</span><span>Theme: Ocean</span></div>
</div>

<div style="position: absolute; left: 0; right: 0; bottom: 0; background: #FFFFFF; border-radius: 28px 28px 0 0; padding: 12px 20px 30px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 -8px 30px rgba(27, 31, 29, 0.08)">
<span style="align-self: center; width: 40px; height: 5px; border-radius: 99px; background: #D5DAD4"></span>
<div><div style="font-family: Sora, sans-serif; font-size: 18px; font-weight: 600">{{sheetTitle}}</div><div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px"><span style="font-size: 13px; color: #565D59">Only widgets that support this size</span><a href="?screen=AppLibDiscover" style="font-size: 13px; font-weight: 600; color: #B8432A; text-decoration: none; white-space: nowrap">Browse the library</a></div></div>
<div style="display: flex; flex-direction: column">
<sc-for list="{{options}}" as="o" hint-placeholder-count="6">
<button type="button" data-action="{{o.pick}}" style="height: 46px; border: 0; border-top: 1px solid #EDEFEB; background: transparent; display: flex; align-items: center; gap: 12px; padding: 0; font: 15px Inter, sans-serif; color: #1B1F1D; cursor: pointer; text-align: left">
<span style="width: 30px; height: 30px; border-radius: 9px; background: {{o.tint}}; flex: none"></span>
<span style="flex: 1"><strong style="font-weight: 600">{{o.w}}</strong> · {{o.v}}</span>
<span style="font-size: 13px; font-weight: 600; color: {{o.stateC}}">{{o.state}}</span>
</button>
</sc-for>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) {
    super(props);
    this.state = { board: 0, sel: 2, fills: [['Calendar · Week', 'List · Groceries', null, null, 'Clock · Digital'], [null]] };
  }
  renderVals() {
    const dims = { S: [2, 2], M: [4, 2], L: [4, 4], W: [8, 2], XL: [8, 4], F: [12, 6] };
    const boards = [
      { name: 'Kitchen', slots: [['L', 0, 0], ['L', 4, 0], ['L', 8, 0], ['W', 0, 4], ['M', 8, 4]], suggest: ['Calendar · Week', 'List · Groceries', 'List · Meal plan', 'Calendar · Today timeline', 'Clock · Digital'] },
      { name: 'Ambient', slots: [['F', 0, 0]], suggest: ['Clock · Ambient'] }
    ];
    const opts = {
      S: ['Clock · Digital', 'Calendar · Date', 'List · Count'],
      M: ['Clock · Cities', 'Clock · Digital', 'Calendar · Next up', 'List · Top 3'],
      L: ['Calendar · Week', 'Calendar · Month', 'List · Groceries', 'List · Meal plan', 'List · Chores', 'Clock · Analog'],
      W: ['Calendar · Today timeline', 'Clock · Six cities', 'List · Strip'],
      XL: ['Calendar · Schedule', 'List · Two columns'],
      F: ['Clock · Ambient', 'Calendar · Schedule', 'List · Focus']
    };
    const tint = { Clock: '#D3E0F7', Calendar: '#F8E4DE', List: '#D5EBDC' };
    const b = boards[this.state.board];
    const fills = this.state.fills[this.state.board];
    const sel = Math.min(this.state.sel, b.slots.length - 1);
    const setFill = (i, v) => {
      const all = this.state.fills.map((f) => f.slice());
      all[this.state.board][i] = v;
      const next = all[this.state.board].findIndex((x) => x === null);
      this.setState({ fills: all, sel: next > -1 ? next : i });
    };
    const k = b.slots[sel][0];
    const filled = fills.filter((x) => x !== null).length;
    return {
      boards: boards.map((x, i) => { const on = i === this.state.board; const n = this.state.fills[i].filter((f) => f !== null).length; return { label: (i + 1) + ' · ' + x.name + ' ' + n + '/' + x.slots.length, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ board: i, sel: Math.max(0, this.state.fills[i].findIndex((f) => f === null)) }) }; }),
      slots: b.slots.map((s, i) => {
        const d = dims[s[0]], v = fills[i], on = i === sel;
        return { k: s[0] + ' · ' + d[0] + '×' + d[1], label: v || '+ Add widget', aria: s[0] + ' block, ' + (v || 'empty'), col: (s[1] + 1) + ' / span ' + d[0], row: (s[2] + 1) + ' / span ' + d[1], bg: v ? '#182A40' : 'transparent', fg: v ? '#E8F0FA' : '#C9D1CC', border: v ? '0' : '1.5px dashed #6B7570', ring: on ? '2.5px solid #FF8A5B' : 'none', pick: () => this.setState({ sel: i }) };
      }),
      progress: filled + ' of ' + b.slots.length + ' blocks filled',
      sheetTitle: 'Block ' + (sel + 1) + ' · ' + k + ' (' + dims[k][0] + ' × ' + dims[k][1] + ')',
      options: opts[k].map((name) => { const p = name.split(' · '); const cur = fills[sel] === name; return { w: p[0], v: p[1], tint: tint[p[0]], state: cur ? 'In this block' : 'Add', stateC: cur ? '#157A42' : '#B8432A', pick: () => setFill(sel, name) }; }),
      suggest: () => { const all = this.state.fills.map((f) => f.slice()); all[this.state.board] = b.suggest.slice(); this.setState({ fills: all }); }
    };
  }
}
