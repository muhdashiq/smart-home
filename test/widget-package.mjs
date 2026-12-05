// Exercise the documented contribution path in isolation from the shipping catalog.
import assert from 'node:assert/strict';
import { testV1Widgets } from './v1-widgets.mjs';
import { spawnSync } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { widgetCatalog as shippingCatalog } from '../src/widget-catalog.js';
import { validFamilyTiles } from '../src/family-tiles.js';
import { newWidget as makeWidget, validCustomViews, validWidgetInstance } from '../src/widget-catalog.js';
import { layoutChoices, mergedSlot, splitSlot } from '../src/layout-catalog.js';
import { reconcileLibrary, approveLibrary } from '../src/widget-library.js';
import { makeSlotBoard,suggestedFill } from '../src/slot-boards.js';
import { widgetRenderers } from '../scripts/widget-renderers.mjs';

const priorVersion={widgetLibrary:{photos:'0.9.0'},widgetGrants:{photos:[]}};
assert.equal(reconcileLibrary(priorVersion).widgetLibrary.photos,'0.9.0');
const permitted={...priorVersion,widgetGrants:{photos:['photos']}};
assert.equal(reconcileLibrary(permitted).widgetLibrary.photos,shippingCatalog.photos.version);
assert.equal(reconcileLibrary({...permitted,autoWidgetUpdates:false}).widgetLibrary.photos,'0.9.0');
assert.deepEqual(approveLibrary(priorVersion,{photos:shippingCatalog.photos.version}).widgetGrants.photos,['photos']);
assert.equal(layoutChoices.length,16);
for (const [id] of layoutChoices) {
  let board=makeSlotBoard(id);
  assert.ok(validCustomViews([board]),id+' accepts empty slots');
  for (const side of Object.keys(board.slots)) board=suggestedFill(board,side);
  assert.ok(validCustomViews([board]),id+' accepts all suggested fills');
  const side=Object.keys(board.slots)[0];
  const first=board.slots[side][0];
  const duplicate={...board,slots:{...board.slots,[side]:[...board.slots[side],first]}};
  assert.ok(!validCustomViews([duplicate]),id+' rejects overlapping slots');
}
const pair=splitSlot({size:'W',col:1,row:1},'landscape','horizontal');
assert.deepEqual(mergedSlot(...pair,'landscape'),{size:'W',col:1,row:1});
function widgetBoard(widget) {
  return { id:'view-test',name:'Test board',layout:'slots',widgets:[widget],
    slots:{landscape:[{size:widget.size,col:1,row:1,widgetId:widget.id}]} };
}
const clock = makeWidget('clock');
assert.ok(validCustomViews([widgetBoard(clock)]));
assert.ok(!validCustomViews([{ ...widgetBoard(clock),layout:'grid' }]));
assert.ok(!validCustomViews([widgetBoard({...clock,settings:{mode:'Unknown'}})]));
assert.ok(!validCustomViews([widgetBoard({...clock,position:{col:-1,row:2}})]));
const cityNames = ['London','Tokyo','Sydney','Paris','Dubai','New York'];
for (const [size,limit] of [['S',0],['M',3],['L',3],['W',6],['F',6],['compact',3],['wide',6]]) {
  const packaged = settings => validWidgetInstance({...clock,size,settings});
  assert.ok(packaged({cities:cityNames.slice(0,limit)}), size + ' should accept the limit');
  assert.ok(packaged({city:'Tokyo'}), size + ' should accept the legacy single city');
  if (limit < 6) assert.ok(!packaged({cities:cityNames.slice(0,limit+1)}), size + ' should reject extra cities');
  if (['M','L','W'].includes(size)) {
    const world = settings => validFamilyTiles([{id:'world',native:true,type:'clock',size,settings}]);
    assert.ok(world({cities:cityNames.slice(0,limit)}));
    if (limit < 6) assert.ok(!world({cities:cityNames.slice(0,limit+1)}));
  }
}

