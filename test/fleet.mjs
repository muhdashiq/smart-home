import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'vite';
import { defaultSchedule, scheduledScene } from '../src/fleet-scenes.js';

const dir = await mkdtemp(join(tmpdir(), 'home-display-fleet-'));
process.env.HOME_DISPLAY_DATA_DIR = dir;
const server = await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
try {
  await server.listen();
  const origin = 'http://127.0.0.1:'+server.httpServer.address().port;
  async function api(path,method = 'GET',body,cookie) {
    const response = await fetch(origin+'/api/household/'+path,{method,headers:{origin,...(cookie && {cookie}),'content-type':'application/json'},
      body:body && JSON.stringify(body)});
    const json = await response.json();
    assert.equal(response.ok,true,path+' · '+JSON.stringify(json));
    return {json,cookie:response.headers.get('set-cookie')?.split(';')[0]};
  }
  async function pair(name,operator,template) {
    const start = (await api('pair-start','POST')).json;
    await api('pair-approve','POST',{id:start.id,name,template},operator);
    const {cookie} = await api('pair-poll','POST',start);
    return {id:start.id.split('.')[0],cookie};
  }
  await api('pair-start','POST');
  const code = (await readFile(join(dir,'planner-code.txt'),'utf8')).trim();
  const operator = (await api('unlock','POST',{code})).cookie;
  const a = await pair('Kitchen',operator,'ambient');
  const b = await pair('Nursery',operator,'family');
  const sync = async d => (await api('display-sync','POST',{},d.cookie)).json;
  const apply = async (ids,body) => (await api('devices','POST',{ids,...body},operator)).json.results;
  const action = (ids,kind,value,minutes) => apply(ids,{type:'action',kind,value,minutes});
  const both = [a.id,b.id];
  await action([a.id],'moment',{kind:'note',text:'Dinner at seven',sender:'Client supplied name'},5);
  const note = (await sync(a)).actions.find(item=>item.kind==='moment');
  assert.equal(note.content.text,'Dinner at seven');
  assert.equal(note.content.sender,undefined);
  assert.equal(note.content.deviceName,'Kitchen');
  assert.equal(note.content.singleTarget,true);
  assert.equal(note.expires-note.content.sentAt,5*60000);
  assert.ok(note.expires > Date.now()+290000);
  assert.ok(!(await sync(b)).actions.some(item=>item.kind==='moment'));
  await action([a.id],'moment',{kind:'timer',duration:5,text:'Pasta'},5);
  const timer = (await sync(a)).actions.find(item=>item.kind==='moment');
  assert.ok(timer.content.endsAt > Date.now()+290000);
  assert.equal(timer.expires,timer.content.endsAt+60000);
  const childProfile = (await sync(b)).screen.id;
  const planner = (await api('planner','GET',null,operator)).json;
  planner.people.push({id:'photo-sender',name:'Casey'});
  planner.displays.find(profile => profile.id === childProfile).kidsMode = true;
  await api('planner','PUT',{...planner,photos:[{id:'sample',caption:'Holiday',image:'data:image/jpeg;base64,AA=='}]},operator);
  const invitation = await api('member','POST',{action:'invite',person:'photo-sender'},operator);
  assert.equal(invitation.cookie,undefined);
  const member = (await api('member','POST',{code:invitation.json.code})).cookie;
  for (const [cookie,status] of [[operator,409],[member,403],['',401]]) {
    const response = await fetch(origin+'/api/household/member',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},
      body:JSON.stringify({action:'invite',person:'photo-sender'})});
    assert.equal(response.status,status);
  }
  await api('devices','POST',{type:'action',ids:[a.id],kind:'moment',value:{kind:'note',text:'Welcome home',sender:'Someone else'},minutes:'until-cleared'},member);
  const indefinite = (await sync(a)).actions.find(item=>item.kind==='moment');
  assert.equal(indefinite.content.sender,'Casey');
  assert.equal(indefinite.expires,Number.MAX_SAFE_INTEGER);
  const uploaded = 'data:image/jpeg;base64,'+(await readFile(new URL('./fixtures/phone-photo.jpg',import.meta.url))).toString('base64');
  const sendPhoto = () => action(both,'moment',{kind:'photo',image:uploaded},5);
  assert.deepEqual((await sendPhoto()).map(result=>result.status),['pending','unavailable']);
  const delivered = (await sync(a)).actions.find(item=>item.kind==='moment');
  assert.equal(delivered.content.image,uploaded);
  assert.equal(delivered.content.temporary,true);
  assert.equal(delivered.content.singleTarget,false);
  assert.ok(!(await sync(b)).actions.some(item=>item.kind==='moment'));
  for (const path of ['devices','planner','display-preview?device='+a.id]) {
    assert.ok(!JSON.stringify((await api(path,'GET',null,operator)).json).includes(uploaded),'temporary photo exposed in '+path);
  }
  await apply([a.id],{type:'appearance',settings:{kidsMode:true}});
  assert.ok(!(await sync(a)).actions.some(item=>item.kind==='moment'));
  await apply([a.id],{type:'appearance',settings:{kidsMode:null}});
  await action([a.id],'clearMoment');
  assert.ok(!(await sync(a)).actions.some(item=>item.kind==='moment'));
  await sendPhoto();
  const db = new DatabaseSync(join(dir,'platform.sqlite'));
  try {
    db.prepare("UPDATE display_device_actions SET expires=0 WHERE device_id=? AND kind='moment'").run(a.id);
    assert.ok(!(await sync(a)).actions.some(item=>item.kind==='moment'));
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM display_device_actions WHERE value LIKE ?").get('%'+uploaded+'%').n,0);
  } finally { db.close(); }
  const photo = await action(both,'moment',{kind:'photo',photo:'sample'},5);
  assert.deepEqual(photo.map(row=>row.status),['pending','unavailable']);
  assert.equal((await sync(a)).actions.find(item=>item.kind==='moment').content.text,'Holiday');
  assert.deepEqual((await sync(b)).photos,[]);
  await apply([b.id],{type:'appearance',settings:{kidsMode:false}});
  assert.equal((await action([b.id],'moment',{kind:'photo',photo:'sample'},5))[0].status,'pending');
  assert.ok((await sync(b)).actions.some(a => a.kind==='moment' && a.content.image));
  await apply([b.id],{type:'appearance',settings:{kidsMode:null}});
  assert.ok(!(await sync(b)).actions.some(a => a.kind==='moment'));
  assert.ok(!(await api('display-preview?device='+b.id,'GET',null,operator)).json.actions.some(a=>a.kind==='moment'));
  await apply([a.id],{type:'appearance',settings:{kidsMode:true}});
  assert.ok(!(await sync(a)).actions.some(item=>item.kind==='moment'));
  await action(both,'clearMoment');
  const saved = await action(both,'scene','Evening');
  assert.equal((await sync(a)).actions.find(item=>item.kind==='scene').value,'Evening');
  assert.equal((await sync(b)).actions.find(item=>item.kind==='scene').value,'Evening');
  await action([b.id],'brightness',40);
  const undone = await apply(both,{type:'undo',token:saved[0].undoToken});
  assert.deepEqual(undone.map(row=>row.status),['restored','unavailable']);
  assert.ok(!(await sync(a)).actions.some(item=>item.kind==='scene'));
  assert.equal((await sync(b)).actions.find(item=>item.kind==='brightness').value,'40');
  const identified = await action([a.id],'identify');
  assert.equal(identified[0].status,'pending');
  const identify = (await sync(a)).actions.find(item=>item.kind==='identify');
  assert.match(identify.value,/^\d{3}$/);
  assert.ok(identify.expires <= Date.now()+30000);
  await apply([a.id],{type:'appearance',settings:{theme:'garden',brightness:75,schedule:defaultSchedule}});
  const copy = await apply([b.id],{type:'copy',source:a.id,fields:['theme','boards']});
  assert.equal(copy[0].status,'saved');
  const copied = (await sync(b)).screen;
  const original = (await sync(a)).screen;
  assert.deepEqual(copied.views,original.views);
  assert.equal(original.customViews[0].layout,'slots');
  assert.equal(original.customViews[0].templateId,'ambient');
  assert.deepEqual(copied.customViews,original.customViews);
  assert.equal(copied.brightness,undefined);
  assert.equal(copied.theme,'garden');
  assert.deepEqual(original.schedule,defaultSchedule);
  await apply([b.id],{type:'appearance',settings:{theme:null}});
  assert.equal((await sync(b)).screen.theme,'daylight');
  assert.equal(scheduledScene(defaultSchedule,new Date('2026-12-04T05:30:00Z'),'UTC'),'Night');
  assert.equal(scheduledScene(defaultSchedule,new Date('2026-12-04T06:00:00Z'),'UTC'),'Morning');
  assert.equal(scheduledScene(defaultSchedule,new Date('2026-12-05T07:30:00Z'),'UTC'),'Night');
  const revoked = await api('devices?id='+a.id,'DELETE',null,operator);
  assert.equal(revoked.json.removed,true);
  assert.equal((await action([a.id],'scene','Away'))[0].status,'unavailable');
  console.log('Passed two-display moments, kids filtering, scenes, supersession-safe undo, identify, scheduled dayparts, selective copy, reset and revocation on local SQLite.');
} finally {
  await server.close();
  await rm(dir,{recursive:true,force:true});
}
