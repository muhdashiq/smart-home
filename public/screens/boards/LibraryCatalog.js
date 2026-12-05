import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 1440px; box-sizing: border-box; padding: 64px; background: #EEF0EB; color: #1B1F1D; font-family: Inter, sans-serif; display: flex; flex-direction: column; gap: 36px">
<header style="display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; flex-wrap: wrap">
<div style="max-width: 820px"><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 44px; font-weight: 600; letter-spacing: -0.02em">Widget catalog</h1>
<p style="margin: 8px 0 0; font-size: 17px; color: #565D59">64 widgets in 18 categories. 23 first-party widgets ship in v1; the rest arrive in monthly drops, and partner widgets join from phase 2.</p></div>
<div style="display: flex; gap: 8px; flex-wrap: wrap; font-size: 13px">
<span style="padding: 6px 10px; border-radius: 99px; background: #E5F4E4; color: #0F5A30; font-weight: 600">v1 · 23</span>
<span style="padding: 6px 10px; border-radius: 99px; background: #E3E9F8; color: #1E3E80; font-weight: 600">Phase 2 · 31</span>
<span style="padding: 6px 10px; border-radius: 99px; background: #E6E9E3; color: #3D4440; font-weight: 600">Phase 3 · 10</span>
<span style="padding: 6px 10px; border-radius: 99px; background: #FFFFFF; color: #3D4440">Kids' displays hide money, media, news</span>
</div>
</header>
<div style="column-count: 3; column-gap: 28px">
<sc-for list="{{cats}}" as="c" hint-placeholder-count="18">
<section style="break-inside: avoid; background: #FFFFFF; border-radius: 20px; padding: 16px 18px 8px; margin-bottom: 20px">
<div style="display: flex; align-items: center; gap: 10px; padding-bottom: 8px">
<span style="width: 10px; height: 22px; border-radius: 4px; background: {{c.color}}"></span>
<span style="flex: 1; font-family: Sora, sans-serif; font-size: 18px; font-weight: 600">{{c.name}}</span>
<span style="font-size: 13px; color: #565D59">{{c.note}}</span>
</div>
<sc-for list="{{c.items}}" as="w" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid #EDEFEB">
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{w.name}}</span><span style="display: block; font-size: 13px; color: #565D59">{{w.shows}}</span></span>
<span style="font-size: 12px; color: #3D4440; white-space: nowrap">{{w.sizes}}</span>
<span style="width: 58px; text-align: center; font-size: 11px; font-weight: 600; padding: 3px 0; border-radius: 99px; background: {{w.bg}}; color: {{w.fg}}">{{w.phase}}</span>
</div>
</sc-for>
</section>
</sc-for>
</div>
</div>`;

export default class extends Sample {
  renderVals() {
    const P = { v1: ['v1', '#E5F4E4', '#0F5A30'], 2: ['Phase 2', '#E3E9F8', '#1E3E80'], 3: ['Phase 3', '#E6E9E3', '#3D4440'] };
    const raw = [
      ['Time and date', '#2458C6', 0, [['Clock', 'Time in four styles, with cities', 'S–F', 'v1'], ['World clock', 'Up to 6 cities, day or night', 'M W L', 'v1'], ['Countdown', 'Days until holidays and trips', 'S M W', 'v1'], ['Timers', 'Kitchen and focus timers', 'S M XL F', 'v1'], ['Sun and moon', 'Sunrise, sunset, moon phase', 'S M W', 'v1']]],
      ['Calendar and planning', '#B8432A', 0, [['Calendar', 'Date, month or schedule', 'S–F', 'v1'], ['Birthdays', 'Upcoming birthdays', 'S M L', 'v1'], ['Meal plan', 'Dinners and who cooks', 'M L XL', 'v1'], ['Bin day', 'Next collection and bin', 'S M', 'v1'], ['Family availability', 'Who is busy or free now', 'M W', 2]]],
      ['Lists and tasks', '#157A42', 0, [['Lists', 'To-do, shopping, simple, chores', 'S–F', 'v1'], ['Chores and rewards', 'Chores with points per child', 'M L XL', 'v1'], ['Note board', 'Typed or handwritten notes', 'S M W L', 'v1'], ['Habit tracker', 'Daily streaks', 'S M L', 2]]],
      ['Family and home', '#8A5A00', 0, [['Guest Wi-Fi', 'QR code to join the network', 'S M', 'v1'], ['Routines', 'Morning or bedtime steps', 'L XL', 'v1'], ['Who’s home', 'Family at home, opt-in', 'S M W', 'v1'], ['Parcels', 'Deliveries expected today', 'M W', 2]]],
      ['Kids and school', '#6A44C9', 0, [['Word of the day', 'Word, meaning, example', 'S M W', 'v1'], ['School timetable', 'Today’s lessons per child', 'L XL', 2], ['Homework', 'What’s due and when', 'M L', 2], ['Reading log', 'Minutes read, books finished', 'M L', 2]]],
      ['Food and kitchen', '#C2335E', 0, [['Cooking mode', 'Recipe steps with timers', 'L XL F', 2], ['Pantry and use-by', 'Food to use soon', 'M L', 2]]],
      ['Weather and outdoors', '#1E7FA8', 0, [['Weather', 'Now, hourly, 7 days', 'S–F', 'v1'], ['Rain radar', 'Animated rain map', 'L XL F', 2], ['Air, pollen and UV', 'Air quality, pollen, UV', 'S M', 2]]],
      ['Travel and commute', '#4B4FD1', 0, [['Transit departures', 'Next buses and trains', 'M W L', 2], ['Commute time', 'Drive or cycle time', 'S M W', 2], ['Flight tracker', 'A family member’s flight', 'M W', 3], ['Car and EV', 'Charge, range, ready-by', 'S M', 3]]],
      ['Health and wellbeing', '#157A6E', 0, [['Breathe', 'Guided breathing animation', 'M F', 'v1'], ['Water intake', 'Glasses today per person', 'S M', 2], ['Medication reminders', 'Taken or due, never named', 'S M', 2], ['Family activity', 'Steps or active minutes', 'M L', 3]]],
      ['Money and bills', '#5C635F', 1, [['Bills due', 'Upcoming bills, no bank link', 'M L', 2], ['Savings goal', 'Progress to a family goal', 'S M W', 2], ['Pocket money', 'Children’s balances', 'S M', 3]]],
      ['Smart home and energy', '#C98A0B', 0, [['Home status', 'Lights, locks, doors', 'S M L', 2], ['Thermostat', 'Indoor and target temperature', 'S M', 2], ['Energy and solar', 'Use, solar, cheapest hours', 'M W L', 2], ['Appliances', 'Washer and dryer finish times', 'S M', 3], ['Doorbell snapshot', 'Last ring as a still image', 'M L', 3]]],
      ['Media and entertainment', '#A23A9E', 1, [['Now playing', 'What’s playing in the house', 'M W', 2], ['What’s on tonight', 'TV guide picks', 'M L', 3], ['Movie night', 'Watchlist with a family vote', 'L XL', 3]]],
      ['Photos and memories', '#D9622B', 0, [['Photo frame', 'Album slideshow', 'S–F', 'v1'], ['Kids’ art wall', 'Drawings as a collage', 'L XL F', 'v1'], ['On this day', 'Photos from past years', 'M L', 2]]],
      ['News and sport', '#1B1F1D', 1, [['Headlines', 'Top stories from chosen sources', 'W L', 2], ['Sports scores', 'Favourite teams, live', 'S M W', 2], ['Local events', 'What’s on nearby', 'M L', 3]]],
      ['Learning and fun', '#2E6B3F', 0, [['Quote or fact of the day', 'A short quote or fact', 'S M W', 'v1'], ['Daily puzzle', 'Riddle, answer at 6 PM', 'M W', 2], ['Language practice', 'Phrase of the day', 'S M', 2], ['Night sky', 'Space station passes, planets', 'M L', 3]]],
      ['Faith and culture', '#8B5E3C', 0, [['Prayer times', 'Today’s times, next highlighted', 'S M W', 'v1'], ['Festival countdowns', 'Diwali, Eid, Christmas, Lunar New Year', 'S M F', 'v1'], ['Religious calendars', 'Hijri, Hebrew or Hindu date', 'S M L', 2]]],
      ['Pets and plants', '#4F7A28', 0, [['Pet care', 'Fed and walked, vet dates', 'S M', 2], ['Plant care', 'Watering schedule', 'S M', 2]]],
      ['Seasonal and celebrations', '#B8432A', 0, [['Advent calendar', 'A door to open each day', 'L XL', 2], ['Birthday mode', 'Full-screen celebration', 'F', 2], ['Seasonal scenes', 'Slow ambient art', 'F', 2]]]
    ];
    return {
      cats: raw.map((c) => {
        const now = c[3].filter((w) => w[3] === 'v1').length;
        return { name: c[0], color: c[1], note: (c[2] ? 'Hidden for kids · ' : '') + c[3].length + (now ? ' · ' + now + ' in v1' : ''), items: c[3].map((w) => { const p = P[w[3]]; return { name: w[0], shows: w[1], sizes: w[2], phase: p[0], bg: p[1], fg: p[2] }; }) };
      })
    };
  }
}
