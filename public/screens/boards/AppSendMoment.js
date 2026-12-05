import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppRemote" style="font-size: 16px; color: #1B1F1D; text-decoration: none; padding: 10px 0">Cancel</a>
<span style="font-size: 16px; font-weight: 600">Send a moment</span><span style="width: 50px"></span>
</div>
<div role="group" aria-label="Kind" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{kinds}}" as="k" hint-placeholder-count="3"><button type="button" data-action="{{k.pick}}" aria-pressed="{{k.on}}" style="height: 36px; border: 0; border-radius: 99px; background: {{k.bg}}; font: 600 14px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{k.name}}</button></sc-for>
</div>

<div style="border-radius: 18px; background: #1B1F1D; padding: 7px">
<div style="position: relative; height: 150px; border-radius: 12px; background: #E6EAE3; overflow: hidden">
<div style="position: absolute; inset: 6px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 3px; opacity: 0.35"><span style="grid-column: 1 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: #FFFFFF"></span><span style="grid-column: 5 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: #FFFFFF"></span><span style="grid-column: 9 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: #FFFFFF"></span><span style="grid-column: 1 / span 8; grid-row: 3 / span 4; border-radius: 5px; background: #FFFFFF"></span><span style="grid-column: 9 / span 4; grid-row: 3 / span 4; border-radius: 5px; background: #FFFFFF"></span></div>
<div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 190px; min-height: 96px; border-radius: 12px; background: {{card.bg}}; color: {{card.fg}}; padding: 10px 12px; box-sizing: border-box; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25); display: flex; flex-direction: column; justify-content: space-between; gap: 6px">
<span style="font-size: 9px; font-weight: 600; opacity: 0.8">{{card.from}}</span>
<span style="font-family: Sora, sans-serif; font-size: {{card.fs}}; font-weight: {{card.wt}}; line-height: 1.15">{{card.main}}</span>
<span style="font-size: 9px; opacity: 0.8">{{card.foot}}</span>
</div>
</div>
<div style="padding: 6px 4px 0; font-size: 12px; color: #C9D1CC">Preview on Kitchen TV</div>
</div>

<sc-if value="{{isNote}}" hint-placeholder-val="{{ true }}">
<label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: #3D4440">Note<span style="min-height: 52px; padding: 12px 14px; border-radius: 14px; background: #FFFFFF; font-size: 16px; font-weight: 400; color: #1B1F1D; box-sizing: border-box">Dinner at 7. Wash your hands first!</span></label>
</sc-if>
<sc-if value="{{isPhoto}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 14px; background: #FFFFFF"><span style="width: 52px; height: 52px; border-radius: 10px; background: linear-gradient(135deg, #8FB3D9, #F0A27F)"></span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">1 photo selected</span><span style="display: block; font-size: 13px; color: #565D59">From your phone · not saved to the album</span></span><span style="font-size: 13px; font-weight: 600; color: #B8432A">Change</span></div>
</sc-if>
<sc-if value="{{isTimer}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 600; color: #3D4440">Timer · Pizza in the oven</span><div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px"><sc-for list="{{mins}}" as="m" hint-placeholder-count="4"><button type="button" data-action="{{m.pick}}" aria-pressed="{{m.on}}" style="height: 40px; border-radius: 12px; border: 1.5px solid {{m.line}}; background: {{m.bg}}; color: {{m.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{m.label}}</button></sc-for></div></div>
</sc-if>

<div style="display: flex; flex-direction: column; gap: 6px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Send to</span>
<div style="display: flex; flex-direction: column; background: #FFFFFF; border-radius: 16px; padding: 0 12px">
<sc-for list="{{screens}}" as="s" hint-placeholder-count="4">
<button type="button" data-action="{{s.flip}}" aria-pressed="{{s.on}}" style="display: flex; align-items: center; gap: 12px; height: 46px; border: 0; border-top: {{s.border}}; background: transparent; font: 15px Inter, sans-serif; color: #1B1F1D; cursor: pointer; text-align: left; padding: 0">
<span style="width: 22px; height: 22px; flex: none; border-radius: 7px; border: 2px solid {{s.ring}}; background: {{s.fill}}; box-sizing: border-box; display: flex; align-items: center; justify-content: center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg></span>
<span style="flex: 1; font-weight: 600">{{s.name}}</span><span style="font-size: 12px; color: #565D59">{{s.note}}</span>
</button>
</sc-for>
</div>
</div>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px">
<span style="width: 100%; font-size: 13px; font-weight: 600; color: #3D4440">Show for</span>
<sc-for list="{{durs}}" as="d" hint-placeholder-count="4"><button type="button" data-action="{{d.pick}}" aria-pressed="{{d.on}}" style="height: 34px; padding: 0 10px; border-radius: 99px; border: 1.5px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font: 600 13px Inter, sans-serif; cursor: pointer">{{d.label}}</button></sc-for>
</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px 32px; background: #FFFFFF; border-top: 1px solid #E3E6E1">
<a href="?screen=AppTVMoment" style="height: 52px; border-radius: 16px; background: {{sendBg}}; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">{{sendLabel}}</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { kind: 'Note', min: 12, dur: '10 min', to: { kitchen: true, hallway: false, bedroom: false, kids: false } }; }
  renderVals() {
    const st = this.state;
    const k = st.kind;
    const card = k === 'Note' ? { bg: '#FBEFD6', fg: '#3A2800', main: 'Dinner at 7. Wash your hands first!', fs: '15px', wt: '600', from: 'From Sam', foot: 'Showing for ' + st.dur }
      : k === 'Photo' ? { bg: 'linear-gradient(135deg, #8FB3D9, #F0A27F)', fg: '#FFFFFF', main: ' ', fs: '30px', wt: '300', from: 'Photo from Sam', foot: 'Showing for ' + st.dur }
      : { bg: '#1B1F1D', fg: '#FFFFFF', main: st.min + ':00', fs: '30px', wt: '300', from: 'Pizza in the oven · Sam', foot: 'Chimes on the TV when done' };
    const S = [['kitchen', 'Kitchen TV', 'Online'], ['hallway', 'Hallway iPad', 'Online'], ['bedroom', 'Bedroom TV', 'Quiet hours · shows silently'], ['kids', 'Kids’ room iPad', 'Kids mode · notes and timers only']];
    const n = S.filter((s) => st.to[s[0]]).length;
    return {
      kinds: ['Note', 'Photo', 'Timer'].map((name) => ({ name, on: k === name, bg: k === name ? '#FFFFFF' : 'transparent', pick: () => this.setState({ kind: name }) })),
      isNote: k === 'Note', isPhoto: k === 'Photo', isTimer: k === 'Timer', card,
      mins: [5, 12, 25, 45].map((m) => { const on = st.min === m; return { label: m + ' min', on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ min: m }) }; }),
      screens: S.map((s, i) => { const on = !!st.to[s[0]]; return { name: s[1], note: s[2], on, border: i === 0 ? '0' : '1px solid #EDEFEB', ring: on ? '#1B1F1D' : '#A3AAA6', fill: on ? '#1B1F1D' : 'transparent', flip: () => this.setState({ to: { ...st.to, [s[0]]: !on } }) }; }),
      durs: ['5 min', '10 min', '30 min', 'Until I clear it'].map((label) => { const on = st.dur === label; return { label, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ dur: label }) }; }),
      sendLabel: n === 0 ? 'Pick at least one screen' : 'Send to ' + n + (n === 1 ? ' screen' : ' screens'),
      sendBg: n === 0 ? '#A3AAA6' : '#1B1F1D'
    };
  }
}
