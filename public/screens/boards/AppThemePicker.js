import { Sample } from '../sample.js';

export const css = `.lbl{font-size:13px;font-weight:600;color:#3D4440}`;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppSettings" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 16px; font-weight: 600">Kitchen TV · Colours</span>
<a href="?screen=AppSettings" style="font-size: 16px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 10px 0">Save</a>
</div>

<div style="border-radius: 18px; background: #1B1F1D; padding: 7px">
<div style="height: 160px; border-radius: 12px; background: {{pv.bgFill}}; padding: 8px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 5px">
<span style="grid-column: 1 / span 4; grid-row: 1 / span 2; border-radius: 7px; background: {{pv.surface}}; color: {{pv.ink}}; font: 300 24px Sora, sans-serif; padding: 2px 7px">9:41</span>
<span style="grid-column: 5 / span 4; grid-row: 1 / span 2; border-radius: 7px; background: {{pv.surface}}; color: {{pv.ink}}; font: 500 10px Inter, sans-serif; padding: 6px 7px; line-height: 1.5">New York 4:41<br>Tokyo 18:41</span>
<span style="grid-column: 9 / span 4; grid-row: 1 / span 2; border-radius: 7px; background: {{pv.accent}}; color: {{pv.onAccent}}; font: 600 24px Sora, sans-serif; padding: 2px 7px">5</span>
<span style="grid-column: 1 / span 8; grid-row: 3 / span 4; border-radius: 7px; background: {{pv.surface}}; color: {{pv.ink}}; font: 500 10px Inter, sans-serif; padding: 7px; line-height: 1.7"><strong style="font-weight: 600">Schedule</strong><br>10:30 Dentist check-up<br>1:00 Lunch with Nana</span>
<span style="grid-column: 9 / span 4; grid-row: 3 / span 4; border-radius: 7px; background: {{pv.surface}}; color: {{pv.ink}}; font: 500 10px Inter, sans-serif; padding: 7px; line-height: 1.7"><strong style="font-weight: 600">Groceries</strong><br>Oat milk<br>Bananas</span>
</div>
<div style="display: flex; justify-content: space-between; padding: 7px 4px 0; font-size: 12px; color: #C9D1CC"><span>{{pv.name}}</span><span>{{pv.note}}</span></div>
</div>

<div role="group" aria-label="Mode" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 3px; border-radius: 99px; background: #E6E9E3">
<sc-for list="{{modes}}" as="m" hint-placeholder-count="3"><button type="button" data-action="{{m.pick}}" aria-pressed="{{m.on}}" style="height: 36px; border: 0; border-radius: 99px; background: {{m.bg}}; font: 600 14px Inter, sans-serif; color: #1B1F1D; cursor: pointer">{{m.name}}</button></sc-for>
</div>

<div style="display: flex; flex-direction: column; gap: 8px">
<span class="lbl">{{themeLabel}}</span>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{themes}}" as="t" hint-placeholder-count="6"><button type="button" data-action="{{t.pick}}" aria-pressed="{{t.on}}" style="height: 56px; border-radius: 14px; border: 0; outline: {{t.ring}}; outline-offset: 2px; background: {{t.bg}}; padding: 8px; display: flex; align-items: flex-end; justify-content: space-between; cursor: pointer"><span style="font: 600 12px Inter, sans-serif; color: {{t.ink}}">{{t.name}}</span><span style="width: 14px; height: 14px; border-radius: 99px; background: {{t.accent}}"></span></button></sc-for>
</div>
</div>

<div style="display: flex; flex-direction: column; gap: 8px">
<span class="lbl">Accent</span>
<div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 8px; justify-items: center">
<sc-for list="{{accents}}" as="a" hint-placeholder-count="16"><button type="button" data-action="{{a.pick}}" aria-label="{{a.name}}" aria-pressed="{{a.on}}" style="width: 34px; height: 34px; border-radius: 99px; border: 3px solid {{a.ring}}; background: {{a.c}}; box-shadow: inset 0 0 0 2px #FFFFFF; cursor: pointer; font: 600 10px Inter, sans-serif; color: #1B1F1D; padding: 0">{{a.txt}}</button></sc-for>
</div>
</div>

