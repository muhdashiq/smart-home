import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; align-items: center">
<a href="?screen=AppLibDiscover" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 28px; font-weight: 600">Your widgets</h1>
<div role="tablist" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{tabs}}" as="t" hint-placeholder-count="2"><button type="button" role="tab" aria-selected="{{t.on}}" data-action="{{t.pick}}" style="height: 38px; border: 0; border-radius: 99px; background: {{t.bg}}; font: 600 14px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{t.name}}</button></sc-for>
</div>

<sc-if value="{{isInstalled}}" hint-placeholder-val="{{ true }}">
<div style="background: #FFFFFF; border-radius: 18px; padding: 12px 14px; display: flex; align-items: center; gap: 12px">
<span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Install updates automatically</span><span style="display: block; font-size: 13px; color: #565D59">Anything asking for new data still waits for you</span></span>
<button type="button" role="switch" aria-checked="{{auto}}" aria-label="Install updates automatically" data-action="{{flipAuto}}" style="width: 52px; height: 32px; border-radius: 99px; border: 0; padding: 3px; background: {{autoTrack}}; display: flex; justify-content: {{autoSide}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
<div style="display: flex; justify-content: space-between; font-size: 13px; color: #565D59"><span>22 widgets · all first-party</span><span>Sorted by most used</span></div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 2px 14px">
<sc-for list="{{installed}}" as="w" hint-placeholder-count="7">
<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: {{w.border}}">
<span style="width: 36px; height: 36px; flex: none; border-radius: 10px; background: {{w.tint}}; font-family: Sora, sans-serif; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{w.icon}}</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{w.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{w.use}}</span></span>
<span style="font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 99px; background: {{w.sBg}}; color: {{w.sFg}}; white-space: nowrap">{{w.status}}</span>
</div>
</sc-for>
</div>
</sc-if>

<sc-if value="{{isUpdates}}" hint-placeholder-val="{{ false }}">
<div style="font-size: 13px; font-weight: 600; color: #565D59">Needs your approval</div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 14px; display: flex; flex-direction: column; gap: 10px; outline: 2px solid #B8432A; outline-offset: -2px">
<div style="display: flex; align-items: center; gap: 12px"><span style="width: 36px; height: 36px; border-radius: 10px; background: #F8E4DE; font-family: Sora, sans-serif; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">Ph</span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Photo frame 1.2</span><span style="display: block; font-size: 12px; color: #565D59">On Living room TV and Hallway iPad</span></span></div>
<div style="font-size: 14px; line-height: 1.45"><strong style="font-weight: 600">New:</strong> read one iCloud Photos album you choose.<br><span style="color: #565D59">So the frame can show a shared album instead of uploaded photos.</span></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px"><button type="button" data-action="{{approve}}" style="height: 44px; border-radius: 12px; border: 0; background: {{apBg}}; color: #FFFFFF; font: 600 14px Inter, sans-serif; cursor: pointer">{{apLabel}}</button><button type="button" style="height: 44px; border-radius: 12px; border: 0; background: #F0F1EE; color: #1B1F1D; font: 600 14px Inter, sans-serif; cursor: pointer">Not now</button></div>
</div>
<div style="font-size: 13px; font-weight: 600; color: #565D59">Installs automatically</div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 2px 14px">
<div style="display: flex; gap: 12px; padding: 11px 0"><span style="width: 36px; height: 36px; flex: none; border-radius: 10px; background: #DCE6F2; font-family: Sora, sans-serif; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">8°</span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Weather 1.1</span><span style="display: block; font-size: 13px; color: #565D59">Adds a 7-day list at size W. Swaps on each display at the next board change.</span></span></div>
<div style="display: flex; gap: 12px; padding: 11px 0; border-top: 1px solid #EDEFEB"><span style="width: 36px; height: 36px; flex: none; border-radius: 10px; background: #F8E4DE; font-family: Sora, sans-serif; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center">5</span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Calendar 1.3 · installed</span><span style="display: block; font-size: 13px; color: #565D59">Faster sync for shared calendars.</span></span><button type="button" style="align-self: center; border: 0; background: transparent; font: 600 13px Inter, sans-serif; color: #B8432A; cursor: pointer; padding: 8px 0">Roll back</button></div>
</div>
<div style="font-size: 13px; font-weight: 600; color: #565D59">Requests from members</div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; opacity: 0.7"><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Leo asked for Sports scores</span><span style="display: block; font-size: 13px; color: #565D59">Partner widget · arrives in phase 2</span></span><span style="font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 99px; background: #F0F1EE">Phase 2</span></div>
</sc-if>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { tab: 'Installed', auto: true, approved: false }; }
  renderVals() {
    const S = { ok: ['Up to date', '#E5F4E4', '#0F5A30'], upd: ['Update ready', '#E3E9F8', '#1E3E80'], ask: ['Needs approval', '#F8E4DE', '#7A2A18'], idle: ['Not on a board', '#F0F1EE', '#3D4440'] };
    const rows = [
      ['Clock', 'C', '#D3E0F7', 'On 4 boards', 'ok'], ['Calendar', '5', '#F8E4DE', 'On 4 boards', 'ok'], ['Lists', '✓', '#D5EBDC', 'On 3 boards', 'ok'],
      ['Weather', '8°', '#DCE6F2', 'On 3 boards', 'upd'], ['Photo frame', 'Ph', '#F8E4DE', 'On 2 boards', this.state.approved ? 'ok' : 'ask'],
      ['Chores and rewards', 'CR', '#D5EBDC', 'On Hallway iPad', 'ok'], ['Meal plan', 'MP', '#FBEFD6', 'Installed, not placed', 'idle']
    ];
    const isI = this.state.tab === 'Installed';
    return {
      tabs: ['Installed', 'Updates · ' + (this.state.approved ? 1 : 2)].map((name) => { const key = name.split(' ')[0]; const on = this.state.tab === key; return { name, on, bg: on ? '#FFFFFF' : 'transparent', pick: () => this.setState({ tab: key }) }; }),
      isInstalled: isI, isUpdates: !isI,
      auto: this.state.auto, autoTrack: this.state.auto ? '#157A42' : '#C7CDC8', autoSide: this.state.auto ? 'flex-end' : 'flex-start', flipAuto: () => this.setState({ auto: !this.state.auto }),
      installed: rows.map((r, i) => ({ name: r[0], icon: r[1], tint: r[2], use: r[3], status: S[r[4]][0], sBg: S[r[4]][1], sFg: S[r[4]][2], border: i === 0 ? '0' : '1px solid #EDEFEB' })),
      approve: () => this.setState({ approved: true }), apLabel: this.state.approved ? 'Approved' : 'Approve', apBg: this.state.approved ? '#157A42' : '#1B1F1D'
    };
  }
}
