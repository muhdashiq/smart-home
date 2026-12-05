import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppLibDiscover" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<button type="button" data-action="{{flipKid}}" aria-pressed="{{kid}}" style="height: 36px; padding: 0 12px; border-radius: 99px; border: 1.5px solid {{kidLine}}; background: {{kidBg}}; color: {{kidFg}}; font: 600 13px Inter, sans-serif; cursor: pointer">Viewing as kids' display</button>
</div>
<div><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 26px; font-weight: 600">Categories</h1><div style="font-size: 14px; color: #565D59; margin-top: 2px">{{summary}}</div></div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{cats}}" as="c" hint-placeholder-count="18">
<a href="?screen=AppLibSearch" style="text-decoration: none; color: #1B1F1D; background: #FFFFFF; border-radius: 14px; padding: 8px 10px; display: flex; align-items: center; gap: 10px; opacity: {{c.op}}">
<span style="width: 8px; height: 34px; flex: none; border-radius: 4px; background: {{c.c}}"></span>
<span style="flex: 1; min-width: 0"><span style="display: block; font-size: 13px; font-weight: 600; line-height: 1.25">{{c.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{c.sub}}</span></span>
</a>
</sc-for>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { kid: false }; }
  renderVals() {
    const C = [
      ['Time and date', 5, 5, '#2458C6'], ['Calendar and planning', 5, 4, '#B8432A'], ['Lists and tasks', 4, 3, '#157A42'], ['Family and home', 4, 3, '#8A5A00'],
      ['Kids and school', 4, 1, '#6A44C9'], ['Food and kitchen', 2, 0, '#C2335E'], ['Weather and outdoors', 3, 1, '#1E7FA8'], ['Travel and commute', 4, 0, '#4B4FD1'],
      ['Health and wellbeing', 4, 1, '#157A6E'], ['Money and bills', 3, 0, '#5C635F', 1], ['Smart home and energy', 5, 0, '#C98A0B'], ['Media and entertainment', 3, 0, '#A23A9E', 1],
      ['Photos and memories', 3, 2, '#D9622B'], ['News and sport', 3, 0, '#1B1F1D', 1], ['Learning and fun', 4, 1, '#2E6B3F'], ['Faith and culture', 3, 2, '#8B5E3C'],
      ['Pets and plants', 2, 0, '#4F7A28'], ['Seasonal and celebrations', 3, 0, '#B8432A']
    ];
    const kid = this.state.kid;
    const hidden = C.filter((c) => c[4]).reduce((n, c) => n + c[1], 0);
    return {
      kid, kidBg: kid ? '#1B1F1D' : '#FFFFFF', kidFg: kid ? '#FFFFFF' : '#1B1F1D', kidLine: kid ? '#1B1F1D' : '#D5DAD4', flipKid: () => this.setState({ kid: !kid }),
      summary: kid ? (64 - hidden) + ' widgets · money, media and news hidden' : '64 widgets in 18 categories · 23 in v1',
      cats: C.map((c) => {
        const off = kid && c[4];
        return { name: c[0], c: c[3], op: off ? '0.4' : '1', sub: off ? 'Hidden on kids’ displays' : c[1] + ' widgets · ' + (c[2] ? c[2] + ' now' : 'coming later') };
      })
    };
  }
}
