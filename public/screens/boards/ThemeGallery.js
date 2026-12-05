import { Sample } from '../sample.js';

export const css = `.sw{width:22px;height:22px;border-radius:99px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}`;

export const markup = `<div style="width: 1440px; box-sizing: border-box; padding: 64px; background: #EEF0EB; color: #1B1F1D; font-family: Inter, sans-serif; display: flex; flex-direction: column; gap: 44px">

<header style="max-width: 820px">
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 44px; font-weight: 600; letter-spacing: -0.02em">Colour and themes</h1>
<p style="margin: 8px 0 0; font-size: 17px; color: #565D59">Twelve ready-made themes, six light and six dark, plus a custom theme built from any accent and background style. Each display picks its own; Auto pairs a light and a dark theme and switches at sunset.</p>
</header>

<section style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 16px">
<sc-for list="{{themes}}" as="t" hint-placeholder-count="12">
<div style="background: #FFFFFF; border-radius: 20px; padding: 12px; display: flex; flex-direction: column; gap: 10px">
<div style="aspect-ratio: 16 / 9; border-radius: 12px; background: {{t.bg}}; padding: 7px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<span style="grid-column: 1 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: {{t.surface}}; color: {{t.ink}}; font: 300 17px Sora, sans-serif; padding: 3px 5px">9:41</span>
<span style="grid-column: 5 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: {{t.surface}}"></span>
<span style="grid-column: 9 / span 4; grid-row: 1 / span 2; border-radius: 5px; background: {{t.accent}}"></span>
<span style="grid-column: 1 / span 8; grid-row: 3 / span 4; border-radius: 5px; background: {{t.surface}}; padding: 6px; display: flex; flex-direction: column; gap: 4px"><span style="height: 4px; width: 60%; border-radius: 4px; background: {{t.ink}}; opacity: 0.7"></span><span style="height: 4px; width: 45%; border-radius: 4px; background: {{t.ink}}; opacity: 0.4"></span><span style="height: 4px; width: 52%; border-radius: 4px; background: {{t.ink}}; opacity: 0.4"></span></span>
<span style="grid-column: 9 / span 4; grid-row: 3 / span 4; border-radius: 5px; background: {{t.surface}}"></span>
</div>
<div style="display: flex; justify-content: space-between; align-items: center"><span style="font-size: 15px; font-weight: 600">{{t.name}}</span><span style="font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 99px; background: {{t.tagBg}}; color: {{t.tagFg}}">{{t.mode}}</span></div>
<div style="display: flex; gap: 6px"><span class="sw" style="background: {{t.bg}}"></span><span class="sw" style="background: {{t.surface}}"></span><span class="sw" style="background: {{t.ink}}"></span><span class="sw" style="background: {{t.accent}}"></span></div>
</div>
</sc-for>
</section>

<section style="display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 32px">
<div style="background: #FFFFFF; border-radius: 24px; padding: 24px; display: flex; flex-direction: column; gap: 18px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Custom theme</h2>
<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 13px; font-weight: 600; color: #3D4440">1 · Base</span>
<div style="display: flex; gap: 8px"><span style="padding: 8px 16px; border-radius: 99px; background: #1B1F1D; color: #FFFFFF; font-size: 14px; font-weight: 600">Light</span><span style="padding: 8px 16px; border-radius: 99px; background: #F0F1EE; font-size: 14px">Dark</span><span style="padding: 8px 16px; border-radius: 99px; background: #F0F1EE; font-size: 14px">Auto</span></div></div>
<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 13px; font-weight: 600; color: #3D4440">2 · Accent · 15 swatches or any colour</span>
<div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center">
<sc-for list="{{accents}}" as="a" hint-placeholder-count="15"><span style="width: 34px; height: 34px; border-radius: 99px; background: {{a}}"></span></sc-for>
<span style="width: 34px; height: 34px; border-radius: 99px; background: conic-gradient(#E8613C, #F2C14E, #4CAF7A, #3B82F6, #9B5DE5, #E8613C); box-shadow: inset 0 0 0 4px #FFFFFF" aria-label="Pick any colour"></span>
</div></div>
<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 13px; font-weight: 600; color: #3D4440">3 · Background</span>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">
<div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px"><span style="height: 64px; border-radius: 12px; background: #DCE6F2"></span>Solid</div>
<div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px"><span style="height: 64px; border-radius: 12px; background: linear-gradient(135deg, #DCE6F2, #E4DFF2)"></span>Soft gradient</div>
<div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px"><span style="height: 64px; border-radius: 12px; background: radial-gradient(circle at 30% 40%, #8FB3D9, #4E6A8C 60%, #2B3A4E)"></span>Photo, blurred</div>
<div style="display: flex; flex-direction: column; gap: 6px; font-size: 13px"><span style="height: 64px; border-radius: 12px; background: repeating-linear-gradient(45deg, #E6EAE3 0 8px, #DDE2DA 8px 16px)"></span>Texture</div>
</div></div>
<div style="font-size: 13px; color: #565D59">Text colour is picked for you. If an accent fails 4.5 : 1 contrast on the chosen base, it is lightened or darkened until it passes, and the picker says so.</div>
</div>

<div style="display: flex; flex-direction: column; gap: 16px">
<div style="background: #FFFFFF; border-radius: 24px; padding: 24px; display: flex; flex-direction: column; gap: 14px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Auto pairs</h2>
<sc-for list="{{pairs}}" as="p" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 10px; font-size: 14px">
<span style="width: 52px; height: 30px; border-radius: 8px; background: {{p.a}}"></span>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>
<span style="width: 52px; height: 30px; border-radius: 8px; background: {{p.b}}"></span>
<span>{{p.name}}</span>
</div>
</sc-for>
<div style="font-size: 13px; color: #565D59">Switches at sunset and sunrise for the household's location, with a 20-minute cross-fade.</div>
</div>
<div style="background: #FFFFFF; border-radius: 24px; padding: 24px; display: flex; flex-direction: column; gap: 10px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Where colour applies</h2>
<div style="font-size: 14px; line-height: 1.55"><strong style="font-weight: 600">Display theme</strong> sets background, surfaces, text and accent for every widget on that display.</div>
<div style="font-size: 14px; line-height: 1.55"><strong style="font-weight: 600">Widget accent</strong> can override the accent for one widget. Background always follows the theme.</div>
<div style="font-size: 14px; line-height: 1.55"><strong style="font-weight: 600">Member colours</strong> come from a separate set of 8, chosen to stay distinct on every theme.</div>
</div>
</div>
</section>
</div>`;

