import { ListMembers, memberKey, validMemberCode } from './list-members.js';
import { mergeLists, plannerView } from './task-lists.js';
import { TodoistConnections, widgetConnection } from './todoist.js';
import { DurableObject } from 'cloudflare:workers';
import config from '../public/household.json';
import { collections, displayState, maxBody, normalizeState, validState } from './household-state.js';
import { actionDurations, actionModes, isDisplayId, viewOptions } from '../src/display-settings.js';

const api = '/api/household/';
const cookiePath = '/api/household';
const sessionAge = 30 * 24 * 60 * 60;
const displaySessionAge = 365 * 24 * 60 * 60;
const pairingAge = 5 * 60;
const deviceIdPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const encoder = new TextEncoder();
const initialState = {
  revision: 0,
  ...Object.fromEntries(collections.map((name) => [name, []])),
  events: config.events.map((event, index) => ({ ...event, id: 'initial-event-' + index })),
};

function send(status, body, headers) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function validDeviceId(id) {
  return typeof id === 'string' && deviceIdPattern.test(id);
}

function deviceChange(body) {
  if (body?.type === 'assign' && isDisplayId(body.profileId)) return { type: 'assign', profileId: body.profileId };
  if (body?.type === 'edit' && body.ids.length === 1 && typeof body.name === 'string'
    && body.name.trim() && body.name.trim().length <= 60 && typeof body.room === 'string' && body.room.trim().length <= 60) {
    return { type: 'edit', name: body.name.trim(), room: body.room.trim() };
  }
  if (body?.type !== 'action') return null;
  const { kind, minutes, value } = body;
  if (kind === 'reload') return { type: 'action', kind, minutes: 15, value: '' };
  if (!actionDurations.includes(minutes)) return null;
  if (kind === 'mode' && actionModes.includes(value)) return { type: 'action', kind, minutes, value };
  if (kind === 'view' && (value === 'rotation' || viewOptions.some(([view]) => view === value))) {
    return { type: 'action', kind, minutes, value };
  }
  if (kind === 'notice' && typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 180) {
    return { type: 'action', kind, minutes, value: value.trim() };
  }
  return null;
}

function displayReport(body) {
  return {
    since: Number.isSafeInteger(body?.since) ? String(body.since) : null,
    bookmark: isDisplayId(body?.screen) ? body.screen : 'default',
    profile: isDisplayId(body?.profile) ? body.profile : null,
    photoOverride: body?.photoOverride === true,
    build: typeof body?.build === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(body.build) ? body.build : null,
    mode: ['awake', 'sleep'].includes(body?.mode) ? body.mode : null,
    view: viewOptions.some(([view]) => view === body?.view) || (isDisplayId(body?.view) && body.view.startsWith('view-')) ? body.view : null,
    receipts: Array.isArray(body?.receipts) ? body.receipts.slice(0, 4).filter((item) =>
      validDeviceId(item?.id) && ['applied', 'failed'].includes(item.status)) : [],
  };
}

async function readJson(request, limit = maxBody) {
  const chunks = [];
  let size = 0;
  if (!request.body) throw Object.assign(new Error('The request did not contain valid JSON.'), { status: 400 });
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > limit) throw Object.assign(new Error('The request is too large.'), { status: 413 });
    chunks.push(chunk);
  }

  try {
    return JSON.parse(await new Blob(chunks).text());
  } catch {
    throw Object.assign(new Error('The request did not contain valid JSON.'), { status: 400 });
  }
}

async function digest(value) {
  return crypto.subtle.digest('SHA-256', encoder.encode(value));
}

async function equal(first, second) {
  const [left, right] = await Promise.all([digest(first), digest(second)]);
  return crypto.subtle.timingSafeEqual(left, right);
}

