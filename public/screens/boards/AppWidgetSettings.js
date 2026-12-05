import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppBoardEditor" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="font-size: 16px; font-weight: 600">World clock</span>
<a href="?screen=AppBoardEditor" style="font-size: 16px; font-weight: 600; color: #B8432A; text-decoration: none; padding: 10px 0">Save</a>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 6px 16px">
<div style="display: flex; justify-content: space-between; align-items: baseline; padding: 10px 0 4px"><span style="font-size: 15px; font-weight: 600">Cities</span><span style="font-size: 13px; color: #565D59">3 of 3 at size M</span></div>
<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EDEFEB"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3z"></path></svg><span style="flex: 1; font-size: 15px">London <span style="color: #565D59">· home</span></span><span style="font-family: Sora, sans-serif; font-size: 15px">9:41</span></div>
<sc-for list="{{cities}}" as="c" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EDEFEB">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A3AAA6" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 9h14M5 15h14"></path></svg>
<span style="flex: 1; font-size: 15px">{{c.name}} <span style="color: #565D59">· {{c.off}}</span></span>
<span style="font-family: Sora, sans-serif; font-size: 15px">{{c.time}}</span>
<button type="button" aria-label="Remove {{c.name}}" style="width: 32px; height: 32px; border: 0; border-radius: 99px; background: #F4F5F2; display: flex; align-items: center; justify-content: center; cursor: pointer"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>
</div>
</sc-for>
<div style="padding: 12px 0; border-top: 1px solid #EDEFEB; font-size: 14px; color: #565D59">Switch to size W to show up to 6 cities</div>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 6px 16px">
<sc-for list="{{toggles}}" as="t" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: {{t.border}}">
<span style="flex: 1"><span style="display: block; font-size: 15px">{{t.name}}</span><span style="display: block; font-size: 13px; color: #565D59">{{t.sub}}</span></span>
<button type="button" role="switch" aria-checked="{{t.on}}" aria-label="{{t.name}}" data-action="{{t.flip}}" style="width: 52px; height: 32px; border-radius: 99px; border: 0; padding: 3px; background: {{t.track}}; display: flex; justify-content: {{t.side}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
</sc-for>
</div>

<div style="background: #FFFFFF; border-radius: 22px; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px">
<span style="font-size: 15px; font-weight: 600">Accent</span>
<div style="display: flex; gap: 12px; align-items: center">
<sc-for list="{{accents}}" as="a" hint-placeholder-count="5"><button type="button" data-action="{{a.pick}}" aria-label="{{a.name}}" aria-pressed="{{a.on}}" style="width: 40px; height: 40px; border-radius: 99px; border: 3px solid {{a.ring}}; background: {{a.c}}; box-shadow: inset 0 0 0 2px #FFFFFF; cursor: pointer"></button></sc-for>
<span style="font-size: 13px; color: #565D59">{{accentLabel}}</span>
</div>
<span style="font-size: 13px; color: #565D59">Background always follows the display theme.</span>
</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { h24: true, secs: false, night: true, accent: 'Theme' }; }
  renderVals() {
    const tg = (key, name, sub, first) => {
      const on = this.state[key];
      return { name, sub, on, border: first ? '0' : '1px solid #EDEFEB', track: on ? '#157A42' : '#C7CDC8', side: on ? 'flex-end' : 'flex-start', flip: () => this.setState({ [key]: !on }) };
    };
    const acc = [['Theme', '#1B1F1D'], ['Coral', '#B8432A'], ['Blue', '#2458C6'], ['Green', '#157A42'], ['Violet', '#7047D6']];
    return {
      cities: [
        { name: 'New York', off: '−5 h', time: '4:41' },
        { name: 'Dubai', off: '+4 h', time: '13:41' },
        { name: 'Tokyo', off: '+9 h', time: '18:41' }
      ],
      toggles: [
        tg('h24', '24-hour time', 'Shows 13:41, not 1:41 PM', true),
        tg('secs', 'Show seconds', 'Uses more power on TVs', false),
        tg('night', 'Day and night icons', 'Sun or moon beside each city', false)
      ],
      accents: acc.map((a) => ({ name: a[0], c: a[1], on: this.state.accent === a[0], ring: this.state.accent === a[0] ? '#1B1F1D' : 'transparent', pick: () => this.setState({ accent: a[0] }) })),
      accentLabel: this.state.accent === 'Theme' ? 'From theme' : this.state.accent
    };
  }
}
