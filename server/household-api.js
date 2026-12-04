import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const collections = ['people', 'events', 'tasks', 'shopping', 'trips', 'photos'];
const maxBody = 2_500_000;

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

function validCollection(rows) {
  return Array.isArray(rows) && rows.length <= 1000
    && rows.every((row) => row && typeof row.id === 'string');
}

function validState(state) {
  return state && collections.every((name) => validCollection(state[name]))
    && state.photos.length <= 5
    && state.photos.every((photo) => typeof photo.image === 'string' && photo.image.length <= 360_000
      && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(photo.image));
}

export function householdApi() {
  const dir = resolve(process.env.HOME_DISPLAY_DATA_DIR || '.home-display');
  const dataFile = resolve(dir, 'household-data.json');
  const accessFile = resolve(dir, 'planner-code.txt');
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
    return JSON.parse(await readFile(dataFile, 'utf8'));
  }

  function saveState(candidate) {
    const save = writes.then(async () => {
      const current = await readState();
      if (candidate.revision !== current.revision) return false;
      const stored = { revision: current.revision + 1 };
      for (const name of collections) stored[name] = candidate[name];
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
        send(200, {
          revision: state.revision,
          people: state.people.map(({ id, name }) => ({ id, name })),
          events: state.events.filter((event) => event.showOnDisplay !== false),
          tasks: state.tasks.filter((task) => task.showOnDisplay && task.due && !task.completedAt)
            .map(({ id, title, due, personId }) => ({ id, title, due, personId })),
          photos: state.photos,
        });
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
      const authorized = cookie && timingSafeEqual(digest(cookie.slice('home_display_planner='.length)), digest(session));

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

      if (pathname === '/api/household/lock' && method === 'POST') {
        response.setHeader('Set-Cookie', 'home_display_planner=; Path=/api/household; HttpOnly; SameSite=Strict; Max-Age=0');
        send(200, { unlocked: false });
        return;
      }

      if (pathname === '/api/household/planner') {
        if (!authorized) {
          send(401, { error: 'Unlock Planner to continue.' });
          return;
        }
        if (method === 'GET') {
          send(200, await readState());
          return;
        }
        if (method === 'PUT') {
          const body = await readJson(request);
          if (!validState(body)) {
            send(400, { error: 'Check your household data and try again.' });
            return;
          }
          const saved = await saveState(body);
          if (!saved) {
            send(409, { error: 'Someone saved a change on another device. Reload household data and try again.' });
            return;
          }
          send(200, saved);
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
