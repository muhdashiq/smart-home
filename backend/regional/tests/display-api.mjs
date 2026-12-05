// Trusted test driver emulates the regional edge. Never ship its service key to devices.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';

const base = 'http://127.0.0.1:54321';
const publicKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(publicKey && serviceKey, 'Use disposable local Supabase keys');

async function rpc(name, body, token, status = 200) {
  const response = await fetch(base + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      apikey: token === serviceKey ? serviceKey : publicKey,
      Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'Content-Profile': 'home_display',
    },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, status, name + ' expected HTTP ' + status + ', got ' + response.status);
  if (status === 200) return response.json();
}

const account = { email: randomUUID() + '@example.test', password: randomUUID() };
const signup = await fetch(base + '/auth/v1/signup', {
  method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify(account),
});
assert.ok(signup.ok);
const signIn = await fetch(base + '/auth/v1/token?grant_type=password', {
  method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify(account),
});
assert.ok(signIn.ok);
const owner = (await signIn.json()).access_token;
const home = await rpc('create_household', { name: 'Display API fixture', region: 'EU' }, owner);
const layout = { layoutId: 'ambient', widgets: [{ type: 'clock', size: 'F', settings: { showSeconds: false } }] };
const save = { target_household: home, board_id: 'clock', board_layout: layout, expected_revision: 0 };
assert.equal(await rpc('save_board', save, owner), 1);
const device = { request_id: randomUUID(), proof: randomBytes(32).toString('hex'), device_token: randomBytes(32).toString('hex') };
const challenge = await rpc('start_display_pairing', device, serviceKey);
assert.deepEqual(await rpc('start_display_pairing', device, serviceKey), challenge);
const poll = { challenge_id: challenge.id, proof: device.proof };
assert.deepEqual(await rpc('poll_display_pairing', poll, serviceKey), { paired: false });
const lookup = { target_household: home, pair_code: challenge.shortCode };
assert.equal(await rpc('resolve_display_code', lookup, owner), challenge.id);
const claim = { target_household: home, challenge_id: challenge.id, target_board: 'clock', display_name: 'Fixture TV' };
assert.equal(await rpc('claim_display', claim, owner), challenge.id);
assert.equal(await rpc('claim_display', claim, owner), challenge.id);
assert.equal(await rpc('resolve_display_code', lookup, owner), null);
assert.deepEqual(await rpc('poll_display_pairing', poll, serviceKey), { paired: true, deviceId: challenge.id });
const read = { device_id: challenge.id, device_token: device.device_token };
const first = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(first.theme, 'daylight');
assert.equal(first.themeSource, 'household');
assert.equal(first.settingsRevision, 1);
assert.equal(first.widgets[0].settings.showSeconds, false);
layout.widgets[0].settings.showSeconds = true;
layout.privateSource = 'private-fixture';
assert.equal(await rpc('save_board', { ...save, expected_revision: 1 }, owner), 2);
const changed = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(changed.revision, 2);
assert.equal(changed.widgets[0].settings.showSeconds, true);
assert.ok(!JSON.stringify(changed).includes('private-fixture'));
await rpc('revoke_display', { target_household: home, device_id: challenge.id }, owner, 204);
await rpc('display_board_snapshot', read, serviceKey, 403);
console.log('Regional HTTP pairing, retry, scoped Clock edit, private-field filtering and revocation passed.');
