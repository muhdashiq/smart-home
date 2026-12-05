import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 820px; height: 1180px; box-sizing: border-box; padding: 32px; background: {{t.bg}}; color: {{t.ink}}; font-family: Inter, sans-serif; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); gap: 16px">
<sc-for list="{{slots}}" as="s" hint-placeholder-count="6">
<section style="grid-column: {{s.col}}; grid-row: {{s.row}}; background: {{s.bg}}; color: {{s.fg}}; border-radius: 24px; padding: {{s.pad}}; box-sizing: border-box; display: flex; flex-direction: column; justify-content: {{s.justify}}; align-items: {{s.align}}; gap: 10px; min-width: 0; min-height: 0; overflow: hidden">

<sc-if value="{{s.isClock}}" hint-placeholder-val="{{ true }}">
<div style="font-size: 14px; font-weight: 600; color: {{s.muted}}">{{s.label}}</div>
<div style="font-family: Sora, sans-serif; font-weight: {{s.wt}}; font-size: {{s.fs}}; line-height: 0.9; letter-spacing: -0.04em; font-variant-numeric: tabular-nums; color: {{s.timeC}}">{{s.time}}</div>
<div style="font-size: 15px; color: {{s.muted}}">{{s.sub}}</div>
</sc-if>

<sc-if value="{{s.isDate}}" hint-placeholder-val="{{ false }}">
<div style="font-size: 14px; font-weight: 600">December</div>
<div style="font-family: Sora, sans-serif; font-size: 80px; font-weight: 600; line-height: 0.85; letter-spacing: -0.04em">5</div>
<div style="font-size: 15px; font-weight: 500">Saturday · Week 49</div>
</sc-if>

<sc-if value="{{s.isWeather}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 600; color: {{s.muted}}">Weather</span><span style="font-size: 11px; font-weight: 600; padding: 3px 7px; border-radius: 99px; background: {{s.line}}">3P</span></div>
<div style="display: flex; align-items: flex-end; gap: 14px"><span style="font-family: Sora, sans-serif; font-weight: 300; font-size: {{s.fs}}; line-height: 1">8°</span><span style="font-size: 15px; padding-bottom: 6px">Rain at 4 PM</span></div>
<div style="display: flex; gap: 22px; font-size: 13px; color: {{s.muted}}"><sc-for list="{{s.fc}}" as="f" hint-placeholder-count="0"><span>{{f}}</span></sc-for></div>
</sc-if>

<sc-if value="{{s.isCities}}" hint-placeholder-val="{{ false }}">
<div style="font-size: 14px; font-weight: 600; color: {{s.muted}}">World clock</div>
<sc-for list="{{s.rows}}" as="c" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 2px 0; border-top: 1px solid {{s.line}}"><span style="flex: 1; line-height: 1.2"><span style="display: block; font-size: 16px; font-weight: 600">{{c.city}}</span><span style="display: block; font-size: 13px; color: {{s.muted}}">{{c.off}}</span></span><span style="font-family: Sora, sans-serif; font-size: 26px; line-height: 1">{{c.time}}</span></div>
</sc-for>
</sc-if>

<sc-if value="{{s.isSchedule}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Schedule</span><span style="font-size: 13px; color: {{s.muted}}">Family calendar · shared</span></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px">
<sc-for list="{{s.columns}}" as="col" hint-placeholder-count="2">
<div style="display: flex; flex-direction: column; min-width: 0">
<div style="font-size: 14px; font-weight: 600; color: {{s.muted}}; padding-bottom: 4px">{{col.title}}</div>
<sc-for list="{{col.events}}" as="e" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 10px; padding: 7px 0; border-top: 1px solid {{s.line}}; opacity: {{e.op}}">
<span style="width: 46px; flex: none; font-family: Sora, sans-serif; font-size: 15px; font-variant-numeric: tabular-nums">{{e.time}}</span>
<span style="flex: 1; min-width: 0; line-height: 1.3"><span style="display: block; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{e.title}}</span><span style="display: block; font-size: 13px; color: {{s.muted}}">{{e.who}}</span></span>
<span style="width: 10px; height: 10px; border-radius: 99px; background: {{e.c}}; flex: none"></span>
</div>
</sc-for>
</div>
</sc-for>
</div>
</sc-if>

