import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: #070908; color: #D9774F; font-family: Inter, sans-serif; display: flex; flex-direction: column; justify-content: space-between; position: relative; overflow: hidden">
<div style="display: flex; justify-content: space-between; font-size: 20px; color: #C4694B">
<span>Saturday 5 December</span>
<span style="display: flex; align-items: center; gap: 10px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C4694B" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="7"></circle><path d="M12 10v3l2 2M5 4L2 7M19 4l3 3"></path></svg>Alarm 6:45 AM</span>
</div>
<div style="display: flex; align-items: flex-end; justify-content: center; gap: 18px">
<div style="font-family: Sora, sans-serif; font-weight: 200; font-size: 300px; line-height: 0.8; letter-spacing: -0.05em; font-variant-numeric: tabular-nums">11:42</div>
<div style="font-family: Sora, sans-serif; font-size: 40px; font-weight: 300; padding-bottom: 14px; color: #C4694B">PM</div>
</div>
<div style="display: flex; justify-content: space-between; align-items: flex-end; font-size: 18px; color: #C4694B">
<div>Tomorrow · Farmers market at 9:00</div>
<div style="display: flex; gap: 32px; font-variant-numeric: tabular-nums">
<span>New York 6:42 PM</span><span>Tokyo 8:42 AM</span>
</div>
</div>
</div>`;

export default class extends Sample {
  renderVals() { return {}; }
}