export default class extends Sample {
  renderVals() {
    const t = (name, mode, bg, surface, ink, accent) => ({ name, mode, bg, surface, ink, accent, tagBg: mode === 'Dark' ? '#1B1F1D' : '#F0F1EE', tagFg: mode === 'Dark' ? '#FFFFFF' : '#1B1F1D' });
    return {
      themes: [
        t('Daylight', 'Light', '#E6EAE3', '#FFFFFF', '#1B1F1D', '#B8432A'),
        t('Garden', 'Light', '#D8E3CF', '#F7F9F3', '#17211A', '#2E6B3F'),
        t('Sky', 'Light', '#DCE6F2', '#F6F9FD', '#14202E', '#2458C6'),
        t('Blush', 'Light', '#F2DEDC', '#FFF7F6', '#2A1716', '#A23A4E'),
        t('Sand', 'Light', '#ECE3D2', '#FBF7EF', '#231C12', '#8A5A00'),
        t('Lavender', 'Light', '#E4DFF2', '#F8F6FD', '#1E1830', '#6A44C9'),
        t('Midnight', 'Dark', '#111614', '#1E2623', '#EEF2EF', '#FF8A5B'),
        t('Ocean', 'Dark', '#0E1A2B', '#182A40', '#E8F0FA', '#5CB8FF'),
        t('Forest', 'Dark', '#0F1A13', '#1B2B20', '#E7F2EA', '#7FD49A'),
        t('Plum', 'Dark', '#1C1020', '#2B1A31', '#F3E9F6', '#E59AF0'),
        t('Graphite', 'Dark', '#18191B', '#26282B', '#F2F2F2', '#F2C14E'),
        t('High contrast', 'Dark', '#000000', '#141414', '#FFFFFF', '#FFD400')
      ],
      accents: ['#B8432A', '#D9622B', '#C98A0B', '#8A7A00', '#2E6B3F', '#157A6E', '#1E7FA8', '#2458C6', '#4B4FD1', '#6A44C9', '#A23A9E', '#C2335E', '#8B5E3C', '#5C635F', '#1B1F1D'],
      pairs: [
        { name: 'Daylight to Midnight', a: '#E6EAE3', b: '#111614' },
        { name: 'Sky to Ocean', a: '#DCE6F2', b: '#0E1A2B' },
        { name: 'Garden to Forest', a: '#D8E3CF', b: '#0F1A13' }
      ]
    };
  }
}
