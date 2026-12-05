import { findTheme } from '../src/themes.js';
import { migrateStoredThemes } from './theme-migration.js';
import { GuestNetworks, validGuestNetwork } from './guest-wifi.js';
import { fleetHealth, initializeHealth, recordHealth } from './fleet-health.js';
import { effectiveKidsMode, applyFleetCommand, copyDeviceSettings, fleetCommand, initializeFleet, maxMomentImageLength, purgeExpiredMoments, renderMoments } from './fleet-commands.js';
import { scheduledScene, validSchedule } from '../src/fleet-scenes.js';
import { HouseholdPreferences } from './household-preferences.js';
import { retireStoredBoards, cleanBoardReferences } from './retire-boards.js';
import { availableBoardTarget, packageBoards } from '../src/profile-boards.js';
import { layoutChoices } from '../src/layout-catalog.js';
import { makeSlotBoard, suggestedFill } from '../src/slot-boards.js';
import { changeDisplayedTask } from './display-check.js';
import { defaultScreen, validScreen } from '../src/display-settings.js';
import { ListMembers, memberKey, validMemberCode } from './list-members.js';
import { memberPackageTypes, placedPackageTypes, recordPlacements } from '../src/widget-library.js';
import { initWidgetRequests, widgetRequests } from './widget-requests.js';
import { mergeLists, plannerView } from './task-lists.js';
import { TodoistConnections, widgetConnection } from './todoist.js';
import config from '../public/household.json';
import { collections, displayState, maxBody, normalizeState, validState } from './household-state.js';
import { actionDurations, actionModes, isDisplayId, viewOptions } from '../src/display-settings.js';

const api = '/api/household/';
const cookiePath = '/api/household';
const sessionAge = 30 * 24 * 60 * 60;
const displaySessionAge = 365 * 24 * 60 * 60;
const pairingAge = 10 * 60;
const deviceIdPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const encoder = new TextEncoder();
const customTarget = value => typeof value === 'string' && /^(view-[a-z0-9-]{1,40}|w-[a-f0-9]{32}|hub-(clock|world|weather|date|agenda|groceries))$/.test(value);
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
  const command = fleetCommand(body);
  if (command) return command;
  if (body?.type === 'appearance') {
    const patch = body.settings;
    const fields = ['theme','brightness','seconds','sleep','burnIn','touch','kidsMode','large','schedule'];
    if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length
      || !Object.keys(patch).every(key => fields.includes(key))) return null;
    const values = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== null));
    if (!validScreen({...defaultScreen, ...values}) || (values.kidsMode !== undefined && typeof values.kidsMode !== 'boolean')
      || (values.schedule !== undefined && !validSchedule(values.schedule))) return null;
    return {type:'appearance', settings:patch};
  }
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
  if (kind === 'view' && (value === 'rotation' || customTarget(value) || viewOptions.some(([view]) => view === value))) {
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
    appearanceRevision: Number.isSafeInteger(body?.appearanceRevision) ? body.appearanceRevision : 0,
    photoOverride: body?.photoOverride === true,
    boot:body?.boot, connection:body?.connection,
    build: typeof body?.build === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(body.build) ? body.build : null,
    mode: ['awake', 'sleep'].includes(body?.mode) ? body.mode : null,
    view: viewOptions.some(([view]) => view === body?.view) || customTarget(body?.view) ? body.view : null,
    receipts: Array.isArray(body?.receipts) ? body.receipts.slice(0, 12).filter((item) =>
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
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(left, right);
  const bytes = new Uint8Array(right);
  return new Uint8Array(left).reduce((difference, value, index) => difference | (value ^ bytes[index]), 0) === 0;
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

async function hasPlannerSession(request, env) {
  const code = env.PLANNER_CODE;
  if (!code) return false;
  const [credential, member] = (sessionCookie(request, 'planner') || '').split('~');
  const match = /^(\d+)\.([a-f0-9]{64})$/.exec(credential);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  if (!await equal(match[2], await signature(code, member ? 'member-' + member : 'operator-v2', match[1]))) return false;
  return !member || Boolean(await env.HOUSEHOLD.getByName('home').memberFor(await memberKey(member)));
}

function isMember(request) {
  return Boolean(sessionCookie(request, 'planner')?.includes('~'));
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
  const value = expires + '.' + await signature(code, role === 'planner' ? 'operator-v2' : role, expires);
  return send(200, { unlocked: true }, { 'Set-Cookie': cookie(role, value, sessionAge) });
}

async function pairDisplay(request, env, action) {
  const code = env.DISPLAY_CODE;
  if (!code) return send(503, { error: 'Device pairing is unavailable.' });
  const household = env.HOUSEHOLD.getByName('home');
  if (action === 'pair-start') {
    const expires = Math.floor(Date.now() / 1000) + pairingAge;
    const challenge = crypto.randomUUID() + '.' + expires;
    const id = challenge + '.' + await signature(code, 'pair-id', challenge);
    const shortCode = await household.startPairing(id, expires);
    if (!shortCode) return send(429, { error: 'Too many pending displays. Try again shortly.' });
    const proof = await signature(code, 'pair-proof', id);
    const expiresIn = Math.max(0, expires - Math.floor(Date.now() / 1000));
    return send(200, { id, shortCode, expires, expiresIn, proof });
  }

  if (['pair-approve', 'pair-lookup', 'pair-cancel'].includes(action) && isMember(request)) return send(403, { error: 'Use the household operator code to pair displays.' });
  if (['pair-approve', 'pair-lookup', 'pair-cancel'].includes(action) && !await hasPlannerSession(request, env)) {
    return send(401, { error: 'Unlock Planner to pair a device.' });
  }
  const body = await readJson(request, action === 'pair-approve' ? 256_000 : 1024);
  if (action === 'pair-lookup') {
    const pairing = await household.lookupPairing(body?.shortCode, body?.id);
    return pairing ? send(200, pairing) : send(410, { error: 'This code has expired or the display is already set up.' });
  }
  const match = typeof body?.id === 'string' && /^(([a-f0-9-]{36})\.(\d{10}))\.([a-f0-9]{64})$/.exec(body.id);
  const now = Math.floor(Date.now() / 1000);
  if (!match || !deviceIdPattern.test(match[2]) || Number(match[3]) <= now || !await equal(match[4], await signature(code, 'pair-id', match[1]))) {
    return send(410, { error: 'This QR code has expired or is invalid. Scan the code currently shown on the device.' });
  }
  if (action === 'pair-cancel') {
    await household.cancelPairing(body.id);
    return send(200, { cancelled: true });
  }
  if (await household.cancelledPairing(body.id)) return send(410, { error: 'Pairing was cancelled. Scan the new code.' });
  const deviceId = match[2];
  const pairUntil = Number(match[3]);
  if (action === 'pair-approve') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length > 60) return send(400, { error: 'Use at most 60 characters for the device name.' });
    const room = body.room || '';
    const profileId = body.profileId || '';
    if (typeof room !== 'string' || room.length > 60 || (profileId && !isDisplayId(profileId))
      || body.theme && !findTheme(body.theme)
      || body.template && body.template !== 'family' && !layoutChoices.some(([id]) => id === body.template)) return send(400, { error: 'Check the room, board and theme.' });
    const boards = body.boards;
    if (boards !== undefined && (profileId || body.template || !Array.isArray(boards) || !boards.length ||
      !validScreen({ ...defaultScreen, views: boards.map(board => board?.id), customViews: boards }))) {
      return send(400, { error: 'Choose up to 12 valid boards with compatible blocks.' });
    }
    const approved = await household.approveDevice(deviceId, name || 'Display ' + deviceId.slice(0, 8).toUpperCase(), pairUntil, room.trim(), profileId, body.template, body.theme, boards);
    if (!approved) return send(410, { error: 'This pairing is no longer available. Generate a new QR code on the device.' });
    return send(200, { approved: true });
  }

  if (typeof body.proof !== 'string' || !await equal(body.proof, await signature(code, 'pair-proof', body.id))) {
    return send(403, { error: 'Only the device that started pairing can finish it.' });
  }
  const expires = await household.finishPairing(deviceId);
  if (!expires) {
    const connected = await household.pairingConnected(body.id);
    return send(200, connected ? { paired: false, connected: true } : { paired: false });
  }
  const value = deviceId + '.' + expires;
  const token = value + '.' + await signature(code, 'display', value);
  return send(200, { paired: true }, { 'Set-Cookie': cookie('display', token, expires - now) });
}