<sc-if value="{{s.isList}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">{{s.title}}</span><span style="font-size: 13px; color: {{s.muted}}">{{s.sub}}</span></div>
<div style="display: grid; grid-template-columns: repeat({{s.cols}}, minmax(0, 1fr)); column-gap: 24px">
<sc-for list="{{s.items}}" as="i" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 12px; padding: 7px 0; border-top: 1px solid {{s.line}}; opacity: {{i.op}}">
<span style="width: 20px; height: 20px; flex: none; border-radius: {{s.box}}; border: 2px solid {{i.ring}}; background: {{i.fill}}; box-sizing: border-box"></span>
<span style="flex: 1; min-width: 0; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-decoration: {{i.deco}}">{{i.name}}</span>
<span style="font-size: 13px; color: {{s.muted}}">{{i.qty}}</span>
<span style="width: 8px; height: 8px; border-radius: 99px; background: {{i.dot}}; flex: none"></span>
</div>
</sc-for>
</div>
</sc-if>

<sc-if value="{{s.isPerson}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; align-items: center; gap: 18px">
<span style="width: 64px; height: 64px; flex: none; border-radius: 99px; background: {{s.pc}}; color: {{s.pfg}}; font-family: Sora, sans-serif; font-size: 26px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{s.initial}}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">{{s.name}}</span><span style="display: block; font-size: 14px; color: {{s.muted}}">{{s.role}}</span></span>
<span style="width: 260px; flex: none; display: flex; flex-direction: column; gap: 6px; font-size: 15px">
<span><span style="color: {{s.muted}}">Next </span><strong style="font-weight: 600">{{s.next}}</strong></span>
<span><span style="color: {{s.muted}}">To do </span><strong style="font-weight: 600">{{s.todo}}</strong></span>
</span>
</div>
</sc-if>

<sc-if value="{{s.isPhoto}}" hint-placeholder-val="{{ false }}">
<div style="padding: 18px 22px; display: flex; justify-content: space-between; align-items: flex-end; width: 100%; box-sizing: border-box; color: #FFFFFF"><span><span style="display: block; font-size: 13px; font-weight: 600; opacity: 0.85">Photo frame</span><span style="display: block; font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">Family album · 24 photos</span></span><span style="font-size: 13px; opacity: 0.85">Changes every 5 min</span></div>
</sc-if>

<sc-if value="{{s.isStat}}" hint-placeholder-val="{{ false }}">
<div style="font-size: 14px; font-weight: 600; color: {{s.muted}}">{{s.label}}</div>
<div style="font-family: Sora, sans-serif; font-size: 40px; font-weight: 600; line-height: 1; color: {{s.valC}}">{{s.value}}</div>
<div style="font-size: 14px; color: {{s.muted}}">{{s.sub}}</div>
</sc-if>

<sc-if value="{{s.isTimer}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; flex-direction: {{s.dir}}; align-items: center; gap: {{s.gap}}">
<svg width="{{s.ring}}" height="{{s.ring}}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="{{s.line}}" stroke-width="8"></circle><circle cx="50" cy="50" r="44" fill="none" stroke="{{s.accent}}" stroke-width="8" stroke-linecap="round" stroke-dasharray="{{s.dash}}" transform="rotate(-90 50 50)"></circle></svg>
<span style="display: flex; flex-direction: column; gap: 4px; text-align: {{s.talign}}"><span style="font-size: 14px; font-weight: 600; color: {{s.muted}}">{{s.label}}</span><span style="font-family: Sora, sans-serif; font-size: {{s.fs}}; font-weight: 300; line-height: 1; font-variant-numeric: tabular-nums">{{s.time}}</span><span style="font-size: 14px; color: {{s.muted}}">{{s.sub}}</span></span>
</div>
</sc-if>

