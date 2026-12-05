import { Sample } from '../sample.js';

export const css = `.slot{border-radius:5px;display:flex;align-items:center;justify-content:center;font:600 11px Inter,sans-serif;color:#1B1F1D}`;

export const markup = `<div style="width: 1440px; box-sizing: border-box; padding: 64px; background: #EEF0EB; color: #1B1F1D; font-family: Inter, sans-serif; display: flex; flex-direction: column; gap: 44px">

<header style="display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; flex-wrap: wrap">
<div style="max-width: 760px"><h1 style="margin: 0; font-family: Sora, sans-serif; font-size: 44px; font-weight: 600; letter-spacing: -0.02em">Layouts</h1>
<p style="margin: 8px 0 0; font-size: 17px; color: #565D59">A layout is a set of blocks, each one a standard widget size, that tiles the board. People pick one or more layouts for a display, or build their own, then fill each block with a widget that supports that size.</p></div>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<sc-for list="{{legend}}" as="l" hint-placeholder-count="6"><span style="display: flex; align-items: center; gap: 6px; font-size: 13px; padding: 6px 10px; border-radius: 99px; background: #FFFFFF"><span style="width: 14px; height: 14px; border-radius: 4px; background: {{l.c}}"></span>{{l.k}} · {{l.dims}}</span></sc-for>
</div>
</header>

<section style="display: flex; flex-direction: column; gap: 18px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">TV and iPad landscape · 12 × 6 grid</h2><span style="font-size: 14px; color: #565D59">10 starting layouts</span></div>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px">
<sc-for list="{{land}}" as="t" hint-placeholder-count="10">
<div style="background: #FFFFFF; border-radius: 20px; padding: 14px; display: flex; flex-direction: column; gap: 10px">
<div style="aspect-ratio: 2 / 1; border-radius: 10px; background: #1B1F1D; padding: 5px; box-sizing: border-box; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: repeat(6, minmax(0, 1fr)); gap: 3px">
<sc-for list="{{t.slots}}" as="s" hint-placeholder-count="6"><span class="slot" style="grid-column: {{s.col}}; grid-row: {{s.row}}; background: {{s.c}}">{{s.k}}</span></sc-for>
</div>
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px"><span style="font-size: 16px; font-weight: 600">{{t.name}}</span><span style="font-size: 12px; color: #565D59; white-space: nowrap">{{t.count}}</span></div>
<div style="font-size: 13px; color: #3D4440; line-height: 1.45">{{t.use}}</div>
</div>
</sc-for>
</div>
</section>

<section style="display: flex; flex-direction: column; gap: 18px">
<div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">iPad portrait · 6 × 10 grid</h2><span style="font-size: 14px; color: #565D59">W, XL and F stretch to the full 6 columns</span></div>
<div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 20px">
<sc-for list="{{port}}" as="t" hint-placeholder-count="6">
<div style="background: #FFFFFF; border-radius: 20px; padding: 14px; display: flex; flex-direction: column; gap: 10px">
<div style="aspect-ratio: 3 / 5; border-radius: 10px; background: #1B1F1D; padding: 5px; box-sizing: border-box; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-template-rows: repeat(10, minmax(0, 1fr)); gap: 3px">
<sc-for list="{{t.slots}}" as="s" hint-placeholder-count="5"><span class="slot" style="grid-column: {{s.col}}; grid-row: {{s.row}}; background: {{s.c}}">{{s.k}}</span></sc-for>
</div>
<div style="font-size: 16px; font-weight: 600">{{t.name}}</div>
<div style="font-size: 13px; color: #3D4440; line-height: 1.45">{{t.use}}</div>
</div>
</sc-for>
</div>
</section>

<section style="display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 40px">
<div style="display: flex; flex-direction: column; gap: 14px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Combining blocks</h2>
<p style="margin: 0; font-size: 15px; color: #3D4440">In the layout builder, two neighbouring blocks merge only when the result is a standard size. Splitting reverses it.</p>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
<sc-for list="{{merges}}" as="m" hint-placeholder-count="6">
<div style="background: #FFFFFF; border-radius: 16px; padding: 12px 14px; display: flex; align-items: center; gap: 12px">
<span style="display: flex; flex-direction: {{m.dir}}; gap: 3px"><span class="slot" style="width: {{m.aw}}; height: {{m.ah}}; background: {{m.ac}}">{{m.a}}</span><span class="slot" style="width: {{m.aw2}}; height: {{m.ah}}; background: {{m.ac2}}">{{m.a2}}</span></span>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#565D59" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>
<span class="slot" style="width: {{m.bw}}; height: {{m.bh}}; background: {{m.bc}}">{{m.b}}</span>
<span style="font-size: 13px; color: #3D4440; margin-left: auto; text-align: right">{{m.note}}</span>
</div>
</sc-for>
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 14px">
<h2 style="margin: 0; font-family: Sora, sans-serif; font-size: 24px; font-weight: 600">Rules</h2>
<ol style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.5; color: #1B1F1D">
<li>Every block is a standard size and snaps to even grid lines.</li>
<li>Blocks never overlap. Empty cells show the theme background on the display.</li>
<li>A block only accepts widgets that declare its size.</li>
<li>Widths are 2, 4, 8 or 12 columns, so a landscape board has no equal halves. Three equal columns (4 + 4 + 4) is the symmetric option.</li>
<li>A display can hold several boards, each with its own layout, rotated on a timer or a schedule.</li>
<li>A landscape layout and its portrait version are separate; the builder offers a suggested portrait version.</li>
</ol>
</div>
</section>
</div>`;

