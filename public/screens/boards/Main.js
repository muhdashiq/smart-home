import { Sample } from '../sample.js';

export const css = `.w{background:#FFFFFF;border-radius:24px;padding:20px 22px;box-sizing:border-box;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.num{font-family:Sora,sans-serif;font-variant-numeric:tabular-nums}`;

export const markup = `<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 28px 32px 36px; background: #E6EAE3; font-family: Inter, sans-serif; color: #1B1F1D; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 16px; position: relative">

<section class="w" style="grid-column: 1 / span 4; grid-row: 1 / span 2; justify-content: space-between">
<div style="font-size: 14px; font-weight: 600; color: #565D59">Home · Saturday 5 December</div>
<div class="num" style="font-size: 104px; font-weight: 300; line-height: 0.9; letter-spacing: -0.04em">9:41<span style="font-size: 26px; font-weight: 400; letter-spacing: 0; margin-left: 10px; color: #565D59">AM</span></div>
<div style="font-size: 15px; color: #565D59">Sunrise 7:52 AM · Sunset 3:53 PM</div>
</section>

<section class="w" style="grid-column: 5 / span 4; grid-row: 1 / span 2; gap: 2px">
<div style="font-size: 14px; font-weight: 600; color: #565D59">World clock</div>
<sc-for list="{{cities}}" as="c" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 5px 0; border-top: 1px solid #EDEFEB">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="{{c.icon}}"></path></svg>
<div style="flex: 1; min-width: 0; line-height: 1.25"><div style="font-size: 16px; font-weight: 600">{{c.city}}</div><div style="font-size: 13px; color: #565D59">{{c.off}}</div></div>
<div class="num" style="font-size: 30px; font-weight: 400; line-height: 1">{{c.time}}</div>
</div>
</sc-for>
</section>

<section class="w" style="grid-column: 9 / span 2; grid-row: 1 / span 2; justify-content: space-between">
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 600; color: #565D59">Weather</span><span style="font-size: 11px; font-weight: 600; color: #3D4440; background: #EDEFEB; padding: 3px 7px; border-radius: 99px">3P</span></div>
<div style="display: flex; align-items: center; gap: 8px">
<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3"></circle><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1M9 20h8a4 4 0 0 0 0-8 5 5 0 0 0-9.5 1.5A3.3 3.3 0 0 0 9 20z"></path></svg>
<div class="num" style="font-size: 56px; font-weight: 300; line-height: 1">8°</div>
</div>
<div><div style="font-size: 14px; font-weight: 500">Light rain at 4 PM</div><div style="font-size: 13px; color: #565D59">H 10° · L 4°</div></div>
</section>

<section class="w" style="grid-column: 11 / span 2; grid-row: 1 / span 2; background: #B8432A; color: #FFFFFF; justify-content: space-between">
<div style="font-size: 14px; font-weight: 600">December</div>
<div class="num" style="font-size: 96px; font-weight: 600; line-height: 0.85; letter-spacing: -0.04em">5</div>
<div style="font-size: 17px; font-weight: 500">Saturday · Week 49</div>
</section>

<section class="w" style="grid-column: 1 / span 8; grid-row: 3 / span 4; gap: 14px">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px">
<div style="display: flex; align-items: baseline; gap: 12px"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Schedule</span><span style="font-size: 14px; color: #565D59">Family calendar · shared</span></div>
<div style="display: flex; gap: 14px; font-size: 13px; color: #3D4440">
<sc-for list="{{members}}" as="m" hint-placeholder-count="4"><span style="display: flex; align-items: center; gap: 6px"><span style="width: 10px; height: 10px; border-radius: 99px; background: {{m.color}}"></span>{{m.name}}</span></sc-for>
</div>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; flex: 1; min-height: 0">
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0">
<div style="font-size: 14px; font-weight: 600; color: #565D59; padding-bottom: 6px">Today</div>
<sc-for list="{{today}}" as="e" hint-placeholder-count="5">
<sc-if value="{{e.now}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; align-items: center; gap: 8px; margin: 2px 0"><span class="num" style="font-size: 12px; font-weight: 600; color: #B8432A">Now 9:41</span><span style="flex: 1; height: 2px; background: #B8432A; border-radius: 2px"></span></div>
</sc-if>
<sc-if value="{{e.event}}" hint-placeholder-val="{{ true }}">
<div style="display: flex; align-items: center; gap: 14px; padding: 8px 0; opacity: {{e.op}}">
<div class="num" style="width: 64px; font-size: 18px; color: #3D4440">{{e.time}}</div>
<div style="flex: 1; min-width: 0"><div style="font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{e.title}}</div><div style="font-size: 13px; color: #565D59">{{e.sub}}</div></div>
<span style="width: 28px; height: 28px; border-radius: 99px; background: {{e.color}}; color: #FFFFFF; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{e.who}}</span>
</div>
</sc-if>
</sc-for>
</div>
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0">
<div style="font-size: 14px; font-weight: 600; color: #565D59; padding-bottom: 6px">Tomorrow</div>
<sc-for list="{{tomorrow}}" as="e" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 14px; padding: 8px 0">
<div class="num" style="width: 64px; font-size: 18px; color: #3D4440">{{e.time}}</div>
<div style="flex: 1; min-width: 0"><div style="font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{e.title}}</div><div style="font-size: 13px; color: #565D59">{{e.sub}}</div></div>
<span style="width: 28px; height: 28px; border-radius: 99px; background: {{e.color}}; color: #FFFFFF; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{e.who}}</span>
</div>
</sc-for>
</div>
</div>
</section>

<section class="w" style="grid-column: 9 / span 4; grid-row: 3 / span 4; gap: 6px">
<div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px">
<div><div style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Groceries</div><div style="font-size: 13px; color: #565D59">Shared list · 5 to get</div></div>
<div style="display: flex"><span style="width: 26px; height: 26px; border-radius: 99px; background: #2458C6; border: 2px solid #FFFFFF"></span><span style="width: 26px; height: 26px; border-radius: 99px; background: #B8432A; border: 2px solid #FFFFFF; margin-left: -8px"></span></div>
</div>
<sc-for list="{{items}}" as="i" hint-placeholder-count="7">
<div style="display: flex; align-items: center; gap: 12px; padding: 7px 0; border-top: 1px solid #EDEFEB; opacity: {{i.op}}">
<span style="width: 22px; height: 22px; border-radius: 99px; border: 2px solid {{i.ring}}; background: {{i.fill}}; box-sizing: border-box; display: flex; align-items: center; justify-content: center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg></span>
<span style="flex: 1; font-size: 17px; text-decoration: {{i.deco}}">{{i.name}}</span>
<span style="font-size: 13px; color: #565D59">{{i.qty}}</span>
</div>
</sc-for>
<div style="margin-top: auto; font-size: 13px; color: #565D59">Add items from the Companion app</div>
</section>

<div style="position: absolute; left: 0; right: 0; bottom: 14px; display: flex; justify-content: center; gap: 8px" aria-hidden="true">
<span style="width: 22px; height: 6px; border-radius: 99px; background: #1B1F1D"></span><span style="width: 6px; height: 6px; border-radius: 99px; background: #A3AAA6"></span><span style="width: 6px; height: 6px; border-radius: 99px; background: #A3AAA6"></span>
</div>
</div>`;