async function signature(code, role, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(code), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, encoder.encode(role + ':' + value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function cookie(role, value, age) {
  return 'home_display_' + role + '=' + value + '; Path=' + cookiePath
    + '; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age;
}

function sessionCookie(request, role) {
  const prefix = 'home_display_' + role + '=';
  return (request.headers.get('Cookie') || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length);
}

async function hasPlannerSession(request, code) {
  if (!code) return false;
  const match = /^(\d+)\.([a-f0-9]{64})$/.exec((sessionCookie(request, 'planner') || '').split('~')[0]);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  return equal(match[2], await signature(code, 'planner', match[1]));
}

async function displayDeviceId(request, code) {
  if (!code) return null;
  const match = /^(([a-f0-9-]{36})\.(\d+))\.([a-f0-9]{64})$/.exec(sessionCookie(request, 'display') || '');
  if (!match || !deviceIdPattern.test(match[2]) || Number(match[3]) <= Math.floor(Date.now() / 1000)) return null;
  return await equal(match[4], await signature(code, 'display', match[1])) ? match[2] : null;
}

async function unlock(request, code, role) {
  if (!code) return send(503, { error: 'This access code has not been configured.' });
  const body = await readJson(request, 1024);
  if (typeof body?.code !== 'string' || !await equal(body.code.trim().toUpperCase(), code)) {
    return send(401, { error: 'That code did not match.' });
  }
  const expires = Math.floor(Date.now() / 1000) + sessionAge;
  const value = expires + '.' + await signature(code, role, expires);
  return send(200, { unlocked: true }, { 'Set-Cookie': cookie(role, value, sessionAge) });
}

async function pairDisplay(request, env, action) {
  const code = env.DISPLAY_CODE;
  if (!code) return send(503, { error: 'Device pairing is unavailable.' });
  if (action === 'pair-start') {
    const expires = Math.floor(Date.now() / 1000) + pairingAge;
    const challenge = crypto.randomUUID() + '.' + expires;
    const id = challenge + '.' + await signature(code, 'pair-id', challenge);
    return send(200, { id, expires, proof: await signature(code, 'pair-proof', id) });
  }

  if (action === 'pair-approve' && !await hasPlannerSession(request, env.PLANNER_CODE)) {
    return send(401, { error: 'Unlock Planner to pair a device.' });
  }
  const body = await readJson(request, 1024);
  const match = typeof body?.id === 'string' && /^(([a-f0-9-]{36})\.(\d{10}))\.([a-f0-9]{64})$/.exec(body.id);
  const now = Math.floor(Date.now() / 1000);
  if (!match || !deviceIdPattern.test(match[2]) || Number(match[3]) <= now || !await equal(match[4], await signature(code, 'pair-id', match[1]))) {
    return send(410, { error: 'This QR code has expired or is invalid. Scan the code currently shown on the device.' });
  }
  const deviceId = match[2];
  const pairUntil = Number(match[3]);
  const household = env.HOUSEHOLD.getByName('home');
  if (action === 'pair-approve') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length > 60) return send(400, { error: 'Use at most 60 characters for the device name.' });
    const approved = await household.approveDevice(deviceId, name || 'Display ' + deviceId.slice(0, 8).toUpperCase(), pairUntil);
    if (!approved) return send(410, { error: 'This pairing is no longer available. Generate a new QR code on the device.' });
    return send(200, { approved: true });
  }

  if (typeof body.proof !== 'string' || !await equal(body.proof, await signature(code, 'pair-proof', body.id))) {
    return send(403, { error: 'Only the device that started pairing can finish it.' });
  }
  const expires = await household.finishPairing(deviceId);
  if (!expires) return send(200, { paired: false });
  const value = deviceId + '.' + expires;
  const token = value + '.' + await signature(code, 'display', value);
  return send(200, { paired: true }, { 'Set-Cookie': cookie('display', token, expires - now) });
}

