import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionStorage } from './secure-session.mjs';

test('large regional sessions round-trip, failed replacement preserves old value, sign-out clears chunks', async () => {
  const rows = new Map();
  let rejectNextCommit = false;
  let n = 0;
  const storage = sessionStorage({
    get: async (key) => rows.get(key) ?? null,
    set: async (key, value) => {
      if (rejectNextCommit && key === 'region.eu') throw Error('Write unavailable');
      assert.ok(Buffer.byteLength(value) <= 1500);
      rows.set(key, value);
    },
    remove: async (key) => { rows.delete(key); },
  }, () => String(++n));

  const first = JSON.stringify({ token: 'x'.repeat(4500), email: 'ユーザー@example.test' });
  await storage.setItem('region.eu', first);
  await storage.setItem('region.us', 'second');
  assert.equal(await storage.getItem('region.eu'), first);
  const size = rows.size;
  rejectNextCommit = true;
  await assert.rejects(storage.setItem('region.eu', 'new'), /Write unavailable/);
  assert.equal(rows.size, size);
  assert.equal(await storage.getItem('region.eu'), first);
  rejectNextCommit = false;
  await storage.setItem('region.eu', 'replacement');
  assert.equal(await storage.getItem('region.eu'), 'replacement');
  await Promise.all([storage.setItem('region.eu', first), storage.setItem('region.eu', 'refresh'), storage.removeItem('region.eu')]);
  assert.equal(await storage.getItem('region.eu'), null);
  assert.equal(await storage.getItem('region.us'), 'second');
  assert.ok([...rows.keys()].every((k) => k.startsWith('region.us')));
});
