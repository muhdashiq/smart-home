// Disposable local Supabase fixture. Use the mobile subscriber with genuine
// Auth sessions, hosted Realtime's Postgres broadcast transport, and PostgREST.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { watchOperatorUpdates } from '../../../native/Companion/operator-updates.mjs';

const { createClient } = createRequire(import.meta.url)('@supabase/supabase-js');
const url = 'http://127.0.0.1:54321';
const key = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: 'home_display' } };

async function user() {
  const client = createClient(url, key, options);
  const credentials = { email: randomUUID() + '@example.test', password: randomUUID() };
  await client.auth.signUp(credentials).then(check);
  const { session } = await client.auth.signInWithPassword(credentials).then(check);
  await client.realtime.setAuth(session.access_token);
  return client;
}

function check(response) {
  assert.ifError(response.error);
  return response.data;
}

function deadline(operation, label) {
  let timer;
  return Promise.race([operation, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out waiting for ' + label)), 20_000);
  })]).finally(() => clearTimeout(timer));
}

function subscription(client, home) {
  let resolveJoin, rejectJoin, resolveEvent;
  let lastRevision = 0;
  const joined = new Promise((resolve, reject) => { resolveJoin = resolve; rejectJoin = reject; });
  let status;
  const stop = watchOperatorUpdates(client, home, (payload) => {
    if (payload === undefined) { resolveJoin(); return; }
    // Database broadcasts include Realtime's generated message UUID.
    assert.deepEqual(Object.keys(payload).sort(), ['id', 'revision']);
    assert.match(payload.id, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
    assert.ok(Number.isSafeInteger(payload.revision) && payload.revision > 0);
    if (payload.revision > lastRevision) {
      lastRevision = payload.revision;
      resolveEvent?.(lastRevision);
    }
  }, (state, error) => {
    status = state;
    if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
      rejectJoin(new Error(state + ': ' + (error?.message || 'channel join failed')));
    }
  });
  return {
    stop, joined: deadline(joined, 'private channel authorization'),
    async change(write) {
      const previous = lastRevision;
      const changed = new Promise(resolve => { resolveEvent = resolve; });
      try {
        await write();
        assert.ok(await deadline(changed, 'committed invalidation') > previous);
        assert.equal(status, 'SUBSCRIBED');
      } finally { resolveEvent = null; }
    },
  };
}

const owner = await user();
const outsider = await user();
const service = createClient(url, serviceKey, options);
let observer, denied;
try {
  const home = await owner.rpc('create_household', { name: 'Realtime home', region: 'EU' }).then(check);
  await outsider.rpc('create_household', { name: 'Separate home', region: 'EU' }).then(check);
  observer = subscription(owner, home);
  await observer.joined;
  denied = subscription(outsider, home);
  await assert.rejects(denied.joined, /CHANNEL_ERROR.*(authoriz|permission|forbidden|private|access)/i);
  await denied.stop();
  denied = null;

  const layout = { layoutId: 'ambient', widgets: [{ type: 'clock', size: 'F' }], privateFixture: 'never broadcast' };
  await observer.change(() => owner.rpc('save_board', {
    target_household: home, board_id: 'clock', board_layout: layout, expected_revision: 0,
  }).then(check));
  const challenge = await service.rpc('start_display_pairing', {
    request_id: randomUUID(), proof: randomBytes(32).toString('hex'), device_token: randomBytes(32).toString('hex'),
  }).then(check);
  await observer.change(() => owner.rpc('claim_display', {
    target_household: home, challenge_id: challenge.id, target_board: 'clock', display_name: 'Initial TV',
  }).then(check));
  const read = () => owner.rpc('list_display_settings', { target_household: home }).then(check);
  assert.equal((await read())[0].display_name, 'Initial TV');

  const edit = { target_household: home, device_id: challenge.id, display_name: 'Renamed TV', theme_override: 'midnight', expected_revision: 1 };
  await observer.change(() => owner.rpc('set_display_settings', edit).then(check));
  assert.equal((await read())[0].theme, 'midnight');
  await observer.stop();
  observer = null;
  await owner.rpc('set_display_settings', { ...edit, display_name: 'Changed while disconnected', expected_revision: 2 }).then(check);
  observer = subscription(owner, home);
  await observer.joined;
  assert.equal((await read())[0].display_name, 'Changed while disconnected');
  await observer.change(() => owner.rpc('revoke_display', { target_household: home, device_id: challenge.id }).then(check));
  assert.deepEqual(await read(), []);
  console.log('Authorized private joins, foreign-household denial, content-free board/display invalidations and reconnect catch-up passed.');
} finally {
  await denied?.stop();
  await observer?.stop();
  await Promise.all([owner, outsider, service].map(client => client.removeAllChannels()));
  await Promise.all([owner, outsider, service].map(client => client.realtime.disconnect()));
}