<div style="display: flex; flex-direction: column; gap: 8px">
<span class="lbl">Background</span>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{styles}}" as="s" hint-placeholder-count="4"><button type="button" data-action="{{s.pick}}" aria-pressed="{{s.on}}" style="height: 38px; border-radius: 12px; border: 1.5px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: 600 13px Inter, sans-serif; cursor: pointer">{{s.name}}</button></sc-for>
</div>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { mode: 'Dark', light: 'Sky', dark: 'Ocean', accent: null, style: 'Solid' }; }
  renderVals() {
    const T = {
      Daylight: ['#E6EAE3', '#FFFFFF', '#1B1F1D', '#B8432A', 'L'], Garden: ['#D8E3CF', '#F7F9F3', '#17211A', '#2E6B3F', 'L'], Sky: ['#DCE6F2', '#F6F9FD', '#14202E', '#2458C6', 'L'],
      Blush: ['#F2DEDC', '#FFF7F6', '#2A1716', '#A23A4E', 'L'], Sand: ['#ECE3D2', '#FBF7EF', '#231C12', '#8A5A00', 'L'], Lavender: ['#E4DFF2', '#F8F6FD', '#1E1830', '#6A44C9', 'L'],
      Midnight: ['#111614', '#1E2623', '#EEF2EF', '#FF8A5B', 'D'], Ocean: ['#0E1A2B', '#182A40', '#E8F0FA', '#5CB8FF', 'D'], Forest: ['#0F1A13', '#1B2B20', '#E7F2EA', '#7FD49A', 'D'],
      Plum: ['#1C1020', '#2B1A31', '#F3E9F6', '#E59AF0', 'D'], Graphite: ['#18191B', '#26282B', '#F2F2F2', '#F2C14E', 'D'], 'High contrast': ['#000000', '#141414', '#FFFFFF', '#FFD400', 'D']
    };
    const A = [['Coral', '#B8432A'], ['Orange', '#D9622B'], ['Amber', '#C98A0B'], ['Olive', '#8A7A00'], ['Green', '#2E6B3F'], ['Teal', '#157A6E'], ['Cyan', '#1E7FA8'], ['Blue', '#2458C6'], ['Indigo', '#4B4FD1'], ['Violet', '#6A44C9'], ['Magenta', '#A23A9E'], ['Rose', '#C2335E'], ['Brown', '#8B5E3C'], ['Slate', '#5C635F'], ['Ink', '#1B1F1D']];
    const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const mode = this.state.mode;
    const showDark = mode === 'Dark';
    const active = showDark ? this.state.dark : this.state.light;
    const t = T[active];
    let accent = this.state.accent ? A.find((a) => a[0] === this.state.accent)[1] : t[3];
    let note = mode === 'Auto' ? 'Switches to ' + this.state.dark + ' at 3:53 PM' : (this.state.accent ? this.state.accent + ' accent' : 'Theme accent');
    if (this.state.accent && ratio(accent, t[1]) < 3) {
      const dark = t[4] === 'D';
      const lift = { '#1B1F1D': '#C9D1CC', '#5C635F': '#B9C2BD', '#8B5E3C': '#D9A77F', '#4B4FD1': '#A9ABFF', '#6A44C9': '#C3AEFF', '#2458C6': '#8FB2FF', '#2E6B3F': '#7FD49A', '#157A6E': '#6FD6C6', '#8A7A00': '#D9C94A', '#A23A9E': '#EAA0E6', '#C2335E': '#FF9AB6', '#B8432A': '#FF9A7E', '#1E7FA8': '#79CBEF', '#C98A0B': '#F2C14E', '#D9622B': '#FFA26E' };
      const sink = { '#C98A0B': '#8A5A00', '#D9622B': '#A8431A' };
      accent = (dark ? lift[accent] : sink[accent]) || accent;
      note = this.state.accent + (dark ? ' lightened' : ' darkened') + ' for contrast';
    }
    const bgFill = { Solid: t[0], Gradient: 'linear-gradient(135deg, ' + t[0] + ', ' + t[1] + ')', Photo: 'radial-gradient(circle at 30% 35%, ' + accent + ', ' + t[0] + ' 70%)', Texture: 'repeating-linear-gradient(45deg, ' + t[0] + ' 0 8px, ' + t[1] + ' 8px 16px)' }[this.state.style];
    const names = Object.keys(T).filter((n) => (showDark ? T[n][4] === 'D' : T[n][4] === 'L'));
    return {
      pv: { bgFill, surface: t[1], ink: t[2], accent, onAccent: ratio(accent, '#FFFFFF') > ratio(accent, '#111111') ? '#FFFFFF' : '#111111', name: mode === 'Auto' ? this.state.light + ' by day' : active, note },
      modes: ['Light', 'Dark', 'Auto'].map((name) => ({ name, on: mode === name, bg: mode === name ? '#FFFFFF' : 'transparent', pick: () => this.setState({ mode: name }) })),
      themeLabel: mode === 'Auto' ? 'Daytime theme · night uses ' + this.state.dark : (showDark ? 'Dark themes' : 'Light themes'),
      themes: names.map((n) => { const on = n === active; return { name: n, bg: T[n][0], ink: T[n][2], accent: T[n][3], on, ring: on ? '2.5px solid #1B1F1D' : '1px solid #D5DAD4', pick: () => this.setState(showDark ? { dark: n } : { light: n }) }; }),
      accents: [{ name: 'Theme accent', c: '#FFFFFF', txt: 'Auto', on: !this.state.accent, ring: !this.state.accent ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ accent: null }) }].concat(A.map((a) => ({ name: a[0], c: a[1], txt: '', on: this.state.accent === a[0], ring: this.state.accent === a[0] ? '#1B1F1D' : 'transparent', pick: () => this.setState({ accent: a[0] }) }))),
      styles: ['Solid', 'Gradient', 'Photo', 'Texture'].map((name) => { const on = this.state.style === name; return { name, on, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ style: name }) }; })
    };
  }
}
