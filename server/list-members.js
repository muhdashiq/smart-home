// Codes are generated once per household member. Store only their digests.
export async function memberKey(code) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

export class ListMembers {
  constructor(query) {
    this.query = query;
    query('CREATE TABLE IF NOT EXISTS list_members (person TEXT PRIMARY KEY, key TEXT UNIQUE NOT NULL)');
  }

  find(key) {
    return this.query('SELECT person FROM list_members WHERE key = ?', key)[0]?.person || '';
  }

  remove(person) {
    this.query('DELETE FROM list_members WHERE person = ?', person);
  }

  enroll(person, key) {
    return this.query('INSERT OR IGNORE INTO list_members (person, key) VALUES (?, ?) RETURNING person', person, key).length === 1;
  }
}

export function validMemberCode(code) {
  return typeof code === 'string' && /^[a-f0-9]{32}$/.test(code);
}
