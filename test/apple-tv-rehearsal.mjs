// Run with Node 24 from the repository root after pnpm build.
import assert from 'node:assert/strict';
import { execFileSync, fork } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { preview } from 'vite';
import { makeBoard } from '../src/board-templates.js';
import { defaultScreen } from '../src/display-settings.js';

// A separate process closes all three SQLite databases before the backup is taken.
if (process.argv[2] === 'serve') {
  assert.ok(process.send, 'The rehearsal starts its own isolated service');
  const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
  process.send({ port: server.httpServer.address().port });
} else {
  await rehearse();
}

async function startService(directory) {
  const service = fork(new URL(import.meta.url), ['serve'], {
    env: { ...process.env, HOME_DISPLAY_ORIGIN: '', HOME_DISPLAY_DATA_DIR: directory },
  });
  const exited = once(service, 'exit');
  const ready = await Promise.race([once(service, 'message'), exited]);
  if (!ready[0]?.port) throw new Error('Isolated preview exited before startup');
  const origin = 'http://127.0.0.1:' + ready[0].port;
  return {
    async api(action, { method = 'GET', body, cookie, status = 200 } = {}) {
      const response = await fetch(origin + '/api/household/' + action, {
        method, headers: { Origin: origin, Cookie: cookie || '', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      assert.equal(response.status, status, method + ' ' + action);
      return response;
    },
    async close() { service.kill(); await exited; },
  };
}

async function rehearse() {
  const temp = await mkdtemp(join(tmpdir(), 'home-display-rehearsal-'));
  const original = join(temp, 'source');
  const restored = join(temp, 'restored');
  let service;
  try {
    await mkdir(original);
    const legacy = {
      revision: 17, people: [{ id: 'parent', name: 'Parent' }],
      events: [{ id: 'private-event', title: 'Private fixture', ownerId: 'parent', visibility: 'private' }],
      tasks: [{ id: 'task', title: 'Water plants', showOnDisplay: true, repeat: 'weekly', history: [{ due: '2026-11-30' }] }],
      displays: [{ ...defaultScreen, id: 'hall', name: 'Hall', clockFormat: '24', timeZone: 'Asia/Kolkata' }],
      photos: [], shopping: [], trips: [],
    };
    const source = JSON.stringify(legacy);
    await writeFile(join(original, 'household-data.json'), source);
    await writeFile(join(original, 'planner-code.txt'), 'REHEARSAL-ONLY');
    service = await startService(original);
    const unlock = await service.api('unlock', { method: 'POST', body: { code: 'REHEARSAL-ONLY' } });
    const operator = unlock.headers.get('set-cookie').split(';')[0];
    const readPlanner = async () => (await service.api('planner', { cookie: operator })).json();
    const imported = await readPlanner();
    assert.equal(imported.revision, 17);
    assert.deepEqual(imported.tasks, [{ ...legacy.tasks[0], listId: 'family' }]);
    assert.deepEqual(imported.displays.find(screen => screen.id === 'hall'), legacy.displays[0]);
    assert.equal(imported.events.length, 0);

    const challenge = await (await service.api('pair-start', { method: 'POST' })).json();
    await service.api('pair-lookup', { method: 'POST', body: { shortCode: challenge.shortCode }, cookie: operator });
    const claim = { method: 'POST', body: { id: challenge.id, name: 'Apple TV rehearsal', template: 'ambient' }, cookie: operator };
    await service.api('pair-approve', claim);
    await service.api('pair-approve', { ...claim, status: 410 });
    const approved = await service.api('pair-poll', { method: 'POST', body: challenge });
    const credential = approved.headers.get('set-cookie').split(';')[0];
    const sync = async (body = {}) => (await service.api('display-sync', { method: 'POST', body, cookie: credential })).json();
    const syncProtocol = 'changes-v1';
    const before = await sync({ syncProtocol });
    const cursor = snapshot => ({
      syncProtocol, since: snapshot.revision, profile: before.screen.id,
      baseline: snapshot.baseline, appearanceRevision: snapshot.appearanceRevision,
      photoOverride: snapshot.photoOverride,
    });
    assert.ok(before.baseline);
    assert.equal((await sync(cursor(before))).unchanged, true);
    let live = before;
    const responses = [before];
    assert.equal(before.screen.customViews[0].widgets[0].type, 'clock');
    assert.equal(before.screen.customViews[0].widgets[0].size, 'F');
    assert.deepEqual(before.events, []);
    assert.equal(before.sharedItems[0].id, 'task');

    // Simulate a disconnected TV missing two successive saves from Companion.
    for (const patch of [{ showSeconds: true }, { format: '24-hour' }]) {
      const planner = await readPlanner();
      const profile = planner.displays.find(screen => screen.id === before.screen.id);
      const clock = profile.customViews[0].widgets[0];
      Object.assign(clock.settings, patch);
      await service.api('planner', { method: 'PUT', body: planner, cookie: operator });
      const previous = live;
      live = await sync(cursor(previous));
      assert.equal(live.delta.base, previous.baseline);
      assert.equal(live.delta.since, previous.revision);
      assert.deepEqual(Object.keys(live.delta.changes), ['screen']);
      assert.equal(live.screen, undefined);
      assert.equal(live.delta.changes.screen.customViews[0].widgets[0].settings.showSeconds, true);
      assert.ok(!JSON.stringify(live).includes('Private fixture'));
      responses.push(live);
    }
    const after = await sync(cursor(before));
    assert.equal(after.delta, undefined);
    assert.equal(after.revision, before.revision + 2);
    const expected = { ...before.screen.customViews[0].widgets[0].settings, showSeconds: true, format: '24-hour' };
    assert.deepEqual(after.screen.customViews[0].widgets[0].settings, expected);
    assert.deepEqual(after.events, []);

    await service.close();
    service = undefined;
    await cp(original, restored, { recursive: true });
    assert.equal(await readFile(join(restored, 'household-data.json'), 'utf8'), source);
    const backup = new DatabaseSync(join(restored, 'platform.sqlite'), { readOnly: true });
    try {
      const saved = JSON.parse(backup.prepare('SELECT data FROM household WHERE id = 1').get().data);
      assert.deepEqual(saved.events, legacy.events);
      assert.deepEqual(saved.tasks[0].history, legacy.tasks[0].history);
    } finally { backup.close(); }

    service = await startService(restored);
    const recovered = await sync();
    assert.equal(recovered.deviceId, before.deviceId);
    assert.equal(recovered.revision, after.revision);
    assert.deepEqual(recovered.screen, after.screen);
    const planner = await readPlanner();
    const profile = planner.displays.find(item => item.id === before.screen.id);
    const focus = makeBoard('Focus', 'Pinned focus');
    focus.widgets[1].position = { col: 9, row: 5 };
    profile.customViews.push(focus);
    profile.views = [focus.id];
    await service.api('planner', { method: 'PUT', body: planner, cookie: operator });
    const assigned = await sync({ syncProtocol, boardGeometry: 1 });
    const focusSlots = assigned.screen.customViews.find(view => view.id === focus.id).slots;
    assert.deepEqual(focusSlots[1].landscape, { col: 9, row: 5, width: 4, height: 2 });
    assert.deepEqual(focusSlots[1].portrait, { col: 1, row: 5, width: 3, height: 2 });
    await service.api('devices?id=' + before.deviceId, { method: 'DELETE', cookie: operator });
    await service.api('display-sync', { method: 'POST', body: cursor(after), cookie: credential, status: 401 });
    await service.close();
    service = undefined;
    if (process.argv.includes('--native-clock')) {
      const packageDirectory = join(temp, 'Widgets', 'Clock');
      await mkdir(packageDirectory, { recursive: true });
      for (const file of ['manifest.json', 'clock.js']) {
        await cp(join('src', 'widgets', 'clock', file), join(packageDirectory, file));
      }
      const binary = join(temp, 'clock-probe');
      execFileSync('swiftc', ['-module-cache-path', join(temp, 'swift-cache'),
        'native/AppleTV/Sources/NativeBoardLayout.swift', 'native/AppleTV/Sources/DisplayContract.swift', 'native/AppleTV/Sources/ClockRuntime.swift',
        'test/apple-tv-clock-probe.swift', '-o', binary], { stdio: 'inherit' });
      execFileSync(binary, { input: JSON.stringify([...responses, after, assigned]), stdio: ['pipe', 'inherit', 'inherit'] });
    }

    console.log('Passed legacy import, single-use Ambient pairing, recovery after two Clock edits, private event filtering, backup restore with existing credentials, and revocation.');
  } finally {
    if (service) await service.close();
    await rm(temp, { recursive: true, force: true });
  }
}