const root = await mkdtemp(join(tmpdir(), 'home-display-widget-'));
let server;
try {
  await cp(new URL('../src', import.meta.url), join(root, 'src'), { recursive: true });
  await mkdir(join(root, 'scripts'));
  await cp(new URL('../scripts/check-widget.mjs', import.meta.url), join(root, 'scripts/check-widget.mjs'));
  await symlink(new URL('../node_modules', import.meta.url), join(root, 'node_modules'), 'dir');
  await writeFile(join(root, 'package.json'), '{"type":"module"}');

  const folder = join(root, 'src/widgets/fixturecalendar');
  await mkdir(folder);
  const manifest = JSON.parse(await readFile(join(root, 'src/widgets/clock/manifest.json'), 'utf8'));
  Object.assign(manifest, { packageId: 'fixture/calendar', title: 'Calendar fixture',
    description: 'Review upcoming household dates.', source: 'Display calendar' });
  await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest));
  await appendFile(join(root, 'src/widget-packages.js'),
    "\nexport { default as fixturecalendar } from './widgets/fixturecalendar/manifest.json' with { type: 'json' };\n");
  const check = () => spawnSync(process.execPath, ['scripts/check-widget.mjs'], { cwd: root, encoding: 'utf8' });
  assert.match(check().stderr, /Missing Widget.jsx renderer for fixture\/calendar/);
  await writeFile(join(folder, 'Widget.jsx'), `import React from 'react';
    export default function Calendar({ settings }) {
      return <p>{settings.showDate ? 'Upcoming date' : 'Date hidden'}</p>;
    }`);
  assert.equal(check().status, 0);

  // Model catalog growth without publishing fixture packages to households.
  const packageCount = Object.keys(shippingCatalog).length + 1;
  for (let i = packageCount; i < 30; i++) {
    const type = 'fixture' + i;
    const dir = join(root, 'src/widgets', type);
    await mkdir(dir);
    await writeFile(join(dir, 'manifest.json'), JSON.stringify({
      ...manifest, packageId: 'fixture/' + type, title: 'Stopwatch ' + i, description: 'Measure elapsed time.',
    }));
    await writeFile(join(dir, 'Widget.jsx'), "export { default } from '../fixturecalendar/Widget.jsx';");
    await appendFile(join(root, 'src/widget-packages.js'),
      `export { default as ${type} } from './widgets/${type}/manifest.json' with { type: 'json' };\n`);
  }

  const { widgetCatalog, createWidgetCatalog, newWidget } = await import(pathToFileURL(join(root, 'src/widget-catalog.js')));
  assert.equal(widgetCatalog.fixturecalendar.description, manifest.description);
  assert.throws(() => createWidgetCatalog({ first: manifest, second: manifest }), /Duplicate widget package/);
  assert.throws(() => createWidgetCatalog({ calendar: { ...manifest, hostApi: { min: 2, max: 2 } } }), /incompatible/);
  const { validScreen, defaultScreen } = await import(pathToFileURL(join(root, 'src/display-settings.js')));
  const widget = newWidget('fixturecalendar');
  const view = widgetBoard(widget);
  assert.ok(validScreen({ ...defaultScreen, views: [view.id], customViews: [view] }));

  server = await createServer({ root, configFile: false, plugins: [widgetRenderers(widgetCatalog)],
    cacheDir: join(root, '.vite'), server: { middlewareMode: true, hmr: false, watch: null } });
  const { default: WidgetView } = await server.ssrLoadModule('/src/WidgetView.jsx');
  const { default: WidgetPreview } = await server.ssrLoadModule('/src/WidgetPreview.jsx');
  const { default: WidgetLibrary } = await server.ssrLoadModule('/src/WidgetLibrary.jsx');
  const { SampleTile } = await server.ssrLoadModule('/src/DraftPreview.jsx');
  const { searchWidgets } = await server.ssrLoadModule('/src/widget-search.js');
  const library = renderToStaticMarkup(createElement(WidgetLibrary, { viewName: view.name }));
  assert.equal((library.match(/data-widget-type=/g) || []).length, Math.max(30, packageCount));
  assert.match(library, /Review upcoming household dates/);
  const memberPicker = renderToStaticMarkup(createElement(WidgetLibrary, {
    viewName:view.name, permitted:new Set(['clock','current','calendar','list'])
  }));
  assert.match(memberPicker,/data-widget-type="list"/);
  assert.doesNotMatch(memberPicker,/data-widget-type="fixturecalendar"|data-widget-type="guestwifi"/);
  assert.ok(searchWidgets(widgetCatalog, 'household dates').some(([type]) => type === 'fixturecalendar'));
  assert.match(renderToStaticMarkup(createElement(SampleTile, { type: 'fixturecalendar' })), /Upcoming date/);
  assert.match(renderToStaticMarkup(createElement(WidgetPreview)), /Calendar fixture/);
  assert.match(renderToStaticMarkup(createElement(WidgetView, { view })), /Upcoming date/);
  widget.settings = { showDate: false };
  assert.match(renderToStaticMarkup(createElement(WidgetView, { view })), /Date hidden/);
  const { sample } = await server.ssrLoadModule('/src/widget-sample.js');
  for (const [type, text] of [['calendar','Lunch together'], ['list','Fresh bread']]) {
    const instance = newWidget(type);
    const preview = renderToStaticMarkup(createElement(WidgetView, { ...sample, view: widgetBoard(instance) }));
    assert.match(preview, new RegExp(text));
  }
  const scoped=suggestedFill(makeSlotBoard('per-person'),'landscape',[{id:'alex'},{id:'priya'},{id:'sam'}]);
  assert.deepEqual(scoped.widgets.map(w=>w.personId),['alex','alex','priya','priya','sam','sam']);
  testV1Widgets(WidgetView,sample);
  const isolated=renderToStaticMarkup(createElement(WidgetView,{...sample,view:scoped}));
  assert.doesNotMatch(isolated,/Lunch together|Fresh bread/);
  const held=renderToStaticMarkup(createElement(WidgetView,{...sample,board:{...sample.board,screen:priorVersion},view:widgetBoard({...newWidget('photos'),size:'M'})}));
  assert.match(held,/Update this widget/);
  assert.doesNotMatch(held,/<img/);
  const calendar = newWidget('calendar');
  const breakfast = { id: 'breakfast', title: 'Breakfast', startAt: '2026-12-05T07:00:00Z' };
  const schedule = events => renderToStaticMarkup(createElement(WidgetView, {
    ...sample, board: { ...sample.board, events: [...events, ...sample.board.events] },
    view: widgetBoard(calendar),
  }));
  for (const ended of [breakfast, { ...breakfast, endAt: sample.now.toISOString() }]) {
    assert.doesNotMatch(schedule([ended]), /Breakfast/);
    assert.match(schedule([ended]), /Lunch together/);
  }
  assert.match(schedule([{ ...breakfast, endAt: '2026-12-05T09:00:00Z' }]), /Breakfast/);
  console.log('Verified board templates, placement, calendar size rules, shared widget content, and package registration in a 30-entry library.');
} finally {
  if (server) await server.close();
  await rm(root, { recursive: true, force: true });
}
