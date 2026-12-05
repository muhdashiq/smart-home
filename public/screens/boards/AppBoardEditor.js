import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppDisplay" style="font-size: 16px; color: #1B1F1D; text-decoration: none; padding: 10px 0">Cancel</a>
<span style="font-size: 16px; font-weight: 600">Edit Family hub</span>
<a href="?screen=AppDisplay" style="font-size: 16px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 10px 0">Done</a>
</div>
<div style="font-size: 13px; color: #565D59">Tap a widget to change its size or style. Drag to move. Shown on Kitchen TV and Hallway iPad.</div>
<div style="border-radius: 18px; background: #1B1F1D; padding: 8px">
<div style="height: 186px; border-radius: 12px; background: #E6EAE3; padding: 6px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{widgets}}" as="w" hint-placeholder-count="6">
<button type="button" data-action="{{w.pick}}" style="grid-column: {{w.col}}; grid-row: {{w.row}}; border-radius: 6px; background: {{w.bg}}; border: 0; outline: {{w.ring}}; outline-offset: 1px; padding: 4px 5px; text-align: left; font: 600 11px Inter, sans-serif; color: {{w.fg}}; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; min-width: 0; overflow: hidden">{{w.name}}<span style="font-weight: 500; opacity: 0.75">{{w.size}}</span></button>
</sc-for>
</div>
</div>
<a href="?screen=AppAddWidget" style="height: 48px; border-radius: 14px; border: 1.5px dashed #A3AAA6; color: #1B1F1D; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>Add widget</a>
</div>

<div style="position: absolute; left: 0; right: 0; bottom: 0; background: #FFFFFF; border-radius: 28px 28px 0 0; padding: 12px 20px 34px; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 -8px 30px rgba(27, 31, 29, 0.08)">
<span style="align-self: center; width: 40px; height: 5px; border-radius: 99px; background: #D5DAD4"></span>
<div style="display: flex; justify-content: space-between; align-items: flex-start">
<div><div style="font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">{{sel.name}}</div><div style="font-size: 13px; color: #565D59">{{sel.kind}} · {{sel.pub}}</div></div>
<span style="font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 99px; background: #F4F5F2">{{sel.units}}</span>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Size · only sizes this widget supports</span>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{sizes}}" as="s" hint-placeholder-count="6"><button type="button" data-action="{{s.pick}}" disabled="{{s.off}}" aria-pressed="{{s.on}}" style="height: 44px; border-radius: 12px; border: 1.5px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{s.k}}</button></sc-for>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Style</span>
<div style="display: flex; gap: 8px; flex-wrap: wrap"><sc-for list="{{sel.styles}}" as="st" hint-placeholder-count="3"><span style="height: 36px; padding: 0 14px; border-radius: 99px; background: #F4F5F2; font-size: 14px; display: flex; align-items: center">{{st}}</span></sc-for></div>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
<a href="?screen=AppWidgetSettings" style="height: 50px; border-radius: 14px; background: #1B1F1D; color: #FFFFFF; font-size: 15px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">Widget settings</a>
<button type="button" style="height: 50px; border-radius: 14px; border: 0; background: #F8E4DE; color: #9A3520; font: 600 15px Inter, sans-serif; cursor: pointer">Remove</button>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) {
    super(props);
    this.state = { sel: 'groceries', size: { clock: 'M', cities: 'M', weather: 'S', date: 'S', schedule: 'XL', groceries: 'L' } };
  }
  renderVals() {
    const units = { S: '2 × 2', M: '4 × 2', L: '4 × 4', W: '8 × 2', XL: '8 × 4', F: '12 × 6' };
    const defs = [
      { id: 'clock', name: 'Clock', kind: 'Clock', pub: 'First-party', col: '1 / span 4', row: '1 / span 2', sizes: ['S', 'M', 'L', 'W', 'F'], styles: ['Minimal', 'Bold numerals', 'Ambient'] },
      { id: 'cities', name: 'World clock', kind: 'Clock', pub: 'First-party', col: '5 / span 4', row: '1 / span 2', sizes: ['M', 'L', 'W'], styles: ['Minimal', 'Outline'] },
      { id: 'weather', name: 'Weather', kind: 'Weather', pub: 'Third-party · Nimbus', col: '9 / span 2', row: '1 / span 2', sizes: ['S', 'M', 'W', 'F'], styles: ['Minimal', 'Illustrated'] },
      { id: 'date', name: 'Date', kind: 'Calendar, date mode', pub: 'First-party', col: '11 / span 2', row: '1 / span 2', sizes: ['S', 'M'], styles: ['Solid accent', 'Quiet'] },
      { id: 'schedule', name: 'Schedule', kind: 'Calendar, schedule mode', pub: 'First-party', col: '1 / span 8', row: '3 / span 4', sizes: ['M', 'L', 'W', 'XL', 'F'], styles: ['Classic', 'Soft cards', 'Timeline'] },
      { id: 'groceries', name: 'Groceries', kind: 'List, shopping', pub: 'First-party', col: '9 / span 4', row: '3 / span 4', sizes: ['S', 'M', 'L', 'W', 'XL', 'F'], styles: ['Paper', 'Clean', 'Checklist bold'] }
    ];
    const cur = defs.find((d) => d.id === this.state.sel);
    const curSize = this.state.size[cur.id];
    return {
      widgets: defs.map((d) => {
        const on = d.id === this.state.sel;
        return { name: d.name, col: d.col, row: d.row, size: this.state.size[d.id], bg: d.id === 'date' ? '#B8432A' : '#FFFFFF', fg: d.id === 'date' ? '#FFFFFF' : '#1B1F1D', ring: on ? '2.5px solid #FF8A5B' : 'none', pick: () => this.setState({ sel: d.id }) };
      }),
      sel: { name: cur.name, kind: cur.kind, pub: cur.pub, styles: cur.styles, units: curSize + ' · ' + units[curSize] },
      sizes: ['S', 'M', 'L', 'W', 'XL', 'F'].map((k) => {
        const ok = cur.sizes.indexOf(k) > -1, on = k === curSize;
        return {
          k, off: !ok, on,
          bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : (ok ? '#1B1F1D' : '#B9BFBB'), line: on ? '#1B1F1D' : (ok ? '#D5DAD4' : '#ECEEEA'),
          pick: () => { if (ok) this.setState({ size: { ...this.state.size, [cur.id]: k } }); }
        };
      })
    };
  }
}
