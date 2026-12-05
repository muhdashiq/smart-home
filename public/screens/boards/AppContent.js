import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 60px 20px 100px; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Content</h1>
<button type="button" style="height: 40px; padding: 0 14px; border-radius: 99px; border: 0; background: #1B1F1D; color: #FFFFFF; font: 600 14px Inter, sans-serif; display: flex; align-items: center; gap: 6px; cursor: pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>New</button>
</div>
<div style="font-size: 14px; color: #565D59">Private items stay on your phone. Shared items are visible to the household and can appear on displays.</div>

<sc-for list="{{groups}}" as="g" hint-placeholder-count="2">
<div style="display: flex; flex-direction: column; gap: 8px">
<h2 style="margin: 6px 0 0; font-size: 13px; font-weight: 600; color: #565D59">{{g.title}}</h2>
<div style="background: #FFFFFF; border-radius: 22px; padding: 2px 14px">
<sc-for list="{{g.items}}" as="i" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: {{i.border}}">
<span style="width: 36px; height: 36px; flex: none; border-radius: 11px; background: {{i.tint}}; display: flex; align-items: center; justify-content: center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="{{i.ink}}" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="{{i.icon}}"></path></svg></span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{i.name}}</span><span style="display: block; font-size: 12px; color: #565D59; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{i.sub}}</span></span>
<span role="group" aria-label="Visibility of {{i.name}}" style="display: flex; padding: 3px; border-radius: 99px; background: #F0F1EE; flex: none">
<button type="button" data-action="{{i.priv}}" aria-pressed="{{i.isPriv}}" style="height: 30px; padding: 0 10px; border: 0; border-radius: 99px; background: {{i.pBg}}; color: {{i.pFg}}; font: 600 12px Inter, sans-serif; display: flex; align-items: center; gap: 4px; cursor: pointer"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="{{i.pFg}}" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3"></path></svg>Private</button>
<button type="button" data-action="{{i.share}}" aria-pressed="{{i.isShared}}" style="height: 30px; padding: 0 10px; border: 0; border-radius: 99px; background: {{i.sBg}}; color: {{i.sFg}}; font: 600 12px Inter, sans-serif; cursor: pointer">Shared</button>
</span>
</div>
</sc-for>
</div>
</div>
</sc-for>
</div>

<nav aria-label="Main" style="position: absolute; left: 0; right: 0; bottom: 0; height: 84px; box-sizing: border-box; padding: 10px 12px 26px; background: #FFFFFF; border-top: 1px solid #E3E6E1; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr))">
<a href="?screen=AppHome" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"></path></svg>Home</a>
<a href="?screen=AppDisplay" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8"></path></svg>Displays</a>
<a href="?screen=AppContent" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #1B1F1D; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"></path></svg>Content</a>
<a href="?screen=AppHousehold" style="display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: #565D59; text-decoration: none"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"></path></svg>Household</a>
</nav>
</div>`;

export default class extends Sample {
  constructor(props) {
    super(props);
    this.state = { vis: { groceries: true, chores: true, gifts: false, work: false, family: true, sam: false, school: true } };
  }
  renderVals() {
    const listIcon = 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01';
    const calIcon = 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4';
    const row = (id, name, sharedSub, privSub, tint, ink, icon, first) => {
      const shared = this.state.vis[id];
      const set = (v) => () => this.setState({ vis: { ...this.state.vis, [id]: v } });
      return {
        name, tint, ink, icon, border: first ? '0' : '1px solid #EDEFEB',
        sub: shared ? sharedSub : privSub,
        isShared: shared, isPriv: !shared,
        sBg: shared ? '#1B1F1D' : 'transparent', sFg: shared ? '#FFFFFF' : '#565D59',
        pBg: shared ? 'transparent' : '#FFFFFF', pFg: shared ? '#565D59' : '#1B1F1D',
        share: set(true), priv: set(false)
      };
    };
    return {
      groups: [
        { title: 'Lists', items: [
          row('groceries', 'Groceries', 'On Kitchen TV, Hallway iPad', 'Only you', '#DDEFE3', '#157A42', listIcon, true),
          row('chores', 'Chores', 'On Hallway iPad', 'Only you', '#DDEFE3', '#157A42', listIcon, false),
          row('gifts', 'Gift ideas', 'Household, not on displays', 'Only you · 6 items', '#ECE6FA', '#7047D6', listIcon, false),
          row('work', 'Work to-dos', 'Household', 'Only you · 4 items', '#E3E9F8', '#2458C6', listIcon, false)
        ] },
        { title: 'Calendars', items: [
          row('family', 'Family', 'Google · on all displays', 'Google · only you', '#F8E4DE', '#B8432A', calIcon, true),
          row('sam', 'Sam, work', 'Microsoft 365 · household', 'Microsoft 365 · only you', '#E3E9F8', '#2458C6', calIcon, false),
          row('school', 'School terms', 'Subscribed ICS · on displays', 'Subscribed ICS · only you', '#FBEFD6', '#8A5A00', calIcon, false)
        ] }
      ]
    };
  }
}
