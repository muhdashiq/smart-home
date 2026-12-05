import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; align-items: center">
<a href="?screen=AppHousehold" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 26px; font-weight: 600">Who's home</h1>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{people}}" as="p" hint-placeholder-count="4">
<div style="background: #FFFFFF; border-radius: 16px; padding: 10px 6px; display: flex; flex-direction: column; align-items: center; gap: 6px">
<span style="position: relative; width: 44px; height: 44px; border-radius: 99px; background: {{p.c}}; color: #FFFFFF; font-family: Sora, sans-serif; font-size: 17px; font-weight: 600; display: flex; align-items: center; justify-content: center; opacity: {{p.op}}">{{p.i}}<span style="position: absolute; right: -2px; bottom: -2px; width: 14px; height: 14px; border-radius: 99px; border: 2px solid #FFFFFF; background: {{p.dot}}"></span></span>
<span style="font-size: 13px; font-weight: 600">{{p.name}}</span><span style="font-size: 12px; color: #565D59; margin-top: -4px">{{p.state}}</span>
</div>
</sc-for>
</div>

<div style="background: #FFFFFF; border-radius: 20px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; align-items: center; gap: 12px">
<span style="flex: 1"><span style="display: block; font-size: 16px; font-weight: 600">Share when I'm home</span><span style="display: block; font-size: 13px; color: #565D59">Others see Home or Away. Never where you are.</span></span>
<button type="button" role="switch" aria-checked="{{share}}" aria-label="Share when I'm home" data-action="{{flipShare}}" style="width: 52px; height: 32px; flex: none; border-radius: 99px; border: 0; padding: 3px; background: {{shareTrack}}; display: flex; justify-content: {{shareSide}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
<div style="display: flex; flex-direction: column; gap: 6px; opacity: {{sub}}">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">How your phone knows</span>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{methods}}" as="m" hint-placeholder-count="2"><button type="button" data-action="{{m.pick}}" aria-pressed="{{m.on}}" style="height: 54px; border-radius: 14px; border: 1.5px solid {{m.line}}; background: {{m.bg}}; color: #1B1F1D; font: 600 14px Inter, sans-serif; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px">{{m.name}}<span style="font-size: 11px; font-weight: 500; color: #565D59">{{m.sub}}</span></button></sc-for>
</div>
<button type="button" style="align-self: flex-start; border: 0; background: transparent; padding: 6px 0; font: 600 14px Inter, sans-serif; color: #B8432A; cursor: pointer">Pause for 2 hours</button>
</div>
</div>

<div style="background: #FFFFFF; border-radius: 20px; padding: 4px 16px; opacity: {{sub}}">
<div style="padding: 10px 0 4px; font-size: 15px; font-weight: 600">Use it for</div>
<sc-for list="{{uses}}" as="u" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 1px solid #EDEFEB">
<span style="flex: 1"><span style="display: block; font-size: 15px">{{u.name}}</span><span style="display: block; font-size: 12px; color: #565D59">{{u.sub}}</span></span>
<button type="button" role="switch" aria-checked="{{u.on}}" aria-label="{{u.name}}" data-action="{{u.flip}}" style="width: 52px; height: 32px; flex: none; border-radius: 99px; border: 0; padding: 3px; background: {{u.track}}; display: flex; justify-content: {{u.side}}; cursor: pointer"><span style="width: 26px; height: 26px; border-radius: 99px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2)"></span></button>
</div>
</sc-for>
</div>
<div style="font-size: 12px; color: #565D59; line-height: 1.5">No history is kept. Turning sharing off removes your status from every screen straight away.</div>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { share: true, method: 'wifi', uses: { greet: true, away: true, board: false } }; }
  renderVals() {
    const st = this.state;
    const sw = (on) => ({ track: on ? '#157A42' : '#C7CDC8', side: on ? 'flex-end' : 'flex-start' });
    const U = [['greet', 'Greet me on displays', '"Morning, Sam" on the Hallway iPad'], ['away', 'Count me for the Away scene', 'Screens sleep when everyone has left'], ['board', 'Show my board when I arrive', 'On the Hallway iPad for 10 minutes']];
    return {
      people: [
        { name: 'Sam', i: 'S', c: '#2458C6', state: st.share ? 'Home' : 'Not sharing', dot: st.share ? '#157A42' : '#A3AAA6', op: '1' },
        { name: 'Priya', i: 'P', c: '#B8432A', state: 'Home', dot: '#157A42', op: '1' },
        { name: 'Leo', i: 'L', c: '#157A42', state: 'Away', dot: '#A3AAA6', op: '0.55' },
        { name: 'Maya', i: 'M', c: '#7047D6', state: 'Not sharing', dot: '#E3E6E1', op: '0.55' }
      ],
      share: st.share, ...(() => { const s = sw(st.share); return { shareTrack: s.track, shareSide: s.side }; })(),
      flipShare: () => this.setState({ share: !st.share }),
      sub: st.share ? '1' : '0.4',
      methods: [['wifi', 'Home Wi-Fi', 'Most private'], ['geo', 'Near home', 'Within about 150 m']].map((m) => { const on = st.method === m[0]; return { name: m[1], sub: m[2], on, bg: on ? '#F0F1EE' : '#FFFFFF', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ method: m[0] }) }; }),
      uses: U.map((u) => { const on = st.share && st.uses[u[0]]; const s = sw(on); return { name: u[1], sub: u[2], on, track: s.track, side: s.side, flip: () => { if (st.share) this.setState({ uses: { ...st.uses, [u[0]]: !st.uses[u[0]] } }); } }; })
    };
  }
}
