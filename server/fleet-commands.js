import { sharedDisplayPhoto } from '../src/display-settings.js';
import { scenes } from '../src/fleet-scenes.js';

export const maxMomentImageLength = 360000;

function isMomentPhoto(image) {
  if (typeof image !== 'string' || image.length > maxMomentImageLength ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image)) return false;
  try {
    const bytes = atob(image.slice('data:image/jpeg;base64,'.length));
    return bytes.endsWith('\xff\xd9');
  } catch { return false; }
}

export function fleetCommand(body) {
  if (body?.type === 'copy' && typeof body.source === 'string' && /^[a-f0-9-]{36}$/.test(body.source) && Array.isArray(body.fields)
    && body.fields.length > 0 && body.fields.length <= 5 && body.fields.every(key => ['boards','theme','large','brightness','burnIn'].includes(key)))
    return {type:'copy', source:body.source, fields:body.fields};
  if (body?.type === 'undo' && /^[a-f0-9-]{36}$/.test(body.token)) return {type:'undo', token:body.token};
  if (body?.type !== 'action') return null;
  const { kind, value } = body;
  if (kind === 'scene' && scenes.includes(value)) return { type:'action', kind, value, minutes:120 };
  if (kind === 'brightness' && Number.isInteger(value) && value >= 10 && value <= 100) return { type:'action', kind, value:String(value), minutes:30 };
  if (kind === 'identify') return { type:'action', kind, value:String(crypto.getRandomValues(new Uint32Array(1))[0] % 900 + 100), minutes:0.5 };
  if (kind === 'sync') return { type:'action', kind, value:'', minutes:1 };
  if (kind === 'clearMoment') return { type:'action', kind, value:'', minutes:0 };
  if (kind !== 'moment' || !value || ![5,10,30,'until-cleared'].includes(body.minutes)) return null;
  const text = typeof value.text === 'string' ? value.text.trim() : '';
  let content;
  if (value.kind === 'note' && text.length > 0 && text.length <= 180) content = {kind:'note', text};
  if (value.kind === 'timer' && Number.isInteger(value.duration) && value.duration >= 1 && value.duration <= 180 && text.length <= 100)
    content = {kind:'timer', duration:value.duration, text};
  if (value.kind === 'photo' && typeof value.photo === 'string' && value.photo.length > 0 && value.photo.length <= 100)
    content = {kind:'photo', photo:value.photo};
  else if (value.kind === 'photo' && isMomentPhoto(value.image)) content = {kind:'photo', image:value.image};
  return content && {type:'action', kind, content, minutes:body.minutes};
}

export function initializeFleet(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS fleet_undo (device TEXT PRIMARY KEY, token TEXT NOT NULL, expires INTEGER NOT NULL, previous TEXT NOT NULL)');
}

export function purgeExpiredMoments(sql, now) {
  sql.exec("DELETE FROM display_device_actions WHERE kind='moment' AND expires<=?", now);
  sql.exec('DELETE FROM fleet_undo WHERE expires<=?', now);
}

