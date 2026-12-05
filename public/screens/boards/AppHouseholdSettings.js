import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center">
<a href="?screen=AppSettings" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Defaults</h1><div style="font-size: 14px; color: #565D59; margin-top: 2px">Every display starts from these. Owners and admins only.</div></div>
<div role="tablist" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{tabs}}" as="t" hint-placeholder-count="2"><button type="button" role="tab" aria-selected="{{t.on}}" data-action="{{t.pick}}" style="height: 36px; border: 0; border-radius: 99px; background: {{t.bg}}; font: 600 14px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{t.name}}</button></sc-for>
</div>

<sc-if value="{{isHouse}}" hint-placeholder-val="{{ true }}">
<div style="background: #FFFFFF; border-radius: 18px; padding: 0 14px">
<sc-for list="{{house}}" as="r" hint-placeholder-count="7">
<div style="display: flex; align-items: center; gap: 10px; min-height: 50px; border-top: {{r.border}}">
<span style="flex: 1; min-width: 0"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px">{{r.name}}</span><span style="font-size: 14px; color: #3D4440; text-align: right">{{r.value}}</span></span><span style="display: block; font-size: 12px; color: {{r.useC}}">{{r.use}}</span></span>
</div>
</sc-for>
</div>
<div style="font-size: 12px; font-weight: 600; color: #565D59; padding-left: 4px">Displays that set something of their own</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 0 14px">
<sc-for list="{{overrides}}" as="o" hint-placeholder-count="3">
<a href="?screen=AppSettings" style="display: flex; align-items: center; gap: 10px; min-height: 48px; border-top: {{o.border}}; text-decoration: none; color: #1B1F1D">
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{o.display}}</span><span style="display: block; font-size: 12px; color: #565D59">{{o.what}}</span></span>
<span style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 99px; background: {{o.bg}}; color: {{o.fg}}">{{o.src}}</span>
</a>
</sc-for>
</div>
</sc-if>

<sc-if value="{{isRooms}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; flex-direction: column; gap: 8px">
<sc-for list="{{rooms}}" as="r" hint-placeholder-count="5">
<div style="background: #FFFFFF; border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 15px; font-weight: 600">{{r.name}}</span><span style="font-size: 12px; color: #565D59">{{r.used}}</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{r.chips}}" as="c" hint-placeholder-count="3"><span style="font-size: 12px; padding: 4px 9px; border-radius: 99px; background: #DCE6F2; color: #1E3E80">{{c}}</span></sc-for></div>
</div>
</sc-for>
<div style="font-size: 12px; color: #565D59; line-height: 1.5">A display picks up its room's preset when you choose its room. Anything set on the display itself wins.</div>
</div>
</sc-if>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { tab: 'Household' }; }
  renderVals() {
    const st = this.state;
    const H = [
      ['Time zone', 'London', 'All 5 displays'], ['Language and units', 'English (UK), °C', 'All 5 displays'],
      ['Scene times', 'Morning 6:00, Night 10:00', '4 of 5 · Living room TV has weekend times'], ['Quiet hours', '10 PM to 6:30 AM', '3 of 5 · 2 use their room’s hours'],
      ['Theme', 'Auto · Daylight to Midnight', '3 of 5 · 2 set their own'], ['Brightness', '80% day · 10% night', '4 of 5'], ['Burn-in protection', 'On', 'All 5 displays']
    ];
    const SRC = { r: ['From room', '#DCE6F2', '#1E3E80'], s: ['Set here', '#1B1F1D', '#FFFFFF'] };
    const O = [['Bedroom TV', 'Quiet hours from 9 PM, night at 5%', 'r'], ['Kids’ room iPad', 'Kids mode on, off at 8 PM', 'r'], ['Hallway iPad', 'Theme: Garden', 's'], ['Kitchen TV', 'Brightness 80% day, 10% night', 's']];
    return {
      tabs: ['Household', 'Room presets'].map((name) => ({ name, on: st.tab === name, bg: st.tab === name ? '#FFFFFF' : 'transparent', pick: () => this.setState({ tab: name }) })),
      isHouse: st.tab === 'Household', isRooms: st.tab !== 'Household',
      house: H.map((r, i) => ({ name: r[0], value: r[1], use: r[2], useC: r[2].indexOf('All') === 0 ? '#565D59' : '#1E3E80', border: i === 0 ? '0' : '1px solid #EDEFEB' })),
      overrides: O.map((o, i) => ({ display: o[0], what: o[1], src: SRC[o[2]][0], bg: SRC[o[2]][1], fg: SRC[o[2]][2], border: i === 0 ? '0' : '1px solid #EDEFEB' })),
      rooms: [
        { name: 'Bedroom', used: 'Bedroom TV', chips: ['Quiet hours from 9 PM', 'Night clock at 5%', 'No chimes', 'Calm bedroom in the evening'] },
        { name: 'Kids’ room', used: 'Kids’ room iPad', chips: ['Kids mode on', 'Off at 8 PM', 'Notes and timers only'] },
        { name: 'Kitchen', used: 'Kitchen TV', chips: ['Large text', 'Timers chime', 'Kitchen board by day'] },
        { name: 'Living room', used: 'Living room TV', chips: ['Photo frame by day', 'Family hub in the evening'] },
        { name: 'Hallway', used: 'Hallway iPad', chips: ['Morning brief at 7 AM', 'Touch on'] }
      ]
    };
  }
}
