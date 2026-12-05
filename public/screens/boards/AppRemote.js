import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #F4F5F2; color: #1B1F1D; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="padding: 52px 20px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppDisplay" aria-label="Back" style="width: 44px; height: 44px; margin-left: -10px; display: flex; align-items: center; justify-content: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
<span style="height: 40px; padding: 0 14px; border-radius: 99px; background: #FFFFFF; font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 8px"><span style="width: 8px; height: 8px; border-radius: 99px; background: #157A42"></span>Kitchen TV<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></span>
<span style="width: 34px"></span>
</div>

<div style="border-radius: 20px; background: #1B1F1D; padding: 8px">
<div style="position: relative; height: 176px; border-radius: 13px; overflow: hidden; background: {{pv.bg}}">
<sc-if value="{{pv.isGrid}}" hint-placeholder-val="{{ true }}">
<div style="position: absolute; inset: 7px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 4px">
<sc-for list="{{pv.tiles}}" as="t" hint-placeholder-count="6"><span style="grid-column: {{t.col}}; grid-row: {{t.row}}; border-radius: 6px; background: {{t.bg}}; color: {{t.fg}}; font: 600 9px Inter, sans-serif; padding: 5px">{{t.label}}</span></sc-for>
</div>
</sc-if>
<sc-if value="{{pv.isClock}}" hint-placeholder-val="{{ false }}">
<div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: Sora, sans-serif; font-weight: 200; font-size: 72px; color: #D9774F; letter-spacing: -0.04em">11:42</div>
</sc-if>
</div>
<div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 6px 0; color: #C9D1CC; font-size: 12px">
<span>Now showing · <strong style="color: #FFFFFF; font-weight: 600">{{pv.name}}</strong></span>
<span style="display: flex; gap: 5px"><sc-for list="{{dots}}" as="d" hint-placeholder-count="3"><span style="width: {{d.w}}; height: 6px; border-radius: 99px; background: {{d.c}}"></span></sc-for></span>
</div>
</div>

<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
<sc-for list="{{actions}}" as="a" hint-placeholder-count="3">
<button type="button" data-action="{{a.run}}" aria-pressed="{{a.on}}" style="height: 92px; border: 0; border-radius: 22px; background: {{a.bg}}; color: {{a.fg}}; font: 600 13px Inter, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; cursor: pointer; padding: 0">
<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="{{a.fg}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{a.icon}}"></path></svg>{{a.label}}
</button>
</sc-for>
</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
<a href="?screen=AppSendMoment" style="height: 60px; border-radius: 18px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; display: flex; align-items: center; gap: 10px; padding: 0 14px; font-size: 15px; font-weight: 600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B8432A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-2-6z"></path></svg>Send a moment</a>
<a href="?screen=AppAllScreens" style="height: 60px; border-radius: 18px; background: #FFFFFF; color: #1B1F1D; text-decoration: none; display: flex; align-items: center; gap: 10px; padding: 0 14px; font-size: 15px; font-weight: 600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2458C6" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 4h8v6H3zM13 4h8v6h-8zM3 14h8v6H3zM13 14h8v6h-8z"></path></svg>All screens</a>
</div>
<div style="background: #FFFFFF; border-radius: 18px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px">
<span style="display: flex; justify-content: space-between; font-size: 15px"><span style="font-weight: 600">Brightness</span><span style="color: #565D59">{{bright}}%</span></span>
<span style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px">
<sc-for list="{{levels}}" as="l" hint-placeholder-count="5"><button type="button" data-action="{{l.pick}}" aria-label="{{l.v}} percent" style="height: 32px; border: 0; border-radius: 8px; background: {{l.bg}}; cursor: pointer"></button></sc-for>
</span>
</div>
<div style="font-size: 13px; color: #565D59; text-align: center">Every member can use the remote. Settings need an owner or admin.</div>
</div>

