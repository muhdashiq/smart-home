import { Sample } from '../sample.js';

export const css = `.ctl{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 4px;border-radius:16px;background:#FFFFFF;border:0;font:500 12px Inter,sans-serif;color:#1B1F1D;cursor:pointer}`;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 100px; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppHome" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<a href="?screen=AppSettings" aria-label="Device settings" style="width: 44px; height: 44px; margin-right: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"></path></svg></a>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Kitchen TV</h1><div style="display: flex; align-items: center; gap: 6px; font-size: 14px; color: #565D59; margin-top: 4px"><span style="width: 8px; height: 8px; border-radius: 99px; background: #157A42"></span>Online · Daylight theme · tvOS</div></div>

<div style="border-radius: 18px; background: #1B1F1D; padding: 8px">
<div style="height: 172px; border-radius: 12px; background: #E6EAE3; padding: 7px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px; font-size: 8px">
<span style="grid-column: 1 / span 4; grid-row: 1 / span 2; border-radius: 6px; background: #FFFFFF; padding: 5px; font-family: Sora, sans-serif; font-size: 22px; font-weight: 300">9:41</span>
<span style="grid-column: 5 / span 4; grid-row: 1 / span 2; border-radius: 6px; background: #FFFFFF; padding: 5px; line-height: 1.5">New York 4:41<br>Dubai 13:41<br>Tokyo 18:41</span>
<span style="grid-column: 9 / span 2; grid-row: 1 / span 2; border-radius: 6px; background: #FFFFFF; padding: 5px; font-family: Sora, sans-serif; font-size: 16px; font-weight: 300">8°</span>
<span style="grid-column: 11 / span 2; grid-row: 1 / span 2; border-radius: 6px; background: #B8432A; color: #FFFFFF; padding: 5px; font-family: Sora, sans-serif; font-size: 18px; font-weight: 600">5</span>
<span style="grid-column: 1 / span 8; grid-row: 3 / span 4; border-radius: 6px; background: #FFFFFF; padding: 6px; line-height: 1.7"><strong>Schedule</strong><br>10:30 Dentist check-up<br>13:00 Lunch with Nana<br>16:15 Football practice</span>
<span style="grid-column: 9 / span 4; grid-row: 3 / span 4; border-radius: 6px; background: #FFFFFF; padding: 6px; line-height: 1.7"><strong>Groceries</strong><br>Oat milk<br>Sourdough loaf<br>Bananas</span>
</div>
<div style="display: flex; justify-content: space-between; padding: 8px 4px 0; font-size: 12px; color: #C9D1CC"><a href="?screen=AppRemote" style="color: #FFFFFF; font-weight: 600; text-decoration: none">Open remote</a><span>Family hub · board 1 of 3</span></div>
</div>

<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
<button type="button" class="ctl"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h13l-3-3M20 17H7l3 3"></path></svg>Next board</button>
<button type="button" class="ctl"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"></path></svg>Fullscreen</button>
<button type="button" class="ctl"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7047D6" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path></svg>Night</button>
<button type="button" class="ctl"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2"></path></svg>80%</button>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 6px 16px">
<div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0 6px"><h2 style="margin: 0; font-size: 17px; font-weight: 600">Boards</h2><a href="?screen=AppLayoutPicker" style="font-size: 13px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 6px 0">+ Add boards from layouts</a></div>
<sc-for list="{{boards}}" as="b" hint-placeholder-count="3">
<a href="?screen=AppBoardEditor" style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB; text-decoration: none; color: #1B1F1D">
<span style="width: 40px; height: 26px; border-radius: 6px; background: {{b.bg}}"></span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{b.name}}</span><span style="display: block; font-size: 13px; color: #565D59">{{b.sub}}</span></span>
<span style="font-size: 12px; font-weight: 600; color: {{b.tagc}}">{{b.tag}}</span>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
</a>
</sc-for>
</div>
</div>

<nav aria-label="Main" style="position: absolute; left: 0; right: 0; bottom: 0; height: 84px; box-sizing: border-box; padding: 10px 12px 26px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr))">
<a href="?screen=AppHome" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"></path></svg>Home</a>
<a href="?screen=AppDisplay" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #1B1F1D; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8"></path></svg>Displays</a>
<a href="?screen=AppContent" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg>Content</a>
<a href="?screen=AppHousehold" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"></path></svg>Household</a>
</nav>
</div>`;

export default class extends Sample {
  renderVals() {
    return {
      boards: [
        { name: 'Family hub', sub: '6 widgets · all day', tag: 'Showing', tagc: '#157A42', bg: '#E6EAE3' },
        { name: 'Morning', sub: 'Schedule 6 to 9 AM', tag: '', tagc: '#565D59', bg: '#F0D9CF' },
        { name: 'Ambient', sub: 'Fullscreen clock · after 10 PM', tag: '', tagc: '#565D59', bg: '#111614' }
      ]
    };
  }
}
