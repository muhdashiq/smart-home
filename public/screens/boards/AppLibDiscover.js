import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppFillSlots" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 99px; background: #FFFFFF; display: flex; align-items: center; gap: 6px">Filling Kitchen TV · block 3 · L <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></span>
</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Widget library</h1>
<a href="?screen=AppLibSearch" style="display: flex; align-items: center; gap: 10px; height: 46px; padding: 0 14px; border-radius: 14px; background: #FFFFFF; color: #565D59; font-size: 16px; text-decoration: none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg>Search 64 widgets</a>
<nav aria-label="Library" style="display: flex; gap: 6px; margin-right: -20px; overflow: hidden">
<span style="flex: none; height: 36px; padding: 0 14px; border-radius: 99px; background: #1B1F1D; color: #FFFFFF; font-size: 14px; font-weight: 600; display: flex; align-items: center">Discover</span>
<a href="?screen=AppLibCatalog" style="flex: none; height: 36px; padding: 0 14px; border-radius: 99px; background: #FFFFFF; color: #1B1F1D; font-size: 14px; text-decoration: none; display: flex; align-items: center">Categories</a>
<a href="?screen=AppLibInstalled" style="flex: none; height: 36px; padding: 0 14px; border-radius: 99px; background: #FFFFFF; color: #1B1F1D; font-size: 14px; text-decoration: none; display: flex; align-items: center">Installed</a>
<a href="?screen=AppLibInstalled" style="flex: none; height: 36px; padding: 0 12px; border-radius: 99px; background: #FFFFFF; color: #1B1F1D; font-size: 14px; text-decoration: none; display: flex; align-items: center; gap: 6px">Updates<span style="min-width: 18px; height: 18px; border-radius: 99px; background: #B8432A; color: #FFFFFF; font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center">2</span></a>
</nav>

<div style="display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-size: 17px; font-weight: 600">Fits this block · Kitchen</h2><a href="?screen=AppLibSearch" style="font-size: 14px; font-weight: 600; color: #B8432A; text-decoration: none">See all</a></div>
<div style="display: flex; gap: 10px; margin-right: -20px; overflow: hidden">
<sc-for list="{{picks}}" as="p" hint-placeholder-count="3">
<a href="?screen=AppLibDetail" style="flex: none; width: 148px; text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 18px; padding: 10px; display: flex; flex-direction: column; gap: 8px">
<span style="height: 96px; border-radius: 12px; background: {{p.bg}}; color: {{p.fg}}; padding: 10px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between"><span style="font-size: 11px; font-weight: 600; opacity: 0.8">{{p.mini}}</span><span style="font-family: Sora, sans-serif; font-size: 26px; font-weight: 600; line-height: 1">{{p.big}}</span></span>
<span style="font-size: 14px; font-weight: 600">{{p.name}}</span><span style="font-size: 12px; color: #565D59; margin-top: -6px">{{p.sub}}</span>
</a>
</sc-for>
</div>
</div>

<div style="display: flex; flex-direction: column; gap: 10px">
<h2 style="margin: 0; font-size: 17px; font-weight: 600">Collections</h2>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
<sc-for list="{{packs}}" as="c" hint-placeholder-count="2">
<a href="?screen=AppLibCollection" style="text-decoration: none; color: {{c.fg}}; background: {{c.bg}}; border-radius: 18px; padding: 14px; height: 112px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between">
<span style="font-size: 12px; font-weight: 600; opacity: 0.85">{{c.count}}</span>
<span><span style="display: block; font-family: Sora, sans-serif; font-size: 18px; font-weight: 600">{{c.name}}</span><span style="display: block; font-size: 12px; opacity: 0.85">{{c.sub}}</span></span>
</a>
</sc-for>
</div>
</div>

<div style="display: flex; flex-direction: column; gap: 4px; background: #FFFFFF; border-radius: 20px; padding: 6px 14px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding: 8px 0 4px"><h2 style="margin: 0; font-size: 17px; font-weight: 600">New this month</h2><span style="font-size: 13px; color: #565D59">December drop</span></div>
<sc-for list="{{fresh}}" as="n" hint-placeholder-count="2">
<a href="?screen=AppLibDetail" style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid #EDEFEB; text-decoration: none; color: #1B1F1D">
<span style="width: 40px; height: 40px; border-radius: 12px; background: {{n.bg}}; color: {{n.fg}}; font-family: Sora, sans-serif; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{n.icon}}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{n.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{n.sub}}</span></span>
<span style="font-size: 13px; font-weight: 600; color: #B8432A">Add</span>
</a>
</sc-for>
</div>
</div>
</div>`;

export default class extends Sample {
  renderVals() {
    return {
      picks: [
        { name: 'Meal plan', sub: 'Dinners this week', mini: 'Tonight', big: 'Pizza', bg: '#F8E4DE', fg: '#7A2A18' },
        { name: 'Birthdays', sub: 'Upcoming birthdays', mini: 'In 2 days', big: 'Ella', bg: '#D3E0F7', fg: '#1E3E80' },
        { name: 'Weather', sub: 'Now, hourly, 7 days', mini: 'Rain at 4 PM', big: '8°', bg: '#DCE6F2', fg: '#14202E' }
      ],
      packs: [
        { name: 'Family hub', sub: '6 widgets · with layout', count: 'Collection', bg: '#1B1F1D', fg: '#FFFFFF' },
        { name: 'Calm bedroom', sub: '4 widgets · with layout', count: 'Collection', bg: '#2B1A31', fg: '#F3E9F6' }
      ],
      fresh: [
        { name: 'Festival countdowns', sub: 'Christmas, Lunar New Year, Eid, Diwali', icon: '20', bg: '#FBEFD6', fg: '#6E4700' },
        { name: 'Word of the day', sub: 'Kid-friendly · S, M, W', icon: 'Aa', bg: '#ECE6FA', fg: '#4B2E9A' }
      ]
    };
  }
}
