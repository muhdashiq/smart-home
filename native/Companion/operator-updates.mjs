// Re-read after every successful (re)join so edits between reads and subscription,
// or during a disconnect, are covered. Broadcast payloads carry no display values.
export function watchOperatorUpdates(client, household, refresh, onStatus = () => {}) {
  let active = true;
  const channel = client.channel('home-display:operators:' + household, { config: { private: true } });
  channel.on('broadcast', { event: 'invalidate' }, (message) => {
    if (active) refresh(message.payload);
  }).subscribe((status, error) => {
    if (!active) return;
    if (status === 'SUBSCRIBED') refresh();
    onStatus(status, error);
  });
  return () => {
    active = false;
    return client.removeChannel(channel);
  };
}

// Keep the exact name, inherited override, and revision visible when Rename
// opened. A later realtime read must not silently rebase an unsaved draft.
export function renameDisplay(display) {
  return {
    name: display.display_name,
    save(household, name) {
      return { target_household: household, device_id: display.device_id, display_name: name,
        theme_override: display.theme_source === 'household' ? null : display.theme,
        expected_revision: display.settings_revision };
    },
  };
}