export class Household extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.members = new ListMembers((query, ...args) => ctx.storage.sql.exec(query, ...args).toArray());
    this.todoist = new TodoistConnections((query, ...args) => ctx.storage.sql.exec(query, ...args).toArray(), env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS household (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)');
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS display_devices (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, added_at INTEGER NOT NULL, pair_until INTEGER NOT NULL,
      expires INTEGER NOT NULL, connected INTEGER NOT NULL DEFAULT 0, revoked INTEGER NOT NULL DEFAULT 0
    )`);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS display_device_settings (
      device_id TEXT PRIMARY KEY REFERENCES display_devices(id) ON DELETE CASCADE,
      room TEXT NOT NULL DEFAULT '', profile_id TEXT, last_seen INTEGER,
      build TEXT, reported_mode TEXT, reported_view TEXT
    )`);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS display_device_actions (
      device_id TEXT REFERENCES display_devices(id) ON DELETE CASCADE,
      kind TEXT, id TEXT NOT NULL, value TEXT NOT NULL, expires INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', PRIMARY KEY (device_id, kind)
    )`);
  }

  memberFor(key) { return this.members.find(key); }

  enrollMember(person, key) {
    return this.read().people.some(row => row.id === person) && this.members.enroll(person, key);
  }

  manageTodoist(method, input, origin, session) {
    return this.todoist.manage(method, input, origin, session);
  }

  async widgetTasks(screen, widget, device) {
    const allowed = () => !device || this.ctx.storage.sql.exec(`SELECT 1 FROM display_devices d
      JOIN display_device_settings s ON s.device_id = d.id WHERE d.id = ? AND d.revoked = 0
      AND d.connected = 1 AND d.expires > ? AND s.profile_id = ?`, device, Math.floor(Date.now() / 1000), screen).toArray().length;
    const connection = allowed() && widgetConnection(this.read(), screen, widget);
    const denied = { status: 403, body: { error: 'This widget is unavailable on this display.' } };
    if (!connection) return denied;
    const result = await this.todoist.tasks(connection);
    return allowed() && widgetConnection(this.read(), screen, widget) === connection ? result : denied;
  }

  approveDevice(id, name, pairUntil) {
    const now = Math.floor(Date.now() / 1000);
    if (pairUntil <= now) return false;
    const sql = this.ctx.storage.sql;
    sql.exec('DELETE FROM display_devices WHERE expires <= ? OR (pair_until <= ? AND (revoked = 1 OR connected = 0))', now, now);
    sql.exec('INSERT OR IGNORE INTO display_devices (id, name, added_at, pair_until, expires) VALUES (?, ?, ?, ?, ?)',
      id, name, now, pairUntil, pairUntil + displaySessionAge - pairingAge);
    return sql.exec('SELECT 1 FROM display_devices WHERE id = ? AND revoked = 0', id).toArray().length > 0;
  }

  finishPairing(id) {
    return this.ctx.storage.sql.exec(`UPDATE display_devices SET connected = 1
      WHERE id = ? AND revoked = 0 AND pair_until > ? RETURNING expires`, id, Math.floor(Date.now() / 1000)).toArray()[0]?.expires ?? null;
  }

  listDevices() {
    const now = Date.now();
    const seconds = Math.floor(now / 1000);
    const sql = this.ctx.storage.sql;
    const devices = sql.exec(`SELECT d.id, d.name, d.connected, s.room, s.profile_id AS profileId,
      s.last_seen AS lastSeen, s.build, s.reported_mode AS mode, s.reported_view AS view
      FROM display_devices d LEFT JOIN display_device_settings s ON s.device_id = d.id
      WHERE d.revoked = 0 AND d.expires > ? AND (d.connected = 1 OR d.pair_until > ?)
      ORDER BY d.added_at DESC, d.id`, seconds, seconds).toArray();
    const actions = sql.exec(`SELECT a.device_id AS deviceId, a.kind, a.value, a.expires, a.status
      FROM display_device_actions a JOIN display_devices d ON d.id = a.device_id WHERE d.revoked = 0 AND d.expires > ?`, seconds).toArray();
    return devices.map((device) => ({ ...device, actions: actions.filter((action) => action.deviceId === device.id)
      .map(({ kind, value, status, expires }) => ({ kind, value, status: status === 'pending' && expires <= now ? 'expired' : status })) }));
  }

  removeDevice(id) {
    // Keep the record until the original QR code expires so it cannot restore access.
    this.ctx.storage.sql.exec('UPDATE display_devices SET revoked = 1 WHERE id = ?', id);
  }

  readDisplay(id, since, screen) {
    const device = this.ctx.storage.sql.exec(`SELECT 1 FROM display_devices
      WHERE id = ? AND connected = 1 AND revoked = 0 AND expires > ?`, id, Math.floor(Date.now() / 1000)).toArray()[0];
    if (!device) return null;
    const state = this.read(since);
    return state ? displayState(state, screen) : { unchanged: true };
  }

  updateDevices(ids, change) {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    return this.ctx.storage.transactionSync(() => {
      if (change.type === 'assign' && !this.read().displays.some(({ id }) => id === change.profileId)) return { missingProfile: true };
      return { results: ids.map((id) => {
        const device = sql.exec(`SELECT 1 FROM display_devices WHERE id = ? AND revoked = 0 AND expires > ?
          AND (connected = 1 OR pair_until > ?)`, id, Math.floor(now / 1000), Math.floor(now / 1000)).toArray()[0];
        if (!device) return { id, status: 'unavailable' };
        if (change.type === 'assign') {
          sql.exec(`INSERT INTO display_device_settings (device_id, profile_id) VALUES (?, ?)
            ON CONFLICT (device_id) DO UPDATE SET profile_id = excluded.profile_id`, id, change.profileId);
        } else if (change.type === 'edit') {
          sql.exec('UPDATE display_devices SET name = ? WHERE id = ?', change.name, id);
          sql.exec(`INSERT INTO display_device_settings (device_id, room) VALUES (?, ?)
            ON CONFLICT (device_id) DO UPDATE SET room = excluded.room`, id, change.room);
        } else {
          sql.exec(`INSERT INTO display_device_actions (device_id, kind, id, value, expires) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (device_id, kind) DO UPDATE SET id = excluded.id, value = excluded.value,
            expires = excluded.expires, status = 'pending'`, id, change.kind, crypto.randomUUID(), change.value, now + change.minutes * 60_000);
        }
        return { id, status: change.type === 'action' ? 'pending' : 'saved' };
      }) };
    });
  }

  syncDisplay(id, report) {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    const device = sql.exec(`SELECT s.profile_id AS profileId FROM display_devices d
      LEFT JOIN display_device_settings s ON s.device_id = d.id
      WHERE d.id = ? AND d.connected = 1 AND d.revoked = 0 AND d.expires > ?`, id, Math.floor(now / 1000)).toArray()[0];
    if (!device) return null;

    const profile = device.profileId || (this.read().displays.some(({ id }) => id === report.bookmark) ? report.bookmark : 'default');
    sql.exec(`INSERT INTO display_device_settings (device_id, profile_id, last_seen, build, reported_mode, reported_view)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (device_id) DO UPDATE SET profile_id = excluded.profile_id,
      last_seen = excluded.last_seen, build = COALESCE(excluded.build, display_device_settings.build),
      reported_mode = COALESCE(excluded.reported_mode, display_device_settings.reported_mode),
      reported_view = CASE WHEN excluded.reported_mode IS NULL THEN display_device_settings.reported_view ELSE excluded.reported_view END
      WHERE display_device_settings.last_seen IS NULL OR display_device_settings.last_seen <= ?
        OR (excluded.build IS NOT NULL AND display_device_settings.build IS NOT excluded.build)
        OR (excluded.reported_mode IS NOT NULL AND (display_device_settings.reported_mode IS NOT excluded.reported_mode
          OR display_device_settings.reported_view IS NOT excluded.reported_view))`,
    id, profile, now, report.build, report.mode, report.view, now - 30_000);
    for (const receipt of report.receipts) {
      sql.exec(`UPDATE display_device_actions SET status = ? WHERE device_id = ? AND id = ? AND status = 'pending' AND expires > ?`,
        receipt.status, id, receipt.id, now);
    }
    const actions = sql.exec(`SELECT kind, id, value, expires FROM display_device_actions
      WHERE device_id = ? AND expires > ? AND (status = 'pending' OR (status = 'applied' AND kind != 'reload')) ORDER BY kind`, id, now).toArray();
    const photoOverride = actions.some(({ kind, value }) => kind === 'view' && value === 'photos');
    const since = report.profile === profile && report.photoOverride === photoOverride ? report.since : null;
    const state = this.read(since);
    return { ...(state ? displayState(state, profile, photoOverride) : { unchanged: true }), actions, photoOverride };
  }

  read(since) {
    const sql = this.ctx.storage.sql;
    const revision = sql.exec('SELECT revision FROM household WHERE id = 1').toArray()[0]?.revision ?? 0;
    if (since === String(revision)) return null;
    const row = sql.exec('SELECT data FROM household WHERE id = 1').toArray()[0];
    return normalizeState(row ? JSON.parse(row.data) : initialState);
  }

  save(candidate, member = '') {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      const current = sql.exec('SELECT revision FROM household WHERE id = 1').toArray()[0]?.revision ?? 0;
      if (candidate.revision !== current) return null;
      const assigned = sql.exec(`SELECT DISTINCT s.profile_id AS id FROM display_device_settings s JOIN display_devices d ON d.id = s.device_id
        WHERE d.revoked = 0 AND d.expires > ? AND s.profile_id IS NOT NULL`, Math.floor(Date.now() / 1000)).toArray();
      if (assigned.some(({ id }) => !candidate.displays.some((display) => display.id === id))) return { profileInUse: true };
      const changes = mergeLists(this.read(), candidate, member);
      if (!changes) return { invalidLists: true };
      const stored = { revision: current + 1, lists: changes.lists };
      for (const name of collections) stored[name] = candidate[name];
      stored.tasks = changes.tasks;
      sql.exec('INSERT OR REPLACE INTO household (id, revision, data) VALUES (1, ?, ?)', stored.revision, JSON.stringify(stored));
      return stored;
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/household.json') {
      return send(200, { ...config, events: [] });
    }
    if (!url.pathname.startsWith(api)) return env.ASSETS.fetch(request);

    const { method } = request;
    const action = url.pathname.slice(api.length);

    try {
      if (method !== 'GET' && request.headers.get('Origin') !== url.origin) {
        return send(403, { error: 'Open Home Display directly to make changes.' });
      }
      if (method === 'POST' && ['pair-start', 'pair-approve', 'pair-poll'].includes(action)) {
        return await pairDisplay(request, env, action);
      }
      if (action === 'unlock' && method === 'POST') return await unlock(request, env.PLANNER_CODE, 'planner');
      if (action === 'member' && method === 'POST') {
        const body = await readJson(request, 1024);
        const household = env.HOUSEHOLD.getByName('home');
        const enrolling = body?.action === 'enroll';
        if (!env.PLANNER_CODE || (enrolling && !await hasPlannerSession(request, env.PLANNER_CODE))) return send(401, { error: 'Unlock Planner first.' });
        const code = enrolling ? crypto.randomUUID().replaceAll('-', '') : body?.code;
        if (!validMemberCode(code)) return send(401, { error: 'Check your member code.' });
        const token = await memberKey(code);
        const key = await memberKey(token);
        if (enrolling) {
          if (!await household.enrollMember(body.person, key)) return send(409, { error: 'Choose an unregistered family member, or sign in with your existing member code.' });
        } else if (!await household.memberFor(key)) return send(401, { error: 'Check your member code.' });
        const expires = Math.floor(Date.now() / 1000) + sessionAge;
        const value = expires + '.' + await signature(env.PLANNER_CODE, 'planner', expires) + '~' + token;
        return send(200, enrolling ? { code } : { unlocked: true }, { 'Set-Cookie': cookie('planner', value, sessionAge) });
      }
      if (action === 'lock' && method === 'POST') {
        return send(200, { unlocked: false }, { 'Set-Cookie': cookie('planner', '', 0) });
      }

      if (action === 'todoist-accounts' && ['GET', 'POST', 'DELETE'].includes(method)) {
        if (!await hasPlannerSession(request, env.PLANNER_CODE)) return send(401, { error: 'Unlock Planner to manage accounts.' });
        const input = method === 'GET' ? {} : await readJson(request, 4096);
        const result = await env.HOUSEHOLD.getByName('home').manageTodoist(method, input, url.origin, sessionCookie(request, 'planner'));
        return send(result.status, result.body);
      }
      if (action === 'widget-tasks' && method === 'GET') {
        const planner = await hasPlannerSession(request, env.PLANNER_CODE);
        const device = planner ? null : await displayDeviceId(request, env.DISPLAY_CODE);
        if (!planner && !device) return send(401, { error: 'Pair this display or unlock Planner.' });
        const result = await env.HOUSEHOLD.getByName('home').widgetTasks(url.searchParams.get('screen'), url.searchParams.get('widget'), device);
        return send(result.status, result.body);
      }
      if (action === 'devices' && ['GET', 'POST', 'DELETE'].includes(method)) {
        if (!await hasPlannerSession(request, env.PLANNER_CODE)) return send(401, { error: 'Unlock Planner to manage devices.' });
        if (method === 'GET') {
          const devices = await env.HOUSEHOLD.getByName('home').listDevices();
          return send(200, { available: Boolean(env.DISPLAY_CODE), devices });
        }
        if (method === 'POST') {
          const body = await readJson(request, 8192);
          if (!Array.isArray(body?.ids) || !body.ids.length || body.ids.length > 50 || !body.ids.every(validDeviceId)) {
            return send(400, { error: 'Select up to 50 devices.' });
          }
          const change = deviceChange(body);
          if (!change) return send(400, { error: 'Check the display settings and try again.' });
          const result = await env.HOUSEHOLD.getByName('home').updateDevices([...new Set(body.ids)], change);
          return result.missingProfile ? send(409, { error: 'This display profile no longer exists.' }) : send(200, result);
        }
        const id = url.searchParams.get('id');
        if (!deviceIdPattern.test(id || '')) return send(400, { error: 'Choose a device to remove.' });
        await env.HOUSEHOLD.getByName('home').removeDevice(id);
        return send(200, { removed: true });
      }

      if (action === 'display-sync' && method === 'POST') {
        const id = await displayDeviceId(request, env.DISPLAY_CODE);
        const household = env.HOUSEHOLD.getByName('home');
        const report = displayReport(await readJson(request, 2048));
        if (id) {
          const board = await household.syncDisplay(id, report);
          if (board) return send(200, board);
        }
        if (await hasPlannerSession(request, env.PLANNER_CODE)) {
          const state = await household.read(report.since);
          return send(200, state ? displayState(state, report.bookmark) : { unchanged: true });
        }
        return send(401, { error: 'Pair this device to see household updates.' });
      }

      if (action === 'display' && method === 'GET') {
        const household = env.HOUSEHOLD.getByName('home');
        const since = url.searchParams.get('since');
        const screen = url.searchParams.get('screen') || 'default';
        if (await hasPlannerSession(request, env.PLANNER_CODE)) {
          const state = await household.read(since);
          return send(200, state ? displayState(state, screen) : { unchanged: true });
        }
        const id = await displayDeviceId(request, env.DISPLAY_CODE);
        const board = id && await household.readDisplay(id, since, screen);
        return board ? send(200, board) : send(401, { error: 'Pair this device to see household updates.' });
      }
      if (action === 'planner' && (method === 'GET' || method === 'PUT')) {
        if (!await hasPlannerSession(request, env.PLANNER_CODE)) {
          return send(401, { error: 'Unlock Planner to continue.' });
        }
        const household = env.HOUSEHOLD.getByName('home');
        const token = sessionCookie(request, 'planner').split('~')[1];
        const member = token ? await household.memberFor(await memberKey(token)) : '';
        if (method === 'GET') {
          const since = url.searchParams.get('member') === member ? url.searchParams.get('since') : null;
          const state = await household.read(since);
          return send(200, state ? plannerView(state, member) : { unchanged: true });
        }
        const body = await readJson(request);
        if (!validState(body)) return send(400, { error: 'Check your household data and try again.' });
        const saved = await household.save(body, member);
        if (!saved) return send(409, { error: 'Someone saved a change on another device. Reload household data and try again.' });
        if (saved.invalidLists) return send(409, { error: 'List access changed. Reload Planner and try again.' });
        if (saved.profileInUse) return send(409, { error: 'Assign the devices using this profile to another profile before removing it.' });
        return send(200, plannerView(saved, member));
      }

      return send(404, { error: 'Household action not found.' });
    } catch (error) {
      if (!error.status) console.error('Household request failed', error);
      return send(error.status || 500, {
        error: error.status ? error.message : 'Home Display could not read or save household data.',
      });
    }
  },
};
