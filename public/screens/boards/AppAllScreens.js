import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppRemote" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 14px; font-weight: 600; color: #B8432A">Edit scenes</span>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 26px; font-weight: 600">All screens</h1><div style="font-size: 14px; color: #565D59; margin-top: 2px">Pick a scene to change every display at once.</div></div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{scenes}}" as="s" hint-placeholder-count="6">
<button type="button" data-action="{{s.pick}}" aria-pressed="{{s.on}}" style="height: 76px; border: 0; border-radius: 18px; background: {{s.bg}}; color: {{s.fg}}; font: 600 14px Inter, sans-serif; display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; padding: 10px 12px; cursor: pointer; text-align: left">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="{{s.fg}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{s.icon}}"></path></svg>{{s.name}}
</button>
</sc-for>
</div>
<div style="font-size: 13px; color: #565D59; display: flex; align-items: center; gap: 8px"><span style="width: 8px; height: 8px; border-radius: 99px; background: {{autoC}}"></span>{{autoLine}}</div>
<div style="background: #FFFFFF; border-radius: 20px; padding: 2px 14px">
<sc-for list="{{rows}}" as="r" hint-placeholder-count="5">
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: {{r.border}}">
<span style="width: 44px; height: 28px; flex: none; border-radius: 6px; background: {{r.pv}}; border: 1px solid #E3E6E1"></span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 15px; font-weight: 600">{{r.name}}</span><span style="display: block; font-size: 13px; color: #565D59; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{r.result}}</span></span>
<span style="font-size: 12px; font-weight: 600; color: {{r.tagC}}">{{r.tag}}</span>
</div>
</sc-for>
</div>
</div>
<sc-if value="{{applied}}" hint-placeholder-val="{{ true }}">
<div role="status" style="position: absolute; left: 20px; right: 20px; bottom: 34px; height: 56px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; display: flex; align-items: center; gap: 12px; padding: 0 8px 0 16px">
<span style="flex: 1; font-size: 14px">{{toast}}</span>
<button type="button" data-action="{{undo}}" style="height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: #2A302D; color: #FF8A5B; font: 600 14px Inter, sans-serif; cursor: pointer">Undo</button>
</div>
</sc-if>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { scene: 'Night', prev: 'Evening', applied: true }; }
  renderVals() {
    const sun = 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z';
    const moon = 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z';
    const SC = {
      Morning: [sun, { k: ['Morning brief', '#DCE6F2'], l: ['Family hub', '#E6EAE3'], h: ['Morning brief', '#DCE6F2'], b: ['Clock at 50%', '#111614'], c: ['Routines', '#FBEFD6'] }],
      Day: ['M12 3v3M12 18v3M3 12h3M18 12h3M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z', { k: ['Kitchen', '#ECE3D2'], l: ['Photo and essentials', '#2B1A31'], h: ['Family hub', '#E6EAE3'], b: ['Off', '#F0F1EE'], c: ['Off', '#F0F1EE'] }],
      Evening: ['M4 18h16M7 14a5 5 0 0 1 10 0M12 4v3', { k: ['Kitchen', '#ECE3D2'], l: ['Family hub', '#E6EAE3'], h: ['Family hub', '#E6EAE3'], b: ['Calm bedroom', '#2B1A31'], c: ['Bedtime routine', '#FBEFD6'] }],
      Night: [moon, { k: ['Night clock at 10%', '#070908'], l: ['Off', '#F0F1EE'], h: ['Night clock at 10%', '#070908'], b: ['Night clock at 5%', '#070908'], c: ['Off', '#F0F1EE'] }],
      Away: ['M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', { k: ['Off until someone is home', '#F0F1EE'], l: ['Off until someone is home', '#F0F1EE'], h: ['Off until someone is home', '#F0F1EE'], b: ['Off', '#F0F1EE'], c: ['Off', '#F0F1EE'] }],
      Guests: ['M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8z', { k: ['Shared boards, names hidden', '#E6EAE3'], l: ['Photo frame, names hidden', '#2B1A31'], h: ['Clock and weather only', '#E6EAE3'], b: ['Unchanged', '#F0F1EE'], c: ['Unchanged', '#F0F1EE'] }]
    };
    const D = [['k', 'Kitchen TV', ''], ['l', 'Living room TV', ''], ['h', 'Hallway iPad', ''], ['b', 'Bedroom TV', 'Bedroom'], ['c', 'Kids’ room iPad', 'Kids mode']];
    const st = this.state;
    const cur = SC[st.scene][1];
    return {
      scenes: Object.keys(SC).map((name) => { const on = name === st.scene; return { name, on, icon: SC[name][0], bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', pick: () => this.setState({ scene: name, prev: st.scene, applied: true }) }; }),
      autoLine: st.scene === 'Away' ? 'Turned on because everyone left · from Who’s home' : 'Away turns on by itself when everyone leaves',
      autoC: st.scene === 'Away' ? '#157A42' : '#A3AAA6',
      rows: D.map((d, i) => ({ name: d[1], result: cur[d[0]][0], pv: cur[d[0]][1], tag: d[2], tagC: '#565D59', border: i === 0 ? '0' : '1px solid #EDEFEB' })),
      applied: st.applied, toast: st.scene + ' on 5 screens',
      undo: () => this.setState({ scene: st.prev, applied: false })
    };
  }
}