export function applyFleetCommand(sql, id, change, now, token, context) {
  if (change.type === 'undo') {
    const record = sql.exec('SELECT previous FROM fleet_undo WHERE device=? AND token=? AND expires>?', id, change.token, now).toArray()[0];
    if (!record) return {id, status:'unavailable'};
    const {kinds, actions} = JSON.parse(record.previous);
    for (const kind of kinds) sql.exec('DELETE FROM display_device_actions WHERE device_id=? AND kind=?', id, kind);
    for (const action of actions.filter(a => a.expires > now)) {
      sql.exec('INSERT INTO display_device_actions(device_id,kind,id,value,expires,status) VALUES(?,?,?,?,?,?)',
        id, action.kind, action.id, action.value, action.expires, action.status);
    }
    sql.exec('DELETE FROM fleet_undo WHERE device=?', id);
    return {id, status:'restored'};
  }
  const {kind, content} = change;
  sql.exec('DELETE FROM fleet_undo WHERE expires<=?',now);
  if (content?.kind === 'photo' && (context.kidsMode ||
    (!content.image && !context.photos.some(photo => photo.id === content.photo && sharedDisplayPhoto(photo))))) return {id, status:'unavailable'};
  const kinds = kind === 'scene' ? ['scene','view','mode','brightness'] : [kind === 'clearMoment' ? 'moment' : kind];
  const actions = sql.exec('SELECT kind,id,value,expires,status FROM display_device_actions WHERE device_id=? AND expires>?', id, now).toArray()
    .filter(action => kinds.includes(action.kind));
  for (const key of kinds) sql.exec('DELETE FROM display_device_actions WHERE device_id=? AND kind=?', id, key);
  const undoable = !['reload','sync','identify'].includes(kind);
  if (undoable) {
    sql.exec('INSERT OR REPLACE INTO fleet_undo(device,token,expires,previous) VALUES(?,?,?,?)', id, token, now + 10000, JSON.stringify({kinds,actions}));
  }
  if (kind !== 'clearMoment') {
    let value = change.value;
    let expires = change.minutes === 'until-cleared' ? Number.MAX_SAFE_INTEGER : now + change.minutes * 60000;
    if (kind === 'moment') {
      const endsAt = content.kind === 'timer' ? now + content.duration * 60000 : undefined;
      if (endsAt) expires = endsAt + 60000;
      value = JSON.stringify({...content, endsAt, sentAt:now, sender:context.senderName,
        deviceName:context.deviceName, singleTarget:context.singleTarget});
    }
    sql.exec('INSERT INTO display_device_actions(device_id,kind,id,value,expires) VALUES(?,?,?,?,?)', id, kind, crypto.randomUUID(), value, expires);
  }
  return {id, status:'pending', ...(undoable && {undoToken:token, undoUntil:now + 10000})};
}

export function effectiveKidsMode(appearance, profile) {
  return appearance?.kidsMode ?? profile?.kidsMode ?? false;
}

export function renderMoments(actions, state, appearance, profileId) {
  return actions.flatMap(action => {
    if (action.kind !== 'moment') return [action];
    const content = JSON.parse(action.value);
    if (content.kind !== 'photo') return [{...action, content}];
    const current = state();
    if (effectiveKidsMode(appearance, current.displays.find(p => p.id === profileId))) return [];
    const {value, ...metadata} = action;
    if (content.image) {
      return [{...metadata, content:{...content, text:'Photo moment', temporary:true}}];
    }
    const photo = current.photos.find(item => item.id === content.photo && sharedDisplayPhoto(item));
    return photo ? [{...metadata, content:{...content, image:photo.image, text:photo.caption || 'Household photo'}}] : [];
  });
}


export function copyDeviceSettings(service, sql, id, change, devices) {
  const source = devices.find(d => d.id === change.source);
  const target = devices.find(d => d.id === id);
  if (!source || !target || source.id === id) return {id, status:'unavailable'};
  const state = service.read();
  const sourceProfile = state.displays.find(p => p.id === (source.profileId || 'default'));
  const targetProfile = state.displays.find(p => p.id === (target.profileId || 'default'));
  if (!sourceProfile || !targetProfile) return {id, status:'unavailable'};
  if (change.fields.includes('boards') && sourceProfile.id !== targetProfile.id) {
    const exclusive = targetProfile.id.startsWith('copy-') && devices.filter(d => d.profileId === targetProfile.id).length === 1;
    if (!exclusive && state.displays.length >= 50) return {id, status:'unavailable'};
    const profile = {...targetProfile, ...Object.fromEntries(['views','customViews','familyTiles'].map(key => [key,sourceProfile[key]]))};
    if (exclusive) state.displays = state.displays.map(p => p.id === profile.id ? profile : p);
    else {
      profile.id = 'copy-' + crypto.randomUUID();
      profile.name = (target.name + ' boards').slice(0,80);
      state.displays.push(profile);
    }
    service.store(state);
    sql.exec('UPDATE display_device_settings SET profile_id=? WHERE device_id=?', profile.id, id);
  }
  const effective = {brightness:100,burnIn:true,theme:'daylight',...sourceProfile,...source.appearance};
  const patch = Object.fromEntries(change.fields.filter(key => key !== 'boards').map(key => [key,effective[key]]));
  if (Object.keys(patch).length) sql.exec(`INSERT INTO device_appearance(device_id,revision,settings) VALUES(?,1,?)
    ON CONFLICT(device_id) DO UPDATE SET revision=revision+1, settings=json_patch(settings,excluded.settings)`, id, JSON.stringify(patch));
  return {id, status:'saved'};
}
