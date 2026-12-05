import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import handler, { householdService } from './platform.js';
import { ListMembers } from './list-members.js';
import { TodoistConnections } from './todoist.js';
import { normalizeState, validState } from './household-state.js';

function secret(file) {
  try { writeFileSync(file, randomBytes(16).toString('hex').toUpperCase() + '\n', { flag: 'wx', mode: 0o600 }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  return readFileSync(file, 'utf8').trim();
}

async function openLocalHousehold() {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = resolve(process.env.HOME_DISPLAY_DATA_DIR || '.home-display');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(dir, 'platform.sqlite'));
  const sql = { exec(query, ...args) {
    const rows = db.prepare(query).all(...args);
    return { toArray: () => rows };
  } };
  const storage = { sql, transactionSync(operation) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = operation(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } };
  const env = { ...process.env, PLANNER_CODE: secret(resolve(dir, 'planner-code.txt')), DISPLAY_CODE: secret(resolve(dir, 'display-secret.txt')) };
  class LocalContext {
    constructor(ctx) { this.ctx = ctx; }
  }
  const LocalHousehold = householdService(LocalContext);
  const clients = new Set();
  const household = new LocalHousehold({ storage, getWebSockets: () => clients }, env);
  env.localEvents = () => {
    let client;
    const bytes = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        client = { send(value) { controller.enqueue(bytes.encode('data: ' + value + '\n\n')); } };
        clients.add(client);
        controller.enqueue(bytes.encode(': connected\n\n'));
      },
      cancel() { clients.delete(client); },
    });
    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
  };
  // Keep using the same enrolled member keys and encrypted provider credentials.
  const memberDb = new DatabaseSync(resolve(dir, 'members.sqlite'));
  household.members = new ListMembers((query, ...args) => memberDb.prepare(query).all(...args));
  const accountDb = new DatabaseSync(resolve(dir, 'todoist.sqlite'));
  household.todoist = new TodoistConnections((query, ...args) => accountDb.prepare(query).all(...args), env);
  storage.transactionSync(() => {
    if (sql.exec('SELECT id FROM household WHERE id = 1').toArray().length) return;
    const oldFile = resolve(dir, 'household-data.json');
    const state = existsSync(oldFile) ? normalizeState(JSON.parse(readFileSync(oldFile, 'utf8'))) : household.read();
    if (!validState(state)) throw new Error('The existing household file could not be imported.');
    sql.exec('INSERT INTO household VALUES (1, ?, ?)', state.revision, JSON.stringify(state));
  });
  env.HOUSEHOLD = { getByName: () => household };
  return env;
}

export function householdApi() {
  let environment;
  async function middleware(req, res, next) {
    const origin = process.env.HOME_DISPLAY_ORIGIN || (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host;
    const url = new URL(req.url, origin);
    if (!url.pathname.startsWith('/api/household/') && url.pathname !== '/household.json') return next();
    try {
      environment ||= openLocalHousehold().catch(error => { environment = undefined; throw error; });
      const headers = new Headers(req.headers);
      headers.set('X-Home-Display-Peer', req.socket.remoteAddress || '');
      const options = { method: req.method, headers };
      if (!['GET', 'HEAD'].includes(req.method)) Object.assign(options, { body: Readable.toWeb(req), duplex: 'half' });
      const result = await handler.fetch(new Request(url, options), await environment);
      res.statusCode = result.status;
      for (const [name, value] of result.headers) {
        res.setHeader(name, name === 'set-cookie' && url.protocol === 'http:' ? value.replace('; Secure;', ';') : value);
      }
      if (result.headers.get('Content-Type') === 'text/event-stream') {
        const stream = Readable.fromWeb(result.body);
        res.on('close', () => stream.destroy());
        stream.pipe(res);
      } else res.end(await result.text());
    } catch (error) { next(error); }
  }
  return { name: 'home-display-household',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