export const householdService = Base => class extends Base {
  constructor(ctx, env) {
    super(ctx, env);
    this.guestNetworks = new GuestNetworks(ctx.storage.sql, env.DISPLAY_CODE);
    this.preferences = new HouseholdPreferences(ctx.storage.sql);
    initializeFleet(ctx.storage.sql);
    initializeHealth(ctx.storage.sql);
    initWidgetRequests(ctx.storage.sql);
    this.members = new ListMembers((query, ...args) => ctx.storage.sql.exec(query, ...args).toArray());
    this.todoist = new TodoistConnections((query, ...args) => ctx.storage.sql.exec(query, ...args).toArray(), env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS display_checks (device TEXT, operation TEXT, task TEXT, completed INTEGER, expires INTEGER, PRIMARY KEY(device, operation))');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS pairing_codes (code TEXT PRIMARY KEY, challenge TEXT UNIQUE, expires INTEGER, claimed INTEGER DEFAULT 0)');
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
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS device_appearance (
      device_id TEXT PRIMARY KEY REFERENCES display_devices(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL, settings TEXT NOT NULL
    )`);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS display_device_actions (
      device_id TEXT REFERENCES display_devices(id) ON DELETE CASCADE,
      kind TEXT, id TEXT NOT NULL, value TEXT NOT NULL, expires INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', PRIMARY KEY (device_id, kind)
    )`);
    migrateStoredThemes(ctx.storage);
    ctx.storage.transactionSync(() => retireStoredBoards(ctx.storage.sql));
  }

  async guestWifi(id, method, input) {
    const guest = this.guestNetworks;
    if (!guest.active(id)) return null;
    if (method === 'DELETE') guest.clear(id);
    if (method === 'POST') {
      const sealed = await guest.encode(id, input);
      if (!guest.active(id)) return null;
      this.ctx.storage.sql.exec('INSERT OR REPLACE INTO guest_networks VALUES (?,?)',id,sealed);
    }
    if (method !== 'read') return { configured: Boolean(guest.sealed(id)) };
    const assigned = () => {
      const device = guest.active(id);
      if (!device) return false;
      const profile = this.read().displays.find(p=>p.id===(device.profile || 'default'));
      return profile && packageBoards(profile).some(v=>profile.views.includes(v.id) && v.widgets.some(w=>w.type==='guestwifi'));
    };
    const sealed = guest.sealed(id);
    if (!sealed || !assigned()) return {};
    const network = await guest.decode(id,sealed);
    return assigned() && guest.sealed(id)===sealed ? { network } : {};
  }

  householdPresets(change) {
    if (change && !this.ctx.storage.transactionSync(() => this.preferences.updatePreset(change))) return null;
    if (change) this.notifyDisplays();
    return this.preferences.presets();
  }

  householdPresence(member, change) {
    const state = this.read();
    const devices = change?.action === 'uses' ? this.listDevices() : [];
    if (change?.action === 'uses' && change.board) {
      const device = devices.find(d => d.id === change.device);
      const profile = state.displays.find(p => p.id === (device?.profileId || 'default'));
      if (!device || !profile?.views.includes(change.board)) return { status: 400, body: { error: 'Choose a board in this display’s rotation.' } };
    }
    const res = this.ctx.storage.transactionSync(() => this.preferences.presence(state.people, member, change, devices));
    if (change && res.status === 200) this.notifyDisplays();
    return res;
  }

  libraryRequests(member, input) {
    return this.ctx.storage.transactionSync(() => widgetRequests(this,member,input));
  }

  memberFor(key) {
    const id = this.members.find(key);
    return id && this.read().people.some(p => p.id === id) ? id : '';
  }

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

  startPairing(id, expires) {
    const sql = this.ctx.storage.sql;
    sql.exec('DELETE FROM pairing_codes WHERE expires <= ?', Math.floor(Date.now() / 1000));
    if (sql.exec('SELECT count(*) AS n FROM pairing_codes').toArray()[0].n >= 512) return null;
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    for (let i = 0; i < 5; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => alphabet[byte % 32]).join('');
      if (sql.exec('INSERT OR IGNORE INTO pairing_codes(code, challenge, expires) VALUES (?, ?, ?) RETURNING code', code, id, expires).toArray().length) return code;
    }
    return null;
  }

  lookupPairing(code, id) {
    if (typeof code !== 'string' && typeof id !== 'string') return null;
    const row = this.ctx.storage.sql.exec(`UPDATE pairing_codes SET claimed = 1
      WHERE (code = ? OR challenge = ?) AND claimed >= 0 AND expires > ? RETURNING challenge AS id, code AS shortCode`,
      String(code || '').toUpperCase(), id || '', Math.floor(Date.now() / 1000)).toArray()[0];
    return row || null;
  }

  cancelPairing(id) {
    this.ctx.storage.sql.exec('UPDATE pairing_codes SET claimed = -1 WHERE challenge = ?', id);
  }

  cancelledPairing(id) {
    return Boolean(this.ctx.storage.sql.exec('SELECT 1 FROM pairing_codes WHERE challenge = ? AND claimed = -1', id).toArray().length);
  }

  pairingConnected(id) {
    return Boolean(this.ctx.storage.sql.exec('SELECT 1 FROM pairing_codes WHERE challenge = ? AND claimed = 1', id).toArray().length);
  }

  approveDevice(id, name, pairUntil, room, profileId, template, theme, boards) {
    const now = Math.floor(Date.now() / 1000);
    if (pairUntil <= now) return false;
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      const state = this.read();
      const pending = sql.exec('SELECT 1 FROM pairing_codes WHERE challenge LIKE ? AND expires > ? AND claimed >= 0', id + '.%', now).toArray();
      if (!pending.length || (profileId && !state.displays.some(profile => profile.id === profileId))) return false;
      if ((template || boards) && state.displays.length >= 50) return false;
      sql.exec('DELETE FROM display_devices WHERE expires <= ? OR (pair_until <= ? AND (revoked = 1 OR connected = 0))', now, now);
      const inserted = sql.exec('INSERT OR IGNORE INTO display_devices (id, name, added_at, pair_until, expires) VALUES (?, ?, ?, ?, ?) RETURNING id',
        id, name, now, pairUntil, pairUntil + displaySessionAge - pairingAge).toArray();
      if (!inserted.length) return false;
      if (template || boards) {
        profileId = 'screen-' + id;
        const profile = { ...defaultScreen, id: profileId, name, theme: theme || 'daylight' };
        if (boards) {
          profile.customViews = boards;
          profile.views = boards.map(board => board.id);
        } else if (template !== 'family') {
          let board = makeSlotBoard(template);
          for (const orientation of Object.keys(board.slots)) board = suggestedFill(board, orientation, state.people);
          profile.customViews = [board];
          profile.views = [board.id];
        }
        state.displays.push(profile);
        this.store(state);
      }
      sql.exec('INSERT INTO display_device_settings (device_id, room, profile_id) VALUES (?, ?, ?)', id, room || '', profileId || null);
      sql.exec('DELETE FROM pairing_codes WHERE challenge LIKE ?', id + '.%');
      return true;
    });
  }

  finishPairing(id) {
    return this.ctx.storage.sql.exec(`UPDATE display_devices SET connected = 1
      WHERE id = ? AND revoked = 0 AND pair_until > ? AND NOT EXISTS (
        SELECT 1 FROM display_device_settings s WHERE s.device_id = display_devices.id AND s.last_seen IS NOT NULL
      ) RETURNING expires`, id, Math.floor(Date.now() / 1000)).toArray()[0]?.expires ?? null;
  }

  store(state) {
    state.displays = state.displays.map(recordPlacements);
    state.revision++;
    this.ctx.storage.sql.exec('INSERT OR REPLACE INTO household (id, revision, data) VALUES (1, ?, ?)', state.revision, JSON.stringify(state));
  }

  checkTask(deviceId, input) {
    const row = this.listDevices().find(device => device.id === deviceId && device.connected);
    if (!row || !input || (input.deviceId && input.deviceId !== deviceId) || !/^[a-z0-9-]{8,64}$/i.test(input.operation || '')) return false;
    const override = row.actions.find(action => action.kind === 'mode' && action.expires > Date.now());
    const sql = this.ctx.storage.sql;
    return this.ctx.storage.transactionSync(() => {
      const now = Date.now();
      sql.exec('DELETE FROM display_checks WHERE expires < ?', now);
      const receipt = sql.exec('SELECT task,completed FROM display_checks WHERE device = ? AND operation = ?', deviceId, input.operation).toArray()[0];
      if (receipt && receipt.task !== input.id) return false;
      if (receipt && (receipt.completed === 0 || input.completed)) return true;
      const state = this.read();
      const profileId = row.profileId || 'default';
      const profile = {...state.displays.find(item => item.id === profileId), ...row.appearance};
      const scene = row.actions.find(action => action.kind === 'scene' && action.expires > now)?.value
        || this.preferences.displayPresence(deviceId, profile, state.people).find(action => action.kind === 'presenceAway')?.value
        || scheduledScene(profile.schedule, new Date(now), profile.timeZone || config.timeZone);
      if (scene === 'Guests' || (['Away','Night'].includes(scene) && override?.value !== 'wake')) return false;
      if (!changeDisplayedTask(state, profileId, input, deviceId, row.name, override?.value, row.appearance)) return false;
      this.store(state);
      sql.exec('INSERT OR REPLACE INTO display_checks VALUES (?, ?, ?, ?, ?)', deviceId, input.operation, input.id,
        Number(input.completed), now + 72 * 60 * 60 * 1000);
      this.notifyDisplays();
      return true;
    });
  }

  fetch() {
    if (typeof WebSocketPair === 'undefined') return send(426, { error: 'Use snapshot sync on this host.' });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  notifyDisplays() {
    for (const socket of this.ctx.getWebSockets?.() || []) {
      try { socket.send('refresh'); } catch { /* Disconnected screen will obtain a fresh snapshot. */ }
    }
  }

  webSocketClose(socket) { socket.close(1000); }

  webSocketMessage() { /* This connection only sends change notifications. */ }

  listDevices() {
    const now = Date.now();
    const seconds = Math.floor(now / 1000);
    const sql = this.ctx.storage.sql;
    purgeExpiredMoments(sql, now);
    const devices = sql.exec(`SELECT d.id, d.name, d.connected, s.room, s.profile_id AS profileId,
      a.settings AS appearance, s.last_seen AS lastSeen, s.build, s.reported_mode AS mode, s.reported_view AS view
      FROM display_devices d LEFT JOIN display_device_settings s ON s.device_id = d.id
      LEFT JOIN device_appearance a ON a.device_id = d.id
      WHERE d.revoked = 0 AND d.expires > ? AND (d.connected = 1 OR d.pair_until > ?)
      ORDER BY d.added_at DESC, d.id`, seconds, seconds).toArray();
    const actions = sql.exec(`SELECT a.device_id AS deviceId, a.kind, CASE WHEN a.kind != 'moment' THEN a.value END AS value, a.expires, a.status
      FROM display_device_actions a JOIN display_devices d ON d.id = a.device_id WHERE d.revoked = 0 AND d.expires > ?`, seconds).toArray();
    const presets = this.preferences.presets();
    const health = fleetHealth(sql, now);
    const profiles = new Map(this.read().displays.map(profile => [profile.id, profile]));
    return devices.map(device => {
      const resolved = this.preferences.appearance(device.room, JSON.parse(device.appearance || '{}'), presets);
      const kidsMode = effectiveKidsMode(resolved.appearance, profiles.get(device.profileId || 'default'));
      return { ...device, ...resolved, kidsMode, health:health.get(device.id),
        actions: actions.filter(action => action.deviceId === device.id).map(({ kind, value, status, expires }) =>
          ({ kind, value, expires, status: status === 'pending' && expires <= now ? 'expired' : status })) };
    });
  }

  removeDevice(id) {
    // Keep the record until the original QR code expires so it cannot restore access.
    const sql = this.ctx.storage.sql;
    sql.exec('UPDATE display_devices SET revoked = 1 WHERE id = ?', id);
    this.guestNetworks.clear(id);
    sql.exec('DELETE FROM fleet_health WHERE device=?',id);
    sql.exec('DELETE FROM fleet_activity WHERE device=?',id);
    sql.exec('DELETE FROM fleet_undo WHERE device=?',id);
    sql.exec('DELETE FROM display_device_actions WHERE device_id=?',id);
    this.notifyDisplays();
  }

  previewDevice(id) {
    const device = this.listDevices().find(device => device.id === id);
    if (!device) return null;
    const actions = device.actions.filter(action => !['reload','moment'].includes(action.kind) && action.expires > Date.now() && ['pending','applied'].includes(action.status));
    // An upload is delivered only to its paired recipient. Existing album, note
    // and timer moments can also appear in the Companion's board preview.
    actions.push(...this.ctx.storage.sql.exec(`SELECT kind,id,value,expires FROM display_device_actions
      WHERE device_id=? AND kind='moment' AND expires>? AND status IN ('pending','applied')
      AND json_type(value,'$.image') IS NULL`, id, Date.now()).toArray());
    const state = this.read();
    const profileId = device.profileId || 'default';
    if (!actions.some(action => action.kind === 'view') && device.view && device.mode !== 'sleep') {
      actions.push({ kind: 'view', value: device.view, expires: Date.now() + 30000 });
    }
    actions.push(...this.preferences.displayPresence(id, state.displays.find(p => p.id === profileId), state.people));
    return { ...displayState(state, profileId, false, device.appearance), actions:renderMoments(actions, () => state, device.appearance, profileId) };
  }

  readDisplay(id, since) {
    const device = this.ctx.storage.sql.exec(`SELECT s.room, s.profile_id AS profile, a.settings AS appearance FROM display_devices d LEFT JOIN display_device_settings s ON s.device_id = d.id
      LEFT JOIN device_appearance a ON a.device_id = d.id WHERE d.id = ? AND connected = 1 AND revoked = 0 AND expires > ?`, id, Math.floor(Date.now() / 1000)).toArray()[0];
    if (!device) return null;
    const { appearance } = this.preferences.appearance(device.room, JSON.parse(device.appearance || '{}'));
    const state = this.read(Object.keys(appearance).length || device.appearance ? null : since);
    return state ? displayState(state, device.profile || 'default', false, appearance) : { unchanged: true };
  }

  updateDevices(ids, change, senderId) {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    return this.ctx.storage.transactionSync(() => {
      if (change.type === 'assign' && !this.read().displays.some(({ id }) => id === change.profileId)) return { missingProfile: true };
      const token = crypto.randomUUID();
      const senderName = change.kind === 'moment' && senderId
        ? this.read().people.find(person => person.id === senderId)?.name
        : undefined;
      const photoTargets = change.content?.kind === 'photo' ? new Map(this.listDevices().map(device => [device.id, device.kidsMode])) : null;
      const copyDevices = change.type === 'copy' ? this.listDevices() : null;
      const photos = photoTargets ? this.read().photos : [];
      const results = ids.map((id) => {
        const device = sql.exec(`SELECT d.name, s.profile_id AS profile FROM display_devices d LEFT JOIN display_device_settings s ON d.id = s.device_id WHERE d.id = ? AND revoked = 0 AND expires > ?
          AND (connected = 1 OR pair_until > ?)`, id, Math.floor(now / 1000), Math.floor(now / 1000)).toArray()[0];
        if (!device) return { id, status: 'unavailable' };
        if (copyDevices) return copyDeviceSettings(this, sql, id, change, copyDevices);
        if (change.kind === 'view' && change.value !== 'rotation') {
          const profile = this.read().displays.find(item => item.id === (device.profile || 'default'));
          const allowed = availableBoardTarget(profile, change.value);
          if (!allowed) return { id, status: 'unavailable' };
        }
        if (change.type === 'assign') {
          sql.exec(`INSERT INTO display_device_settings (device_id, profile_id) VALUES (?, ?)
            ON CONFLICT (device_id) DO UPDATE SET profile_id = excluded.profile_id`, id, change.profileId);
        } else if (change.type === 'appearance') {
          sql.exec(`INSERT INTO device_appearance(device_id, revision, settings) VALUES (?,1,json_patch('{}',?))
            ON CONFLICT(device_id) DO UPDATE SET revision=revision+1, settings=json_patch(settings, ?)`,
            id, JSON.stringify(change.settings), JSON.stringify(change.settings));
        } else if (change.type === 'edit') {
          sql.exec('UPDATE display_devices SET name = ? WHERE id = ?', change.name, id);
          sql.exec(`INSERT INTO display_device_settings (device_id, room) VALUES (?, ?)
            ON CONFLICT (device_id) DO UPDATE SET room = excluded.room`, id, change.room);
          sql.exec("INSERT INTO device_appearance VALUES (?,1,'{}') ON CONFLICT(device_id) DO UPDATE SET revision=revision+1", id);
        } else {
          return applyFleetCommand(sql, id, change, now, token, {kidsMode:photoTargets?.get(id), photos,
            senderName, deviceName:device.name, singleTarget:ids.length === 1});
        }
        return { id, status:'saved' };
      });
      if (results.some(result => result.status !== 'unavailable')) this.notifyDisplays();
      return {results};
    });
  }

  syncDisplay(id, report) {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    const device = sql.exec(`SELECT s.room, s.profile_id AS profileId, a.settings AS appearance, a.revision AS appearanceRevision FROM display_devices d
      LEFT JOIN device_appearance a ON a.device_id = d.id
      LEFT JOIN display_device_settings s ON s.device_id = d.id
      WHERE d.id = ? AND d.connected = 1 AND d.revoked = 0 AND d.expires > ?`, id, Math.floor(now / 1000)).toArray()[0];
    if (!device) return null;

    purgeExpiredMoments(sql, now);
    recordHealth(sql, id, report, now);
    const profile = device.profileId || (this.read().displays.some(({ id }) => id === report.bookmark) ? report.bookmark : 'default');
    if (report.view && !availableBoardTarget(this.read().displays.find(p => p.id === profile), report.view)) report.view = null;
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
    const photoOverride = false;
    const appearanceRevision = device.appearanceRevision || 0;
    const since = report.profile === profile && report.photoOverride === photoOverride && report.appearanceRevision === appearanceRevision && !actions.some(action => action.kind === 'sync' && action.id && !report.receipts.some(receipt => receipt.id === action.id)) ? report.since : null;
    const state = this.read(since);
    const appearance = this.preferences.appearance(device.room, JSON.parse(device.appearance || '{}')).appearance;
    if (this.ctx.storage.sql.exec('SELECT 1 FROM presence_uses LIMIT 1').toArray().length) {
      const current = state || this.read();
      actions.push(...this.preferences.displayPresence(id, current.displays.find(p => p.id === profile), current.people));
    }
    return { ...(state ? displayState(state, profile, photoOverride, appearance) : { unchanged: true }), actions:renderMoments(actions, () => state || this.read(), appearance, profile), appearanceRevision, photoOverride, canCheck: true, deviceId: id };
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
      const previous = this.read();
      if (member) {
        for (const profile of candidate.displays) {
          const existing = previous.displays.find(item => item.id === profile.id);
          if (!existing) return { unapprovedWidget:true };
          const allowed = memberPackageTypes(existing);
          if ([...placedPackageTypes(profile)].some(type => !allowed.has(type))) return { unapprovedWidget:true };
        }
      }
      const changes = mergeLists(previous, candidate, member);
      if (!changes) return { invalidLists: true };
      const stored = { revision: current + 1, lists: changes.lists };
      for (const name of collections) stored[name] = candidate[name];
      stored.displays = stored.displays.map(recordPlacements);
      stored.tasks = changes.tasks;
      stored.events = changes.events;
      const people = new Set(stored.people.map(person => person.id));
      for (const {id} of previous.people) {
        if (people.has(id)) continue;
        sql.exec('DELETE FROM member_presence WHERE person=?', id);
        sql.exec('DELETE FROM widget_requests WHERE person=?', id);
        sql.exec('DELETE FROM presence_uses WHERE person=?', id);
        sql.exec('DELETE FROM presence_arrivals WHERE person=?', id);
        this.members.remove(id);
      }
      for (const old of previous.displays) {
        if (!stored.displays.some(p => p.id === old.id)) sql.exec('DELETE FROM widget_requests WHERE profile=?', old.id);
      }
      cleanBoardReferences(sql, stored);
      sql.exec('INSERT OR REPLACE INTO household (id, revision, data) VALUES (1, ?, ?)', stored.revision, JSON.stringify(stored));
      this.notifyDisplays();
      return stored;
    });
  }
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/household.json') {
      return send(200, { ...config, events: [] });
    }
    if (!url.pathname.startsWith(api)) return env.ASSETS.fetch(request);

    const { method } = request;
    const action = url.pathname.slice(api.length);
    const transport = env.localEvents ? 'events' : typeof WebSocketPair === 'function' ? 'websocket' : undefined;

    try {
      if (method !== 'GET' && request.headers.get('Origin') !== url.origin) {
        return send(403, { error: 'Open Home Display directly to make changes.' });
      }
      if (method === 'POST' && ['pair-start', 'pair-lookup', 'pair-approve', 'pair-poll', 'pair-cancel'].includes(action)) {
        return await pairDisplay(request, env, action);
      }
      if (action === 'unlock' && method === 'POST') return await unlock(request, env.PLANNER_CODE, 'planner');
      if (action === 'member' && method === 'POST') {
        const body = await readJson(request, 1024);
        const household = env.HOUSEHOLD.getByName('home');
        const inviting = body?.action === 'invite';
        const enrolling = inviting || body?.action === 'enroll';
        if (enrolling && isMember(request)) return send(403, { error: 'Use the household operator code to enroll a member.' });
        if (!env.PLANNER_CODE || (enrolling && !await hasPlannerSession(request, env))) return send(401, { error: 'Unlock Planner first.' });
        const code = enrolling ? crypto.randomUUID().replaceAll('-', '') : body?.code;
        if (!validMemberCode(code)) return send(401, { error: 'Check your member code.' });
        const token = await memberKey(code);
        const key = await memberKey(token);
        if (enrolling) {
          if (!await household.enrollMember(body.person, key)) return send(409, { error: 'Choose an unregistered family member, or sign in with your existing member code.' });
          if (inviting) return send(200, {code});
        } else if (!await household.memberFor(key)) return send(401, { error: 'Check your member code.' });
        const expires = Math.floor(Date.now() / 1000) + sessionAge;
        const value = expires + '.' + await signature(env.PLANNER_CODE, 'member-' + token, expires) + '~' + token;
        return send(200, enrolling ? { code } : { unlocked: true }, { 'Set-Cookie': cookie('planner', value, sessionAge) });
      }
      if (action === 'lock' && method === 'POST') {
        return send(200, { unlocked: false }, { 'Set-Cookie': cookie('planner', '', 0) });
      }

      if (['appearance-presets', 'presence', 'presence-network', 'widget-requests'].includes(action) && ['GET', 'POST'].includes(method)) {
        if (!await hasPlannerSession(request, env)) return send(401, { error: 'Unlock Companion first.' });
        const household = env.HOUSEHOLD.getByName('home');
        const token = sessionCookie(request, 'planner').split('~')[1];
        const member = token ? await household.memberFor(await memberKey(token)) : '';
        if (token && !member) return send(403, { error: 'Sign in with an active member account.' });
        if (action === 'presence-network') {
          if (!member || method !== 'GET') return send(403, { error: 'Use a member account to check your home network.' });
          const peer = env.localEvents ? request.headers.get('X-Home-Display-Peer') : request.cf && request.headers.get('CF-Connecting-IP');
          if (!peer) return send(503, { error: 'The service cannot identify this network. Use a manual check-in.' });
          const address = peer.replace(/^::ffff:/, '');
          const network = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address) ? address.split('.').slice(0, 3).join('.') : address;
          return send(200, { network: await signature(env.PLANNER_CODE, 'presence-network-' + member, network) });
        }
        if (action === 'appearance-presets' && member) return send(403, { error: 'Household settings require operator access.' });
        const input = method === 'POST' ? await readJson(request, 2048) : null;
        if (method === 'POST' && (!input || typeof input !== 'object' || Array.isArray(input))) return send(400, { error: 'Check your settings.' });
        if (action === 'widget-requests') {
          const query = method === 'GET' ? {action:'list',profile:url.searchParams.get('profile')} : input;
          const result = await household.libraryRequests(member,query);
          return send(result.status,result.body);
        }
        if (action === 'presence') {
          const result = await household.householdPresence(member, input);
          return send(result.status, result.body);
        }
        const presets = await household.householdPresets(input);
        return presets ? send(200, { presets }) : send(400, { error: 'Check the room and setting.' });
      }
      if (action === 'todoist-accounts' && ['GET', 'POST', 'DELETE'].includes(method)) {
        if (!await hasPlannerSession(request, env)) return send(401, { error: 'Unlock Planner to manage accounts.' });
        if (isMember(request) && method !== 'GET') return send(403, { error: 'Use the household operator code to manage connections.' });
        const input = method === 'GET' ? {} : await readJson(request, 4096);
        const result = await env.HOUSEHOLD.getByName('home').manageTodoist(method, input, url.origin, sessionCookie(request, 'planner'));
        return send(result.status, result.body);
      }
      if (action === 'guest-wifi' && ['GET','POST','DELETE'].includes(method)) {
        const household = env.HOUSEHOLD.getByName('home');
        const target = url.searchParams.get('device');
        if (method === 'GET' && !target) {
          const id = await displayDeviceId(request,env.DISPLAY_CODE);
          if (!id) return send(401,{error:'Pair this display first.'});
          if (url.searchParams.get('expected')!==id) return send(403,{error:'Choose the paired display.'});
          const result = await household.guestWifi(id,'read');
          return result ? send(200,result) : send(403,{error:'Display access has expired.'});
        }
        if (!await hasPlannerSession(request, env)) return send(401,{error:'Unlock Companion first.'});
        if (isMember(request)) return send(403,{error:'Only the household operator can share a guest network.'});
        if (!validDeviceId(target)) return send(400,{error:'Choose a paired display.'});
        const input = method === 'POST' ? await readJson(request,1024) : null;
        if (method==='POST' && !validGuestNetwork(input)) return send(400,{error:'Check the guest network name and password.'});
        const result = await household.guestWifi(target,method,input);
        return result ? send(200,result) : send(404,{error:'The display is no longer paired.'});
      }
      if (action === 'widget-tasks' && method === 'GET') {
        const planner = await hasPlannerSession(request, env);
        const device = planner ? null : await displayDeviceId(request, env.DISPLAY_CODE);
        if (!planner && !device) return send(401, { error: 'Pair this display or unlock Planner.' });
        const result = await env.HOUSEHOLD.getByName('home').widgetTasks(url.searchParams.get('screen'), url.searchParams.get('widget'), device);
        return send(result.status, result.body);
      }
      if (action === 'devices' && ['GET', 'POST', 'DELETE'].includes(method)) {
        if (!await hasPlannerSession(request, env)) return send(401, { error: 'Unlock Planner to manage devices.' });
        const memberSession = sessionCookie(request, 'planner')?.split('~')[1];
        const restricted = () => send(403, { error: 'Display settings require the household operator code.' });
        if (memberSession && method === 'DELETE') return restricted();
        if (method === 'GET') {
          const devices = await env.HOUSEHOLD.getByName('home').listDevices();
          if (memberSession) {
            const remoteDevices = devices.map(({id, name, connected, room, profileId, lastSeen, mode, view, appearance, kidsMode, actions}) =>
              ({id, name, connected, room, profileId, lastSeen, mode, view, kidsMode,
                appearance: {theme: appearance.theme, brightness: appearance.brightness},
                actions: actions.filter(action => ['view', 'mode', 'brightness', 'scene'].includes(action.kind))}));
            return send(200, {available:false, devices:remoteDevices});
          }
          return send(200, { available: Boolean(env.DISPLAY_CODE), devices });
        }
        if (method === 'POST') {
          const body = await readJson(request, maxMomentImageLength + 8192);
          if (!Array.isArray(body?.ids) || !body.ids.length || body.ids.length > 50 || !body.ids.every(validDeviceId)) {
            return send(400, { error: 'Select up to 50 devices.' });
          }
          if (memberSession) {
            if (body.type === 'undo') {
              const match = /^([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(body.token);
              if (!match || !await equal(match[2], await signature(env.PLANNER_CODE, 'remote-' + memberSession, match[1]))) return restricted();
              body.token = match[1];
            } else if (body.type !== 'action' || !['view','mode','brightness','scene','moment','clearMoment'].includes(body.kind)) {
              return restricted();
            }
          }
          const change = deviceChange(body);
          if (!change) return send(400, { error: 'Check the display settings and try again.' });
          const household = env.HOUSEHOLD.getByName('home');
          const senderId = memberSession && change.kind === 'moment' ? await household.memberFor(await memberKey(memberSession)) : undefined;
          const result = await household.updateDevices([...new Set(body.ids)], change, senderId);
          if (memberSession && result.results?.some(row => row.undoToken)) {
            const token = result.results.find(row => row.undoToken).undoToken;
            const signed = token + '.' + await signature(env.PLANNER_CODE, 'remote-' + memberSession, token);
            for (const row of result.results) if (row.undoToken) row.undoToken = signed;
          }
          return result.missingProfile ? send(409, { error: 'This display profile no longer exists.' }) : send(200, result);
        }
        const id = url.searchParams.get('id');
        if (!deviceIdPattern.test(id || '')) return send(400, { error: 'Choose a device to remove.' });
        await env.HOUSEHOLD.getByName('home').removeDevice(id);
        return send(200, { removed: true });
      }

      if (action === 'display-preview' && method === 'GET') {
        if (!await hasPlannerSession(request, env)) return send(401, { error: 'Unlock Companion to preview a device.' });
        const snapshot = await env.HOUSEHOLD.getByName('home').previewDevice(url.searchParams.get('device'));
        return snapshot ? send(200, { ...snapshot, transport }) : send(404, { error: 'This display has been removed.' });
      }
      if (action === 'display-events' && method === 'GET' && env.localEvents) {
        if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return send(403, { error: 'Open Home Display directly.' });
        if (!await hasPlannerSession(request, env)) {
          const id = await displayDeviceId(request, env.DISPLAY_CODE);
          if (!id || !await env.HOUSEHOLD.getByName('home').readDisplay(id, '-1')) return send(401, { error: 'Pair this device first.' });
        }
        return env.localEvents();
      }
      if (action === 'display-live' && method === 'GET' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
        if (request.headers.get('Origin') !== url.origin) return send(403, { error: 'Open Home Display directly.' });
        if (!await hasPlannerSession(request, env)) {
          const id = await displayDeviceId(request, env.DISPLAY_CODE);
          if (!id || !await env.HOUSEHOLD.getByName('home').readDisplay(id, '-1')) return send(401, { error: 'Pair this device first.' });
        }
        return env.HOUSEHOLD.getByName('home').fetch(request);
      }
      if (action === 'display-check' && method === 'POST') {
        const id = await displayDeviceId(request, env.DISPLAY_CODE);
        if (!id) return send(401, { error: 'Pair this display to check items.' });
        const input = await readJson(request, 1024);
        const saved = await env.HOUSEHOLD.getByName('home').checkTask(id, input);
        return saved ? send(200, { saved }) : send(403, { error: 'This item can no longer be changed on this display.' });
      }
      if (action === 'display-sync' && method === 'POST') {
        const id = await displayDeviceId(request, env.DISPLAY_CODE);
        const household = env.HOUSEHOLD.getByName('home');
        const report = displayReport(await readJson(request, 2048));
        if (id) {
          const board = await household.syncDisplay(id, report);
          if (board) return send(200, { ...board, transport });
        } else if (await hasPlannerSession(request, env)) {
          const state = await household.read(report.since);
          return send(200, state ? { ...displayState(state, report.bookmark), transport } : { unchanged: true });
        }
        return send(401, { error: 'Pair this device to see household updates.' });
      }

      if (action === 'display' && method === 'GET') {
        const household = env.HOUSEHOLD.getByName('home');
        const since = url.searchParams.get('since');
        const screen = url.searchParams.get('screen') || 'default';
        if (await hasPlannerSession(request, env)) {
          const state = await household.read(since);
          return send(200, state ? { ...displayState(state, screen), transport } : { unchanged: true });
        }
        const id = await displayDeviceId(request, env.DISPLAY_CODE);
        const board = id && await household.readDisplay(id, since, screen);
        return board ? send(200, board) : send(401, { error: 'Pair this device to see household updates.' });
      }
      if (action === 'planner' && (method === 'GET' || method === 'PUT')) {
        if (!await hasPlannerSession(request, env)) {
          return send(401, { error: 'Unlock Planner to continue.' });
        }
        const household = env.HOUSEHOLD.getByName('home');
        const token = sessionCookie(request, 'planner').split('~')[1];
        const member = token ? await household.memberFor(await memberKey(token)) : '';
        if (token && !member) return send(403, { error: 'This member is no longer enrolled.' });
        if (method === 'GET') {
          const since = url.searchParams.get('member') === member ? url.searchParams.get('since') : null;
          const state = await household.read(since);
          return send(200, state ? { ...plannerView(state, member), transport } : { unchanged: true });
        }
        const body = await readJson(request);
        if (!validState(body)) return send(400, { error: 'Check your household data and try again.' });
        const saved = await household.save(body, member);
        if (!saved) return send(409, { error: 'Someone saved a change on another device. Reload household data and try again.' });
        if (saved.unapprovedWidget) return send(403, {error:'Request the widget in the household library before adding it to this profile.'});
        if (saved.invalidLists) return send(409, { error: 'List access changed. Reload Planner and try again.' });
        if (saved.profileInUse) return send(409, { error: 'Assign the devices using this profile to another profile before removing it.' });
        return send(200, { ...plannerView(saved, member), transport });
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
