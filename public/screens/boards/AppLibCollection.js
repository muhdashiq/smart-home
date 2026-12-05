import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="background: #1B1F1D; color: #FFFFFF; padding: 52px 20px 20px; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppLibDiscover" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 99px; background: #2A302D">For Living room TV</span>
</div>
<div><div style="font-size: 13px; color: #C9D1CC">Collection · 6 widgets</div><h1 style="margin: 2px 0 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Family hub</h1><div style="font-size: 14px; color: #C9D1CC; margin-top: 4px">The living-room essentials, already placed in the Family hub layout.</div></div>
<div style="height: 160px; border-radius: 12px; background: #E6EAE3; padding: 6px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{blocks}}" as="b" hint-placeholder-count="6"><span style="grid-column: {{b.col}}; grid-row: {{b.row}}; border-radius: 6px; background: {{b.bg}}; border: {{b.border}}; color: #1B1F1D; font: 600 10px Inter, sans-serif; padding: 4px 5px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden"><span style="opacity: 0.6">{{b.k}}</span>{{b.label}}</span></sc-for>
</div>
</div>

<div style="padding: 16px 20px 0; display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-size: 17px; font-weight: 600">Included</h2><span style="font-size: 13px; color: #565D59">{{count}}</span></div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 2px 14px">
<sc-for list="{{items}}" as="i" hint-placeholder-count="6">
<div style="display: flex; align-items: center; gap: 12px; padding: 7px 0; border-top: {{i.border}}">
<span style="width: 36px; height: 36px; flex: none; border-radius: 10px; background: {{i.tint}}; font-family: Sora, sans-serif; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{i.icon}}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{i.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{i.where}}</span></span>
<button type="button" role="switch" aria-checked="{{i.on}}" aria-label="Include {{i.name}}" data-action="{{i.flip}}" style="width: 52px; height: 32px; border-radius: 99px; border: 0; padding: 3px; background: {{i.track}}; display: flex; justify-content: {{i.side}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
</sc-for>
</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px 32px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); gap: 10px">
<a href="?screen=AppLibInstalled" style="height: 52px; border-radius: 16px; background: #F0F1EE; color: #1B1F1D; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">Widgets only</a>
<a href="?screen=AppFillSlots" style="height: 52px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">Create board</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { off: {} }; }
  renderVals() {
    const W = [
      ['clock', 'Clock', 'C', '#D3E0F7', 'Block 1 · M', [['M', '1 / span 4', '1 / span 2', 'Clock']]],
      ['cities', 'World clock', 'WC', '#D3E0F7', 'Block 2 · M', [['M', '5 / span 4', '1 / span 2', 'World clock']]],
      ['weather', 'Weather', '8°', '#DCE6F2', 'Block 3 · S', [['S', '9 / span 2', '1 / span 2', 'Weather']]],
      ['calendar', 'Calendar', '5', '#F8E4DE', 'Blocks 4 and 5 · date and schedule', [['S', '11 / span 2', '1 / span 2', 'Date'], ['XL', '1 / span 8', '3 / span 4', 'Schedule']]],
      ['lists', 'Lists', '✓', '#D5EBDC', 'Block 6 · L · Groceries', [['L', '9 / span 4', '3 / span 4', 'Groceries']]],
      ['notes', 'Note board', 'N', '#FBEFD6', 'Added to the library; no block in this layout', []]
    ];
    const off = this.state.off;
    const blocks = [];
    W.forEach((w) => w[5].forEach((b) => blocks.push({ k: b[0], col: b[1], row: b[2], label: off[w[0]] ? 'Empty' : b[3], bg: off[w[0]] ? 'transparent' : '#FFFFFF', border: off[w[0]] ? '1.5px dashed #A3AAA6' : '0' })));
    const n = W.filter((w) => !off[w[0]]).length;
    return {
      blocks,
      count: n + ' of 6 selected',
      items: W.map((w, i) => { const on = !off[w[0]]; return { name: w[1], icon: w[2], tint: w[3], where: w[4], on, border: i === 0 ? '0' : '1px solid #EDEFEB', track: on ? '#157A42' : '#C7CDC8', side: on ? 'flex-end' : 'flex-start', flip: () => this.setState({ off: { ...off, [w[0]]: on } }) }; })
    };
  }
}
