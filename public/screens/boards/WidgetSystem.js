import { Sample } from '../sample.js';

export const css = `.t{background:#FFFFFF;border-radius:20px;padding:16px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}
.num{font-family:Sora,sans-serif;font-variant-numeric:tabular-nums}
.chip{font-size:13px;padding:6px 12px;border-radius:99px;background:#E6EAE3;color:#1B1F1D}`;

export const markup = `<div style="width: 1440px; box-sizing: border-box; padding: 64px; background: #EEF0EB; color: #1B1F1D; font-family: Inter, sans-serif; display: flex; flex-direction: column; gap: 56px">

<header style="display: flex; justify-content: space-between; align-items: flex-end; gap: 32px">
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 44px; font-weight: 600; letter-spacing: -0.02em">Widget system</h1>
<p style="margin: 8px 0 0; font-size: 17px; color: #565D59; max-width: 720px">Six standard sizes on a 12 × 6 board grid. Every widget, first-party or third-party, declares the sizes it supports and inherits the display's theme.</p></div>
<div style="display: flex; gap: 8px"><span class="chip" style="background: #1B1F1D; color: #FFFFFF">1P · built by us</span><span class="chip">3P · reviewed partners</span></div>
</header>

<section style="display: flex; flex-direction: column; gap: 20px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Standard sizes</h2>
<div style="display: flex; gap: 40px; align-items: flex-start; flex-wrap: wrap">
<div style="display: flex; gap: 20px; align-items: flex-end">
<sc-for list="{{sizes}}" as="s" hint-placeholder-count="5">
<div style="display: flex; flex-direction: column; gap: 10px">
<div style="width: {{s.w}}; height: {{s.h}}; border-radius: 14px; background: #FFFFFF; border: 1.5px solid #C7CDC8; display: flex; align-items: center; justify-content: center; font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">{{s.k}}</div>
<div style="font-size: 14px; font-weight: 600">{{s.name}} · {{s.units}}</div>
<div style="font-size: 13px; color: #565D59; max-width: 170px">{{s.use}}</div>
</div>
</sc-for>
</div>
<div style="display: flex; flex-direction: column; gap: 10px">
<div style="width: 432px; height: 216px; box-sizing: border-box; padding: 8px; border-radius: 16px; background: #1B1F1D; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<div style="grid-column: 1 / span 4; grid-row: 1 / span 2; background: #6F8FF0; border-radius: 6px"></div>
<div style="grid-column: 5 / span 4; grid-row: 1 / span 2; background: #6F8FF0; border-radius: 6px"></div>
<div style="grid-column: 9 / span 2; grid-row: 1 / span 2; background: #F0A27F; border-radius: 6px"></div>
<div style="grid-column: 11 / span 2; grid-row: 1 / span 2; background: #6F8FF0; border-radius: 6px"></div>
<div style="grid-column: 1 / span 8; grid-row: 3 / span 4; background: #6F8FF0; border-radius: 6px"></div>
<div style="grid-column: 9 / span 4; grid-row: 3 / span 4; background: #6F8FF0; border-radius: 6px"></div>
</div>
<div style="font-size: 14px; font-weight: 600">Fullscreen (F) · 12 × 6 · the whole board</div>
<div style="font-size: 13px; color: #565D59">Family hub template: M + M + S (3P, orange) + S + XL + L</div>
</div>
</div>
</section>

<section style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 32px">
<div style="display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Clock</h2>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
<div class="t" style="height: 150px; justify-content: space-between"><span style="font-size: 12px; color: #565D59">Digital</span><span class="num" style="font-size: 52px; font-weight: 300; letter-spacing: -0.04em">9:41</span></div>
<div class="t" style="height: 150px; align-items: center; justify-content: center; gap: 4px"><svg width="86" height="86" viewBox="0 0 100 100" role="img" aria-label="Analog clock at 9:41"><circle cx="50" cy="50" r="46" fill="none" stroke="#1B1F1D" stroke-width="3"></circle><line x1="50" y1="50" x2="29.4" y2="42.3" stroke="#1B1F1D" stroke-width="5" stroke-linecap="round"></line><line x1="50" y1="50" x2="18.9" y2="63.8" stroke="#1B1F1D" stroke-width="3" stroke-linecap="round"></line><circle cx="50" cy="50" r="4" fill="#B8432A"></circle></svg><span style="font-size: 12px; color: #565D59">Analog</span></div>
<div class="t" style="height: 150px; justify-content: space-between"><span style="font-size: 12px; color: #565D59">Word</span><span style="font-family: Sora, sans-serif; font-size: 24px; font-weight: 600; line-height: 1.1">nearly<br>twenty<br>to ten</span></div>
<div class="t" style="height: 150px; justify-content: space-between"><span style="font-size: 12px; color: #565D59">Flip</span><div style="display: flex; gap: 6px"><span class="num" style="flex: 1; text-align: center; padding: 10px 0; border-radius: 10px; background: #1B1F1D; color: #FFFFFF; font-size: 40px; font-weight: 600">09</span><span class="num" style="flex: 1; text-align: center; padding: 10px 0; border-radius: 10px; background: #1B1F1D; color: #FFFFFF; font-size: 40px; font-weight: 600">41</span></div></div>
</div>
<div style="font-size: 14px; color: #565D59">Sizes S, M, W, L, F · up to 6 cities in W · 12 / 24 h · styles</div>
<div style="display: flex; flex-wrap: wrap; gap: 8px"><span class="chip">Minimal</span><span class="chip">Bold numerals</span><span class="chip">Outline</span><span class="chip">Ambient</span></div>
</div>

<div style="display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Calendar</h2>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
<div class="t" style="height: 150px; background: #B8432A; color: #FFFFFF; justify-content: space-between"><span style="font-size: 12px">Date mode · S</span><span class="num" style="font-size: 60px; font-weight: 600; line-height: 0.9">5</span><span style="font-size: 13px">Sat · December</span></div>
<div class="t" style="height: 150px; gap: 6px"><span style="font-size: 12px; color: #565D59">Calendar mode · L</span>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; font-size: 11px; text-align: center; font-variant-numeric: tabular-nums">
<sc-for list="{{mini}}" as="d" hint-placeholder-count="28"><span style="padding: 2px 0; border-radius: 6px; background: {{d.bg}}; color: {{d.fg}}">{{d.n}}</span></sc-for>
</div></div>
<div class="t" style="grid-column: 1 / span 2; gap: 8px"><span style="font-size: 12px; color: #565D59">Schedule mode · M, L, W, XL, F</span>
<div style="display: flex; align-items: center; gap: 10px; font-size: 14px"><span class="num" style="width: 44px">10:30</span><span style="flex: 1; font-weight: 600">Dentist check-up</span><span style="width: 10px; height: 10px; border-radius: 99px; background: #7047D6"></span></div>
<div style="display: flex; align-items: center; gap: 10px; font-size: 14px"><span class="num" style="width: 44px">13:00</span><span style="flex: 1; font-weight: 600">Lunch with Nana</span><span style="width: 10px; height: 10px; border-radius: 99px; background: #B8432A"></span></div>
</div>
</div>
<div style="font-size: 14px; color: #565D59">Three modes · only calendars marked shared reach a display · member colour on each event</div>
</div>

<div style="display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">List</h2>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
<div class="t" style="height: 150px; background: #157A42; color: #FFFFFF; justify-content: space-between"><span style="font-size: 12px">Groceries · S</span><span class="num" style="font-size: 52px; font-weight: 600; line-height: 1">5</span><span style="font-size: 13px">to get · Oat milk next</span></div>
<div class="t" style="height: 150px; gap: 8px"><span style="font-size: 12px; color: #565D59">To-do · S</span>
<div style="display: flex; gap: 8px; align-items: center; font-size: 14px"><span style="width: 16px; height: 16px; border-radius: 99px; border: 2px solid #A3AAA6; box-sizing: border-box"></span>Book MOT</div>
<div style="display: flex; gap: 8px; align-items: center; font-size: 14px"><span style="width: 16px; height: 16px; border-radius: 99px; border: 2px solid #A3AAA6; box-sizing: border-box"></span>Pay nursery</div>
<div style="display: flex; gap: 8px; align-items: center; font-size: 14px; color: #565D59; text-decoration: line-through"><span style="width: 16px; height: 16px; border-radius: 99px; background: #157A42"></span>Renew passport</div>
</div>
<div class="t" style="grid-column: 1 / span 2; gap: 8px"><span style="font-size: 12px; color: #565D59">Chores · M to F, with assignee and repeat</span>
<div style="display: flex; align-items: center; gap: 10px; font-size: 14px"><span style="width: 16px; height: 16px; border-radius: 5px; border: 2px solid #A3AAA6; box-sizing: border-box"></span><span style="flex: 1; font-weight: 600">Clean the bathroom</span><span style="font-size: 12px; color: #565D59">Saturday</span><span style="width: 10px; height: 10px; border-radius: 99px; background: #B8432A"></span></div>
<div style="display: flex; align-items: center; gap: 10px; font-size: 14px"><span style="width: 16px; height: 16px; border-radius: 5px; border: 2px solid #A3AAA6; box-sizing: border-box"></span><span style="flex: 1; font-weight: 600">Walk the dog</span><span style="font-size: 12px; color: #565D59">Daily</span><span style="width: 10px; height: 10px; border-radius: 99px; background: #157A42"></span></div>
</div>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 8px"><span class="chip">To-do</span><span class="chip">Shopping</span><span class="chip">Simple list</span><span class="chip">Chores</span></div>
</div>
</section>

<section style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px">
<div style="display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Themes</h2>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px">
<sc-for list="{{themes}}" as="t" hint-placeholder-count="4">
<div style="border-radius: 18px; padding: 14px; background: {{t.bg}}; color: {{t.ink}}; display: flex; flex-direction: column; gap: 10px; border: 1px solid #D5DAD4">
<div style="border-radius: 12px; padding: 10px 12px; background: {{t.surface}}"><div class="num" style="font-size: 30px; font-weight: 300">9:41</div><div style="height: 4px; width: 40px; border-radius: 4px; background: {{t.accent}}; margin-top: 6px"></div></div>
<div style="font-size: 15px; font-weight: 600">{{t.name}}</div>
<div style="font-size: 12px; opacity: 0.8">{{t.note}}</div>
</div>
</sc-for>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Motion</h2>
<sc-for list="{{motion}}" as="m" hint-placeholder-count="4">
<div style="display: grid; grid-template-columns: 100px 120px minmax(0, 1fr); align-items: center; gap: 16px; padding: 10px 0; border-top: 1px solid #D5DAD4; font-size: 14px">
<span style="font-weight: 600">{{m.name}}</span>
<span style="display: flex; align-items: center; gap: 8px"><span style="height: 8px; width: {{m.bar}}; border-radius: 8px; background: #B8432A"></span><span class="num" style="font-size: 13px">{{m.dur}}</span></span>
<span style="color: #565D59">{{m.use}}</span>
</div>
</sc-for>
<div style="font-size: 13px; color: #565D59">Transform and opacity only · reduced motion falls back to cross-fades</div>
</div>
</section>
</div>`;

