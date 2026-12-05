const utf8 = new TextEncoder();
const base64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const bytes = text => Uint8Array.from(atob(text), ch=>ch.charCodeAt(0));

export function validGuestNetwork(input) {
  if (!input || typeof input.ssid!=='string' || !input.ssid.trim() || utf8.encode(input.ssid).length>32
    || /[\x00-\x1f\x7f]/.test(input.ssid) || typeof input.password!=='string') return false;
  return input.security==='open' ? input.password==='' : input.security==='WPA'
    && (/^[\x20-\x7e]{8,63}$/.test(input.password) || /^[\da-f]{64}$/i.test(input.password));
}

export class GuestNetworks {
  constructor(sql, secret) {
    this.sql = sql;
    this.secret = secret;
    sql.exec('CREATE TABLE IF NOT EXISTS guest_networks (device TEXT PRIMARY KEY, sealed TEXT NOT NULL)');
  }

  async key() {
    if (!this.secret) throw new Error('Missing display key');
    const material = await crypto.subtle.digest('SHA-256',utf8.encode('home-display:guest-network:v1:'+this.secret));
    return crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
  }

  async encode(id, input) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(id)},
      await this.key(),utf8.encode(JSON.stringify({ssid:input.ssid,security:input.security,password:input.password})));
    return base64(iv)+'.'+base64(cipher);
  }

  async decode(id, sealed) {
    const [iv,cipher] = sealed.split('.').map(bytes);
    const clear = await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:utf8.encode(id)},await this.key(),cipher);
    return JSON.parse(new TextDecoder().decode(clear));
  }

  active(id) {
    return this.sql.exec(`SELECT s.profile_id AS profile FROM display_devices d LEFT JOIN display_device_settings s ON s.device_id=d.id
      WHERE d.id=? AND connected=1 AND revoked=0 AND expires>?`,id,Math.floor(Date.now()/1000)).toArray()[0];
  }

  sealed(id) {
    return this.sql.exec('SELECT sealed FROM guest_networks WHERE device=?',id).toArray()[0]?.sealed;
  }

  clear(id) { this.sql.exec('DELETE FROM guest_networks WHERE device=?',id); }
}
