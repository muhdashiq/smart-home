// Run only against a disposable local Supabase stack.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = 'http://127.0.0.1:54321';
const key = process.env.SUPABASE_ANON_KEY;
assert.ok(key, 'Set SUPABASE_ANON_KEY from supabase status');

async function api(path, { method = 'GET', token, data, schema } = {}) {
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (schema) headers[method === 'GET' ? 'Accept-Profile' : 'Content-Profile'] = 'home_display';
  return fetch(base + path, { method, headers, body: data && JSON.stringify(data) });
}

async function checked(response, label) {
  assert.ok(response.ok, label + ' returned HTTP ' + response.status);
  return response.json();
}

async function signInNewUser() {
  const user = { email: randomUUID() + '@example.test', password: randomUUID() };
  await checked(await api('/auth/v1/signup', { method: 'POST', data: user }), 'Email signup');
  const session = await checked(await api('/auth/v1/token?grant_type=password', { method: 'POST', data: user }), 'Password sign-in');
  assert.ok(session.access_token);
  const identity = await checked(await api('/auth/v1/user', { token: session.access_token }), 'Auth user');
  assert.equal(identity.email, user.email);
  return session;
}

const owner = await signInNewUser();
const outsider = await signInNewUser();
const create = (token, region) => api('/rest/v1/rpc/create_household', {
  method: 'POST', schema: true, token, data: { name: 'Test household', region }
});
const read = (token) => api('/rest/v1/households?select=id,name,region', { schema: true, token });

const description = await fetch(base + '/rest/v1/', { headers: {
  apikey: key, Authorization: 'Bearer ' + owner.access_token, Accept: 'application/openapi+json',
  'Accept-Profile': 'home_display',
} });
const openapi = await checked(description, 'Authenticated OpenAPI description');
for (const path of ['/rpc/create_household', '/rpc/save_board', '/layout_catalog']) {
  assert.ok(openapi.paths[path], 'Missing API path ' + path);
}

const id = await checked(await create(owner.access_token, 'EU'), 'Owner creates household');
const households = await checked(await read(owner.access_token), 'Owner reads household');
assert.deepEqual(households, [{ id, name: 'Test household', region: 'EU' }]);
assert.deepEqual(await checked(await read(outsider.access_token), 'Other user reads own households'), []);
assert.equal((await create(owner.access_token, 'US')).status, 409);
assert.ok([401, 403].includes((await read()).status));
const fresh = await checked(await api('/auth/v1/token?grant_type=refresh_token', {
  method: 'POST', data: { refresh_token: owner.refresh_token }
}), 'Refresh session');
assert.deepEqual(await checked(await read(fresh.access_token), 'Restored session reads household'), households);
console.log('Real signup, password sign-in, managed JWT, refresh, regional RPC, membership isolation and anonymous denial passed.');
