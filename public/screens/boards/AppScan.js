import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 390px; height: 844px; box-sizing: border-box; background: #1A201E; color: #FFFFFF; font-family: Inter, sans-serif; position: relative; overflow: hidden">
<div style="position: absolute; left: 0; right: 0; top: 0; padding: 60px 20px 0; display: flex; justify-content: space-between; align-items: center">
<a href="?screen=AppHome" style="font-size: 16px; font-weight: 500; color: #FFFFFF; text-decoration: none; padding: 10px 0">Cancel</a>
<span style="font-size: 16px; font-weight: 600">Scan display code</span>
<span style="width: 50px"></span>
</div>
<div style="position: absolute; left: 75px; top: 150px; width: 240px; height: 240px">
<div style="position: absolute; inset: 40px; border-radius: 12px; background: #FFFFFF; padding: 14px; box-sizing: border-box">
<svg viewBox="0 0 7 7" width="132" height="132" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 0h3v3h-3zM4 0h3v3h-3zM0 4h3v3h-3zM1 1h1v1h-1zM5 1h1v1h-1zM1 5h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM5 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1z" fill="#111614" fill-rule="evenodd"></path></svg>
</div>
<svg width="240" height="240" viewBox="0 0 240 240" fill="none" stroke="#FF8A5B" stroke-width="5" stroke-linecap="round" aria-hidden="true" style="position: absolute; inset: 0"><path d="M4 44V16A12 12 0 0 1 16 4h28M196 4h28a12 12 0 0 1 12 12v28M236 196v28a12 12 0 0 1-12 12h-28M44 236H16a12 12 0 0 1-12-12v-28"></path></svg>
</div>
<div style="position: absolute; left: 0; right: 0; top: 410px; text-align: center; font-size: 15px; color: #C9D1CC">Code recognised</div>

<div style="position: absolute; left: 0; right: 0; bottom: 0; background: #FFFFFF; color: #1B1F1D; border-radius: 28px 28px 0 0; padding: 12px 20px 34px; display: flex; flex-direction: column; gap: 18px">
<span style="align-self: center; width: 40px; height: 5px; border-radius: 99px; background: #D5DAD4"></span>
<div style="display: flex; gap: 14px; align-items: center">
<span style="width: 52px; height: 52px; border-radius: 16px; background: #E6EAE3; display: flex; align-items: center; justify-content: center"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1B1F1D" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8"></path></svg></span>
<div style="flex: 1"><div style="font-size: 13px; color: #565D59">Step 1 of 3 · Display found</div><div style="font-family: Sora, sans-serif; font-size: 20px; font-weight: 600">Living room TV</div><div style="font-size: 13px; color: #565D59">tvOS · 4K · code K7Q-4MX</div></div>
</div>
<label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; color: #3D4440">Household
<span style="display: flex; justify-content: space-between; align-items: center; height: 48px; padding: 0 14px; border-radius: 14px; background: #F4F5F2; font-size: 16px; font-weight: 500; color: #1B1F1D">Our home<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg></span></label>
<div style="display: flex; flex-direction: column; gap: 8px">
<span style="font-size: 13px; font-weight: 600; color: #3D4440">Room</span>
<div style="display: flex; flex-wrap: wrap; gap: 8px">
<sc-for list="{{rooms}}" as="r" hint-placeholder-count="5"><button type="button" data-action="{{r.pick}}" style="height: 40px; padding: 0 16px; border-radius: 99px; border: 1.5px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: 500 15px Inter, sans-serif; cursor: pointer">{{r.name}}</button></sc-for>
</div>
</div>
<a href="?screen=AppDisplay" style="height: 54px; border-radius: 16px; background: #1B1F1D; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none; display: flex; align-items: center; justify-content: center">Continue · choose layout</a>
</div>
</div>`;

export default class extends Sample {
  constructor(props) { super(props); this.state = { room: 'Living room' }; }
  renderVals() {
    const names = ['Living room', 'Kitchen', 'Bedroom', 'Hallway', 'Office'];
    return {
      rooms: names.map((name) => {
        const on = this.state.room === name;
        return { name, bg: on ? '#1B1F1D' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1B1F1D', line: on ? '#1B1F1D' : '#D5DAD4', pick: () => this.setState({ room: name }) };
      })
    };
  }
}