<sc-if value="{{hasToast}}" hint-placeholder-val="{{ true }}">
<div role="status" style="position: absolute; left: 20px; right: 20px; bottom: 34px; height: 56px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; display: flex; align-items: center; gap: 12px; padding: 0 8px 0 16px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2)">
<span style="flex: 1; font-size: 14px">{{toast}}</span>
<button type="button" data-action="{{undo}}" style="height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: #2A302D; color: #FF8A5B; font: 600 14px Inter, sans-serif; cursor: pointer">Undo</button>
</div>
</sc-if>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { board: 1, night: false, full: false, bright: 80, last: { label: 'Switched Kitchen TV to Morning', prev: { board: 0, night: false, full: false, bright: 80 } } }; }
  renderVals() {
    const st = this.state;
    const boards = [
      { name: 'Family hub', bg: '#E6EAE3', tiles: [['1 / span 4', '1 / span 2', 'Clock'], ['5 / span 4', '1 / span 2', 'World clock'], ['9 / span 2', '1 / span 2', 'Weather'], ['11 / span 2', '1 / span 2', 'Date'], ['1 / span 8', '3 / span 4', 'Schedule'], ['9 / span 4', '3 / span 4', 'Groceries']] },
      { name: 'Morning', bg: '#DCE6F2', tiles: [['1 / span 8', '1 / span 2', 'Today timeline'], ['9 / span 4', '1 / span 2', 'Clock'], ['1 / span 4', '3 / span 4', 'Grab and go'], ['5 / span 4', '3 / span 4', 'Routines'], ['9 / span 4', '3 / span 4', 'Chores']] },
      { name: 'Ambient', bg: '#070908', tiles: [] }
    ];
    const snap = () => ({ board: st.board, night: st.night, full: st.full, bright: st.bright });
    const act = (label, change) => this.setState({ ...change, last: { label, prev: snap() } });
    const b = boards[st.board];
    const clock = st.night || st.board === 2;
    const icons = { prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', night: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' };
    const nb = (d) => (st.board + d + boards.length) % boards.length;
    return {
      pv: { name: st.night ? 'Night mode' : (st.full ? b.name + ' · Schedule fullscreen' : b.name), bg: clock ? '#070908' : b.bg, isClock: clock, isGrid: !clock, tiles: (st.full ? [['1 / span 12', '1 / span 6', 'Schedule · fullscreen']] : b.tiles).map((t) => ({ col: t[0], row: t[1], label: t[2], bg: '#FFFFFF', fg: '#1B1F1D' })) },
      dots: boards.map((x, i) => ({ w: i === st.board ? '18px' : '6px', c: i === st.board ? '#FFFFFF' : '#6B7570' })),
      actions: [
        { label: 'Previous', icon: icons.prev, on: false, bg: '#FFFFFF', fg: '#1B1F1D', run: () => act('Switched Kitchen TV to ' + boards[nb(-1)].name, { board: nb(-1), full: false }) },
        { label: 'Next board', icon: icons.next, on: false, bg: '#1B1F1D', fg: '#FFFFFF', run: () => act('Switched Kitchen TV to ' + boards[nb(1)].name, { board: nb(1), full: false }) },
        { label: st.night ? 'Night on' : 'Night', icon: icons.night, on: st.night, bg: st.night ? '#7047D6' : '#FFFFFF', fg: st.night ? '#FFFFFF' : '#1B1F1D', run: () => act(st.night ? 'Night mode off' : 'Night mode on for Kitchen TV', { night: !st.night }) }
      ].concat([{ label: st.full ? 'Exit full' : 'Fullscreen', icon: icons.full, on: st.full, bg: st.full ? '#1B1F1D' : '#FFFFFF', fg: st.full ? '#FFFFFF' : '#1B1F1D', run: () => act(st.full ? 'Back to the full board' : 'Schedule is fullscreen for 10 min', { full: !st.full }) }]),
      bright: st.bright,
      levels: [20, 40, 60, 80, 100].map((v) => ({ v, bg: v <= st.bright ? '#1B1F1D' : '#E3E6E1', pick: () => act('Brightness ' + v + '%', { bright: v }) })),
      hasToast: !!st.last, toast: st.last ? st.last.label : '',
      undo: () => { if (st.last) this.setState({ ...st.last.prev, last: null }); }
    };
  }
}
