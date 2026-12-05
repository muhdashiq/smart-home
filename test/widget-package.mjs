// Exercise the documented contribution path in isolation from the shipping catalog.
import assert from 'node:assert/strict';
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
import { validCustomViews } from '../src/widget-catalog.js';
import { availablePositions, placeWidgets } from '../src/board-layout.js';
import { makeBoard, templates } from '../src/board-templates.js';
import { widgetRenderers } from '../scripts/widget-renderers.mjs';

for (const name of Object.keys(templates)) assert.ok(validCustomViews([makeBoard(name,name)]));
const focus = makeBoard('Focus','Kitchen board');
const [agenda, clock] = focus.widgets;
clock.position = availablePositions(focus.widgets, clock.id).at(-1);
assert.ok(validCustomViews([focus]));
const statusWall = Array.from({length: 15}, () => ({ ...makeBoard('Ambient', 'Clock').widgets[0], size: 'S' }));
assert.ok(validCustomViews([{ ...focus, widgets: statusWall }]));
assert.ok(!validCustomViews([{ ...focus, layout: 'stack', widgets: statusWall }]));
assert.equal(placeWidgets(focus.widgets)[1].col, clock.position.col);
assert.equal(placeWidgets(focus.widgets)[1].row, clock.position.row);
assert.ok(placeWidgets(focus.widgets, true));
assert.ok(!validCustomViews([{ ...focus, widgets: [{ ...agenda, size: 'S' }] }]));
assert.ok(!validCustomViews([{ ...focus, widgets: [{ ...clock, size: 'F' }, agenda] }]));
assert.ok(!validCustomViews([{ ...focus, widgets: [{ ...clock, settings: { mode: 'Unknown' } }] }]));
assert.ok(!validCustomViews([{ ...focus, widgets: [{ ...clock, position: { col: -1, row: 2 } }] }]));

const cityNames = ['London','Tokyo','Sydney','Paris','Dubai','New York'];
for (const [size,limit] of [['S',0],['M',3],['L',3],['W',6],['F',6],['compact',3],['wide',6]]) {
  const packaged = settings => validCustomViews([{ ...focus, widgets:[{...clock,position:undefined,size,settings}] }]);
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
  const view = { id: 'view-test', name: 'Fixture board', layout: 'grid', widgets: [widget] };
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
  assert.ok(searchWidgets(widgetCatalog, 'household dates').some(([type]) => type === 'fixturecalendar'));
  assert.match(renderToStaticMarkup(createElement(SampleTile, { type: 'fixturecalendar' })), /Upcoming date/);
  assert.match(renderToStaticMarkup(createElement(WidgetPreview)), /Calendar fixture/);
  assert.match(renderToStaticMarkup(createElement(WidgetView, { view })), /Upcoming date/);
  widget.settings = { showDate: false };
  assert.match(renderToStaticMarkup(createElement(WidgetView, { view })), /Date hidden/);
  const { sample } = await server.ssrLoadModule('/src/widget-sample.js');
  for (const [type, text] of [['calendar','Lunch together'], ['list','Fresh bread']]) {
    const instance = newWidget(type);
    const preview = renderToStaticMarkup(createElement(WidgetView, { ...sample, view: { ...focus, widgets: [instance] } }));
    assert.match(preview, new RegExp(text));
  }
  const calendar = newWidget('calendar');
  const breakfast = { id: 'breakfast', title: 'Breakfast', startAt: '2026-12-05T07:00:00Z' };
  const schedule = events => renderToStaticMarkup(createElement(WidgetView, {
    ...sample, board: { ...sample.board, events: [...events, ...sample.board.events] },
    view: { ...focus, widgets: [calendar] },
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
