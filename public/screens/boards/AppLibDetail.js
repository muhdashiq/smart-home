import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; gap: 12px">
<a href="?screen=AppLibDiscover" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; flex: none; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="width: 44px; height: 44px; flex: none; border-radius: 12px; background: #DCE6F2; color: #14202E; font-family: Sora, sans-serif; font-size: 16px; font-weight: 600; display: flex; align-items: center; justify-content: center">8°</span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-family: Sora, sans-serif; font-size: 22px; font-weight: 600">Weather</span><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #565D59"><span style="font-weight: 600; padding: 2px 7px; border-radius: 99px; background: #1B1F1D; color: #FFFFFF">First-party</span>Licensed weather data</span></span>
</div>

<div style="height: 226px; border-radius: 18px; background: #1B1F1D; padding: 8px; box-sizing: border-box">
<div style="height: 100%; border-radius: 12px; background: #E6EAE3; display: flex; align-items: center; justify-content: center">
<div style="width: {{pw}}; height: {{ph}}; border-radius: 14px; background: {{blockBg}}; color: {{blockFg}}; padding: {{pad}}; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; transition: width 300ms cubic-bezier(.2,.8,.2,1), height 300ms cubic-bezier(.2,.8,.2,1)">
<sc-if value="{{isBig}}" hint-placeholder-val="{{ true }}">
<span style="font-size: 11px; font-weight: 600; color: #565D59">Weather</span>
<span style="display: flex; align-items: flex-end; gap: 8px"><span style="font-family: Sora, sans-serif; font-weight: 300; font-size: {{bigFs}}; line-height: 1">8°</span><span style="font-size: 12px; padding-bottom: 4px; display: {{bigSubDisplay}}">Rain at 4 PM</span></span>
</sc-if>
<sc-if value="{{isChart}}" hint-placeholder-val="{{ false }}">
<span style="font-size: 11px; font-weight: 600; color: #565D59">Chance of rain</span>
<span style="flex: 1; display: flex; align-items: flex-end; gap: 6px; padding-top: 6px">
<sc-for list="{{bars}}" as="b" hint-placeholder-count="6"><span style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; height: 100%; justify-content: flex-end"><span style="font-size: 10px; font-weight: 600">{{b.v}}</span><span style="width: 100%; height: {{b.h}}; border-radius: 4px; background: {{b.c}}"></span><span style="font-size: 10px; color: #565D59">{{b.t}}</span></span></sc-for>
</span>
</sc-if>
<sc-if value="{{isList}}" hint-placeholder-val="{{ false }}">
<span style="font-size: 11px; font-weight: 600; color: #565D59">{{daysLabel}}</span>
<span style="display: flex; flex-direction: {{listDir}}; gap: 2px; flex: 1; justify-content: space-around">
<sc-for list="{{days}}" as="d" hint-placeholder-count="5"><span style="display: flex; flex-direction: {{rowDir}}; justify-content: space-between; align-items: center; font-size: 12px; gap: 4px"><span style="font-weight: 600">{{d.day}}</span><span style="font-variant-numeric: tabular-nums">{{d.hi}} · {{d.lo}}</span></span></sc-for>
</span>
</sc-if>
<sc-if value="{{isAmbient}}" hint-placeholder-val="{{ false }}">
<span style="font-size: 12px; font-weight: 600; opacity: 0.85">Saturday · rain at 4 PM</span>
<span style="font-family: Sora, sans-serif; font-weight: 200; font-size: 76px; line-height: 1">8°</span>
</sc-if>
</div>
</div>
</div>

