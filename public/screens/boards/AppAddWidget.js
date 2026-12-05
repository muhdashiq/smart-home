import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppBoardEditor" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 16px; font-weight: 600">Add widget</span><span style="width: 34px"></span>
</div>
<label style="display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 14px; border-radius: 14px; background: #FFFFFF"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg><input type="search" placeholder="Search widgets" aria-label="Search widgets" style="flex: 1; border: 0; background: transparent; font: 16px Inter, sans-serif; color: #1B1F1D; outline: none"></label>
<div style="font-size: 13px; font-weight: 600; color: #565D59; padding-top: 4px">First-party</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 16px; background: #FFFFFF; outline: 2px solid #1B1F1D"><span style="width: 40px; height: 40px; border-radius: 12px; background: #1B1F1D; color: #FFFFFF; display: flex; align-items: center; justify-content: center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><path d="M12 8v4l3 2"></path></svg></span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Clock</span><span style="display: block; font-size: 13px; color: #565D59">Cities, 4 renderings, 5 sizes</span></span></div>
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 16px; background: #FFFFFF"><span style="width: 40px; height: 40px; border-radius: 12px; background: #B8432A; display: flex; align-items: center; justify-content: center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"></path></svg></span><span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 600">Calendar</span><span style="display: block; font-size: 13px; color: #565D59">Date, calendar and schedule modes</span></span></div>
</div>
</div>

<div style="position: absolute; left: 0; right: 0; bottom: 0; background: #FFFFFF; border-radius: 28px 28px 0 0; padding: 12px 20px 34px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 -8px 30px rgba(27, 31, 29, 0.08)">
<span style="align-self: center; width: 40px; height: 5px; border-radius: 99px; background: #D5DAD4"></span>
<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">Clock</span><span style="font-size: 13px; color: #565D59">{{label}}</span></div>
<div style="height: 168px; border-radius: 18px; background: #E6EAE3; display: flex; align-items: center; justify-content: center">
<div style="width: {{w}}; height: {{h}}; border-radius: 10px; background: #FFFFFF; display: flex; align-items: center; justify-content: center; overflow: hidden; transition: width 300ms cubic-bezier(.2,.8,.2,1), height 300ms cubic-bezier(.2,.8,.2,1)">
<sc-if value="{{isDigital}}" hint-placeholder-val="{{ true }}"><span style="font-family: Sora, sans-serif; font-weight: 300; font-size: {{fs}}; letter-spacing: -0.03em; font-variant-numeric: tabular-nums">9:41</span></sc-if>
<sc-if value="{{isAnalog}}" hint-placeholder-val="{{ false }}"><svg width="{{dial}}" height="{{dial}}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="none" stroke="#1B1F1D" stroke-width="4"></circle><line x1="50" y1="50" x2="29.4" y2="42.3" stroke="#1B1F1D" stroke-width="6" stroke-linecap="round"></line><line x1="50" y1="50" x2="18.9" y2="63.8" stroke="#1B1F1D" stroke-width="4" stroke-linecap="round"></line><circle cx="50" cy="50" r="5" fill="#B8432A"></circle></svg></sc-if>
<sc-if value="{{isWord}}" hint-placeholder-val="{{ false }}"><span style="font-family: Sora, sans-serif; font-weight: 600; font-size: {{wfs}}; line-height: 1.1; text-align: center; padding: 4px">nearly twenty to ten</span></sc-if>
<sc-if value="{{isFlip}}" hint-placeholder-val="{{ false }}"><span style="display: flex; gap: 4px"><span style="padding: 2px 6px; border-radius: 6px; background: #1B1F1D; color: #FFFFFF; font-family: Sora, sans-serif; font-weight: 600; font-size: {{fs}}">09</span><span style="padding: 2px 6px; border-radius: 6px; background: #1B1F1D; color: #FFFFFF; font-family: Sora, sans-serif; font-weight: 600; font-size: {{fs}}">41</span></span></sc-if>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Size</span>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{sizes}}" as="s" hint-placeholder-count="6"><button type="button" data-action="{{s.pick}}" disabled="{{s.off}}" aria-pressed="{{s.on}}" style="height: 44px; border-radius: 12px; border: 1.5px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{s.k}}</button></sc-for>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Rendering</span>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{modes}}" as="m" hint-placeholder-count="4"><button type="button" data-action="{{m.pick}}" aria-pressed="{{m.on}}" style="height: 40px; border-radius: 99px; border: 1.5px solid {{m.line}}; background: {{m.bg}}; color: {{m.fg}}; font: 500 14px Inter, sans-serif; cursor: pointer">{{m.name}}</button></sc-for>
</div>
</div>
<a href="?screen=AppBoardEditor" style="height: 54px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">Add to Family hub</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { size: 'M', mode: 'Digital' }; }
  renderVals() {
    const u = 26;
    const dims = { S: [2, 2], M: [4, 2], L: [4, 4], W: [8, 2], XL: [8, 4], F: [12, 6] };
    const fsz = { S: 17, M: 34, L: 40, W: 34, F: 72 };
    const supported = ['S', 'M', 'L', 'W', 'F'];
    const k = this.state.size, d = dims[k], m = this.state.mode;
    const short = Math.min(d[0], d[1]) * u;
    return {
      w: (d[0] * u) + 'px', h: (d[1] * u) + 'px',
      fs: fsz[k] + 'px', wfs: Math.round(fsz[k] * 0.42) + 'px', dial: Math.round(short * 0.82),
      label: k + ' · ' + d[0] + ' × ' + d[1] + ' grid units',
      isDigital: m === 'Digital', isAnalog: m === 'Analog', isWord: m === 'Word', isFlip: m === 'Flip',
      sizes: ['S', 'M', 'L', 'W', 'XL', 'F'].map((s) => {
        const ok = supported.indexOf(s) > -1, on = s === k;
        return { k: s, off: !ok, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : (ok ? '#1B1F1D' : '#B9BFBB'), line: on ? '#1B1F1D' : (ok ? '#D5DAD4' : '#ECEEEA'), pick: () => { if (ok) this.setState({ size: s }); } };
      }),
      modes: ['Digital', 'Analog', 'Word', 'Flip'].map((name) => {
        const on = name === m;
        return { name, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ mode: name }) };
      })
    };
  }
}
