import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { renameDisplay, watchOperatorUpdates } from './operator-updates.mjs';
import { Action, Field, s } from './ui';

// Foundation colors from the display theme palette.
const themes = {
  daylight: { label: 'Daylight', canvas: '#e6eae3', ink: '#1b1f1d' },
  garden: { label: 'Garden', canvas: '#d8e3cf', ink: '#19271d' },
  midnight: { label: 'Midnight', canvas: '#111614', ink: '#f4f6fa' },
};

function EditDisplay({ client, household, display, refresh, back }) {
  const [draft, setDraft] = useState(null);
  const [name, setName] = useState(display.display_name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inherited = display.theme_source === 'household';
  const current = themes[display.theme];
  async function save(label, override) {
    setBusy(true);
    setError('');
    try {
      const edit = draft ? draft.save(household, label) : {
        target_household: household, device_id: display.device_id, display_name: label,
        theme_override: override, expected_revision: display.settings_revision,
      };
      const response = await client.rpc('set_display_settings', edit);
      if (response.error) throw response.error;
      await refresh();
      setDraft(null);
    } catch (e) {
      setError(e.code === '40001' ? 'This display changed. Reload its settings and try again.' : e.message);
    } finally { setBusy(false); }
  }
  return <>
    <Text accessibilityRole="header" style={s.heading}>{display.display_name}</Text>
    {draft ? <>
      <Field label="Display name" maxLength={60} value={name} onChangeText={setName} />
      <Action title="Save name" disabled={busy || !name.trim()}
        onPress={() => save(name.trim(), inherited ? null : display.theme)} />
      <Action secondary title="Cancel" disabled={busy} onPress={() => setDraft(null)} />
    </> : <>
      <Text style={s.detail}>Theme · {current.label} · {inherited ? 'From household' : 'Set here'}</Text>
      {Object.entries(themes).map(([id, theme]) => {
        const selected = !inherited && display.theme === id;
        return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected, disabled: busy }}
          disabled={busy || selected} onPress={() => save(display.display_name, id)}
          style={[styles.swatch, { backgroundColor: theme.canvas, borderColor: selected ? theme.ink : '#839487' }]}>
          <Text style={[s.label, { color: theme.ink }]}>{theme.label}{selected ? ' ✓' : ''}</Text>
        </Pressable>;
      })}
      <Action secondary title={'Use household theme · ' + themes[display.household_theme].label}
        disabled={busy || inherited} onPress={() => save(display.display_name, null)} />
      <Action secondary title="Rename display" disabled={busy}
        onPress={() => { const next = renameDisplay(display); setName(next.name); setDraft(next); }} />
    </>}
    {!!error && <><Text accessibilityRole="alert" style={s.detail}>{error}</Text>
      <Action secondary title="Reload display settings" onPress={async () => {
        try { await refresh(); setDraft(null); setError(''); } catch (e) { setError(e.message); }
      }} /></>}
    <Action secondary title="All displays" disabled={busy} onPress={back} />
  </>;
}

export function DisplaySettings({ client, household }) {
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++request.current;
    try {
      const permission = await client.rpc('my_role', { target: household });
      if (permission.error) throw permission.error;
      const canEdit = ['owner', 'admin'].includes(permission.data);
      let displays = [];
      if (canEdit) {
        const rows = await client.rpc('list_display_settings', { target_household: household });
        if (rows.error) throw rows.error;
        displays = rows.data;
      }
      if (id === request.current) {
        setResult({ canEdit, displays });
        setError('');
      }
    } catch (e) {
      if (id === request.current) {
        setResult(null);
        setError(e.message);
      }
      throw e;
    }
  }, [client, household]);
  useEffect(() => {
    void refresh().catch(() => {});
    return () => { request.current += 1; };
  }, [refresh, attempt]);

  const canEdit = result?.canEdit === true;
  useEffect(() => {
    if (!canEdit) return;
    const stop = watchOperatorUpdates(client, household, () => { void refresh().catch(() => {}); });
    return () => { void stop(); };
  }, [client, household, canEdit, refresh]);
  if (error) return <><Text accessibilityRole="alert" style={s.detail}>{error}</Text>
    <Action secondary title="Retry display settings" onPress={() => setAttempt((n) => n + 1)} /></>;
  if (!result) return <ActivityIndicator accessibilityLabel="Loading display settings" />;
  if (!result.canEdit) return null;
  const display = result.displays.find((item) => item.device_id === selected);
  if (display) return <EditDisplay client={client} household={household} display={display}
    refresh={refresh} back={() => setSelected(null)} />;
  return <>
    <Text accessibilityRole="header" style={styles.title}>Displays</Text>
    {result.displays.length === 0 && <Text style={s.detail}>No paired displays in this household.</Text>}
    {result.displays.map((item) => <Action key={item.device_id} secondary title={item.display_name}
      onPress={() => setSelected(item.device_id)} />)}
    <Action secondary title="Refresh displays" onPress={() => setAttempt((n) => n + 1)} />
  </>;
}

const styles = StyleSheet.create({
  title: { color: '#17251f', fontSize: 23, fontWeight: '600' },
  swatch: { minHeight: 48, padding: 14, borderRadius: 12, borderWidth: 2, justifyContent: 'center' },
});