<sc-if value="{{s.isMonth}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">December 2026</span><span style="font-size: 13px; color: {{s.muted}}">Calendar mode</span></div>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; font-size: 12px; font-weight: 600; color: {{s.muted}}"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); grid-auto-rows: 48px; gap: 2px">
<sc-for list="{{s.days}}" as="d" hint-placeholder-count="35"><span style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border-radius: 14px; background: {{d.bg}}; color: {{d.fg}}; opacity: {{d.op}}; font-family: Sora, sans-serif; font-size: 16px; font-weight: {{d.wt}}">{{d.n}}<span style="width: 6px; height: 6px; border-radius: 99px; background: {{d.dot}}"></span></span></sc-for>
</div>
</sc-if>

<sc-if value="{{s.isTimeline}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 14px; font-weight: 600; color: {{s.muted}}">Today</span><span style="font-size: 13px; color: {{s.muted}}">Schedule · wide</span></div>
<div style="position: relative; flex: 1; margin: 0 20px">
<div style="position: absolute; left: 0; right: 0; top: 18px; height: 1px; background: {{s.line}}"></div>
<sc-for list="{{s.hours}}" as="h" hint-placeholder-count="6"><span style="position: absolute; top: 0; left: {{h.x}}; transform: translateX(-50%); font-size: 12px; color: {{s.muted}}; white-space: nowrap">{{h.t}}</span></sc-for>
<sc-for list="{{s.events}}" as="e" hint-placeholder-count="5">
<div style="position: absolute; top: 28px; left: {{e.x}}; width: {{e.w}}; height: 24px; border-radius: 8px; background: {{e.c}}; opacity: {{e.op}}"></div>
<div style="position: absolute; top: 60px; left: {{e.x}}; font-size: 14px; font-weight: 600; white-space: nowrap; opacity: {{e.op}}">{{e.t}}<span style="display: block; font-size: 12px; font-weight: 400; color: {{s.muted}}">{{e.time}}</span></div>
</sc-for>
<div style="position: absolute; top: 22px; bottom: 6px; left: 17.9%; width: 2px; border-radius: 2px; background: {{s.accent}}"></div>
</div>
</sc-if>

<sc-if value="{{s.isNote}}" hint-placeholder-val="{{ false }}">
<div style="font-size: 14px; font-weight: 600; color: {{s.muted}}">Note from Priya · shared</div>
<div style="font-family: Sora, sans-serif; font-size: 26px; line-height: 1.3">Swim kit is in the car. Leo's boots are by the back door.</div>
</sc-if>

<sc-if value="{{s.isTransit}}" hint-placeholder-val="{{ false }}">
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 14px; font-weight: 600; color: {{s.muted}}">Transit · nearby stops</span><span style="font-size: 11px; font-weight: 600; padding: 3px 7px; border-radius: 99px; background: {{s.line}}">3P</span></div>
<sc-for list="{{s.rows}}" as="r" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 14px; padding: 3px 0; border-top: 1px solid {{s.line}}"><span style="min-width: 44px; text-align: center; padding: 4px 8px; border-radius: 8px; background: {{s.accent}}; color: {{s.onAccent}}; font-size: 14px; font-weight: 600">{{r.line}}</span><span style="flex: 1; font-size: 16px">{{r.to}}</span><span style="font-family: Sora, sans-serif; font-size: 18px">{{r.times}}</span></div>
</sc-for>
</sc-if>

