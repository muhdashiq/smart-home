import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppSettings" style="font-size: 16px; color: #1B1F1D; text-decoration: none; padding: 10px 0">Cancel</a>
<span style="font-size: 16px; font-weight: 600">Copy settings</span><span style="width: 50px"></span>
</div>
<div style="font-size: 14px; color: #565D59">From <strong style="color: #1B1F1D; font-weight: 600">Kitchen TV</strong> to</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{targets}}" as="t" hint-placeholder-count="4"><button type="button" data-action="{{t.pick}}" aria-pressed="{{t.on}}" style="height: 44px; border-radius: 12px; border: 1.5px solid {{t.line}}; background: {{t.bg}}; color: {{t.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{t.name}}</button></sc-for>
</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 0 14px">
<sc-for list="{{items}}" as="i" hint-placeholder-count="6">
<button type="button" data-action="{{i.flip}}" aria-pressed="{{i.on}}" disabled="{{i.off}}" style="width: 100%; display: flex; align-items: center; gap: 12px; min-height: 56px; border: 0; border-top: {{i.border}}; background: transparent; padding: 0; text-align: left; font: 15px Inter, sans-serif; color: #1B1F1D; cursor: pointer; opacity: {{i.op}}">
<span style="width: 22px; height: 22px; flex: none; border-radius: 7px; border: 2px solid {{i.ring}}; background: {{i.fill}}; box-sizing: border-box; display: flex; align-items: center; justify-content: center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg></span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-weight: 600">{{i.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{i.diff}}</span></span>
</button>
</sc-for>
</div>
<div style="font-size: 12px; color: #565D59; line-height: 1.5">Never copied: name, room, kids mode and room presets. Settings are copied once; later changes on Kitchen TV don't follow.</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px 32px; background: #FFFFFF; border-top: 1px solid #E3E6E1">
<a href="?screen=AppSettings" style="height: 52px; border-radius: 16px; background: {{ctaBg}}; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">{{cta}}</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { to: 'Hallway iPad', pick: { boards: true, theme: true, text: true, bright: true, burn: true } }; }
  renderVals() {
    const st = this.state;
    const B = {
      'Hallway iPad': { boards: 'Hallway → Family hub, Morning, Ambient (portrait versions)', theme: 'Garden → Auto · Daylight to Midnight', text: 'Standard → Large', bright: null, burn: null },
      'Living room TV': { boards: 'Photo and essentials → Family hub, Morning, Ambient', theme: 'Ocean → Auto · Daylight to Midnight', text: 'Standard → Large', bright: '100% → 80% day, 10% night', burn: null },
      'Bedroom TV': { boards: 'Calm bedroom → Family hub, Morning, Ambient', theme: null, text: 'Standard → Large', bright: '50% → 80% day, 10% night', burn: null },
      'Kids’ room iPad': { boards: 'Kids’ room → Family hub, Morning, Ambient (portrait versions)', theme: 'Lavender → Auto · Daylight to Midnight', text: null, bright: '60% → 80% day, 10% night', burn: null }
    };
    const NAMES = { boards: 'Boards and layouts', theme: 'Theme', text: 'Text size', bright: 'Brightness', burn: 'Burn-in protection' };
    const d = B[st.to];
    let n = 0;
    const items = Object.keys(NAMES).map((k, i) => {
      const same = d[k] === null;
      const on = !same && st.pick[k];
      if (on) n += 1;
      return { name: NAMES[k], diff: same ? 'Already the same' : d[k], on, off: same, op: same ? '0.5' : '1', ring: on ? '#1B1F1D' : '#A3AAA6', fill: on ? '#1B1F1D' : 'transparent', border: i === 0 ? '0' : '1px solid #EDEFEB', flip: () => { if (!same) this.setState({ pick: { ...st.pick, [k]: !st.pick[k] } }); } };
    });
    return {
      targets: Object.keys(B).map((name) => { const on = st.to === name; return { name, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ to: name }) }; }),
      items, cta: n ? 'Copy ' + n + (n === 1 ? ' setting' : ' settings') + ' to ' + st.to : 'Nothing to copy', ctaBg: n ? '#1B1F1D' : '#A3AAA6'
    };
  }
}
