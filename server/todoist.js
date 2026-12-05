import { packageBoards } from '../src/profile-boards.js';
// A single instance serves one household. The SQL adapter returns arrays of rows.
const encode = new TextEncoder();
const base64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const problem = (status, error) => ({ status, body: { error } });
const success = body => ({ status: 200, body });
const unavailable = () => problem(503, 'Todoist is unavailable. Try again later.');

export function widgetConnection(state, screenId, widgetId) {
  const screen = state.displays.find(screen => screen.id === screenId);
  return packageBoards(screen).filter(view => screen.views.includes(view.id))
    .flatMap(view => view.widgets).find(widget => widget.type === 'todo' && widget.id === widgetId)?.connectionId;
}

export class TodoistConnections {
  constructor(sql, env, request = fetch) {
    this.sql = sql;
    this.env = env;
    this.request = request;
    this.pending = new Map();
    sql('CREATE TABLE IF NOT EXISTS todoist_accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, secret TEXT NOT NULL)');
    sql('CREATE TABLE IF NOT EXISTS todoist_consent (state TEXT PRIMARY KEY, name TEXT, challenge TEXT, session TEXT, expires INTEGER, account_id TEXT)');
  }

  async key() {
    return crypto.subtle.importKey('raw', decode(this.env.WIDGET_TOKEN_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']);
  }

  async seal(id, grant) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode.encode(id) },
      await this.key(), encode.encode(JSON.stringify(grant)));
    return base64(iv) + '.' + base64(cipher);
  }

  async open(id, secret) {
    const [iv, cipher] = secret.split('.').map(decode);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({
      name: 'AES-GCM', iv, additionalData: encode.encode(id),
    }, await this.key(), cipher)));
  }

  async grant(params) {
    const response = await this.request('https://api.todoist.com/oauth/access_token', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ client_id: this.env.TODOIST_CLIENT_ID,
        client_secret: this.env.TODOIST_CLIENT_SECRET, ...params }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.access_token || (data.scope && data.scope !== 'data:read')) return null;
    return { access: data.access_token, refresh: data.refresh_token || null,
      expires: data.expires_in ? Date.now() + data.expires_in * 1000 : null };
  }

  async manage(method, input, origin, session) {
    const { TODOIST_CLIENT_ID, TODOIST_CLIENT_SECRET, WIDGET_TOKEN_KEY } = this.env;
    const configured = Boolean(TODOIST_CLIENT_ID && TODOIST_CLIENT_SECRET && /^[A-Za-z0-9+/]{43}=$/.test(WIDGET_TOKEN_KEY || ''));
    if (method === 'GET') return success({ configured, accounts: this.sql('SELECT id, name FROM todoist_accounts ORDER BY name, id') });
    if (method === 'DELETE') {
      this.sql('DELETE FROM todoist_accounts WHERE id = ?', input.id || '');
      return success({ removed: true });
    }
    if (!configured) return problem(503, 'Todoist account connections need server configuration.');
    if (typeof input?.proof !== 'string' || !/^[a-f0-9]{48}$/.test(input.proof)) return problem(400, 'Restart the connection in Planner.');
    const challenge = base64(await crypto.subtle.digest('SHA-256', encode.encode(input.proof))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    const binding = base64(await crypto.subtle.digest('SHA-256', encode.encode(session)));
    const redirect = origin + '/planner';
    this.sql('DELETE FROM todoist_consent WHERE expires <= ?', Date.now());
    if (input.action === 'start') {
      const name = typeof input.name === 'string' && input.name.trim();
      if (!name || name.length > 60) return problem(400, 'Enter an account name of up to 60 characters.');
      if (input.id && !this.sql('SELECT id FROM todoist_accounts WHERE id = ?', input.id).length) return problem(410, 'This account was disconnected.');
      const state = crypto.randomUUID();
      this.sql('INSERT INTO todoist_consent VALUES (?, ?, ?, ?, ?, ?)', state, name, challenge, binding, Date.now() + 600000, input.id || null);
      const url = new URL('https://app.todoist.com/oauth/authorize');
      url.search = new URLSearchParams({ client_id: TODOIST_CLIENT_ID, scope: 'data:read', state, response_type: 'code',
        redirect_uri: redirect, code_challenge: challenge, code_challenge_method: 'S256' });
      return success({ url: url.href });
    }
    if (input.action !== 'finish' || typeof input.code !== 'string' || !input.code || typeof input.state !== 'string') return problem(400, 'Restart the connection in Planner.');
    const consent = this.sql('DELETE FROM todoist_consent WHERE state = ? AND session = ? AND challenge = ? RETURNING name, account_id', input.state, binding, challenge)[0];
    if (!consent) return problem(400, 'The connection request expired or belongs to another browser.');
    try {
      const grant = await this.grant({ grant_type: 'authorization_code', code: input.code, code_verifier: input.proof, redirect_uri: redirect });
      if (!grant) return problem(400, 'Todoist declined authorization. Connect the account again.');
      const id = consent.account_id || crypto.randomUUID();
      const secret = await this.seal(id, grant);
      if (consent.account_id) {
        if (!this.sql('UPDATE todoist_accounts SET secret = ? WHERE id = ? RETURNING id', secret, id).length) return problem(410, 'This account was disconnected.');
      } else this.sql('INSERT INTO todoist_accounts VALUES (?, ?, ?)', id, consent.name, secret);
      return success({ id, name: consent.name });
    } catch { return unavailable(); }
  }

  async tasks(id) {
    if (!this.pending.has(id)) this.pending.set(id, this.fetchTasks(id).finally(() => this.pending.delete(id)));
    return this.pending.get(id);
  }

  async fetchTasks(id) {
    const row = this.sql('SELECT name, secret FROM todoist_accounts WHERE id = ?', id)[0];
    if (!row) return problem(410, 'This Todoist account was disconnected.');
    try {
      let secret = row.secret;
      let grant = await this.open(id, secret);
      if (grant.refresh && grant.expires && grant.expires < Date.now() + 60000) {
        grant = await this.grant({ grant_type: 'refresh_token', refresh_token: grant.refresh });
        if (!grant) return problem(403, 'Reconnect this Todoist account in Planner.');
        secret = await this.seal(id, grant);
        if (!this.sql('UPDATE todoist_accounts SET secret = ? WHERE id = ? AND secret = ? RETURNING id', secret, id, row.secret).length) {
          return problem(409, 'The Todoist account changed. Refresh the widget.');
        }
      }
      const response = await this.request('https://api.todoist.com/api/v1/tasks?limit=6', {
        headers: { Authorization: 'Bearer ' + grant.access }, redirect: 'error', signal: AbortSignal.timeout(8000),
      });
      if ([401, 403].includes(response.status)) return problem(403, 'Reconnect this Todoist account in Planner.');
      if (!response.ok) return unavailable();
      const data = await response.json();
      if (!this.sql('SELECT id FROM todoist_accounts WHERE id = ? AND secret = ?', id, secret).length) return problem(410, 'This Todoist account was disconnected.');
      return success({ name: row.name, tasks: data.results.slice(0, 6).map(task => ({
        id: String(task.id), title: String(task.content).slice(0, 500), due: task.due?.date?.slice(0, 10) || null,
      })) });
    } catch { return unavailable(); }
  }
}
