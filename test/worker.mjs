import assert from 'node:assert/strict';
import { testGuestWifi } from './v1-widgets.mjs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { registerHooks } from 'node:module';
import { defaultScreen, defaultSleep, sleepingAt, validScreen } from '../src/display-settings.js';

import { themes, themeStyle, findTheme, migrateThemeId } from '../src/themes.js';
import { validateManifest } from '../src/widget-manifest.js';
import { memberPackageTypes } from '../src/widget-library.js';
import { makeSlotBoard, suggestedFill } from '../src/slot-boards.js';
import { newWidget, widgetCatalog } from '../src/widget-catalog.js';
import { retireStoredBoards } from '../server/retire-boards.js';
import { displayState, normalizeState } from '../server/household-state.js';

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

assert.equal(validScreen({ ...defaultScreen, theme: undefined }), true);
assert.equal(validScreen({ ...defaultScreen, theme: 'unknown' }), false);
assert.deepEqual(themes.map(theme => theme.id), ['daylight','garden','sky','blush','sand','lavender','midnight','ocean','forest','plum','graphite','high-contrast','auto']);
for (const [replacement,retired] of [['daylight',['porcelain','sage','linen','glacier','wisteria','blossom','apricot','sea-glass']],
  ['midnight',['pine','tidal-blue','amethyst','ember','rosewood','starlight']]]) {
  for (const old of retired) {
    assert.equal(migrateThemeId(old),replacement);
    assert.equal(findTheme(old),undefined);
    assert.equal(validScreen({...defaultScreen,theme:old}),false);
  }
}
assert.equal(migrateThemeId('custom:glacier:starlight:123abc:gradient'),'custom:daylight:midnight:123abc:gradient');
for (const theme of themes) {
  assert.ok(validScreen({ ...defaultScreen, theme: theme.id }));
  for (const foreground of ['ink', 'muted', 'accent']) {
    for (const background of ['canvas', 'surface', 'raised']) {
      const a = luminance(themeStyle(theme)['--'+foreground]);
      const b = luminance(theme[background]);
      assert.ok((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
        theme.name + ' contrast for ' + foreground + ' on ' + background);
    }
  }
}

function slotBoard(widgets, id = 'view-gallery') {
  return { id, name: 'Gallery', templateId: 'custom', layout: 'slots', widgets,
    slots: { landscape: widgets.map((w, i) => ({ size: w.size, col: i * 4 + 1, row: 1, widgetId: w.id })) } };
}
const gallery = slotBoard([{ ...newWidget('photos'), size: 'M' }]);
const customScreen = { ...defaultScreen, views: [gallery.id], customViews: [gallery] };
assert.equal(validScreen(customScreen), true);
assert.equal(validScreen({ ...customScreen, views: ['view-missing'] }), false);
assert.equal(validScreen({ ...customScreen, customViews: [gallery, gallery] }), false);
const clock = { ...newWidget('clock'), size:'M' };
for (const patch of [{ type:'unknown' }, { size:'giant' }, { seconds:1 }, { motion:'flash' }, { settings:{showDate:1} }, { settings:{extra:true} }]) {
  assert.equal(validScreen({ ...customScreen, customViews:[slotBoard([{...clock,...patch}])] }), false);
}
const retired = { id:'view-prior', name:'Kitchen', layout:'grid', widgets:[clock] };
assert.equal(validScreen({ ...customScreen, customViews:[retired] }), false);
for (const patch of [{ hostApi: { min: 2, max: 3 } }, { capabilities: ['private'] }, { sizes: [] },
  { settings: { field: { type: 'boolean', default: 1, label: 'Field' } } }]) {
  assert.throws(() => validateManifest({ ...widgetCatalog.clock, ...patch }));
}
const galleryState = { displays: [customScreen], photos: [{ id: 'family' }], events: [], tasks: [], people: [] };
assert.deepEqual(displayState(galleryState).photos, galleryState.photos);
const restrictedPhotos = [...galleryState.photos,{id:'hidden',showOnDisplay:false},{id:'private',visibility:'private'}];
assert.deepEqual(displayState({...galleryState,photos:restrictedPhotos}).photos,galleryState.photos);
assert.deepEqual(displayState({...galleryState,photos:restrictedPhotos,displays:[{...defaultScreen,theme:'custom:daylight:none:default:photo'}]}).photos,galleryState.photos);
assert.deepEqual(displayState({ ...galleryState, displays: [{ ...customScreen, views: ['family'] }] }).photos, []);

const previousScreen = { ...customScreen, id: 'kitchen', views:['today'], layoutRevision: undefined, timeZone: 'Europe/London' };
const updatedState = normalizeState({ ...galleryState, displays: [previousScreen, customScreen], shopping: [
  { id: 'shared', title: 'Milk', quantity: '2', showOnDisplay: true },
  { id: 'old', title: 'Old shopping' }, { id: 'private', visibility: 'private', showOnDisplay: true },
] });
const kitchen = displayState(updatedState, 'kitchen');
assert.deepEqual(kitchen.screen.views, ['family']);
assert.equal(kitchen.screen.timeZone, previousScreen.timeZone);
assert.deepEqual(kitchen.shopping.map(({ id, quantity }) => [id, quantity]), [['shared', '2']]);
assert.deepEqual(updatedState.displays.find(({id}) => id === 'default'), {
  ...customScreen, widgetLibrary:{photos:widgetCatalog.photos.version}, widgetGrants:{photos:widgetCatalog.photos.capabilities}
});
assert.deepEqual(normalizeState(updatedState), updatedState);

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { url: 'data:text/javascript,export class DurableObject { constructor(ctx) { this.ctx = ctx; } }', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
crypto.subtle.timingSafeEqual = (left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right));
const { default: worker, Household } = await import('../.worker-build/worker.mjs');
hook.deregister();
assert.ok(Object.hasOwn(Household.prototype, 'startPairing'), 'Export the household RPC implementation directly');

const db = new DatabaseSync(':memory:');
const storage = {
  sql: {
    exec(sql, ...values) {
      const rows = db.prepare(sql).all(...values);
      return { toArray: () => rows };
    },
  },
  transactionSync: (operation) => {
    db.exec('BEGIN');
    try { const result = operation(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  },
};
const household = new Household({ storage }, {
  DISPLAY_CODE:'TEST-DISPLAY',
  TODOIST_CLIENT_ID: 'test-client', TODOIST_CLIENT_SECRET: 'test-secret', WIDGET_TOKEN_KEY: Buffer.alloc(32, 7).toString('base64'),
});
let refreshCount = 0;
household.todoist.request = async (url, options) => {
  if (url.endsWith('/oauth/access_token')) {
    const refresh = options.body.get('refresh_token');
    if (refresh) refreshCount++;
    const account = refresh?.slice(8) || options.body.get('code');
    assert.ok(['Personal', 'Work'].includes(account));
    return Response.json({ access_token: 'private-' + account, refresh_token: 'refresh-' + account,
      expires_in: refresh ? 3600 : 1, scope: 'data:read' });
  }
  assert.equal(url, 'https://api.todoist.com/api/v1/tasks?limit=6');
  const account = options.headers.Authorization.slice('Bearer private-'.length);
  return Response.json({ results: [{ id: '1', content: account + ' task', description: 'private note' }] });
};
const env = { DISPLAY_CODE: 'TEST-DISPLAY', PLANNER_CODE: 'TEST-PLANNER', HOUSEHOLD: { getByName: () => household } };

function api(origin, action, method = 'GET', body, cookie, requestOrigin = origin) {
  return worker.fetch(new Request(origin + '/api/household/' + action, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { Origin: requestOrigin, Cookie: cookie || '' },
  }), env);
}

if (process.argv[2] === 'serve') {
  const dir = new URL('../dist/', import.meta.url);
  const assetTypes = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
  env.ASSETS = {
    async fetch(request) {
      const url = new URL(request.url);
      if (['/prepare', '/planner', '/screens'].includes(url.pathname)) {
        url.pathname += '/';
        return Response.redirect(url, 308);
      }
      const pages = { '/': 'index.html', '/planner/': 'planner/index.html', '/prepare/': 'prepare/index.html', '/screens/': 'screens/index.html' };
      const file = pages[url.pathname] ?? url.pathname.slice(1);
      const type = assetTypes[file.split('.').pop()] ?? 'application/octet-stream';
      try { return new Response(readFileSync(new URL(file, dir)), { headers: { 'Content-Type': type } }); }
      catch { return new Response('Missing', { status: 404 }); }
    },
  };
  // Dropping connections also takes the service worker offline, independently of Chrome's page emulation.
  let offline = false;
  process.on('message', message => {
    offline = message.offline;
    process.send({ offline });
  });
  createServer(async (req, res) => {
    if (offline) return req.socket.destroy();
    try {
      const method = req.method;
      const body = method === 'GET' || method === 'HEAD' ? undefined : Readable.toWeb(req);
      const request = new Request('http://' + req.headers.host + req.url, { method, headers: req.headers, body, duplex: 'half' });
      const result = await worker.fetch(request, env);
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(Buffer.from(await result.arrayBuffer()));
    } catch (error) {
      console.error(error);
      res.writeHead(500).end();
    }
  }).listen(0, '127.0.0.1', function () { console.log('Browser server:', this.address().port); });
} else {
  const origin = 'https://display.test';
  let response = await api(origin, 'unlock', 'POST', { code: 'TEST-PLANNER' });
  assert.equal(response.status, 200);
  const plannerCookie = response.headers.get('set-cookie').split(';')[0];
  assert.equal((await api(origin, 'devices')).status, 401);
  const legacyExpiry = Math.floor(Date.now() / 1000) + 300;
  const oldSession = createHmac('sha256', env.PLANNER_CODE).update('planner:' + legacyExpiry).digest('hex');
  assert.equal((await api(origin, 'planner', 'GET', undefined, 'home_display_planner=' + legacyExpiry + '.' + oldSession)).status, 401);
  assert.equal((await api(origin, 'devices', 'DELETE', undefined, plannerCookie, 'https://elsewhere.test')).status, 403);

  async function pair(name) {
    const request = await (await api(origin, 'pair-start', 'POST')).json();
    assert.equal((await api(origin, 'pair-approve', 'POST', request)).status, 401);
    assert.deepEqual(await (await api(origin, 'pair-poll', 'POST', request)).json(), { paired: false });
    assert.equal((await api(origin, 'pair-approve', 'POST', { id: request.id, name }, plannerCookie)).status, 200);
    assert.equal((await api(origin, 'pair-poll', 'POST', { id: request.id })).status, 403);
    const deviceId = request.id.split('.')[0];
    const before = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
    assert.equal(before.devices.find(({ id }) => id === deviceId).connected, 0);
    const poll = await api(origin, 'pair-poll', 'POST', request);
    assert.deepEqual(await poll.json(), { paired: true });
    const deviceCookie = poll.headers.get('set-cookie').split(';')[0];
    assert.equal((await api(origin, 'display', 'GET', undefined, deviceCookie)).status, 200);
    return { request, deviceId, deviceCookie };
  }

  const kitchen = await pair('Kitchen TV');
  const ipad = await pair('iPad');
  assert.notEqual(kitchen.deviceCookie, ipad.deviceCookie);
  const getPlanner = async () => (await api(origin, 'planner', 'GET', undefined, plannerCookie)).json();
  const updateDevices = (change, cookie = plannerCookie) => api(origin, 'devices', 'POST', change, cookie);
  const sync = async ({ deviceCookie }, report) => {
    const reply = await api(origin, 'display-sync', 'POST', report, deviceCookie);
    assert.equal(reply.status, 200);
    return reply.json();
  };
  await testGuestWifi({api,origin,plannerCookie,kitchen,ipad,getPlanner,db});
  const profile = { ...defaultScreen, id: 'night', name: 'Night', clockFormat: '24', timeZone: 'Asia/Kolkata',
    sleep: { ...defaultSleep, enabled: true }, location: { name: 'Bengaluru', latitude: 12.97, longitude: 77.59 } };
  assert.equal(sleepingAt(profile.sleep, new Date('2026-12-05T16:59:00Z'), profile.timeZone), false);
  assert.equal(sleepingAt(profile.sleep, new Date('2026-12-05T17:00:00Z'), profile.timeZone), true);
  assert.equal(sleepingAt(profile.sleep, new Date('2026-12-06T00:59:00Z'), profile.timeZone), true);
  assert.equal(sleepingAt(profile.sleep, new Date('2026-12-06T01:00:00Z'), profile.timeZone), false);
  assert.equal(sleepingAt(profile.sleep, new Date('2026-03-08T06:59:00Z'), 'America/New_York'), true);
  assert.equal(sleepingAt(profile.sleep, new Date('2026-03-08T07:00:00Z'), 'America/New_York'), true);
  const initial = await getPlanner();
  assert.equal((await api(origin, 'planner', 'PUT', { ...initial, displays: [...initial.displays, profile] }, plannerCookie)).status, 200);
  const kitchenBoard = await sync(kitchen, { screen: 'night', build: 'build-1', mode: 'sleep' });
  assert.deepEqual(kitchenBoard.screen, profile);
  const ipadBoard = await sync(ipad, { screen: 'missing', build: 'build-2', mode: 'awake', view: 'today' });
  assert.equal(ipadBoard.screen.id, 'default');
  assert.equal((await sync(kitchen, { profile: 'night', since: kitchenBoard.revision })).unchanged, true);
  assert.equal((await updateDevices({ type: 'assign', ids: [ipad.deviceId], profileId: 'night' }, ipad.deviceCookie)).status, 401);
  assert.equal((await updateDevices({ type: 'assign', ids: [ipad.deviceId], profileId: 'missing' })).status, 409);
  const assignment = await updateDevices({ type: 'assign', ids: [ipad.deviceId], profileId: 'night' });
  assert.deepEqual((await assignment.json()).results, [{ id: ipad.deviceId, status: 'saved' }]);
  const reassigned = await sync(ipad, { screen: 'default', profile: 'default', since: ipadBoard.revision });
  assert.equal(reassigned.revision, ipadBoard.revision);
  assert.equal(reassigned.screen.id, 'night');
  const appearance = {type:'appearance', ids:[kitchen.deviceId], settings:{brightness:75,theme:'garden',touch:'view'}};
  assert.equal((await updateDevices(appearance)).status,200);
  assert.equal((await updateDevices({...appearance,settings:{views:['photos']}})).status,400);
  const changed = await sync(kitchen,{profile:'night',since:kitchenBoard.revision});
  assert.equal(changed.screen.brightness,75);
  assert.equal(changed.screen.touch,'view');
  assert.equal((await sync(kitchen,{profile:'night',since:changed.revision,appearanceRevision:changed.appearanceRevision})).unchanged,true);
  assert.equal((await sync(ipad,{})).screen.theme,profile.theme);
  const devicePreview = await (await api(origin,'display-preview?device='+kitchen.deviceId,'GET',undefined,plannerCookie)).json();
  assert.equal(devicePreview.screen.theme,'garden');
  const saved = await getPlanner();
  assert.equal((await api(origin, 'planner', 'PUT', { ...saved, displays: initial.displays }, plannerCookie)).status, 409);
  await updateDevices({ type: 'edit', ids: [kitchen.deviceId], name: 'Kitchen TV', room: 'Kitchen' });
  const fleet = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
  assert.equal(fleet.devices.find(({ id }) => id === kitchen.deviceId).room, 'Kitchen');
  assert.equal(fleet.devices.find(({ id }) => id === kitchen.deviceId).build, 'build-1');

  const ids = [kitchen.deviceId, ipad.deviceId];
  assert.deepEqual(await (await api(origin, 'display?since=' + saved.revision, 'GET', undefined, ipad.deviceCookie)).json(), { unchanged: true });
  const preset = (room, key, value, cookie = plannerCookie) =>
    api(origin, 'appearance-presets', 'POST', { room, key, value }, cookie);
  const customTheme = 'custom:sky:ocean:eeeeee:texture';
  assert.equal((await preset('', 'theme', 'glacier')).status, 400);
  assert.equal((await updateDevices({...appearance,settings:{theme:'custom:glacier:ember:default:solid'}})).status,400);
  assert.equal((await preset('', 'theme', customTheme)).status, 200);
  assert.equal((await preset('Kitchen', 'theme', 'forest')).status, 200);
  assert.equal((await sync(ipad, {})).screen.theme, customTheme);
  assert.equal((await sync(kitchen, {})).screen.theme, 'garden');
  assert.equal((await updateDevices({ ...appearance, settings: { theme: null } })).status, 200);
  assert.equal((await sync(kitchen, {})).screen.theme, 'forest');
  assert.equal((await preset('Kitchen', 'theme', null)).status, 200);
  assert.equal((await sync(kitchen, {})).screen.theme, customTheme);
  assert.equal((await preset('', 'theme', null)).status, 200);
  assert.equal((await preset('', 'theme', 'custom:invalid:ocean:fff:solid')).status, 400);
  assert.equal((await preset('', 'schedule', { Weekdays: [] })).status, 400);
  assert.equal((await updateDevices(appearance)).status, 200);
  const message = await updateDevices({ type: 'action', ids, kind: 'notice', value: 'Dinner is ready', minutes: 15 });
  assert.deepEqual((await message.json()).results.map(({ status }) => status), ['pending', 'pending']);
  const [kitchenNotice] = (await sync(kitchen, { profile: 'night', since: saved.revision })).actions;
  const [ipadNotice] = (await sync(ipad, { profile: 'night', since: saved.revision })).actions;
  assert.notEqual(kitchenNotice.id, ipadNotice.id);
  assert.equal(ipadNotice.value, 'Dinner is ready');
  await sync(kitchen, { receipts: [{ id: ipadNotice.id, status: 'applied' }, { id: kitchenNotice.id, status: 'applied' }] });
  const progress = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
  assert.equal(progress.devices.find(({ id }) => id === kitchen.deviceId).actions[0].status, 'applied');
  assert.equal(progress.devices.find(({ id }) => id === ipad.deviceId).actions[0].status, 'pending');
  db.prepare('UPDATE display_device_actions SET expires = ? WHERE device_id = ?').run(Date.now() - 1, ipad.deviceId);
  assert.deepEqual((await sync(ipad, { receipts: [{ id: ipadNotice.id, status: 'applied' }] })).actions, []);
  const expired = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
  assert.equal(expired.devices.find(({ id }) => id === ipad.deviceId).actions[0].status, 'expired');
  assert.equal((await updateDevices({ type: 'action', ids: [ipad.deviceId], kind: 'view', value: 'photos', minutes: 30 })).status,400);
  await updateDevices({ type: 'action', ids: [ipad.deviceId], kind: 'view', value: 'family', minutes: 30 });
  const photos = await sync(ipad, { profile: 'night', since: saved.revision });
  assert.equal(photos.photoOverride, false);
  assert.equal(photos.screen.id, 'night');
  assert.equal(photos.actions[0].value, 'family');

  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, ipad.deviceCookie)).status, 401);
  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, plannerCookie)).status, 200);
  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, plannerCookie)).status, 200);
  assert.equal((await api(origin, 'display?since=0', 'GET', undefined, kitchen.deviceCookie)).status, 401);
  const mixedCookies = kitchen.deviceCookie + '; ' + plannerCookie;
  assert.equal((await api(origin, 'display-sync', 'POST', {}, mixedCookies)).status, 401);
  const plannerPreview = await api(origin, 'display?screen=night', 'GET', undefined, mixedCookies);
  assert.equal(plannerPreview.status, 200);
  assert.equal((await plannerPreview.json()).screen.id, 'night');
  assert.equal((await api(origin, 'pair-approve', 'POST', kitchen.request, plannerCookie)).status, 410);
  assert.deepEqual(await (await api(origin, 'pair-poll', 'POST', kitchen.request)).json(), { paired: false });
  assert.equal((await (await api(origin, 'display?since=' + saved.revision, 'GET', undefined, ipad.deviceCookie)).json()).screen.theme, profile.theme);
  let list = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
  assert.deepEqual(list.devices.map(({ name, connected }) => [name, connected]), [['iPad', 1]]);
  const pending = await (await api(origin, 'pair-start', 'POST')).json();
  await api(origin, 'pair-approve', 'POST', pending, plannerCookie);
  await api(origin, 'devices?id=' + pending.id.split('.')[0], 'DELETE', undefined, plannerCookie);
  assert.deepEqual(await (await api(origin, 'pair-poll', 'POST', pending)).json(), { paired: false });
  assert.equal((await api(origin, 'planner', 'GET', undefined, plannerCookie)).status, 200);
  const accounts = (method, body, cookie = plannerCookie) => api(origin, 'todoist-accounts', method, body, cookie);
  assert.equal((await accounts('GET', undefined, ipad.deviceCookie)).status, 401);
  async function consent(name) {
    const proof = 'f'.repeat(48);
    const start = await (await accounts('POST', { action: 'start', name, proof })).json();
    const url = new URL(start.url);
    assert.equal(url.searchParams.get('scope'), 'data:read');
    const finish = { action: 'finish', state: url.searchParams.get('state'), code: name, proof };
    assert.equal((await accounts('POST', { ...finish, proof: 'e'.repeat(48) })).status, 400);
    const result = await accounts('POST', finish);
    assert.equal(result.status, 200);
    assert.equal((await accounts('POST', finish)).status, 400);
    return result.json();
  }
  const personal = await consent('Personal');
  const work = await consent('Work');
  const widgets = [personal, work].map(account => ({ ...newWidget('todo'), size: 'M', connectionId: account.id }));
  const latest = await getPlanner();
  const selected = latest.displays.find(display => display.id === 'night');
  selected.customViews = [slotBoard(widgets)];
  selected.views = [gallery.id];
  assert.equal((await api(origin, 'planner', 'PUT', latest, plannerCookie)).status, 200);
  const taskRoute = (index, cookie, screen = 'night') => api(origin, 'widget-tasks?screen=' + screen + '&widget=' + widgets[index].id, 'GET', undefined, cookie);
  assert.equal((await taskRoute(0, undefined)).status, 401);
  assert.equal((await taskRoute(0, kitchen.deviceCookie)).status, 403);
  assert.equal((await taskRoute(0, ipad.deviceCookie, 'default')).status, 403);
  const [a, b, c] = await Promise.all([taskRoute(0, ipad.deviceCookie), taskRoute(0, ipad.deviceCookie), taskRoute(1, ipad.deviceCookie)]);
  for (const [reply, name] of [[a, 'Personal'], [b, 'Personal'], [c, 'Work']]) {
    assert.deepEqual(await reply.json(), { name, tasks: [{ id: '1', title: name + ' task', due: null }] });
  }
  assert.equal(refreshCount, 2);
  assert.deepEqual((await (await accounts('GET')).json()).accounts, [personal, work]);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM todoist_accounts').all()).includes('private-'));
  await accounts('DELETE', { id: personal.id });
  assert.equal((await taskRoute(0, ipad.deviceCookie)).status, 410);
  assert.equal((await taskRoute(1, ipad.deviceCookie)).status, 200);
  const snapshot = async cookie => (await api(origin, 'planner', 'GET', undefined, cookie)).json();
  const put = (cookie, state) => api(origin, 'planner', 'PUT', state, cookie);
  const shared = await snapshot(plannerCookie);
  shared.people.push({ id: 'alice', name: 'Alice' }, { id: 'ben', name: 'Ben' });
  shared.tasks.push({ id: 'legacy', title: 'Existing task' });
  assert.equal((await put(plannerCookie, shared)).status, 200);
  async function enroll(person) {
    const reply = await api(origin, 'member', 'POST', { action: 'enroll', person }, plannerCookie);
    assert.equal(reply.status, 200);
    const { code } = await reply.json();
    const signIn = await api(origin, 'member', 'POST', { code });
    assert.equal(signIn.status, 200);
    return signIn.headers.get('set-cookie').split(';')[0];
  }
  const alice = await enroll('alice');
  const ben = await enroll('ben');
  assert.equal((await api(origin, 'member', 'POST', { action: 'enroll', person: 'alice' }, plannerCookie)).status, 409);
  assert.equal((await api(origin, 'devices', 'DELETE', undefined, alice)).status, 403);
  const memberControl = (body, user = alice) => updateDevices({ids:[ipad.deviceId], ...body}, user);
  const memberFleet = await (await api(origin, 'devices', 'GET', undefined, alice)).json();
  assert.ok(memberFleet.devices.some(device => device.id === ipad.deviceId));
  assert.ok(memberFleet.devices.every(device => !('health' in device) && !('overrides' in device)));
  assert.equal((await memberControl({type:'appearance', settings:{brightness:80}})).status,403);
  assert.equal((await memberControl({type:'action', kind:'reload'})).status,403);
  const controlled = await (await memberControl({type:'action', kind:'brightness', value:60})).json();
  assert.equal(controlled.results[0].status,'pending');
  const memberToken = controlled.results[0].undoToken;
  assert.equal((await memberControl({type:'undo', token:memberToken}, ben)).status,403);
  assert.equal((await (await memberControl({type:'undo', token:memberToken})).json()).results[0].status,'restored');

  assert.equal((await api(origin, 'member', 'POST', { action: 'enroll', person: 'ben' }, alice)).status, 403);
  assert.equal((await api(origin, 'planner', 'GET', undefined, alice.split('~')[0])).status, 401);
  const libraryRequest = (user,action,name,person)=>api(origin,'widget-requests','POST',{profile:'default',action,name,person},user);
  assert.equal((await libraryRequest(alice,'request','Sports scores')).status,200);
  assert.equal((await (await libraryRequest(ben,'list')).json()).requests.length,0);
  assert.equal((await libraryRequest(alice,'install','Sports scores','alice')).status,403);
  assert.equal((await libraryRequest(plannerCookie,'install','Sports scores','alice')).status,400);
  assert.equal((await libraryRequest(plannerCookie,'dismiss','Sports scores','alice')).status,200);
  assert.equal((await libraryRequest(alice,'request','Note board')).status,200);
  assert.equal((await libraryRequest(plannerCookie,'install','Note board','alice')).status,200);
  assert.equal((await snapshot(plannerCookie)).displays.find(p=>p.id==='default').widgetLibrary.note,widgetCatalog.note.version);
  const ownerState=await snapshot(plannerCookie);
  ownerState.displays.push({...defaultScreen,id:'library-permissions',name:'Library permissions'});
  assert.equal((await put(plannerCookie,ownerState)).status,200);
  async function addBoard(user,generate) {
    const state=await snapshot(user);
    const profile=state.displays.find(p=>p.id==='library-permissions');
    const view=generate(profile);
    profile.customViews=[...(profile.customViews || []),view];
    profile.views.push(view.id);
    return put(user,state);
  }
  const unrestrictedKitchen=()=>suggestedFill(makeSlotBoard('kitchen'),'landscape');
  assert.equal((await addBoard(alice,unrestrictedKitchen)).status,403);
  assert.equal((await addBoard(alice,profile=>suggestedFill(makeSlotBoard('kitchen'),'landscape',[],memberPackageTypes(profile)))).status,200);
  const unapprovedFamily=await snapshot(alice);
  const memberProfile=unapprovedFamily.displays.find(p=>p.id==='library-permissions');
  memberProfile.familyTiles=[{...newWidget('mealplan'),size:'M'}];
  assert.equal((await put(alice,unapprovedFamily)).status,403);
  assert.equal((await addBoard(plannerCookie,unrestrictedKitchen)).status,200);
  const placed=(await snapshot(alice)).displays.find(p=>p.id==='library-permissions');
  assert.equal(placed.widgetLibrary.mealplan,widgetCatalog.mealplan.version);
  assert.deepEqual(placed.widgetGrants.mealplan,widgetCatalog.mealplan.capabilities);
  assert.equal((await addBoard(alice,unrestrictedKitchen)).status,200);
  const presence = (cookie, change) => api(origin, 'presence', change ? 'POST' : 'GET', change, cookie);
  assert.equal((await presence(plannerCookie, { action: 'check', status: 'Home' })).status, 403);
  assert.equal((await presence(ipad.deviceCookie)).status, 401);
  assert.equal((await preset('', 'theme', 'forest', alice)).status, 403);
  assert.equal((await presence(alice, { action: 'check', status: 'Home', person: 'ben' })).status, 200);
  const roster = await (await presence(ben)).json();
  assert.equal(roster.people.find(p => p.id === 'alice').status, 'Home');
  assert.equal(roster.people.find(p => p.id === 'ben').status, 'Not sharing');
  assert.equal((await presence(alice, { action: 'uses', device: ipad.deviceId, board: '', greet: true, away: true })).status, 200);
  assert.ok((await sync(ipad, {})).actions.some(a => a.kind === 'presenceGreeting' && a.value === 'Alice'));
  assert.equal((await presence(alice, { action: 'pause' })).status, 200);
  assert.equal((await (await presence(ben)).json()).people.find(p => p.id === 'alice').status, 'Not sharing');
  assert.ok(!(await sync(ipad, {})).actions.some(a => a.kind === 'presenceGreeting'));
  assert.equal((await presence(alice, { action: 'check', status: 'Away' })).status, 200);
  db.prepare('UPDATE member_presence SET updated=? WHERE person=?').run(Date.now() - 12 * 3600000, 'alice');
  assert.equal((await (await presence(ben)).json()).people.find(p => p.id === 'alice').status, 'Not sharing');
  await presence(alice, { action:'check', status:'Home' });
  await presence(alice, { action:'uses', device:ipad.deviceId, board:'', greet:true, away:true });
  db.prepare('UPDATE member_presence SET updated=? WHERE person=?').run(Date.now() - 13 * 3600000,'alice');
  const fresh = await (await presence(alice, { action:'check', status:'Home' })).json();
  assert.equal(fresh.uses,null);
  assert.equal((await presence(alice, { action: 'stop' })).status, 200);
  assert.equal(db.prepare('SELECT count(*) AS n FROM presence_uses').get().n, 0);
  const privateEvent = await snapshot(alice);
  privateEvent.events.push({ id: 'alice-calendar', title: 'Private appointment', visibility: 'private', showOnDisplay: true });
  assert.equal((await put(alice, privateEvent)).status, 200);
  for (const cookie of [ben, plannerCookie]) {
    const state = await snapshot(cookie);
    assert.ok(!JSON.stringify(state).includes('Private appointment'));
    assert.equal((await put(cookie, state)).status, 200);
  }
  assert.ok((await snapshot(alice)).events.some(row => row.ownerId === 'alice' && row.title === 'Private appointment'));
  assert.ok(!(await (await api(origin, 'display', 'GET', undefined, plannerCookie)).text()).includes('Private appointment'));
  const aliceState = await snapshot(alice);
  assert.equal(aliceState.tasks.find(task => task.id === 'legacy').listId, 'family');
  aliceState.lists.push({ id: 'errands', title: 'Errands', visibility: 'personal', owner: 'alice' });
  aliceState.tasks.push({ id: 'parcel', title: 'Pick up parcel', listId: 'errands', due: '2030-01-01', showOnDisplay: true });
  assert.equal((await put(alice, aliceState)).status, 200);
  for (const cookie of [ben, plannerCookie]) {
    const visible = await snapshot(cookie);
    assert.ok(!JSON.stringify(visible).includes('parcel'));
    assert.ok(!visible.lists.some(row => row.id === 'errands'));
    assert.equal((await put(cookie, visible)).status, 200);
    const invalid = await snapshot(cookie);
    invalid.tasks.push({ id: 'unrelated', listId: 'errands' });
    assert.equal((await put(cookie, invalid)).status, 409);
  }
  assert.ok(!(await (await api(origin, 'display', 'GET', undefined, plannerCookie)).text()).includes('parcel'));
  const toShare = await snapshot(alice);
  toShare.lists.find(row => row.id === 'errands').visibility = 'family';
  assert.equal((await put(alice, toShare)).status, 200);
  const benState = await snapshot(ben);
  benState.tasks.find(row => row.id === 'parcel').completedAt = new Date().toISOString();
  assert.equal((await put(ben, benState)).status, 200);
  assert.equal((await put(ben, benState)).status, 409);
  const reopen = await snapshot(alice);
  assert.ok(reopen.tasks.find(row => row.id === 'parcel').completedAt);
  delete reopen.tasks.find(row => row.id === 'parcel').completedAt;
  assert.equal((await put(alice, reopen)).status, 200);
  assert.ok(!(await snapshot(ben)).tasks.find(row => row.id === 'parcel').completedAt);
  const startedAt = Math.floor(Date.now() / 1000);
  const challenge = await (await api(origin, 'pair-start', 'POST')).json();
  assert.ok(Number.isInteger(challenge.expiresIn) && challenge.expiresIn > 0);
  const issuedAt = challenge.expires - challenge.expiresIn;
  assert.ok(issuedAt >= startedAt && issuedAt <= Math.floor(Date.now() / 1000));
  assert.match(challenge.shortCode, /^[A-Z2-9]{6}$/);
  assert.equal((await api(origin, 'pair-lookup', 'POST', { shortCode: challenge.shortCode }, alice)).status, 403);
  const matchCode = await (await api(origin, 'pair-lookup', 'POST', { shortCode: challenge.shortCode }, plannerCookie)).json();
  assert.equal(matchCode.id, challenge.id);
  assert.equal((await (await api(origin, 'pair-poll', 'POST', challenge)).json()).connected, true);
  const setup = { id: challenge.id, name: 'Hallway', room: 'Hall', template: 'kitchen', theme: 'garden' };
  assert.equal((await api(origin, 'pair-approve', 'POST', setup, plannerCookie)).status, 200);
  assert.equal((await api(origin, 'pair-approve', 'POST', setup, plannerCookie)).status, 410);
  assert.equal((await api(origin, 'pair-lookup', 'POST', { shortCode: challenge.shortCode }, plannerCookie)).status, 410);
  const paired = await api(origin, 'pair-poll', 'POST', challenge);
  const newCookie = paired.headers.get('set-cookie').split(';')[0];
  assert.equal((await api(origin, 'pair-poll', 'POST', challenge)).headers.get('set-cookie').split(';')[0], newCookie);
  const fullBoard = await (await api(origin, 'display-sync', 'POST', {}, newCookie)).json();
  assert.equal((await api(origin, 'pair-poll', 'POST', challenge)).headers.get('set-cookie'), null);
  assert.equal(fullBoard.screen.theme, 'garden');
  assert.equal(fullBoard.screen.customViews[0].name, 'Kitchen');
  assert.ok(fullBoard.sharedItems.some(item => item.id === 'parcel'));
  const check = { id: 'parcel', completed: true, operation: 'operation-88', screen: fullBoard.screen.id };
  assert.equal((await api(origin, 'display-check', 'POST', check, plannerCookie)).status, 401);
  assert.equal((await api(origin, 'display-check', 'POST', { ...check, deviceId: 'another' }, newCookie)).status, 403);
  assert.equal((await api(origin, 'display-check', 'POST', check, newCookie)).status, 200);
  assert.equal((await api(origin, 'display-check', 'POST', check, newCookie)).status, 200);
  const completed = (await snapshot(alice)).tasks.find(task => task.id === 'parcel');
  assert.equal(completed.history.at(-1).deviceName, 'Hallway');
  assert.equal(completed.history.filter(entry => entry.displayOperation === check.operation).length, 1);
  assert.equal((await api(origin, 'display-check', 'POST', { ...check, completed: false }, newCookie)).status, 200);
  assert.ok(!(await snapshot(alice)).tasks.find(task => task.id === 'parcel').completedAt);
  const routine = await snapshot(plannerCookie);
  routine.tasks.push({ id: 'weekly', title: 'Bins', listId: 'family', showOnDisplay: true, due: '2030-12-01', repeat: 'weekly' });
  assert.equal((await put(plannerCookie, routine)).status, 200);
  const occurrence = { ...check, id: 'weekly', operation: 'weekly-first', expectedDue: '2030-12-01' };
  assert.equal((await api(origin, 'display-check', 'POST', occurrence, newCookie)).status, 200);
  assert.equal((await api(origin, 'display-check', 'POST', { ...occurrence, operation: 'weekly-second' }, newCookie)).status, 200);
  assert.equal((await api(origin, 'display-check', 'POST', occurrence, newCookie)).status, 200);
  assert.equal((await snapshot(plannerCookie)).tasks.find(task => task.id === 'weekly').due, '2030-12-08');
  assert.equal((await api(origin, 'display-check', 'POST', { ...occurrence, completed: false }, newCookie)).status, 200);
  assert.equal((await api(origin, 'display-check', 'POST', occurrence, newCookie)).status, 200);
  assert.equal((await snapshot(plannerCookie)).tasks.find(task => task.id === 'weekly').due, '2030-12-01');
  const beforeCleanup = await getPlanner();
  const mixed = beforeCleanup.displays.find(p => p.id === fullBoard.screen.id);
  const survivor = mixed.customViews[0];
  mixed.layoutRevision = 2;
  mixed.customViews.push(retired);
  mixed.views = ['today', retired.id, survivor.id];
  mixed.widgets = ['event'];
  const oldOnly = beforeCleanup.displays.find(p => p.id === 'default');
  Object.assign(oldOnly, { layoutRevision:2, views:['photos'], customViews:[retired] });
  db.prepare('UPDATE household SET data=?').run(JSON.stringify(beforeCleanup));
  const activeDevice = challenge.id.split('.')[0];
  db.prepare("UPDATE display_device_settings SET reported_view=? WHERE device_id=?").run(retired.id,activeDevice);
  db.prepare("INSERT OR REPLACE INTO display_device_actions VALUES (?,'view',?,?,?,'pending')").run(activeDevice,crypto.randomUUID(),retired.id,Date.now()+60000);
  db.prepare("INSERT OR REPLACE INTO presence_uses VALUES ('alice',1,1,?,?)").run(activeDevice,retired.id);
  db.prepare("INSERT OR REPLACE INTO fleet_undo VALUES (?,?,?,?)").run(activeDevice,crypto.randomUUID(),Date.now()+9000,JSON.stringify({kinds:['view'],actions:[{kind:'view',value:retired.id}]}));
  storage.transactionSync(() => retireStoredBoards(storage.sql));
  const migrated = await getPlanner();
  const cleaned = migrated.displays.find(p=>p.id===mixed.id);
  assert.deepEqual(cleaned.views,[survivor.id]);
  assert.deepEqual(cleaned.customViews,[survivor]);
  assert.deepEqual(migrated.displays.find(p=>p.id==='default').views,['family']);
  assert.deepEqual(migrated.tasks,beforeCleanup.tasks);
  assert.equal(migrated.revision,beforeCleanup.revision+1);
  assert.equal((await sync({deviceCookie:newCookie},{})).screen.id,mixed.id);
  assert.equal(db.prepare('SELECT reported_view FROM display_device_settings WHERE device_id=?').get(activeDevice).reported_view,null);
  assert.equal(db.prepare("SELECT count(*) n FROM display_device_actions WHERE kind='view' AND device_id=?").get(activeDevice).n,0);
  assert.equal(JSON.parse(db.prepare('SELECT previous FROM fleet_undo WHERE device=?').get(activeDevice).previous).actions.length,0);
  assert.equal(db.prepare("SELECT board FROM presence_uses WHERE person='alice'").get().board,'');
  storage.transactionSync(() => retireStoredBoards(storage.sql));
  assert.equal((await getPlanner()).revision,migrated.revision);
  assert.equal((await put(plannerCookie,beforeCleanup)).status,400);
  const removedMember = await getPlanner();
  removedMember.people = removedMember.people.filter(p=>p.id!=='ben');
  assert.equal((await put(plannerCookie,removedMember)).status,200);
  for (const endpoint of ['devices','planner','presence','todoist-accounts','widget-tasks?screen=night']) {
    assert.equal((await api(origin,endpoint,'GET',undefined,ben)).status,401,endpoint);
  }
  console.log('Verified repeatable legacy-board deletion, slot rotation, scoped references, paired access and rejected stale writes.');
  console.log('Passed manual pairing, single-use claim, automatic template setup, scoped check and undo, private calendar, and operator permission checks.');
  console.log('Passed member sign-in, private list isolation, family sharing, stale writes and reopening across accounts.');
  console.log('Passed two-account OAuth binding, one-time consent, encrypted credentials, refresh, profile isolation and disconnect.');
  console.log('Passed Worker HTTP checks with SQLite for pairing, profile assignment, time-zone schedules, bulk actions, receipts, expiry, and revocation.');
}