export default class extends Sample {
  renderVals() {
    const C = { S: '#F3D7CC', M: '#D3E0F7', L: '#D5EBDC', W: '#E6DDF7', XL: '#F7E6C4', F: '#DADFDB' };
    const sl = (k, c, r, w, h) => ({ k, c: C[k], col: (c + 1) + ' / span ' + w, row: (r + 1) + ' / span ' + h });
    const S = (c, r) => sl('S', c, r, 2, 2), M = (c, r) => sl('M', c, r, 4, 2), L = (c, r) => sl('L', c, r, 4, 4);
    const W = (c, r) => sl('W', c, r, 8, 2), XL = (c, r) => sl('XL', c, r, 8, 4);
    const Wp = (r) => sl('W', 0, r, 6, 2), XLp = (r) => sl('XL', 0, r, 6, 4);
    const row6 = (r) => [0, 2, 4, 6, 8, 10].map((c) => S(c, r));
    const tpl = (name, use, slots) => ({ name, use, slots, count: slots.length + ' blocks' });
    return {
      legend: [['S', '2 × 2'], ['M', '4 × 2'], ['L', '4 × 4'], ['W', '8 × 2'], ['XL', '8 × 4'], ['F', '12 × 6']].map((x) => ({ k: x[0], dims: x[1], c: C[x[0]] })),
      land: [
        tpl('Family hub', 'Living room. Clock, world clock, weather and date across the top; schedule and a shared list below.', [M(0, 0), M(4, 0), S(8, 0), S(10, 0), XL(0, 2), L(8, 2)]),
        tpl('Kitchen', 'Week calendar, groceries and meal plan side by side, with a today strip and clock underneath.', [L(0, 0), L(4, 0), L(8, 0), W(0, 4), M(8, 4)]),
        tpl('Morning brief', 'Hallway before school. Today’s timeline first, then three lists to grab on the way out.', [W(0, 0), M(8, 0), L(0, 2), L(4, 2), L(8, 2)]),
        tpl('Big picture', 'Family room. One large schedule, clock and weather, plus six quick numbers.', [XL(0, 0), M(8, 0), M(8, 2)].concat(row6(4))),
        tpl('Per person', 'Shared flat or busy family. A column each for three people: their day on top, their list below.', [L(0, 0), M(0, 4), L(4, 0), M(4, 4), L(8, 0), M(8, 4)]),
        tpl('Strips', 'Office nook. Three wide strips for timeline, transit and weather, each with a clock beside it.', [W(0, 0), M(8, 0), W(0, 2), M(8, 2), W(0, 4), M(8, 4)]),
        tpl('Tiles', 'Glance board. Twelve small counts and statuses with one news strip.', row6(0).concat(row6(2), [W(0, 4), M(8, 4)])),
        tpl('Photo and essentials', 'Living room by day. A large photo frame, a shared list and six small essentials.', [XL(0, 0), L(8, 0)].concat(row6(4))),
        tpl('Study', 'Homework desk. Month calendar, a large focus timer, to-dos strip and clock.', [L(0, 0), XL(4, 0), W(0, 4), M(8, 4)]),
        tpl('Ambient', 'Bedroom at night or an art display. One widget fills the screen.', [sl('F', 0, 0, 12, 6)])
      ],
      port: [
        tpl('Hallway', 'Clock, weather, month calendar, two small tiles and chores.', [M(0, 0), S(4, 0), L(0, 2), S(4, 2), S(4, 4), XLp(6)]),
        tpl('Fridge door', 'Clock strip, groceries, then the week.', [Wp(0), XLp(2), XLp(6)]),
        tpl('Kids’ room', 'Today, chores, schedule and weather in strips.', [Wp(0), Wp(2), XLp(4), Wp(8)]),
        tpl('Desk', 'Two large widgets with small tiles beside them.', [L(0, 0), S(4, 0), S(4, 2), L(0, 4), S(4, 4), S(4, 6), Wp(8)]),
        tpl('Status wall', 'Fifteen small tiles for counts and timers.', [0, 2, 4, 6, 8].reduce((a, r) => a.concat([S(0, r), S(2, r), S(4, r)]), [])),
        tpl('Ambient', 'One widget, full screen.', [sl('F', 0, 0, 6, 10)])
      ],
      merges: [
        { a: 'S', b: 'M', dir: 'row', aw: '28px', ah: '28px', ac: C.S, bw: '59px', bh: '28px', bc: C.M, note: 'Side by side' },
        { a: 'M', b: 'L', dir: 'column', aw: '59px', ah: '28px', ac: C.M, bw: '59px', bh: '59px', bc: C.L, note: 'Stacked' },
        { a: 'M', b: 'W', dir: 'row', aw: '59px', ah: '28px', ac: C.M, bw: '121px', bh: '28px', bc: C.W, note: 'Side by side' },
        { a: 'L', b: 'XL', dir: 'row', aw: '42px', ah: '42px', ac: C.L, bw: '87px', bh: '42px', bc: C.XL, note: 'Side by side' },
        { a: 'W', b: 'XL', dir: 'column', aw: '87px', ah: '20px', ac: C.W, bw: '87px', bh: '43px', bc: C.XL, note: 'Stacked' },
        { a: 'M', a2: 'S', dir: 'row', aw: '59px', aw2: '28px', ah: '28px', ac: C.M, ac2: C.S, b: '6 × 2', bw: '90px', bh: '28px', bc: '#E3E6E1', note: 'Not allowed: 6 × 2 is not a size' }
      ].map((m) => ({ a2: m.a, aw2: m.aw, ac2: m.ac, ...m }))
    };
  }
}
