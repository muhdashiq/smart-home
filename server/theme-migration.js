import { migrateThemeSettings } from '../src/themes.js';

// Advance the same revisions clients use for conditional reads, including displays
// inheriting a migrated preset. Commit the marker and data changes together.
export function migrateStoredThemes(storage) {
  const sql = storage.sql;
  sql.exec('CREATE TABLE IF NOT EXISTS household_migrations (name TEXT PRIMARY KEY)');
  const name = 'handoff-two-themes';
  if (sql.exec('SELECT 1 FROM household_migrations WHERE name=?', name).toArray().length) return;
  storage.transactionSync(() => {
    const row = sql.exec('SELECT data,revision FROM household WHERE id=1').toArray()[0];
    if (row) {
      const state = JSON.parse(row.data);
      const displays = state.displays?.map(migrateThemeSettings);
      if (displays?.some((screen,index) => screen !== state.displays[index])) {
        state.displays = displays;
        state.revision = row.revision + 1;
        sql.exec('UPDATE household SET revision=?, data=? WHERE id=1',state.revision,JSON.stringify(state));
      }
    }
    for (const {device_id,settings} of sql.exec('SELECT device_id,settings FROM device_appearance').toArray()) {
      const stored = JSON.parse(settings);
      const migrated = migrateThemeSettings(stored);
      if (migrated !== stored) sql.exec('UPDATE device_appearance SET settings=?, revision=revision+1 WHERE device_id=?',JSON.stringify(migrated),device_id);
    }
    for (const {room,settings} of sql.exec('SELECT room,settings FROM appearance_presets').toArray()) {
      const stored = JSON.parse(settings);
      const migrated = migrateThemeSettings(stored);
      if (migrated === stored) continue;
      sql.exec('UPDATE appearance_presets SET settings=? WHERE room=?',JSON.stringify(migrated),room);
      sql.exec(`INSERT INTO device_appearance(device_id, revision, settings)
        SELECT d.id,1,'{}' FROM display_devices d LEFT JOIN display_device_settings s ON d.id=s.device_id
        WHERE d.revoked=0 AND (?='' OR s.room=?)
        ON CONFLICT(device_id) DO UPDATE SET revision=revision+1`,room,room);
    }
    sql.exec('INSERT INTO household_migrations VALUES(?)',name);
  });
}
