import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 60px 20px 110px; display: flex; flex-direction: column; gap: 22px">
<div style="display: flex; justify-content: space-between; align-items: center">
<div><div style="font-size: 14px; color: #565D59">Our home · Saturday</div><h1 style="margin: 2px 0 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Morning, Sam</h1></div>
<a href="?screen=AppScan" aria-label="Scan a display QR code" style="width: 48px; height: 48px; border-radius: 16px; background: #1B1F1D; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 13v3"></path></svg></a>
</div>

<div style="display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-size: 17px; font-weight: 600">Displays</h2><span style="font-size: 14px; color: #565D59">3 paired</span></div>
<div style="display: flex; gap: 12px; margin-right: -20px; overflow: hidden">
<sc-for list="{{displays}}" as="d" hint-placeholder-count="3">
<a href="?screen=AppDisplay" style="flex: none; width: 168px; text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 20px; padding: 10px; display: flex; flex-direction: column; gap: 10px">
<div style="height: 88px; border-radius: 12px; background: {{d.bg}}; padding: 6px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 2px">
<span style="grid-column: 1 / span 4; grid-row: 1 / span 2; border-radius: 3px; background: {{d.tile}}"></span><span style="grid-column: 5 / span 4; grid-row: 1 / span 2; border-radius: 3px; background: {{d.tile}}"></span><span style="grid-column: 9 / span 4; grid-row: 1 / span 2; border-radius: 3px; background: {{d.tile}}"></span><span style="grid-column: 1 / span 8; grid-row: 3 / span 4; border-radius: 3px; background: {{d.tile}}"></span><span style="grid-column: 9 / span 4; grid-row: 3 / span 4; border-radius: 3px; background: {{d.tile}}"></span>
</div>
<div style="padding: 0 4px 2px"><div style="font-size: 15px; font-weight: 600">{{d.name}}</div><div style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #565D59"><span style="width: 8px; height: 8px; border-radius: 99px; background: {{d.dot}}"></span>{{d.state}}</div></div>
</a>
</sc-for>
</div>
</div>

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
<a href="?screen=AppContent" style="text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 18px; padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; font-size: 14px; font-weight: 600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#157A42" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>Add to list</a>
<a href="?screen=AppContent" style="text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 18px; padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; font-size: 14px; font-weight: 600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2458C6" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"></path></svg>Add event</a>
<a href="?screen=AppRemote" style="text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 18px; padding: 14px 12px; display: flex; flex-direction: column; gap: 10px; font-size: 14px; font-weight: 600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7047D6" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path></svg>Remote</a>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 6px"><h2 style="margin: 0; font-size: 17px; font-weight: 600">Today</h2><span style="font-size: 13px; color: #565D59">On shared displays</span></div>
<sc-for list="{{today}}" as="e" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid #EDEFEB">
<span style="width: 48px; font-family: Sora, sans-serif; font-size: 15px; font-variant-numeric: tabular-nums">{{e.time}}</span>
<span style="flex: 1; font-size: 15px; font-weight: 500">{{e.title}}</span>
<span style="width: 10px; height: 10px; border-radius: 99px; background: {{e.color}}"></span>
</div>
</sc-for>
<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid #EDEFEB; font-size: 15px"><span style="width: 48px; font-family: Sora, sans-serif; color: #157A42">5</span><span style="flex: 1; font-weight: 500">items on Groceries</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></div>
</div>
</div>

<nav aria-label="Main" style="position: absolute; left: 0; right: 0; bottom: 0; height: 84px; box-sizing: border-box; padding: 10px 12px 26px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr))">
<a href="?screen=AppHome" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #1B1F1D; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"></path></svg>Home</a>
<a href="?screen=AppDisplay" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8"></path></svg>Displays</a>
<a href="?screen=AppContent" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg>Content</a>
<a href="?screen=AppHousehold" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"></path></svg>Household</a>
</nav>
</div>`;

export default class extends Sample {
  renderVals() {
    return {
      displays: [
        { name: 'Kitchen TV', state: 'Family hub', dot: '#157A42', bg: '#E6EAE3', tile: '#FFFFFF' },
        { name: 'Hallway iPad', state: 'Garden theme', dot: '#157A42', bg: '#D8E3CF', tile: '#F7F9F3' },
        { name: 'Bedroom TV', state: 'Night clock', dot: '#7047D6', bg: '#111614', tile: '#2A3430' }
      ],
      today: [
        { time: '10:30', title: 'Dentist check-up', color: '#7047D6' },
        { time: '13:00', title: 'Lunch with Nana', color: '#B8432A' },
        { time: '16:15', title: 'Football practice', color: '#157A42' }
      ]
    };
  }
}
