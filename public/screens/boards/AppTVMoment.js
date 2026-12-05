import { Sample } from '../sample.js';

export const css = ``;

export const markup = `<div style="width: 1280px; height: 720px; position: relative; overflow: hidden; background: #E6EAE3; font-family: Inter, sans-serif; color: #1B1F1D">
<div style="position: absolute; inset: 0; box-sizing: border-box; padding: 28px 32px 36px; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 16px; opacity: 0.3">
<div style="grid-column: 1 / span 4; grid-row: 1 / span 2; background: #FFFFFF; border-radius: 24px; padding: 20px 22px; font-family: Sora, sans-serif; font-size: 96px; font-weight: 300">6:52</div>
<div style="grid-column: 5 / span 4; grid-row: 1 / span 2; background: #FFFFFF; border-radius: 24px"></div>
<div style="grid-column: 9 / span 2; grid-row: 1 / span 2; background: #FFFFFF; border-radius: 24px"></div>
<div style="grid-column: 11 / span 2; grid-row: 1 / span 2; background: #B8432A; border-radius: 24px"></div>
<div style="grid-column: 1 / span 8; grid-row: 3 / span 4; background: #FFFFFF; border-radius: 24px"></div>
<div style="grid-column: 9 / span 4; grid-row: 3 / span 4; background: #FFFFFF; border-radius: 24px"></div>
</div>
<div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 640px; border-radius: 36px; background: #FBEFD6; color: #3A2800; padding: 40px 48px; box-sizing: border-box; box-shadow: 0 30px 80px rgba(27, 31, 29, 0.25); display: flex; flex-direction: column; gap: 22px">
<div style="display: flex; align-items: center; gap: 14px"><span style="width: 48px; height: 48px; border-radius: 99px; background: #2458C6; color: #FFFFFF; font-family: Sora, sans-serif; font-size: 20px; font-weight: 600; display: flex; align-items: center; justify-content: center">S</span><span style="font-size: 20px; font-weight: 600">From Sam</span><span style="font-size: 18px; color: #6E4700">· just now</span></div>
<div style="font-family: Sora, sans-serif; font-size: 52px; font-weight: 600; line-height: 1.12; letter-spacing: -0.01em">Dinner at 7. Wash your hands first!</div>
<div style="display: flex; align-items: center; gap: 16px"><span style="flex: 1; height: 8px; border-radius: 8px; background: #EEDAB0; position: relative; overflow: hidden"><span style="position: absolute; left: 0; top: 0; bottom: 0; width: 90%; border-radius: 8px; background: #6E4700"></span></span><span style="font-size: 18px; font-weight: 600">9 min left</span></div>
</div>
<div style="position: absolute; left: 32px; bottom: 22px; display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-radius: 99px; background: #FFFFFF; font-size: 16px; color: #3D4440"><span style="width: 10px; height: 10px; border-radius: 99px; background: #2458C6"></span>Sent to Kitchen TV only · clears itself, or from any phone</div>
</div>`;

export default class extends Sample {
  renderVals() { return {}; }
}
