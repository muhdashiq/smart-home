import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { registerHooks } from 'node:module';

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
const household = new Household({ storage }, {});
const env = { DISPLAY_CODE: 'TEST-DISPLAY', PLANNER_CODE: 'TEST-PLANNER', HOUSEHOLD: { getByName: () => household } };

function api(origin, action, method = 'GET', body, cookie, requestOrigin = origin) {
  return worker.fetch(new Request(origin + '/api/household/' + action, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { Origin: requestOrigin, Cookie: cookie || '' },
  }), env);
}

if (process.argv[2] === 'serve') {
  const dir = new URL('../dist/', import.meta.url);
  env.ASSETS = {
    async fetch(request) {
      const path = new URL(request.url).pathname;
      const file = path === '/' || path === '/planner' ? 'index.html' : path.slice(1);
      const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
      try { return new Response(readFileSync(new URL(file, dir)), { headers: { 'Content-Type': type } }); }
      catch { return new Response('Missing', { status: 404 }); }
    },
  };
  createServer(async (req, res) => {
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
  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, ipad.deviceCookie)).status, 401);
  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, plannerCookie)).status, 200);
  assert.equal((await api(origin, 'devices?id=' + kitchen.deviceId, 'DELETE', undefined, plannerCookie)).status, 200);
  assert.equal((await api(origin, 'display?since=0', 'GET', undefined, kitchen.deviceCookie)).status, 401);
  assert.equal((await api(origin, 'pair-approve', 'POST', kitchen.request, plannerCookie)).status, 410);
  assert.deepEqual(await (await api(origin, 'pair-poll', 'POST', kitchen.request)).json(), { paired: false });
  assert.deepEqual(await (await api(origin, 'display?since=0', 'GET', undefined, ipad.deviceCookie)).json(), { unchanged: true });
  let list = await (await api(origin, 'devices', 'GET', undefined, plannerCookie)).json();
  assert.deepEqual(list.devices.map(({ name, connected }) => [name, connected]), [['iPad', 1]]);
  const pending = await (await api(origin, 'pair-start', 'POST')).json();
  await api(origin, 'pair-approve', 'POST', pending, plannerCookie);
  await api(origin, 'devices?id=' + pending.id.split('.')[0], 'DELETE', undefined, plannerCookie);
  assert.deepEqual(await (await api(origin, 'pair-poll', 'POST', pending)).json(), { paired: false });
  assert.equal((await api(origin, 'planner', 'GET', undefined, plannerCookie)).status, 200);
  console.log('Passed Worker HTTP checks with SQLite for named pairing, pending devices, access, independent sessions, removal, and one-device revocation.');
}
