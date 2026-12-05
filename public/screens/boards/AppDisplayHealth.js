import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center">
<a href="?screen=AppSettings" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Kitchen TV health</h1>
<div style="background: #E5F4E4; border-radius: 18px; padding: 14px 16px; display: flex; align-items: center; gap: 12px">
<span style="width: 40px; height: 40px; border-radius: 99px; background: #157A42; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg></span>
<span><span style="display: block; font-size: 16px; font-weight: 600; color: #0F5A30">Working normally</span><span style="display: block; font-size: 13px; color: #0F5A30">{{status}}</span></span>
</div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{metrics}}" as="m" hint-placeholder-count="6">
<div style="background: #FFFFFF; border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 2px">
<span style="font-size: 11px; font-weight: 600; color: #565D59">{{m.label}}</span>
<span style="font-family: Sora, sans-serif; font-size: 17px; font-weight: 600">{{m.value}}</span>
<span style="font-size: 11px; color: #565D59">{{m.sub}}</span>
</div>
</sc-for>
</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 14px; font-weight: 600">Last 24 hours</span>
<div style="display: flex; gap: 2px; height: 28px; align-items: stretch"><sc-for list="{{bars}}" as="b" hint-placeholder-count="48"><span style="flex: 1; border-radius: 2px; background: {{b}}"></span></sc-for></div>
<div style="display: flex; justify-content: space-between; font-size: 11px; color: #565D59"><span>10 AM yesterday</span><span>Now</span></div>
<span style="font-size: 12px; color: #3D4440">Lighter green is night mode. Offline 3:10 to 3:40 AM: Wi-Fi dropped and the saved board stayed on screen.</span>
</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 0 14px">
<sc-for list="{{actions}}" as="a" hint-placeholder-count="4">
<button type="button" data-action="{{a.run}}" style="width: 100%; display: flex; align-items: center; gap: 10px; min-height: 52px; border: 0; border-top: {{a.border}}; background: transparent; padding: 0; text-align: left; font: 15px Inter, sans-serif; color: #1B1F1D; cursor: pointer">
<span style="flex: 1"><span style="display: block; font-weight: 600">{{a.name}}</span><span style="display: block; font-size: 12px; color: {{a.subC}}">{{a.sub}}</span></span>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
</button>
</sc-for>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { identify: false, synced: false }; }
  renderVals() {
    const st = this.state;
    const bars = [];
    for (let i = 0; i < 48; i++) bars.push(i === 34 ? '#C7CDC8' : (i >= 24 && i < 41 ? '#7FB98F' : '#157A42'));
    return {
      status: st.synced ? 'Online · synced just now' : 'Online · last seen just now',
      metrics: [
        { label: 'Wi-Fi', value: 'Good', sub: 'Signal 4 of 5' }, { label: 'Last sync', value: st.synced ? 'Now' : '2 s', sub: 'Realtime' }, { label: 'App', value: '1.0.4', sub: 'Up to date' },
        { label: 'Running', value: '6 days', sub: 'Since restart' }, { label: 'Saved board', value: '72 h', sub: 'If offline' }, { label: 'Screen', value: '14 h', sub: 'On today' }
      ],
      bars,
      actions: [
        { name: 'Identify this display', sub: st.identify ? 'Showing 4 2 7 on Kitchen TV for 30 s' : 'Shows a code on its screen', subC: st.identify ? '#157A42' : '#565D59', run: () => this.setState({ identify: !st.identify }) },
        { name: 'Sync now', sub: st.synced ? 'Synced just now' : 'Fetch the latest boards and data', subC: st.synced ? '#157A42' : '#565D59', run: () => this.setState({ synced: true }) },
        { name: 'Restart the app', sub: 'Back on screen in about 10 s', subC: '#565D59', run: () => {} },
        { name: 'Send diagnostics', sub: 'Asks you first; no personal content', subC: '#565D59', run: () => {} }
      ].map((a, i) => ({ ...a, border: i === 0 ? '0' : '1px solid #EDEFEB' }))
    };
  }
}
