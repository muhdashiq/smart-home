import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; gap: 10px">
<a href="?screen=AppLibDiscover" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; flex: none; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<label style="flex: 1; display: flex; align-items: center; gap: 10px; height: 46px; padding: 0 14px; border-radius: 14px; background: #FFFFFF; border: 1.5px solid #1B1F1D"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg><input type="search" value="kids" aria-label="Search widgets" style="flex: 1; min-width: 0; border: 0; background: transparent; font: 16px Inter, sans-serif; color: #1B1F1D; outline: none"></label>
</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<sc-for list="{{filters}}" as="f" hint-placeholder-count="3"><button type="button" data-action="{{f.flip}}" aria-pressed="{{f.on}}" style="height: 36px; padding: 0 12px; border-radius: 99px; border: 1.5px solid {{f.line}}; background: {{f.bg}}; color: {{f.fg}}; font: 600 13px Inter, sans-serif; cursor: pointer; display: flex; align-items: center; gap: 6px"><span style="opacity: {{f.tick}}">✓</span>{{f.name}}</button></sc-for>
</div>
<div style="font-size: 13px; color: #565D59">{{summary}}</div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 2px 14px">
<sc-for list="{{results}}" as="r" hint-placeholder-count="5">
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: {{r.border}}; opacity: {{r.op}}">
<span style="width: 44px; height: 44px; flex: none; border-radius: 12px; background: {{r.bg}}; color: {{r.fg}}; font-family: Sora, sans-serif; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{r.icon}}</span>
<span style="flex: 1; min-width: 0">
<span style="display: flex; align-items: center; gap: 6px"><span style="font-size: 15px; font-weight: 600">{{r.name}}</span><span style="font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 99px; background: #F0F1EE; color: #3D4440; opacity: {{r.phaseOp}}">{{r.phase}}</span></span>
<span style="display: block; font-size: 12px; color: #565D59; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{r.shows}}</span>
<span style="display: flex; gap: 4px; margin-top: 4px"><sc-for list="{{r.sizes}}" as="z" hint-placeholder-count="3"><span style="font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 5px; background: {{z.bg}}; color: {{z.fg}}">{{z.k}}</span></sc-for></span>
</span>
<a href="?screen=AppLibDetail" style="font-size: 13px; font-weight: 600; color: {{r.actC}}; text-decoration: none; white-space: nowrap; padding: 8px 0">{{r.act}}</a>
</div>
</sc-for>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { fits: true, kid: true, now: false }; }
  renderVals() {
    const all = [
      ['Chores and rewards', 'Chores with points per child', ['M', 'L', 'XL'], 'v1', true, 'CR', '#D5EBDC', '#0F5A30'],
      ['Routines', 'Morning or bedtime steps with pictures', ['L', 'XL'], 'v1', true, '1-2-3', '#FBEFD6', '#6E4700'],
      ['Kids’ art wall', 'Photographed drawings as a collage', ['L', 'XL', 'F'], 'v1', true, 'Art', '#F8E4DE', '#7A2A18'],
      ['Word of the day', 'Word, meaning and example', ['S', 'M', 'W'], 'v1', true, 'Aa', '#ECE6FA', '#4B2E9A'],
      ['Reading log', 'Minutes read, books finished', ['M', 'L'], 'Phase 2', true, 'Rd', '#E3E9F8', '#1E3E80'],
      ['Homework', 'What’s due and when', ['M', 'L'], 'Phase 2', true, 'Hw', '#E3E9F8', '#1E3E80'],
      ['School timetable', 'Today’s lessons per child', ['L', 'XL'], 'Phase 2', true, 'Tt', '#E3E9F8', '#1E3E80'],
      ['Pocket money', 'Children’s balances', ['S', 'M'], 'Phase 3', false, '£', '#F0F1EE', '#3D4440']
    ];
    const st = this.state;
    const shown = all.filter((w) => (!st.fits || w[2].indexOf('L') > -1) && (!st.kid || w[4]) && (!st.now || w[3] === 'v1'));
    const hidden = all.length - shown.length;
    const f = (key, name) => { const on = st[key]; return { name, on, tick: on ? '1' : '0', bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', flip: () => this.setState({ [key]: !on }) }; };
    return {
      filters: [f('fits', 'Fits block 3 · L'), f('kid', 'Kid-friendly'), f('now', 'Available now')],
      summary: shown.length + ' widgets match “kids”' + (hidden ? ' · ' + hidden + ' hidden by filters' : ''),
      results: shown.map((w, i) => {
        const ready = w[3] === 'v1';
        return {
          name: w[0], shows: w[1], phase: w[3], phaseOp: ready ? '0' : '1', icon: w[5], bg: w[6], fg: w[7],
          border: i === 0 ? '0' : '1px solid #EDEFEB', op: ready ? '1' : '0.6',
          sizes: w[2].map((k) => ({ k, bg: k === 'L' ? '#1B1F1D' : '#F0F1EE', fg: k === 'L' ? '#FFFFFF' : '#3D4440' })),
          act: ready ? 'Add' : 'Notify me', actC: ready ? '#B8432A' : '#565D59'
        };
      })
    };
  }
}