</section>
</sc-for>
</div>`;

export default class extends Sample {
  renderVals() {
    const TH = {
      Daylight: ['#E6EAE3', '#FFFFFF', '#1B1F1D', '#565D59', '#B8432A', '#FFFFFF', '#EDEFEB', 0],
      Sand: ['#ECE3D2', '#FBF7EF', '#231C12', '#5E5240', '#8A5A00', '#FFFFFF', '#EFE6D6', 0],
      Sky: ['#DCE6F2', '#F6F9FD', '#14202E', '#4A5A6E', '#2458C6', '#FFFFFF', '#E3EAF3', 0],
      Lavender: ['#E4DFF2', '#F8F6FD', '#1E1830', '#574F6E', '#6A44C9', '#FFFFFF', '#EAE5F5', 0],
      Blush: ['#F2DEDC', '#FFF7F6', '#2A1716', '#6B4A47', '#A23A4E', '#FFFFFF', '#F3E3E1', 0],
      Graphite: ['#18191B', '#26282B', '#F2F2F2', '#B4B7BC', '#F2C14E', '#18191B', '#33363A', 1],
      Forest: ['#0F1A13', '#1B2B20', '#E7F2EA', '#A7BFAE', '#7FD49A', '#0F1A13', '#2A3E30', 1],
      Plum: ['#1C1020', '#2B1A31', '#F3E9F6', '#C6B2CD', '#E59AF0', '#1C1020', '#3D2745', 1],
      Ocean: ['#0E1A2B', '#182A40', '#E8F0FA', '#A9BCD4', '#5CB8FF', '#0E1A2B', '#22385A', 1],
      Midnight: ['#111614', '#1E2623', '#EEF2EF', '#9AA5A0', '#FF8A5B', '#111614', '#2A3430', 1]
    };
    const LAY = {
      familyhub: ['Daylight', [['clock', 'M', 0, 0, { label: 'Home · Saturday 5 December', sub: 'Sunset 3:53 PM' }], ['weather', 'S', 4, 0], ['cities', 'M', 0, 2], ['date', 'S', 4, 2], ['schedule', 'XL', 0, 4], ['list', 'W', 0, 8, { list: 'groceries' }]]],
      kitchen: ['Sand', [['clock', 'M', 0, 0, { label: 'Kitchen · Saturday', sub: '8° · rain at 4 PM' }], ['date', 'S', 4, 0], ['schedule', 'XL', 0, 2], ['list', 'L', 0, 6, { list: 'groceries' }], ['stat', 'S', 4, 6, { label: 'Tonight', value: 'Pizza', sub: 'Sam is cooking' }], ['timer', 'S', 4, 8, { label: 'Oven', time: '12:00', sub: 'of 25 min', p: 0.52 }]]],
      morning: ['Sky', [['timeline', 'W', 0, 0], ['clock', 'M', 0, 2, { label: 'Hallway · Saturday', sub: 'Leave by 8:15' }], ['weather', 'S', 4, 2], ['list', 'L', 0, 4, { list: 'grab' }], ['stat', 'S', 4, 4, { label: 'School run', value: '8:15', sub: 'Sam drives' }], ['stat', 'S', 4, 6, { label: 'Pickup', value: '3:15', sub: 'Priya' }], ['list', 'W', 0, 8, { list: 'chores' }]]],
      bigpicture: ['Lavender', [['schedule', 'XL', 0, 0], ['clock', 'M', 0, 4, { label: 'Family room · Saturday', sub: 'Sunset 3:53 PM' }], ['weather', 'S', 4, 4], ['stat', 'S', 0, 6, { label: 'Groceries', value: '5', sub: 'to get' }], ['stat', 'S', 2, 6, { label: 'Chores', value: '3/8', sub: 'done this week' }], ['stat', 'S', 4, 6, { label: 'Bin day', value: 'Mon', sub: 'Recycling' }], ['stat', 'S', 0, 8, { label: 'Next up', value: '10:30', sub: 'Dentist' }], ['stat', 'S', 2, 8, { label: 'Rain', value: '4 PM', sub: 'Take a coat' }], ['stat', 'S', 4, 8, { label: 'Nana visits', value: 'Thu', sub: 'Staying 2 nights' }]]],
      perperson: ['Blush', [['clock', 'M', 0, 0, { label: 'Our home · Saturday', sub: '8° · rain at 4 PM' }], ['date', 'S', 4, 0], ['person', 'W', 0, 2, { who: 'S' }], ['person', 'W', 0, 4, { who: 'P' }], ['person', 'W', 0, 6, { who: 'L' }], ['list', 'W', 0, 8, { list: 'groceries' }]]],
      strips: ['Graphite', [['timeline', 'W', 0, 0], ['transit', 'W', 0, 2], ['weather', 'W', 0, 4], ['clock', 'M', 0, 6, { label: 'Office · Saturday', sub: 'Focus until 11:00' }], ['date', 'S', 4, 6], ['cities', 'M', 0, 8], ['timer', 'S', 4, 8, { label: 'Focus', time: '18:20', sub: 'of 25 min', p: 0.27 }]]],
      tiles: ['Forest', [['note', 'W', 0, 0]].concat([
        ['Groceries', '5', 'to get'], ['Chores', '3/8', 'done'], ['Bin day', 'Mon', 'Recycling'], ['Next up', '10:30', 'Dentist'], ['Rain', '4 PM', 'Take a coat'], ['Laundry', '40m', 'Left in cycle'],
        ['Parcel', 'Today', 'Before 6 PM'], ['Plants', 'Wed', 'Water'], ['Pickup', '3:15', 'Priya'], ['Nana', 'Thu', 'Visiting'], ['Library', 'Tue', 'Books due'], ['Football', '4:15', 'Leo']
      ].map((x, i) => ['stat', 'S', (i % 3) * 2, 2 + Math.floor(i / 3) * 2, { label: x[0], value: x[1], sub: x[2] }]))],
      photo: ['Plum', [['photo', 'XL', 0, 0], ['list', 'L', 0, 4, { list: 'groceries' }], ['clock', 'S', 4, 4, { label: 'Saturday', sub: '' }], ['weather', 'S', 4, 6], ['date', 'S', 0, 8], ['stat', 'S', 2, 8, { label: 'Next up', value: '10:30', sub: 'Dentist' }], ['stat', 'S', 4, 8, { label: 'Chores', value: '3/8', sub: 'done' }]]],
      study: ['Ocean', [['timer', 'XL', 0, 0, { label: 'Focus timer', time: '18:20', sub: 'Left of 25 min · started from the Companion app', p: 0.27 }], ['month', 'L', 0, 4], ['clock', 'S', 4, 4, { label: 'Saturday', sub: '' }], ['stat', 'S', 4, 6, { label: 'Homework', value: '2', sub: 'left today' }], ['list', 'W', 0, 8, { list: 'todo' }]]],
      ambient: ['Midnight', [['clock', 'F', 0, 0, { label: 'Saturday 5 December', sub: 'Alarm 6:45 AM · Tomorrow: Farmers market at 9:00' }]]]
    };
    const key = LAY[this.props.layout] ? this.props.layout : 'familyhub';
    const th = TH[LAY[key][0]];
    const T = { bg: th[0], surface: th[1], ink: th[2], muted: th[3], accent: th[4], onAccent: th[5], line: th[6], dark: th[7] === 1 };
    const MC = T.dark ? { S: '#6EA0FF', P: '#FF8A6B', L: '#5FD08E', M: '#B79BFF', E: T.ink } : { S: '#2458C6', P: '#B8432A', L: '#157A42', M: '#7047D6', E: T.ink };
    const D = { S: [2, 2], M: [4, 2], L: [4, 4], W: [6, 2], XL: [6, 4], F: [6, 10] };
    const ev = (time, title, who, w, done) => ({ time, title, who, c: MC[w], op: done ? '0.45' : '1' });
    const LISTS = {
      groceries: { title: 'Groceries', sub: 'Shared · 5 to get', box: '99px', items: [['Oat milk', '2'], ['Sourdough loaf', '1'], ['Bananas', '6'], ['Tortillas', '8'], ['Cheddar', '400 g'], ['Eggs', '12', 1], ['Coffee beans', '', 1]] },
      grab: { title: 'Grab and go', sub: 'Shared · 4 left', box: '99px', items: [['Swim kit', '', 0, 'M'], ['Library books', '', 0, 'L'], ['Football boots', '', 0, 'L'], ['Packed lunches', '2', 0, 'P'], ['Keys and wallet', '', 1, 'S']] },
      chores: { title: 'Chores', sub: '3 of 8 done', box: '6px', items: [['Clean the bathroom', 'Sat', 0, 'P'], ['Walk the dog', '6 PM', 0, 'L'], ['Change bed sheets', 'Sun', 0, 'M'], ['Wash the car', 'Sun', 0, 'S']] },
      todo: { title: 'To-dos', sub: 'Leo · 2 left', box: '6px', items: [['Maths worksheet', 'Mon', 0], ['Read chapter 4', 'Tue', 0], ['Science poster', 'Fri', 1], ['Spelling test', 'Wed', 1]] }
    };
    const PEOPLE = { S: ['Sam', 'Owner', 'Farmers market · Sun 9:00', 'Wash the car'], P: ['Priya', 'Admin', 'Lunch with Nana · 1:00', 'Clean the bathroom'], L: ['Leo', 'Member', 'Football practice · 4:15', 'Walk the dog'] };
    const days = [];
    for (let i = 0; i < 35; i++) {
      const n = i === 0 ? 30 : i <= 31 ? i : i - 31, inM = i >= 1 && i <= 31, today = inM && n === 5;
      days.push({ n, bg: today ? T.accent : 'transparent', fg: today ? T.onAccent : T.ink, wt: today ? '600' : '400', op: inM ? '1' : '0.35', dot: inM && [5, 6, 9, 12, 18, 24, 25, 31].indexOf(n) > -1 ? (today ? T.onAccent : T.accent) : 'transparent' });
    }
    const pos = (a, b) => ({ x: ((a - 7) / 15 * 100).toFixed(2) + '%', w: ((b - a) / 15 * 100).toFixed(2) + '%' });
    const flags = ['Clock', 'Date', 'Weather', 'Cities', 'Schedule', 'List', 'Person', 'Photo', 'Stat', 'Timer', 'Month', 'Timeline', 'Note', 'Transit'];
    const slots = LAY[key][1].map((x) => {
      const kind = x[0], size = x[1], d = D[size], o = x[4] || {};
      const s = { col: (x[2] + 1) + ' / span ' + d[0], row: (x[3] + 1) + ' / span ' + d[1], bg: T.surface, fg: T.ink, muted: T.muted, line: T.line, accent: T.accent, onAccent: T.onAccent, pad: '20px 22px', justify: 'flex-start', align: 'stretch' };
      flags.forEach((f) => { s['is' + f] = f.toLowerCase() === kind; });
      if (kind === 'clock') {
        Object.assign(s, { label: o.label, sub: o.sub, time: '9:41', wt: '300', timeC: T.ink, fs: { S: '64px', M: '96px', F: '230px' }[size], justify: 'space-between' });
        if (size === 'F') Object.assign(s, { bg: T.bg, justify: 'center', align: 'center', time: '11:42', wt: '200', timeC: T.accent, muted: T.muted });
      }
      if (kind === 'date') Object.assign(s, { bg: T.accent, fg: T.onAccent, justify: 'space-between' });
      if (kind === 'weather') Object.assign(s, { fs: size === 'W' ? '72px' : '56px', fc: size === 'W' ? ['9 AM 7°', '12 PM 9°', '3 PM 9°', '6 PM 6°', '9 PM 4°'] : [], justify: 'space-between' });
      if (kind === 'cities') s.rows = [['New York', '5 h behind', '4:41'], ['Dubai', '4 h ahead', '13:41'], ['Tokyo', '9 h ahead', '18:41']].map((c) => ({ city: c[0], off: c[1], time: c[2] }));
      if (kind === 'cities') s.justify = 'space-between';
      if (kind === 'schedule') s.columns = [
        { title: 'Today', events: [ev('8:00', 'Parkrun', 'Leo and Sam · done', 'L', true), ev('10:30', 'Dentist check-up', 'Maya', 'M'), ev('13:00', 'Lunch with Nana', 'Priya', 'P'), ev('16:15', 'Football practice', 'Leo', 'L'), ev('19:00', 'Movie night', 'Everyone', 'E')] },
        { title: 'Tomorrow', events: [ev('9:00', 'Farmers market', 'Sam', 'S'), ev('11:00', 'Swim lesson', 'Maya', 'M'), ev('14:30', 'Birthday party', 'Leo', 'L'), ev('18:00', 'Dinner with neighbours', 'Everyone', 'E')] }
      ];
      if (kind === 'list') {
        const L = LISTS[o.list], wide = size === 'W';
        const its = wide ? L.items.slice(0, 4) : L.items;
        Object.assign(s, { title: L.title, sub: L.sub, box: L.box, cols: wide ? 2 : 1, items: its.map((i) => ({ name: i[0], qty: i[1], op: i[2] ? '0.5' : '1', deco: i[2] ? 'line-through' : 'none', ring: i[2] ? T.accent : T.muted, fill: i[2] ? T.accent : 'transparent', dot: i[3] ? MC[i[3]] : 'transparent' })) });
      }
      if (kind === 'person') { const p = PEOPLE[o.who]; Object.assign(s, { name: p[0], role: p[1], next: p[2], todo: p[3], initial: p[0][0], pc: MC[o.who], pfg: T.dark ? T.bg : '#FFFFFF', justify: 'center' }); }
      if (kind === 'photo') Object.assign(s, { pad: '0', justify: 'flex-end', bg: T.dark ? 'radial-gradient(circle at 25% 30%, #E59AF0 0%, #7A3F8F 35%, transparent 60%), radial-gradient(circle at 80% 70%, #FF9A6B 0%, #8C3B4B 40%, transparent 70%), #2B1A31' : 'linear-gradient(135deg, #C9D8E8, #E8D5C4)' });
      if (kind === 'stat') Object.assign(s, { label: o.label, value: o.value, sub: o.sub, valC: T.accent, justify: 'space-between' });
      if (kind === 'timer') {
        const big = size === 'XL', r = big ? 240 : 84;
        Object.assign(s, { label: o.label, time: o.time, sub: o.sub, ring: r, dash: (276.5 * o.p).toFixed(1) + ' 276.5', dir: big ? 'row' : 'row', gap: big ? '40px' : '12px', fs: big ? '88px' : '24px', talign: 'left', justify: 'center' });
        if (!big) Object.assign(s, { label: o.label, sub: '' });
      }
      if (kind === 'month') s.days = days;
      if (kind === 'timeline') Object.assign(s, { hours: [7, 10, 13, 16, 19, 22].map((h) => ({ t: (h > 12 ? h - 12 : h) + (h >= 12 ? ' PM' : ' AM'), x: ((h - 7) / 15 * 100).toFixed(2) + '%' })), events: [['Parkrun', '8:00', 8, 9, 'L', 1], ['Dentist', '10:30', 10.5, 11.5, 'M'], ['Lunch with Nana', '1:00', 13, 14.5, 'P'], ['Football', '4:15', 16.25, 17.5, 'L'], ['Movie night', '7:00', 19, 21, 'E']].map((e) => ({ t: e[0], time: e[1], c: MC[e[4]], op: e[5] ? '0.45' : '1', ...pos(e[2], e[3]) })) });
      if (kind === 'note') Object.assign(s, { bg: T.accent, fg: T.onAccent, muted: T.onAccent, justify: 'space-between' });
      if (kind === 'transit') s.rows = [['24', 'City centre', '4 · 19 min'], ['7', 'Riverside', '11 · 26 min'], ['Rail', 'Central station', '12 · 32 min']].map((r) => ({ line: r[0], to: r[1], times: r[2] }));
      return s;
    });
    return { t: T, slots };
  }
}