export default class extends Sample {
  renderVals() {
    const C = { S: '#2458C6', P: '#B8432A', L: '#157A42', M: '#7047D6', E: '#1B1F1D' };
    const sun = 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z';
    const moon = 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z';
    const ev = (time, title, sub, who, done) => ({ event: true, now: false, time, title, sub, who: who === 'E' ? 'All' : who, color: C[who], op: done ? '0.45' : '1' });
    return {
      cities: [
        { city: 'New York', off: '5 h behind', time: '4:41', icon: moon },
        { city: 'Dubai', off: '4 h ahead', time: '13:41', icon: sun },
        { city: 'Tokyo', off: '9 h ahead', time: '18:41', icon: moon }
      ],
      members: [{ name: 'Sam', color: C.S }, { name: 'Priya', color: C.P }, { name: 'Leo', color: C.L }, { name: 'Maya', color: C.M }],
      today: [
        ev('8:00', 'Parkrun', 'Leo and Sam · done', 'L', true),
        { event: false, now: true },
        ev('10:30', 'Dentist check-up', 'Maya · High St clinic', 'M'),
        ev('13:00', 'Lunch with Nana', 'Priya', 'P'),
        ev('16:15', 'Football practice', 'Leo · bring boots', 'L'),
        ev('19:00', 'Family movie night', 'Everyone', 'E')
      ],
      tomorrow: [
        ev('9:00', 'Farmers market', 'Sam', 'S'),
        ev('11:00', 'Swim lesson', 'Maya · Leisure centre', 'M'),
        ev('14:30', 'Birthday party', 'Leo · Ella turns 8', 'L'),
        ev('18:00', 'Dinner with neighbours', 'Everyone', 'E')
      ],
      items: [
        { name: 'Oat milk', qty: '2', done: false },
        { name: 'Sourdough loaf', qty: '1', done: false },
        { name: 'Bananas', qty: '6', done: false },
        { name: 'Washing-up liquid', qty: '', done: false },
        { name: 'Cheddar', qty: '400 g', done: false },
        { name: 'Eggs', qty: '12', done: true },
        { name: 'Coffee beans', qty: '', done: true }
      ].map((i) => ({ ...i, op: i.done ? '0.5' : '1', deco: i.done ? 'line-through' : 'none', ring: i.done ? '#157A42' : '#A3AAA6', fill: i.done ? '#157A42' : 'transparent' }))
    };
  }
}
