import assert from 'node:assert/strict';
import test from 'node:test';
import { renameDisplay, watchOperatorUpdates } from './operator-updates.mjs';

test('a live settings refresh keeps the revision the user started renaming', () => {
  const display = { device_id: 'screen', display_name: 'Kitchen', settings_revision: 4, theme_source: 'household', theme: 'garden' };
  const draft = renameDisplay(display);
  const refreshed = { ...display, display_name: 'Edited elsewhere', settings_revision: 5 };
  assert.equal(draft.save('household', 'Hall').expected_revision, 4);
  assert.equal(renameDisplay(refreshed).save('household', 'Hall').expected_revision, 5);
  assert.deepEqual(draft.save('household', 'Hall'), {
    target_household: 'household', device_id: 'screen', display_name: 'Hall', theme_override: null, expected_revision: 4,
  });
});

test('reload on join, remote edit and rejoin, ignore callbacks after cleanup', async () => {
  let onMessage, onStatus, removed;
  const channel = {
    on(type, config, callback) {
      assert.deepEqual([type, config.event], ['broadcast', 'invalidate']);
      onMessage = callback; return this;
    },
    subscribe(callback) { onStatus = callback; },
  };
  const client = {
    channel(topic, options) {
      assert.equal(topic, 'home-display:operators:home');
      assert.equal(options.config.private, true);
      return channel;
    },
    removeChannel(value) { removed = value; },
  };
  const values = [];
  const stop = watchOperatorUpdates(client, 'home', value => values.push(value));
  onStatus('SUBSCRIBED');
  onMessage({ payload: { revision: 7 } });
  onStatus('SUBSCRIBED');
  await stop();
  onMessage({ payload: { revision: 8 } });
  assert.deepEqual(values, [undefined, { revision: 7 }, undefined]);
  assert.equal(removed, channel);
});
