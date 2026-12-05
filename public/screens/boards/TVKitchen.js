import { Sample } from '../sample.js';

export const css = `.w{background:#182A40;border-radius:24px;padding:20px 22px;box-sizing:border-box;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.num{font-family:Sora,sans-serif;font-variant-numeric:tabular-nums}`;

export const markup = `<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 28px 32px 36px; background: #0E1A2B; font-family: Inter, sans-serif; color: #E8F0FA; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 16px">

<section class="w" style="grid-column: 1 / span 4; grid-row: 1 / span 4; gap: 4px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 6px"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">This week</span><span style="font-size: 13px; color: #A9BCD4">Family calendar</span></div>
<sc-for list="{{week}}" as="d" hint-placeholder-count="6">
<div style="display: flex; gap: 12px; padding: 9px 0; border-top: 1px solid #22385A; align-items: baseline">
<span style="width: 52px; flex: none; font-size: 15px; font-weight: 600; color: {{d.dayC}}">{{d.day}}</span>
<span style="flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{d.what}}</span>
</div>
</sc-for>
</section>

<section class="w" style="grid-column: 5 / span 4; grid-row: 1 / span 4; gap: 4px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 6px"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Groceries</span><span style="font-size: 13px; color: #A9BCD4">5 to get</span></div>
<sc-for list="{{items}}" as="i" hint-placeholder-count="7">
<div style="display: flex; align-items: center; gap: 12px; padding: 7px 0; border-top: 1px solid #22385A; opacity: {{i.op}}">
<span style="width: 20px; height: 20px; border-radius: 99px; border: 2px solid {{i.ring}}; background: {{i.fill}}; box-sizing: border-box"></span>
<span style="flex: 1; font-size: 16px; text-decoration: {{i.deco}}">{{i.name}}</span>
<span style="font-size: 13px; color: #A9BCD4">{{i.qty}}</span>
</div>
</sc-for>
</section>

<section class="w" style="grid-column: 9 / span 4; grid-row: 1 / span 4; gap: 4px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 6px"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Dinners</span><span style="font-size: 13px; color: #A9BCD4">Meal plan</span></div>
<sc-for list="{{meals}}" as="m" hint-placeholder-count="6">
<div style="display: flex; gap: 12px; padding: 9px 0; border-top: 1px solid #22385A; align-items: baseline">
<span style="width: 40px; flex: none; font-size: 14px; font-weight: 600; color: {{m.dayC}}">{{m.day}}</span>
<span style="flex: 1; font-size: 16px">{{m.dish}}</span>
<span style="font-size: 13px; color: #A9BCD4">{{m.cook}}</span>
</div>
</sc-for>
</section>

<section class="w" style="grid-column: 1 / span 8; grid-row: 5 / span 2; gap: 10px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 14px; font-weight: 600; color: #A9BCD4">Today</span><span style="font-size: 13px; color: #A9BCD4">Schedule · wide</span></div>
<div style="position: relative; flex: 1; margin: 0 22px">
<div style="position: absolute; left: 0; right: 0; top: 18px; height: 1px; background: #2C4466"></div>
<sc-for list="{{hours}}" as="h" hint-placeholder-count="6"><span class="num" style="position: absolute; top: 0; left: {{h.x}}; transform: translateX(-50%); font-size: 12px; color: #A9BCD4">{{h.t}}</span></sc-for>
<sc-for list="{{events}}" as="e" hint-placeholder-count="5">
<div style="position: absolute; top: 28px; left: {{e.x}}; width: {{e.w}}; height: 26px; border-radius: 8px; background: {{e.c}}; opacity: {{e.op}}"></div>
<div style="position: absolute; top: 62px; left: {{e.x}}; font-size: 14px; font-weight: 600; white-space: nowrap; opacity: {{e.op}}">{{e.t}}<span style="display: block; font-size: 12px; font-weight: 400; color: #A9BCD4">{{e.time}}</span></div>
</sc-for>
<div style="position: absolute; top: 22px; bottom: 6px; left: 17.9%; width: 2px; background: #5CB8FF; border-radius: 2px"></div>
</div>
</section>

<section class="w" style="grid-column: 9 / span 4; grid-row: 5 / span 2; justify-content: space-between">
<div style="display: flex; justify-content: space-between"><span style="font-size: 14px; font-weight: 600; color: #A9BCD4">Saturday 5 December</span><span style="font-size: 14px; color: #A9BCD4">8° · rain at 4 PM</span></div>
<div class="num" style="font-size: 92px; font-weight: 300; line-height: 0.9; letter-spacing: -0.04em; color: #5CB8FF">9:41</div>
</section>
</div>`;

export default class extends Sample {
  renderVals() {
    const C = { S: '#6EA0FF', P: '#FF8A6B', L: '#5FD08E', M: '#B79BFF', E: '#E8F0FA' };
    const pos = (a, b) => ({ x: ((a - 7) / 15 * 100).toFixed(2) + '%', w: ((b - a) / 15 * 100).toFixed(2) + '%' });
    const ev = (t, time, a, b, who, done) => ({ t, time, c: C[who], op: done ? '0.45' : '1', ...pos(a, b) });
    return {
      week: [
        { day: 'Sat 5', what: 'Dentist 10:30 · Football 4:15', dayC: '#5CB8FF' },
        { day: 'Sun 6', what: 'Swim lesson 11:00 · Ella’s party 2:30' },
        { day: 'Mon 7', what: 'Bin day · Piano 5:00' },
        { day: 'Tue 8', what: 'Parents’ evening 6:30' },
        { day: 'Wed 9', what: 'Nothing planned' },
        { day: 'Thu 10', what: 'Nana visits · Book club 7:30' }
      ].map((d) => ({ dayC: '#E8F0FA', ...d })),
      items: [
        { name: 'Oat milk', qty: '2' }, { name: 'Sourdough loaf', qty: '1' }, { name: 'Bananas', qty: '6' },
        { name: 'Tortillas', qty: '8' }, { name: 'Cheddar', qty: '400 g' }, { name: 'Eggs', qty: '12', done: true }, { name: 'Coffee beans', qty: '', done: true }
      ].map((i) => ({ ...i, op: i.done ? '0.5' : '1', deco: i.done ? 'line-through' : 'none', ring: i.done ? '#5FD08E' : '#6B83A3', fill: i.done ? '#5FD08E' : 'transparent' })),
      meals: [
        { day: 'Sat', dish: 'Pizza night', cook: 'Sam' }, { day: 'Sun', dish: 'Roast chicken', cook: 'Priya' },
        { day: 'Mon', dish: 'Lentil soup', cook: 'Sam' }, { day: 'Tue', dish: 'Tacos', cook: 'Leo' },
        { day: 'Wed', dish: 'Pasta bake', cook: 'Priya' }, { day: 'Thu', dish: 'Leftovers', cook: '' }
      ].map((m, i) => ({ dayC: i === 0 ? '#5CB8FF' : '#E8F0FA', ...m })),
      hours: [7, 10, 13, 16, 19, 22].map((h) => ({ t: (h > 12 ? h - 12 : h) + (h >= 12 ? ' PM' : ' AM'), x: ((h - 7) / 15 * 100).toFixed(2) + '%' })),
      events: [
        ev('Parkrun', '8:00', 8, 9, 'L', true),
        ev('Dentist', '10:30', 10.5, 11.5, 'M'),
        ev('Lunch with Nana', '1:00', 13, 14.5, 'P'),
        ev('Football', '4:15', 16.25, 17.5, 'L'),
        ev('Movie night', '7:00', 19, 21, 'E')
      ]
    };
  }
}
