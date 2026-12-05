import { normalizeState } from './household-state.js';
import { availableBoardTarget } from '../src/profile-boards.js';

// Runs inside the same transaction as the board update. Device ids and credentials are independent of board ids.
export function cleanBoardReferences(sql, state) {
  const profiles = new Map(state.displays.map(profile => [profile.id, profile]));
  const assigned = new Map();
  for (const row of sql.exec('SELECT device_id, profile_id, reported_view FROM display_device_settings').toArray()) {
    const profile = profiles.get(row.profile_id) || profiles.get('default');
    assigned.set(row.device_id, profile);
    if (row.profile_id && !profiles.has(row.profile_id)) sql.exec('UPDATE display_device_settings SET profile_id=? WHERE device_id=?', profile.id, row.device_id);
    if (row.reported_view && !availableBoardTarget(profile, row.reported_view)) sql.exec('UPDATE display_device_settings SET reported_view=NULL WHERE device_id=?', row.device_id);
  }
  const valid = (id, target) => target === 'rotation' || availableBoardTarget(assigned.get(id) || profiles.get('default'), target);
  for (const action of sql.exec("SELECT device_id, value FROM display_device_actions WHERE kind='view'").toArray()) {
    if (!valid(action.device_id, action.value)) sql.exec("DELETE FROM display_device_actions WHERE device_id=? AND kind='view'", action.device_id);
  }
  for (const row of sql.exec('SELECT device,previous FROM fleet_undo').toArray()) {
    const restore = JSON.parse(row.previous);
    const actions = restore.actions.filter(a => a.kind !== 'view' || valid(row.device, a.value));
    if (actions.length !== restore.actions.length)
      sql.exec('UPDATE fleet_undo SET previous=? WHERE device=?', JSON.stringify({ ...restore, actions }), row.device);
  }
  for (const row of sql.exec("SELECT person,device,board FROM presence_uses WHERE board!=''").toArray()) {
    if (!availableBoardTarget(assigned.get(row.device), row.board)) sql.exec("UPDATE presence_uses SET board='' WHERE person=?", row.person);
  }
}

export function retireStoredBoards(sql) {
  const row = sql.exec('SELECT data FROM household WHERE id=1').toArray()[0];
  if (!row) return;
  const old = JSON.parse(row.data);
  const updated = normalizeState(old);
  if (JSON.stringify(updated.displays) !== JSON.stringify(old.displays)) {
    updated.revision++;
    sql.exec('UPDATE household SET data=?, revision=? WHERE id=1', JSON.stringify(updated), updated.revision);
  }
  cleanBoardReferences(sql, updated);
}
