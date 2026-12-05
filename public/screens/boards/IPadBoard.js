import { Sample } from '../sample.js';

export const css = `.w{background:#F7F9F3;border-radius:28px;padding:20px 22px;box-sizing:border-box;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.num{font-family:Sora,sans-serif;font-variant-numeric:tabular-nums}`;

export const markup = `<div style="width: 820px; height: 1180px; box-sizing: border-box; padding: 32px; background: #D8E3CF; font-family: Inter, sans-serif; color: #17211A; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); gap: 16px">

<section class="w" style="grid-column: 1 / span 4; grid-row: 1 / span 2; justify-content: space-between">
<div style="font-size: 14px; font-weight: 600; color: #4A5A4E">Hallway · Saturday 5 December</div>
<div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 16px">
<div class="num" style="font-size: 88px; font-weight: 300; line-height: 0.9; letter-spacing: -0.04em">9:41</div>
<div style="text-align: right; font-size: 15px; line-height: 1.5"><div><strong style="font-weight: 600">New York</strong> 4:41 AM</div><div><strong style="font-weight: 600">Dubai</strong> 1:41 PM</div></div>
</div>
</section>

<section class="w" style="grid-column: 5 / span 2; grid-row: 1 / span 2; justify-content: space-between">
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 600; color: #4A5A4E">Weather</span><span style="font-size: 11px; font-weight: 600; background: #E3EBDC; padding: 3px 7px; border-radius: 99px">3P</span></div>
<div class="num" style="font-size: 56px; font-weight: 300; line-height: 1">8°</div>
<div style="font-size: 14px">Rain at 4 PM</div>
</section>

<section class="w" style="grid-column: 1 / span 4; grid-row: 3 / span 4; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">December 2026</span><span style="font-size: 13px; color: #4A5A4E">Calendar mode · Month</span></div>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; font-size: 12px; font-weight: 600; color: #4A5A4E"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); grid-auto-rows: 46px; gap: 2px; flex: 1">
<sc-for list="{{days}}" as="d" hint-placeholder-count="35">
<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border-radius: 14px; background: {{d.bg}}; color: {{d.fg}}; opacity: {{d.op}}">
<span class="num" style="font-size: 17px; font-weight: {{d.wt}}">{{d.n}}</span>
<span style="width: 6px; height: 6px; border-radius: 99px; background: {{d.dot}}"></span>
</div>
</sc-for>
</div>
<div style="font-size: 14px; padding-top: 6px; border-top: 1px solid #E3EBDC"><strong style="font-weight: 600">Next</strong> · 10:30 Dentist check-up · Maya</div>
</section>

<section class="w" style="grid-column: 5 / span 2; grid-row: 3 / span 2; align-items: center; justify-content: center; gap: 6px">
<svg width="128" height="128" viewBox="0 0 100 100" role="img" aria-label="Analog clock showing Tokyo time">
<circle cx="50" cy="50" r="47" fill="#FFFFFF" stroke="#C8D6BE" stroke-width="2"></circle>
<path d="M50 8v7M92 50h-7M50 92v-7M8 50h7" stroke="#17211A" stroke-width="2.5" stroke-linecap="round"></path>
<line x1="50" y1="50" x2="42.3" y2="70.6" stroke="#17211A" stroke-width="4" stroke-linecap="round"></line>
<line x1="50" y1="50" x2="18.9" y2="63.8" stroke="#17211A" stroke-width="2.5" stroke-linecap="round"></line>
<line x1="50" y1="50" x2="84.2" y2="38.9" stroke="#2E6B3F" stroke-width="1.5" stroke-linecap="round"></line>
<circle cx="50" cy="50" r="3" fill="#2E6B3F"></circle>
</svg>
<div style="font-size: 14px; font-weight: 600">Tokyo · 6:41 PM</div>
</section>

<section class="w" style="grid-column: 5 / span 2; grid-row: 5 / span 2; justify-content: space-between; background: #2E6B3F; color: #FFFFFF">
<div style="font-size: 14px; font-weight: 600">Groceries</div>
<div class="num" style="font-size: 64px; font-weight: 600; line-height: 1">5</div>
<div style="font-size: 14px">to get · Oat milk next</div>
</section>

<section class="w" style="grid-column: 1 / span 6; grid-row: 7 / span 4; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Chores this week</span><span style="font-size: 13px; color: #4A5A4E">Shared list · 3 of 8 done · tap to check</span></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 28px">
<sc-for list="{{chores}}" as="c" hint-placeholder-count="8">
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #E3EBDC; opacity: {{c.op}}">
<span style="width: 24px; height: 24px; border-radius: 8px; border: 2px solid {{c.ring}}; background: {{c.fill}}; box-sizing: border-box; display: flex; align-items: center; justify-content: center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg></span>
<div style="flex: 1; min-width: 0"><div style="font-size: 17px; font-weight: 500; text-decoration: {{c.deco}}">{{c.name}}</div><div style="font-size: 13px; color: #4A5A4E">{{c.when}}</div></div>
<span style="width: 30px; height: 30px; border-radius: 99px; background: {{c.color}}; color: #FFFFFF; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{c.who}}</span>
</div>
</sc-for>
</div>
</section>
</div>`;

export default class extends Sample {
  renderVals() {
    const C = { S: '#2458C6', P: '#B8432A', L: '#157A42', M: '#7047D6' };
    const busy = [5, 6, 9, 12, 18, 24, 25, 31];
    const days = [];
    for (let i = 0; i < 35; i++) {
      const n = i === 0 ? 30 : i <= 31 ? i : i - 31;
      const inMonth = i >= 1 && i <= 31;
      const today = inMonth && n === 5;
      days.push({
        n,
        bg: today ? '#2E6B3F' : 'transparent',
        fg: today ? '#FFFFFF' : '#17211A',
        wt: today ? '600' : '400',
        op: inMonth ? '1' : '0.35',
        dot: inMonth && busy.indexOf(n) > -1 ? (today ? '#FFFFFF' : '#2E6B3F') : 'transparent'
      });
    }
    const ch = (name, when, who, done) => ({ name, when, who, color: C[who], op: done ? '0.5' : '1', deco: done ? 'line-through' : 'none', ring: done ? '#2E6B3F' : '#9DB09A', fill: done ? '#2E6B3F' : 'transparent' });
    return {
      days,
      chores: [
        ch('Take out recycling', 'Every Monday', 'L', true),
        ch('Water the plants', 'Every Wednesday', 'M', true),
        ch('Hoover upstairs', 'Saturday', 'S', true),
        ch('Clean the bathroom', 'Saturday', 'P'),
        ch('Change bed sheets', 'Sunday', 'M'),
        ch('Walk the dog', 'Daily, 6 PM', 'L'),
        ch('Meal plan for next week', 'Sunday', 'P'),
        ch('Wash the car', 'Sunday', 'S')
      ]
    };
  }
}
