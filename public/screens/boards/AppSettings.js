import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppDisplay" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<a href="?screen=AppHouseholdSettings" style="font-size: 14px; font-weight: 600; color: #B8432A; text-decoration: none">Household defaults</a>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Kitchen TV</h1><div style="display: flex; gap: 6px; margin-top: 6px; font-size: 11px; font-weight: 600"><span style="padding: 3px 8px; border-radius: 99px; background: #E6E9E3; color: #3D4440">From household</span><span style="padding: 3px 8px; border-radius: 99px; background: #DCE6F2; color: #1E3E80">From room</span><span style="padding: 3px 8px; border-radius: 99px; background: #1B1F1D; color: #FFFFFF">Set here</span></div></div>

<sc-for list="{{groups}}" as="g" hint-placeholder-count="3">
<div style="display: flex; flex-direction: column; gap: 4px">
<span style="font-size: 12px; font-weight: 600; color: #565D59; padding-left: 4px">{{g.title}}</span>
<div style="background: #FFFFFF; border-radius: 18px; padding: 0 14px">
<sc-for list="{{g.rows}}" as="r" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 10px; min-height: 48px; border-top: {{r.border}}">
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px">{{r.name}}</span><span style="display: block; font-size: 12px; color: #565D59; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{r.value}}</span></span>
<button type="button" data-action="{{r.flip}}" aria-label="{{r.aria}}" style="flex: none; height: 26px; padding: 0 9px; border-radius: 99px; border: 0; background: {{r.bg}}; color: {{r.fg}}; font: 600 11px Inter, sans-serif; cursor: pointer">{{r.src}}</button>
</div>
</sc-for>
</div>
</div>
</sc-for>

<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px">
<a href="?screen=AppSchedule" style="height: 48px; border-radius: 14px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center">Schedule</a>
<a href="?screen=AppThemePicker" style="height: 48px; border-radius: 14px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center">Colours</a>
<a href="?screen=AppCopySettings" style="height: 48px; border-radius: 14px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center">Copy</a>
<a href="?screen=AppDisplayHealth" style="height: 48px; border-radius: 14px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px"><span style="width: 8px; height: 8px; border-radius: 99px; background: #157A42"></span>Health</a>
</div>
<div style="font-size: 12px; color: #565D59; text-align: center">Tap a label to set it here; tap <strong style="font-weight: 600">Set here</strong> again to go back.</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { own: { brightness: true, name: true, room: true } }; }
  renderVals() {
    const st = this.state;
    const SRC = { h: ['From household', '#E6E9E3', '#3D4440'], r: ['From room', '#DCE6F2', '#1E3E80'], s: ['Set here', '#1B1F1D', '#FFFFFF'] };
    const G = [
      ['About', [['name', 'Name', 'Kitchen TV', 's', null], ['room', 'Room', 'Kitchen · landscape, detected', 's', null]]],
      ['Look', [['theme', 'Theme', 'Auto · Daylight to Midnight', 'h', 'Ocean, always'], ['text', 'Text size', 'Large, for across the room', 'r', 'Standard']]],
      ['Behaviour', [['schedule', 'Schedule', 'Morning 6:00 · Day 9:00 · Evening 5:00 · Night 10:00', 'h', 'Weekend mornings at 8:00'], ['quiet', 'Quiet hours', '10 PM to 6:30 AM · dim, no chimes', 'h', '11 PM to 7 AM'], ['kids', 'Kids mode', 'Off', 'r', 'On'], ['brightness', 'Brightness', '80% by day · 10% at night', 'h', '80% by day · 10% at night'], ['burn', 'Burn-in protection', 'On · shift every 3 min', 'h', 'Off']]]
    ];
    return {
      groups: G.map((g) => ({
        title: g[0],
        rows: g[1].map((r, i) => {
          const own = !!st.own[r[0]] || r[3] === 's';
          const src = own ? SRC.s : SRC[r[3]];
          const fixed = r[3] === 's';
          return {
            name: r[1], value: own && r[4] && st.own[r[0]] && r[0] !== 'brightness' ? r[4] : r[2], src: src[0], bg: src[1], fg: src[2],
            border: i === 0 ? '0' : '1px solid #EDEFEB',
            aria: own ? 'Reset ' + r[1] + ' to inherited value' : 'Set ' + r[1] + ' for this display',
            flip: () => { if (!fixed) this.setState({ own: { ...st.own, [r[0]]: !st.own[r[0]] } }); }
          };
        })
      }))
    };
  }
}
