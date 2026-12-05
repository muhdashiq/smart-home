import { Sample } from '../sample.js';

export const css = `.slot{border-radius:3px}`;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppDisplay" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span role="group" aria-label="Orientation" style="display: flex; padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{orients}}" as="o" hint-placeholder-count="2"><button type="button" data-action="{{o.pick}}" aria-pressed="{{o.on}}" style="height: 34px; padding: 0 14px; border: 0; border-radius: 99px; background: {{o.bg}}; color: #1B1F1D; font: 600 13px Inter, sans-serif; cursor: pointer">{{o.name}}</button></sc-for>
</span>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 26px; font-weight: 600">Choose layouts</h1><div style="font-size: 14px; color: #565D59; margin-top: 4px">Kitchen TV · pick one or more. Each becomes a board you fill with widgets.</div></div>
<div style="display: flex; gap: 8px; overflow: hidden; margin-right: -20px">
<sc-for list="{{rooms}}" as="r" hint-placeholder-count="6"><button type="button" data-action="{{r.pick}}" aria-pressed="{{r.on}}" style="flex: none; height: 36px; padding: 0 14px; border-radius: 99px; border: 1.5px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: 500 14px Inter, sans-serif; cursor: pointer">{{r.name}}</button></sc-for>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
<a href="?screen=AppLayoutBuilder" style="text-decoration: none; color: #1B1F1D; border-radius: 18px; border: 1.5px dashed #A3AAA6; padding: 10px; display: flex; flex-direction: column; gap: 8px">
<span style="aspect-ratio: {{ratio}}; border-radius: 10px; background: #FFFFFF; display: flex; align-items: center; justify-content: center"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></span>
<span style="font-size: 14px; font-weight: 600">Build your own</span><span style="font-size: 12px; color: #565D59; margin-top: -6px">From standard blocks</span>
</a>
<sc-for list="{{layouts}}" as="t" hint-placeholder-count="5">
<button type="button" data-action="{{t.pick}}" aria-pressed="{{t.on}}" style="border: 0; text-align: left; border-radius: 18px; background: #FFFFFF; outline: {{t.ring}}; outline-offset: -2px; padding: 10px; display: flex; flex-direction: column; gap: 8px; cursor: pointer; font-family: Inter, sans-serif; color: #1B1F1D; position: relative">
<span style="aspect-ratio: {{ratio}}; width: 100%; border-radius: 10px; background: #1B1F1D; padding: 3px; box-sizing: border-box; display: grid; grid-template-columns: repeat({{cols}}, minmax(0, 1fr)); grid-template-rows: repeat({{rows}}, minmax(0, 1fr)); gap: 2px">
<sc-for list="{{t.slots}}" as="s" hint-placeholder-count="5"><span class="slot" style="grid-column: {{s.col}}; grid-row: {{s.row}}; background: {{s.c}}"></span></sc-for>
</span>
<span style="font-size: 14px; font-weight: 600">{{t.name}}</span><span style="font-size: 12px; color: #565D59; margin-top: -6px">{{t.sizes}}</span>
<span style="position: absolute; top: 4px; right: 4px; width: 26px; height: 26px; border-radius: 99px; background: {{t.badgeBg}}; color: #FFFFFF; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center; opacity: {{t.badgeOp}}">{{t.order}}</span>
</button>
</sc-for>
</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 20px 34px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: flex; align-items: center; gap: 12px">
<span style="flex: 1; font-size: 14px"><strong style="font-weight: 600">{{count}}</strong><span style="display: block; color: #565D59; font-size: 13px">{{countSub}}</span></span>
<a href="?screen=AppFillSlots" style="height: 50px; padding: 0 20px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center">Fill with widgets</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { orient: 'TV', room: 'All', picked: ['Kitchen', 'Ambient'] }; }
  renderVals() {
    const C = { S: '#F3D7CC', M: '#D3E0F7', L: '#D5EBDC', W: '#E6DDF7', XL: '#F7E6C4', F: '#DADFDB' };
    const sl = (k, c, r, w, h) => ({ k, c: C[k], col: (c + 1) + ' / span ' + w, row: (r + 1) + ' / span ' + h });
    const S = (c, r) => sl('S', c, r, 2, 2), M = (c, r) => sl('M', c, r, 4, 2), L = (c, r) => sl('L', c, r, 4, 4);
    const W = (c, r) => sl('W', c, r, 8, 2), XL = (c, r) => sl('XL', c, r, 8, 4), Wp = (r) => sl('W', 0, r, 6, 2), XLp = (r) => sl('XL', 0, r, 6, 4);
    const row6 = (r) => [0, 2, 4, 6, 8, 10].map((c) => S(c, r));
    const tv = [
      ['Family hub', ['Living room'], [M(0, 0), M(4, 0), S(8, 0), S(10, 0), XL(0, 2), L(8, 2)]],
      ['Kitchen', ['Kitchen'], [L(0, 0), L(4, 0), L(8, 0), W(0, 4), M(8, 4)]],
      ['Morning brief', ['Hallway'], [W(0, 0), M(8, 0), L(0, 2), L(4, 2), L(8, 2)]],
      ['Big picture', ['Living room'], [XL(0, 0), M(8, 0), M(8, 2)].concat(row6(4))],
      ['Per person', ['Kitchen', 'Living room'], [L(0, 0), M(0, 4), L(4, 0), M(4, 4), L(8, 0), M(8, 4)]],
      ['Strips', ['Study'], [W(0, 0), M(8, 0), W(0, 2), M(8, 2), W(0, 4), M(8, 4)]],
      ['Tiles', ['Hallway'], row6(0).concat(row6(2), [W(0, 4), M(8, 4)])],
      ['Photo and essentials', ['Living room'], [XL(0, 0), L(8, 0)].concat(row6(4))],
      ['Study', ['Study'], [L(0, 0), XL(4, 0), W(0, 4), M(8, 4)]],
      ['Ambient', ['Bedroom'], [sl('F', 0, 0, 12, 6)]]
    ];
    const ipad = [
      ['Hallway', ['Hallway'], [M(0, 0), S(4, 0), L(0, 2), S(4, 2), S(4, 4), XLp(6)]],
      ['Fridge door', ['Kitchen'], [Wp(0), XLp(2), XLp(6)]],
      ['Kids’ room', ['Bedroom'], [Wp(0), Wp(2), XLp(4), Wp(8)]],
      ['Desk', ['Study'], [L(0, 0), S(4, 0), S(4, 2), L(0, 4), S(4, 4), S(4, 6), Wp(8)]],
      ['Ambient', ['Bedroom'], [sl('F', 0, 0, 6, 10)]]
    ];
    const isTV = this.state.orient === 'TV';
    const src = isTV ? tv : ipad;
    const picked = this.state.picked;
    const shown = src.filter((t) => this.state.room === 'All' || t[1].indexOf(this.state.room) > -1);
    const toggle = (name) => () => {
      const p = picked.indexOf(name) > -1 ? picked.filter((n) => n !== name) : picked.concat([name]);
      this.setState({ picked: p });
    };
    const sizes = (slots) => { const n = {}; slots.forEach((s) => { n[s.k] = (n[s.k] || 0) + 1; }); return Object.keys(n).map((k) => (n[k] > 1 ? n[k] + ' ' : '') + k).join(' · '); };
    return {
      ratio: isTV ? '2 / 1' : '3 / 5', cols: isTV ? 12 : 6, rows: isTV ? 6 : 10,
      orients: ['TV', 'iPad portrait'].map((name) => ({ name, on: this.state.orient === name, bg: this.state.orient === name ? '#FFFFFF' : 'transparent', pick: () => this.setState({ orient: name, picked: [] }) })),
      rooms: ['All', 'Living room', 'Kitchen', 'Hallway', 'Bedroom', 'Study'].map((name) => { const on = this.state.room === name; return { name, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ room: name }) }; }),
      layouts: shown.map((t) => { const i = picked.indexOf(t[0]); return { name: t[0], slots: t[2], sizes: sizes(t[2]), on: i > -1, order: i > -1 ? String(i + 1) : '', ring: i > -1 ? '2.5px solid #1B1F1D' : 'none', badgeBg: '#1B1F1D', badgeOp: i > -1 ? '1' : '0', pick: toggle(t[0]) }; }),
      count: picked.length === 0 ? 'No layouts selected' : picked.length + (picked.length === 1 ? ' layout selected' : ' layouts selected'),
      countSub: picked.length > 1 ? 'Boards rotate in this order' : 'Add more to rotate boards'
    };
  }
}
