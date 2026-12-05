import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 60px 20px 100px; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Household</h1>
<button type="button" style="height: 40px; padding: 0 12px; border-radius: 99px; border: 1.5px solid #D5DAD4; background: #FFFFFF; font: 600 14px Inter, sans-serif; color: #1B1F1D; display: flex; align-items: center; gap: 6px; cursor: pointer">Our home<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></button>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 4px 16px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding: 10px 0 4px"><span style="font-size: 15px; font-weight: 600">Members</span><a href="?screen=AppPresence" style="font-size: 13px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 4px 0">Who's home</a></div>
<sc-for list="{{members}}" as="m" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB">
<span style="width: 40px; height: 40px; border-radius: 99px; background: {{m.color}}; color: #FFFFFF; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{m.i}}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{m.name}}</span><span style="display: block; font-size: 13px; color: #565D59">{{m.sub}}</span></span>
<span style="font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 99px; background: {{m.roleBg}}; color: {{m.roleFg}}">{{m.role}}</span>
</div>
</sc-for>
<button type="button" style="width: 100%; height: 48px; margin: 4px 0 10px; border-radius: 14px; border: 1.5px dashed #A3AAA6; background: transparent; font: 600 15px Inter, sans-serif; color: #1B1F1D; cursor: pointer">Invite someone</button>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 4px 16px">
<div style="padding: 10px 0 4px; font-size: 15px; font-weight: 600">Widgets in this household</div>
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB"><span style="flex: 1; font-size: 15px">First-party</span><span style="font-size: 14px; color: #565D59">Clock, Calendar, List</span></div>
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB"><span style="flex: 1; font-size: 15px">Third-party</span><span style="font-size: 14px; color: #565D59">Weather by Nimbus</span></div>
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB"><span style="flex: 1; font-size: 15px">Requests</span><span style="font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 99px; background: #FBEFD6; color: #6E4700">Leo asked for Transit</span></div>
</div>
</div>

<nav aria-label="Main" style="position: absolute; left: 0; right: 0; bottom: 0; height: 84px; box-sizing: border-box; padding: 10px 12px 26px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr))">
<a href="?screen=AppHome" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"></path></svg>Home</a>
<a href="?screen=AppDisplay" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8"></path></svg>Displays</a>
<a href="?screen=AppContent" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg>Content</a>
<a href="?screen=AppHousehold" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #1B1F1D; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"></path></svg>Household</a>
</nav>
</div>`;

export default class extends Sample {
  renderVals() {
    const role = (r) => r === 'Owner' ? { roleBg: '#1B1F1D', roleFg: '#FFFFFF' } : r === 'Admin' ? { roleBg: '#E3E9F8', roleFg: '#1E4BA8' } : { roleBg: '#F0F1EE', roleFg: '#3D4440' };
    return {
      members: [
        { name: 'Sam (you)', i: 'S', color: '#2458C6', sub: 'iPhone, iPad', role: 'Owner' },
        { name: 'Priya', i: 'P', color: '#B8432A', sub: 'Pixel 9', role: 'Admin' },
        { name: 'Leo', i: 'L', color: '#157A42', sub: 'iPhone · teen account', role: 'Member' },
        { name: 'Maya', i: 'M', color: '#7047D6', sub: 'Family iPad only', role: 'Viewer' }
      ].map((m) => ({ ...m, ...role(m.role) }))
    };
  }
}
