import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { newWidget } from '../src/widget-catalog.js';

// Run in its own disposable household: node test/browser.mjs --v1-widgets
export async function testV1WidgetJourney({origin, command, evaluate, waitFor}) {
  async function request(endpoint, method='GET', body, cookie='') {
    const response = await fetch(origin+'/api/household/'+endpoint,{method,headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie},
      body:body===undefined?undefined:JSON.stringify(body)});
    assert.equal(response.status,200,endpoint+' '+response.status);
    return response;
  }
  const signed=await request('unlock','POST',{code:'TEST-PLANNER'});
  const operator=signed.headers.get('set-cookie').split(';')[0];
  const challenge=await (await request('pair-start','POST')).json();
  await request('pair-approve','POST',{id:challenge.id,name:'Widget TV'},operator);
  const poll=await request('pair-poll','POST',challenge);
  const token=poll.headers.get('set-cookie').split(';')[0].split('=');
  const device=challenge.id.split('.')[0];
  const state=await (await request('planner','GET',undefined,operator)).json();
  const board={id:'view-new-widgets',name:'Household widgets',layout:'slots',
    widgets:[newWidget('guestwifi'),{...newWidget('routines'),settings:{title:'School morning',steps:'Lunch box\nBackpack'}},
      {...newWidget('countdown'),settings:{title:'Holiday',date:'2027-01-01'}}]};
  board.slots={landscape:board.widgets.map((w,i)=>({widgetId:w.id,col:[1,3,7][i],row:1,size:w.size}))};
  const profile=state.displays.find(p=>p.id==='default');
  const displays=state.displays.map(p=>p!==profile?p:{...p,views:[board.id],customViews:[board],touch:'full'});
  await request('planner','PUT',{...state,displays},operator);
  await request('guest-wifi?device='+device,'POST',{ssid:'Guests;East',security:'WPA',password:'fixture:access'},operator);
  await command('Network.setCookie',{name:token[0],value:token[1],url:origin+'/api/household/',path:'/api/household'});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await command('Page.navigate',{url:origin+'/'});
  await waitFor(()=>evaluate("!!document.querySelector('img[alt^=\"Scan to join\"]')"),'device-scoped guest QR');
  const qr=await evaluate(`(() => {const img=document.querySelector('img[alt^="Scan to join"]');
    const c=document.createElement('canvas');c.width=c.height=200;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,200,200);
    return Array.from(ctx.getImageData(0,0,200,200).data);})()`);
  assert.equal(jsQR(Uint8ClampedArray.from(qr),200,200)?.data,'WIFI:T:WPA;S:Guests\\;East;P:fixture\\:access;;');
  assert.ok(await evaluate("document.body.innerText.includes('School morning') && document.body.innerText.includes('Holiday')"));
  await evaluate("document.querySelector('.board-widget input[type=checkbox]').click()");
  await command('Page.reload');
  await waitFor(()=>evaluate("document.querySelector('.board-widget input[type=checkbox]')?.checked"),'saved routine checkmark');
  await request('guest-wifi?device='+device,'DELETE',undefined,operator);
  await command('Page.reload');
  await waitFor(()=>evaluate("document.body.innerText.includes('Share a guest network with this display')"),'shared guest network removed');
  console.log('A paired Chrome display rendered the published board and scannable guest Wi-Fi payload, retained routine progress and removed a revoked network.');
}