export default class extends Sample {
  renderVals() {
    const u = 40;
    const sz = (k, name, c, r, use) => ({ k, name, units: c + ' × ' + r, w: (c * u) + 'px', h: (r * u) + 'px', use });
    const mini = [];
    for (let i = 0; i < 28; i++) {
      const n = i === 0 ? 30 : i;
      const today = n === 5 && i > 0;
      mini.push({ n, bg: today ? '#B8432A' : 'transparent', fg: today ? '#FFFFFF' : (i === 0 ? '#A3AAA6' : '#1B1F1D') });
    }
    return {
      sizes: [
        sz('S', 'Small', 2, 2, 'One value: time, temperature, a count'),
        sz('M', 'Medium', 4, 2, 'Value with context: clock with cities'),
        sz('L', 'Large', 4, 4, 'Lists, day agenda, month view'),
        sz('W', 'Wide', 8, 2, 'Timelines, many cities, banners'),
        sz('XL', 'Extra large', 8, 4, 'Week schedule, rich dashboards')
      ],
      mini,
      themes: [
        { name: 'Daylight', note: 'Default by day', bg: '#E6EAE3', surface: '#FFFFFF', ink: '#1B1F1D', accent: '#B8432A' },
        { name: 'Midnight', note: 'Evenings', bg: '#111614', surface: '#1E2623', ink: '#EEF2EF', accent: '#FF8A5B' },
        { name: 'Garden', note: 'Soft paper', bg: '#D8E3CF', surface: '#F7F9F3', ink: '#17211A', accent: '#2E6B3F' },
        { name: 'Auto', note: 'Follows sunset', bg: '#9EA8A2', surface: '#E6EAE3', ink: '#111614', accent: '#1B1F1D' }
      ],
      motion: [
        { name: 'micro', dur: '150 ms', bar: '6px', use: 'Checkbox, toggle, pressed state' },
        { name: 'standard', dur: '300 ms', bar: '12px', use: 'Item enter and exit, value change' },
        { name: 'emphasis', dur: '600 ms', bar: '24px', use: 'Board change, expand to fullscreen (spring)' },
        { name: 'ambient', dur: '30–120 s', bar: '60px', use: 'Ambient gradients, burn-in shift' }
      ]
    };
  }
}
