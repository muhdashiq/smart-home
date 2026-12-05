import { ListMembers, memberKey, validMemberCode } from './list-members.js';
import { mergeLists, plannerView } from './task-lists.js';
import { TodoistConnections, widgetConnection } from './todoist.js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { collections, displayState, maxBody, normalizeState, validState } from './household-state.js';

function digest(value) {
  return createHash('sha256').update(value).digest();
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBody) throw Object.assign(new Error('The household data is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('The request did not contain valid JSON.'), { status: 400 });
  }
}

export function householdApi() {
  const dir = resolve(process.env.HOME_DISPLAY_DATA_DIR || '.home-display');
  const dataFile = resolve(dir, 'household-data.json');
  const accessFile = resolve(dir, 'planner-code.txt');
  let memberStore;
  async function members() {
    const { DatabaseSync } = await import('node:sqlite');
    if (!memberStore) {
      const db = new DatabaseSync(resolve(dir, 'members.sqlite'));
      memberStore = new ListMembers((query, ...args) => db.prepare(query).all(...args));
    }
    return memberStore;
  }
  let connections;
  async function accounts() {
    const { DatabaseSync } = await import('node:sqlite');
    if (!connections) {
      const db = new DatabaseSync(resolve(dir, 'todoist.sqlite'));
      connections = new TodoistConnections((query, ...args) => db.prepare(query).all(...args), process.env);
    }
    return connections;
  }
  let initialized;
  let writes = Promise.resolve();

  async function initialize() {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    try {
      await writeFile(accessFile, randomBytes(5).toString('hex').toUpperCase() + '\n', { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    const code = (await readFile(accessFile, 'utf8')).trim();
    try {
      await readFile(dataFile, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const config = JSON.parse(await readFile(resolve('public/household.json'), 'utf8'));
      const initial = Object.fromEntries(collections.map((name) => [name, []]));
      initial.events = config.events.map((event) => ({ ...event, id: randomBytes(8).toString('hex') }));
      try {
        await writeFile(dataFile, JSON.stringify({ revision: 0, ...initial }, null, 2), { flag: 'wx', mode: 0o600 });
      } catch (createError) {
        if (createError.code !== 'EEXIST') throw createError;
      }
    }
    return code;
  }

  async function readState() {
    return normalizeState(JSON.parse(await readFile(dataFile, 'utf8')));
  }

  function saveState(candidate, member) {
    const save = writes.then(async () => {
      const current = await readState();
      if (candidate.revision !== current.revision) return false;
      const changes = mergeLists(current, candidate, member);
      if (!changes) return false;
      const stored = { revision: current.revision + 1, lists: changes.lists };
      for (const name of collections) stored[name] = candidate[name];
      stored.tasks = changes.tasks;
      const temporaryFile = dataFile + '.' + process.pid + '.tmp';
      await writeFile(temporaryFile, JSON.stringify(stored, null, 2), { mode: 0o600 });
      await rename(temporaryFile, dataFile);
      return stored;
    });
    writes = save.catch(() => {});
    return save;
  }

  async function middleware(request, response, next) {
    const url = new URL(request.url, 'http://localhost');
    const { pathname } = url;
    if (!pathname.startsWith('/api/household/')) return next();
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    const send = (status, body) => {
      response.statusCode = status;
      response.end(JSON.stringify(body));
    };

    try {
      const method = request.method;
      initialized ||= initialize().catch((error) => {
        initialized = undefined;
        throw error;
      });
      const code = await initialized;

      if (pathname === '/api/household/display' && method === 'GET') {
        const state = await readState();
        if (url.searchParams.get('since') === String(state.revision)) {
          send(200, { unchanged: true });
          return;
        }
        send(200, displayState(state, url.searchParams.get('screen') || 'default'));
        return;
      }

      if (method !== 'GET' && request.headers.origin) {
        const origin = new URL(request.headers.origin);
        if (origin.host !== request.headers.host) {
          send(403, { error: 'Open Planner directly from Home Display.' });
          return;
        }
      }

      const session = digest('home-display-session:' + code).toString('hex');
      const cookie = (request.headers.cookie || '').split(';').map((part) => part.trim())
        .find((part) => part.startsWith('home_display_planner='));
      const authorized = cookie && timingSafeEqual(digest(cookie.slice('home_display_planner='.length).split('~')[0]), digest(session));

      if (pathname === '/api/household/unlock' && method === 'POST') {
        const body = await readJson(request);
        if (typeof body?.code !== 'string' || !timingSafeEqual(digest(body.code.trim().toUpperCase()), digest(code))) {
          send(401, { error: 'That planner code did not match.' });
          return;
        }
        response.setHeader('Set-Cookie', 'home_display_planner=' + session + '; Path=/api/household; HttpOnly; SameSite=Strict; Max-Age=2592000');
        send(200, { unlocked: true });
        return;
      }

      if (pathname === '/api/household/member' && method === 'POST') {
        const body = await readJson(request);
        const enrolling = body?.action === 'enroll';
        if (enrolling && !authorized) return send(401, { error: 'Unlock Planner first.' });
        const login = enrolling ? randomBytes(16).toString('hex') : body?.code;
        if (!validMemberCode(login)) return send(401, { error: 'Check your member code.' });
        const store = await members();
        const token = await memberKey(login);
        const key = await memberKey(token);
        if (enrolling) {
          if (!(await readState()).people.some(row => row.id === body.person) || !store.enroll(body.person, key))
            return send(409, { error: 'Choose an unregistered family member, or sign in with your existing member code.' });
        } else if (!store.find(key)) return send(401, { error: 'Check your member code.' });
        response.setHeader('Set-Cookie', 'home_display_planner=' + session + '~' + token + '; Path=/api/household; HttpOnly; SameSite=Strict; Max-Age=2592000');
        return send(200, enrolling ? { code: login } : { unlocked: true });
      }

      if (pathname === '/api/household/lock' && method === 'POST') {
        response.setHeader('Set-Cookie', 'home_display_planner=; Path=/api/household; HttpOnly; SameSite=Strict; Max-Age=0');
        send(200, { unlocked: false });
        return;
      }

      if (pathname === '/api/household/todoist-accounts' || pathname === '/api/household/widget-tasks') {
        if (!authorized) return send(401, { error: 'Unlock Planner to access connected accounts on this local server.' });
        const store = await accounts();
        if (pathname.endsWith('/widget-tasks') && method === 'GET') {
          const lookup = async () => widgetConnection(await readState(), url.searchParams.get('screen'), url.searchParams.get('widget'));
          const connection = await lookup();
          if (!connection) return send(403, { error: 'This widget has no connected account.' });
          const result = await store.tasks(connection);
          if (await lookup() !== connection) return send(403, { error: 'The widget account changed.' });
          return send(result.status, result.body);
        }
        if (pathname.endsWith('/todoist-accounts') && ['GET', 'POST', 'DELETE'].includes(method)) {
          if (method !== 'GET' && !request.headers.origin) return send(403, { error: 'Open Planner directly to manage accounts.' });
          const result = await store.manage(method, method === 'GET' ? {} : await readJson(request),
            request.headers.origin, session);
          return send(result.status, result.body);
        }
        return send(405, { error: 'Unsupported account action.' });
      }

      if (pathname === '/api/household/devices' && method === 'GET') {
        if (!authorized) {
          send(401, { error: 'Unlock Planner to manage devices.' });
          return;
        }
        send(200, { available: false, devices: [] });
        return;
      }

      if (pathname === '/api/household/planner') {
        if (!authorized) {
          send(401, { error: 'Unlock Planner to continue.' });
          return;
        }
        const token = cookie.split('~')[1];
        const member = token ? (await members()).find(await memberKey(token)) : '';
        if (method === 'GET') {
          const state = await readState();
          send(200, url.searchParams.get('member') === member && url.searchParams.get('since') === String(state.revision) ? { unchanged: true } : plannerView(state, member));
          return;
        }
        if (method === 'PUT') {
          const body = await readJson(request);
          if (!validState(body)) {
            send(400, { error: 'Check your household data and try again.' });
            return;
          }
          const saved = await saveState(body, member);
          if (!saved) {
            send(409, { error: 'Someone saved a change on another device. Reload household data and try again.' });
            return;
          }
          send(200, plannerView(saved, member));
          return;
        }
      }

      send(404, { error: 'Household action not found.' });
    } catch (error) {
      if (!error.status) console.error(error);
      send(error.status || 500, { error: error.status ? error.message : 'Home Display could not read or save household data.' });
    }
  }

  return {
    name: 'home-display-household',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
