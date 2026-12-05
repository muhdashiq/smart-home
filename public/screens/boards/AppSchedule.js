import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; align-items: center">
<a href="?screen=AppSettings" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Schedule</h1><div style="font-size: 14px; color: #565D59; margin-top: 2px">Kitchen TV · what it shows in each scene</div></div>
<div role="tablist" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{tabs}}" as="t" hint-placeholder-count="2"><button type="button" role="tab" aria-selected="{{t.on}}" data-action="{{t.pick}}" style="height: 36px; border: 0; border-radius: 99px; background: {{t.bg}}; font: 600 14px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{t.name}}</button></sc-for>
</div>

<div style="background: #FFFFFF; border-radius: 20px; padding: 16px 14px 12px; display: flex; flex-direction: column; gap: 8px">
<div style="position: relative; height: 40px; border-radius: 10px; overflow: hidden; display: flex">
<sc-for list="{{segs}}" as="s" hint-placeholder-count="5"><span style="width: {{s.w}}; height: 100%; background: {{s.c}}; border-right: 2px solid #FFFFFF; box-sizing: border-box"></span></sc-for>
<span style="position: absolute; top: 0; bottom: 0; left: {{now}}; width: 2px; background: #B8432A; opacity: {{nowOp}}"></span>
</div>
<div style="position: relative; height: 8px; border-radius: 4px; background: #F0F1EE"><sc-for list="{{quiet}}" as="q" hint-placeholder-count="2"><span style="position: absolute; top: 0; bottom: 0; left: {{q.x}}; width: {{q.w}}; border-radius: 4px; background: #7047D6"></span></sc-for></div>
<div style="display: flex; justify-content: space-between; font-size: 11px; color: #565D59; font-variant-numeric: tabular-nums"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
<div style="font-size: 12px; color: #565D59; display: flex; align-items: center; gap: 6px"><span style="width: 14px; height: 6px; border-radius: 3px; background: #7047D6"></span>Quiet hours, from household</div>
</div>

<div style="background: #FFFFFF; border-radius: 20px; padding: 0 14px">
<sc-for list="{{rows}}" as="r" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: {{r.border}}">
<span style="width: 14px; height: 14px; flex: none; border-radius: 4px; background: {{r.c}}; border: 1px solid #D5DAD4"></span>
<span style="flex: 1; min-width: 0"><span style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 600">{{r.name}}</span><span style="font-size: 14px; font-variant-numeric: tabular-nums">{{r.time}}</span></span><span style="display: block; font-size: 12px; color: #565D59">{{r.shows}}</span></span>
</div>
</sc-for>
</div>

<div style="background: #FFFFFF; border-radius: 18px; padding: 12px 14px; display: flex; align-items: center; gap: 12px">
<span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Follow household times</span><span style="display: block; font-size: 12px; color: #565D59">{{followSub}}</span></span>
<button type="button" role="switch" aria-checked="{{follow}}" aria-label="Follow household times" data-action="{{flipFollow}}" style="width: 52px; height: 32px; flex: none; border-radius: 99px; border: 0; padding: 3px; background: {{fTrack}}; display: flex; justify-content: {{fSide}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
<div style="font-size: 12px; color: #565D59; line-height: 1.5">Scenes still switch every display together from All screens. Changing times here affects only Kitchen TV.</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { tab: 'Weekdays', follow: true }; }
  renderVals() {
    const st = this.state;
    const C = { Night: '#1B1F1D', Morning: '#FBEFD6', Day: '#E6EAE3', Evening: '#F0D9CF' };
    const T = {
      Weekdays: [['Morning', 6, 9, 'Morning brief board · 80%'], ['Day', 9, 17, 'Kitchen board · 80%'], ['Evening', 17, 22, 'Family hub · 60%'], ['Night', 22, 30, 'Night clock · 10%']],
      Weekend: [['Morning', 8, 11, 'Morning brief board · 80%'], ['Day', 11, 17, 'Photo and essentials · 80%'], ['Evening', 17, 23, 'Family hub · 60%'], ['Night', 23, 32, 'Night clock · 10%']]
    };
    const rows = T[st.tab];
    const fmt = (h) => { const x = h % 24; const hh = Math.floor(x), mm = Math.round((x - hh) * 60); const ap = hh < 12 ? 'AM' : 'PM'; const h12 = hh % 12 === 0 ? 12 : hh % 12; return h12 + (mm ? ':' + String(mm).padStart(2, '0') : ':00') + ' ' + ap; };
    const pct = (h) => (h / 24 * 100).toFixed(2) + '%';
    const n = rows.at(-1);
    const segs = [{ w: pct(n[2] - 24), c: C.Night }].concat(rows.slice(0, 3).map((r) => ({ w: pct(r[2] - r[1]), c: C[r[0]] }))).concat([{ w: pct(24 - n[1]), c: C.Night }]);
    return {
      tabs: ['Weekdays', 'Weekend'].map((name) => ({ name, on: st.tab === name, bg: st.tab === name ? '#FFFFFF' : 'transparent', pick: () => this.setState({ tab: name }) })),
      segs, now: pct(9 + 41 / 60), nowOp: st.tab === 'Weekdays' ? '1' : '0',
      quiet: [{ x: '0%', w: pct(6.5) }, { x: pct(22), w: pct(2) }],
      rows: rows.map((r, i) => ({ name: r[0], c: C[r[0]], time: fmt(r[1]) + ' to ' + fmt(r[2]), shows: r[3], border: i === 0 ? '0' : '1px solid #EDEFEB' })),
      follow: st.follow, fTrack: st.follow ? '#157A42' : '#C7CDC8', fSide: st.follow ? 'flex-end' : 'flex-start', flipFollow: () => this.setState({ follow: !st.follow }),
      followSub: st.follow ? 'Morning, Day, Evening and Night start when the household says' : 'Kitchen TV keeps its own times'
    };
  }
}
