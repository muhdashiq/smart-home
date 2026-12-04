import { DurableObject } from 'cloudflare:workers';
import config from '../public/household.json';
import { collections, displayState, maxBody, normalizeState, validState } from './household-state.js';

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
  const match = /^(\d+)\.([a-f0-9]{64})$/.exec(sessionCookie(request, 'planner') || '');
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
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS household (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)');
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS display_devices (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, added_at INTEGER NOT NULL, pair_until INTEGER NOT NULL,
      expires INTEGER NOT NULL, connected INTEGER NOT NULL DEFAULT 0, revoked INTEGER NOT NULL DEFAULT 0
    )`);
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
    const now = Math.floor(Date.now() / 1000);
    return this.ctx.storage.sql.exec(`SELECT id, name, connected FROM display_devices
      WHERE revoked = 0 AND expires > ? AND (connected = 1 OR pair_until > ?) ORDER BY added_at DESC, id`, now, now).toArray();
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

  read(since) {
    const sql = this.ctx.storage.sql;
    const revision = sql.exec('SELECT revision FROM household WHERE id = 1').toArray()[0]?.revision ?? 0;
    if (since === String(revision)) return null;
    const row = sql.exec('SELECT data FROM household WHERE id = 1').toArray()[0];
    return normalizeState(row ? JSON.parse(row.data) : initialState);
  }

  save(candidate) {
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      const current = sql.exec('SELECT revision FROM household WHERE id = 1').toArray()[0]?.revision ?? 0;
      if (candidate.revision !== current) return null;
      const stored = { revision: current + 1 };
      for (const name of collections) stored[name] = candidate[name];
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
      if (action === 'lock' && method === 'POST') {
        return send(200, { unlocked: false }, { 'Set-Cookie': cookie('planner', '', 0) });
      }

      if (action === 'devices' && (method === 'GET' || method === 'DELETE')) {
        if (!await hasPlannerSession(request, env.PLANNER_CODE)) return send(401, { error: 'Unlock Planner to manage devices.' });
        if (method === 'GET') {
          const devices = await env.HOUSEHOLD.getByName('home').listDevices();
          return send(200, { available: Boolean(env.DISPLAY_CODE), devices });
        }
        const id = url.searchParams.get('id');
        if (!deviceIdPattern.test(id || '')) return send(400, { error: 'Choose a device to remove.' });
        await env.HOUSEHOLD.getByName('home').removeDevice(id);
        return send(200, { removed: true });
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
        if (method === 'GET') {
          const state = await household.read(url.searchParams.get('since'));
          return send(200, state || { unchanged: true });
        }
        const body = await readJson(request);
        if (!validState(body)) return send(400, { error: 'Check your household data and try again.' });
        const saved = await household.save(body);
        if (!saved) return send(409, { error: 'Someone saved a change on another device. Reload household data and try again.' });
        return send(200, saved);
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