<div style="display: flex; flex-direction: column; gap: 6px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Size · block 3 is L</span>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{sizes}}" as="s" hint-placeholder-count="6"><button type="button" data-action="{{s.pick}}" aria-pressed="{{s.on}}" style="height: 40px; border-radius: 12px; border: 1.5px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: 600 14px Inter, sans-serif; cursor: pointer">{{s.k}}</button></sc-for>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 6px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Representation</span>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{reps}}" as="r" hint-placeholder-count="4"><button type="button" data-action="{{r.pick}}" aria-pressed="{{r.on}}" disabled="{{r.off}}" style="height: 38px; border-radius: 99px; border: 1.5px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: 500 14px Inter, sans-serif; cursor: pointer">{{r.name}}</button></sc-for>
</div>
</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 4px 14px">
<div style="display: flex; gap: 12px; padding: 10px 0; font-size: 14px; line-height: 1.4"><span style="width: 96px; flex: none; color: #565D59">On the display</span><span>Local weather only. No personal data.</span></div>
<div style="display: flex; gap: 12px; padding: 10px 0; border-top: 1px solid #EDEFEB; font-size: 14px; line-height: 1.4"><span style="width: 96px; flex: none; color: #565D59">Data it uses</span><span>Household location, approximate, set once</span></div>
<div style="display: flex; gap: 12px; padding: 10px 0; border-top: 1px solid #EDEFEB; font-size: 14px; line-height: 1.4"><span style="width: 96px; flex: none; color: #565D59">Version</span><span>1.0 · updates install automatically</span></div>
</div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 20px 32px; background: #FFFFFF; border-top: 1px solid #E3E6E1">
<a href="?screen=AppFillSlots" style="height: 52px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">{{cta}}</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { size: 'L', rep: 'Hourly chart' }; }
  renderVals() {
    const D = { S: [96, 96], M: [196, 96], L: [196, 196], W: [318, 84], XL: [318, 160], F: [334, 210] };
    const REPS = { 'Big value': ['S', 'M', 'L', 'W', 'XL', 'F'], 'Hourly chart': ['M', 'L', 'W', 'XL', 'F'], '7-day list': ['M', 'L', 'W', 'XL', 'F'], Ambient: ['F'] };
    const size = this.state.size;
    let rep = this.state.rep;
    if (REPS[rep].indexOf(size) < 0) rep = 'Big value';
    const d = D[size];
    const nDays = { M: 3, L: 6, W: 5, XL: 4, F: 7 }[size] || 3;
    const rain = [['9', 10], ['11', 20], ['1', 60], ['3', 80], ['5', 40], ['7', 10]];
    const days = [['Sat', '10°', '4°'], ['Sun', '9°', '3°'], ['Mon', '11°', '5°'], ['Tue', '8°', '2°'], ['Wed', '7°', '1°'], ['Thu', '9°', '4°'], ['Fri', '10°', '6°']].slice(0, nDays).map((x) => ({ day: x[0], hi: x[1], lo: x[2] }));
    const amb = rep === 'Ambient';
    return {
      pw: d[0] + 'px', ph: d[1] + 'px', pad: size === 'S' ? '10px' : '12px 14px',
      blockBg: amb ? 'linear-gradient(160deg, #3E5C86, #8FB3D9)' : '#FFFFFF', blockFg: amb ? '#FFFFFF' : '#1B1F1D',
      isBig: rep === 'Big value', isChart: rep === 'Hourly chart', isList: rep === '7-day list', isAmbient: amb,
      bigFs: { S: '40px', M: '48px', L: '72px', W: '48px', XL: '84px', F: '96px' }[size], bigSubDisplay: size === 'S' ? 'none' : 'inline',
      bars: rain.map((r) => ({ t: r[0], v: r[1] + '%', h: Math.max(4, Math.round(r[1] / 80 * (d[1] - 64))) + 'px', c: r[1] >= 60 ? '#2458C6' : '#A9C0E8' })),
      days, daysLabel: 'Next ' + days.length + ' days', listDir: size === 'W' ? 'row' : 'column', rowDir: size === 'W' ? 'column' : 'row',
      sizes: Object.keys(D).map((k) => { const on = k === size; return { k, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ size: k }) }; }),
      reps: Object.keys(REPS).map((name) => { const ok = REPS[name].indexOf(size) > -1, on = name === rep; return { name, on, off: !ok, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : (ok ? '#1B1F1D' : '#B9BFBB'), line: on ? '#1B1F1D' : (ok ? '#D5DAD4' : '#ECEEEA'), pick: () => { if (ok) this.setState({ rep: name }); } }; }),
      cta: size === 'L' ? 'Add to block 3 on Kitchen TV' : 'Add at size L to block 3'
    };
  }
}
