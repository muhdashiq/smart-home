import { Sample } from '../sample.js';

export const css = `@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion: reduce){.pulse{animation:none!important}}`;

export const markup = `<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 64px 88px; background: #111614; color: #EEF2EF; font-family: Inter, sans-serif; display: flex; align-items: center; gap: 88px">
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 28px">
<div style="display: inline-flex; align-self: flex-start; align-items: center; gap: 10px; padding: 8px 14px; border-radius: 99px; background: #1E2623; font-size: 15px; font-weight: 500"><span class="pulse" style="width: 10px; height: 10px; border-radius: 99px; background: #FF8A5B; animation: pulse 1.6s ease-in-out infinite"></span>Waiting for a phone</div>
<h1 style="margin: 0; font-family: Sora, sans-serif; font-weight: 600; font-size: 52px; line-height: 1.05; letter-spacing: -0.02em">Set up this display</h1>
<ol style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 18px; font-size: 20px; color: #C9D1CC">
<li style="display: flex; gap: 16px; align-items: baseline"><span style="font-family: Sora, sans-serif; color: #FF8A5B; font-weight: 600">1</span>Open the Home Display app, or your phone camera</li>
<li style="display: flex; gap: 16px; align-items: baseline"><span style="font-family: Sora, sans-serif; color: #FF8A5B; font-weight: 600">2</span>Scan the code on the right</li>
<li style="display: flex; gap: 16px; align-items: baseline"><span style="font-family: Sora, sans-serif; color: #FF8A5B; font-weight: 600">3</span>Pick a room, a layout and a theme on your phone</li>
</ol>
<div style="margin-top: 12px; padding-top: 24px; border-top: 1px solid #2A3430; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 16px; color: #9AA5A0">No camera? Go to <strong style="color: #EEF2EF; font-weight: 600">homedisplay.app/pair</strong> and enter</div>
<div style="font-family: Sora, sans-serif; font-size: 44px; font-weight: 600; letter-spacing: 0.12em">K7Q · 4MX</div>
</div>
</div>
<div style="width: 400px; flex: none; display: flex; flex-direction: column; align-items: center; gap: 18px">
<div style="width: 400px; height: 400px; box-sizing: border-box; padding: 32px; background: #FFFFFF; border-radius: 32px">
<svg viewBox="0 0 25 25" width="336" height="336" role="img" aria-label="Pairing QR code" shape-rendering="crispEdges"><path d="{{qr}}" fill="#111614"></path></svg>
</div>
<div style="font-size: 15px; color: #9AA5A0">Code refreshes in 9:12 · Living room TV</div>
</div>
</div>`;

export default class extends Sample {
  renderVals() {
    const n = 25;
    const finder = (r, c) => {
      const spots = [[0, 0], [0, n - 7], [n - 7, 0]];
      for (const s of spots) {
        const y = r - s[0], x = c - s[1];
        if (y >= 0 && y < 7 && x >= 0 && x < 7) {
          const ring = Math.max(Math.abs(y - 3), Math.abs(x - 3));
          return ring === 3 || ring <= 1 ? 1 : 0;
        }
        if (y >= -1 && y <= 7 && x >= -1 && x <= 7) return 0;
      }
      return -1;
    };
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const f = finder(r, c);
        const on = f === -1 ? ((r * 7 + c * 13 + (r * c) % 5) % 3 === 0 || (r + c) % 7 === 2) : f === 1;
        if (on) d += 'M' + c + ' ' + r + 'h1v1h-1z';
      }
    }
    return { qr: d };
  }
}
