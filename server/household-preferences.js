import { validSchedule } from '../src/fleet-scenes.js';
import { defaultScreen, validScreen } from '../src/display-settings.js';

const fields = ['theme', 'brightness', 'sleep', 'burnIn', 'touch', 'timeZone', 'clockFormat', 'seconds', 'large', 'kidsMode', 'schedule', 'temperatureUnit', 'locale'];
const hour = 3_600_000;

export class HouseholdPreferences {
  constructor(sql) {
    this.sql = sql;
    sql.exec('CREATE TABLE IF NOT EXISTS appearance_presets (room TEXT PRIMARY KEY, settings TEXT NOT NULL)');
    sql.exec("CREATE TABLE IF NOT EXISTS presence_uses (person TEXT PRIMARY KEY, greet INTEGER, away INTEGER, device TEXT, board TEXT)");
    sql.exec('CREATE TABLE IF NOT EXISTS presence_arrivals (person TEXT PRIMARY KEY, since INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS member_presence (person TEXT PRIMARY KEY, status TEXT, updated INTEGER, paused INTEGER)');
  }

  presets() {
    return this.sql.exec('SELECT room, settings FROM appearance_presets ORDER BY room').toArray()
      .map(({ room, settings }) => ({ room, settings: JSON.parse(settings) }));
  }

  appearance(room, overrides, presets = this.presets()) {
    const household = presets.find(row => !row.room)?.settings || {};
    const preset = room ? presets.find(row => row.room === room)?.settings || {} : {};
    const sources = {};
    for (const [label, layer] of [['Household', household], ['Room', preset], ['Display', overrides]]) {
      for (const field of Object.keys(layer)) sources[field] = label;
    }
    return { appearance: { ...household, ...preset, ...overrides }, overrides, appearanceSources: sources };
  }

  updatePreset({ room, key, value }) {
    if (typeof room !== 'string' || room.length > 60 || room !== room.trim() || !fields.includes(key) || value === undefined) return false;
    if (value !== null && (!validScreen({ ...defaultScreen, [key]: value }) || (key === 'kidsMode' && typeof value !== 'boolean'))) return false;
    if (key === 'schedule' && value !== null && !validSchedule(value)) return false;
    const sql = this.sql;
    const settings = this.presets().find(row => row.room === room)?.settings || {};
    if (value === null) delete settings[key];
    else settings[key] = value;
    if (Object.keys(settings).length) sql.exec('INSERT OR REPLACE INTO appearance_presets VALUES (?, ?)', room, JSON.stringify(settings));
    else sql.exec('DELETE FROM appearance_presets WHERE room = ?', room);
    sql.exec(`INSERT INTO device_appearance(device_id, revision, settings)
      SELECT d.id, 1, '{}' FROM display_devices d LEFT JOIN display_device_settings s ON d.id=s.device_id
      WHERE d.revoked=0 AND (?='' OR s.room=?)
      ON CONFLICT(device_id) DO UPDATE SET revision=revision+1`, room, room);
    return true;
  }

  displayPresence(device, profile, people, now = Date.now()) {
    const rows = this.sql.exec(`SELECT p.*, t.since, u.greet, u.away, u.device, u.board FROM member_presence p LEFT JOIN presence_arrivals t ON p.person=t.person JOIN presence_uses u
      ON p.person=u.person WHERE p.updated>? AND p.paused<=? AND p.status!='' ORDER BY p.updated DESC, p.person`, now - 12 * hour, now).toArray()
      .filter(row => people.some(person => person.id === row.person));
    const result = [];
    if (people.length && rows.length === people.length && rows.every(row => row.away && row.status === 'Away')) {
      result.push({ kind: 'presenceAway', value: 'Away', expires: Math.min(...rows.map(row => row.updated)) + 12 * hour });
    }
    const home = rows.filter(row => row.device === device && row.status === 'Home');
    const greeting = home.find(row => row.greet && row.since + 60000 > now);
    if (greeting) result.push({ kind: 'presenceGreeting', value: people.find(p => p.id === greeting.person).name, expires: greeting.since + 60000 });
    const board = home.find(row => row.board && row.since + 600000 > now && profile?.views.includes(row.board));
    if (board) result.push({ kind: 'presenceView', value: board.board, expires: board.since + 600000 });
    return result;
  }

  presence(people, member, change, devices = [], now = Date.now()) {
    const sql = this.sql;
    sql.exec('DELETE FROM member_presence WHERE updated <= ? AND paused <= ?', now - 12 * hour, now);
    sql.exec('DELETE FROM presence_arrivals WHERE person NOT IN (SELECT person FROM member_presence)');
    sql.exec('DELETE FROM presence_uses WHERE person NOT IN (SELECT person FROM member_presence)');
    if (change) {
      if (!people.some(person => person.id === member)) return { status: 403, body: { error: 'Sign in with your own member code to share your status.' } };
      if (change.action === 'stop') {
        sql.exec('DELETE FROM presence_arrivals WHERE person=?', member);
        sql.exec('DELETE FROM presence_uses WHERE person=?', member);
        sql.exec('DELETE FROM member_presence WHERE person=?', member);
      } else if (change.action === 'uses') {
        const { greet, away, device, board } = change;
        if (typeof greet !== 'boolean' || typeof away !== 'boolean' || typeof board !== 'string' || board.length > 48 ||
          typeof device !== 'string' || (device && !devices.some(item => item.id === device)) || ((greet || board) && !device) ||
          !sql.exec('SELECT 1 FROM member_presence WHERE person=?', member).toArray().length) return { status: 400, body: { error: 'Share your status and choose a paired display first.' } };
        sql.exec('INSERT OR REPLACE INTO presence_uses VALUES (?,?,?,?,?)', member, Number(greet), Number(away), device, board);
      }
      else if (change.action === 'pause') {
        sql.exec("UPDATE member_presence SET status='', paused=?, updated=? WHERE person=?", now + 2 * hour, now, member);
      } else if (['check', 'refresh'].includes(change.action) && ['Home', 'Away'].includes(change.status)) {
        const previous = sql.exec('SELECT status, paused FROM member_presence WHERE person=?', member).toArray()[0];
        if (change.action === 'refresh' && (!previous || previous.paused > now)) return { status: 409, body: { error: 'Sharing has expired or is paused.' } };
        if (previous?.status !== change.status) sql.exec('INSERT OR REPLACE INTO presence_arrivals VALUES (?,?)', member, now);
        sql.exec('INSERT OR REPLACE INTO member_presence VALUES (?,?,?,0)', member, change.status, now);
      } else return { status: 400, body: { error: 'Choose a valid presence status.' } };
    }
    const uses = sql.exec('SELECT greet, away, device, board FROM presence_uses WHERE person=?', member).toArray()[0];
    const rows = sql.exec('SELECT person, status, updated, paused FROM member_presence').toArray();
    return { status: 200, body: { member, uses: uses || null, people: people.map(({ id, name }) => {
      const row = rows.find(item => item.person === id);
      const sharing = row && row.paused <= now && Boolean(row.status) && row.updated > now - 12 * hour;
      return { id, name, status: sharing ? row.status : 'Not sharing', ...(sharing && { updated: row.updated }),
        ...(row && id === member && { pausedUntil: row.paused, enrolled: true }) };
    }) } };
  }
}
