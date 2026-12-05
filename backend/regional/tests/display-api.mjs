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
const [challenge, retry] = await Promise.all([
  rpc('start_display_pairing', device, serviceKey), rpc('start_display_pairing', device, serviceKey),
]);
assert.deepEqual(retry, challenge);
const poll = { challenge_id: challenge.id, proof: device.proof };
assert.deepEqual(await rpc('poll_display_pairing', poll, serviceKey), { paired: false });
const lookup = { target_household: home, pair_code: challenge.shortCode };
assert.equal(await rpc('resolve_display_code', lookup, owner), challenge.id);
const claim = { target_household: home, challenge_id: challenge.id, target_board: 'clock', display_name: 'Fixture TV' };
assert.deepEqual(await Promise.all([rpc('claim_display', claim, owner), rpc('claim_display', claim, owner)]),
  [challenge.id, challenge.id]);
assert.equal(await rpc('resolve_display_code', lookup, owner), null);
assert.deepEqual(await rpc('poll_display_pairing', poll, serviceKey), { paired: true, deviceId: challenge.id });
const read = { device_id: challenge.id, device_token: device.device_token };
const first = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(first.theme, 'daylight');
assert.equal(first.themeSource, 'household');
assert.equal(first.settingsRevision, 1);
assert.equal(first.widgets[0].settings.showSeconds, false);
const settings = await rpc('list_display_settings', { target_household: home }, owner);
assert.equal(settings.length, 1);
assert.equal(settings[0].device_id, challenge.id);
assert.equal(settings[0].theme_source, 'household');
const edit = { target_household: home, device_id: challenge.id, display_name: 'Living room', theme_override: 'midnight', expected_revision: 1 };
assert.equal(await rpc('set_display_settings', edit, owner), 2);
const overridden = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(overridden.displayName, 'Living room');
assert.equal(overridden.theme, 'midnight');
assert.equal(overridden.themeSource, 'display');
assert.equal(overridden.settingsRevision, 2);
assert.equal(await rpc('set_display_settings', { ...edit, theme_override: null, expected_revision: 2 }, owner), 3);
const reset = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(reset.theme, 'daylight');
assert.equal(reset.themeSource, 'household');
assert.equal(reset.settingsRevision, 3);
layout.widgets[0].settings.showSeconds = true;
layout.privateSource = 'private-fixture';
assert.equal(await rpc('save_board', { ...save, expected_revision: 1 }, owner), 2);
const changed = await rpc('display_board_snapshot', read, serviceKey);
assert.equal(changed.revision, 2);
assert.equal(changed.widgets[0].settings.showSeconds, true);
assert.ok(!JSON.stringify(changed).includes('private-fixture'));
await rpc('revoke_display', { target_household: home, device_id: challenge.id }, owner, 204);
await rpc('display_board_snapshot', read, serviceKey, 403);
console.log('Regional HTTP pairing, concurrent retries, device settings override/reset, Clock edit, visibility and revocation passed.');
