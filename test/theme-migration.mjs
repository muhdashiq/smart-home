import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'vite';
import { makeSlotBoard } from '../src/slot-boards.js';
import { defaultScreen } from '../src/display-settings.js';

const dir = await mkdtemp(join(tmpdir(),'home-theme-upgrade-'));
process.env.HOME_DISPLAY_DATA_DIR = dir;
let server, origin;
async function open() {
  server = await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
  await server.listen();
  origin = 'http://127.0.0.1:' + server.httpServer.address().port;
}
async function api(endpoint,method='GET',body,cookie='') {
  const response = await fetch(origin+'/api/household/'+endpoint,{
    method, headers:{origin,cookie,'content-type':'application/json'},body:body && JSON.stringify(body),
  });
  const json = await response.json();
  assert.ok(response.ok,JSON.stringify(json));
  return {json,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
try {
  const board = makeSlotBoard('ambient');
  const initial = {revision:6,people:[],events:[],tasks:[],shopping:[],trips:[],photos:[],
    displays:[{...defaultScreen,views:[board.id,'family'],customViews:[board],theme:'custom:glacier:ember:ab0571:texture'}]};
  await writeFile(join(dir,'household-data.json'),JSON.stringify(initial));
  await open();
  const start = (await api('pair-start','POST')).json;
  const code = (await readFile(join(dir,'planner-code.txt'),'utf8')).trim();
  const {cookie:operator} = await api('unlock','POST',{code});
  const imported = (await api('planner','GET',null,operator)).json;
  assert.equal(imported.displays[0].theme,'custom:daylight:midnight:ab0571:texture');
  assert.deepEqual(imported.displays[0].views,[board.id,'family']);
  await api('pair-approve','POST',{id:start.id,name:'TV',room:'Kitchen'},operator);
  const {cookie:screen} = await api('pair-poll','POST',start);
  const id = start.id.split('.')[0];
  const paired = (await api('display-sync','POST',{},screen)).json;
  await server.close();
  const db = new DatabaseSync(join(dir,'platform.sqlite'));
  // Reopen the current service with the on-disk state from an older installation.
  db.prepare('DELETE FROM household_migrations WHERE name=?').run('handoff-two-themes');
  db.prepare('UPDATE household SET data=json_set(data,\'$.displays[0].theme\',?)').run('sage');
  db.prepare('INSERT INTO appearance_presets VALUES(?,?)').run('',JSON.stringify({theme:'starlight',large:true}));
  db.prepare('INSERT INTO appearance_presets VALUES(?,?)').run('Kitchen',JSON.stringify({theme:'glacier'}));
  db.prepare('INSERT OR REPLACE INTO device_appearance VALUES(?,?,?)').run(id,3,JSON.stringify({theme:'custom:linen:pine:ab0571:gradient',brightness:65}));
  db.close();
  await open();
  const next = (await api('planner','GET',null,operator)).json;
  assert.equal(next.revision,imported.revision+1);
  assert.deepEqual(next.displays[0],{...initial.displays[0],theme:'daylight'});
  const synced = (await api('display-sync','POST',{profile:'default',since:paired.revision,appearanceRevision:3},screen)).json;
  assert.equal(synced.screen.theme,'custom:daylight:midnight:ab0571:gradient');
  assert.ok(synced.appearanceRevision>3);
  assert.equal(synced.screen.brightness,65);
  const presets = (await api('appearance-presets','GET',null,operator)).json.presets;
  assert.equal(presets.find(p=>p.room==='Kitchen').settings.theme,'daylight');
  assert.deepEqual(presets.find(p=>p.room==='').settings,{theme:'midnight',large:true});
  const listed = (await api('devices','GET',null,operator)).json.devices[0];
  assert.equal(listed.overrides.theme,synced.screen.theme);
  await server.close();
  await open();
  assert.equal((await api('planner','GET',null,operator)).json.revision,next.revision);
  assert.equal((await api('display-sync','POST',{},screen)).json.appearanceRevision,synced.appearanceRevision);
  console.log('Passed Handoff 2 theme migration for JSON imports, stored profiles, household/room presets, device overrides, conditional reads and restart.');
} finally {
  await server?.close();
  await rm(dir,{recursive:true,force:true});
}
