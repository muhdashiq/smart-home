import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorialCatalog } from '../src/editorial-catalog.js';
import { newWidget, validCustomViews, widgetCatalog } from '../src/widget-catalog.js';
import { annualDate, collectionDate, dateNumber } from '../src/widgets/calendar-days.js';

function slotView(widget) {
  return {id:'view-test',name:'Test',layout:'slots',widgets:[widget],
    slots:{landscape:[{size:widget.size,col:1,row:1,widgetId:widget.id}]}};
}

export function testV1Widgets(WidgetView, sample) {
  const catalog = editorialCatalog.flatMap(group=>group.items);
  const v1 = catalog.filter(row=>row.phase==='v1');
  assert.equal(catalog.length,64);
  for (const row of v1) {
    assert.ok(widgetCatalog[row.type],row.name);
    for (const size of widgetCatalog[row.type].sizes.filter(s=>['S','M','L','W','XL','F'].includes(s))) {
      const widget = {...newWidget(row.type),size};
      if (row.type==='calendar' && size==='S') widget.settings = {mode:'Date'};
      if (row.type==='calendar' && size==='F') widget.settings = {mode:'Schedule'};
      const view = slotView(widget);
      assert.ok(validCustomViews([view]),row.name+' '+size);
      const rendered=renderToStaticMarkup(createElement(WidgetView,{...sample,view}));
      assert.match(rendered,/widget-slot/,row.name);
      assert.doesNotMatch(rendered,/This widget is unavailable/,row.name);
    }
  }
  const fixtures = [
    ['countdown',{date:'2026-12-08',title:'Trip'},'3 days to go'],
    ['birthdays',{birthdays:'12-06 Robin'},'Robin'],
    ['binday',{first:'2026-12-03',frequency:'2 weeks'},'12 days to go'],
    ['mealplan',{saturday:'Bean soup with Lee'},'Bean soup with Lee'],
    ['routines',{steps:'Pack lunch\nCheck bag'},'Pack lunch'],
    ['dailyfact',{mode:'Household quotes',quotes:'Keep going.'},'Keep going.'],
    ['prayers',{times:'2026-12-05 05:00 12:00 15:30 18:00 19:30'},'Dhuhr · 12:00'],
    ['festivals',{festival:'Diwali',date:'2026-12-06'},'Tomorrow'],
    ['artwall',{source:'All shared photos'},'Sample photo'],
  ];
  for(const [type,settings,expected] of fixtures) {
    const view=slotView({...newWidget(type),settings});
    assert.ok(validCustomViews([view]),type);
    assert.ok(renderToStaticMarkup(createElement(WidgetView,{...sample,view})).includes(expected),type);
  }
  assert.equal(dateNumber('2026-02-30'),null);
  assert.equal(annualDate('02-29','2025-01-01'),'2028-02-29');
  assert.equal(collectionDate('2026-12-01','2026-12-15',2),'2026-12-15');
  console.log('All '+v1.length+' v1 catalog entries validated and rendered at every supported slot size, including configured household data.');
}

export async function testGuestWifi({api,origin,plannerCookie,kitchen,ipad,getPlanner,db}) {
  const setup=()=>getPlanner();
  const put=state=>api(origin,'planner','PUT',state,plannerCookie);
  const control=(method,body,cookie=plannerCookie)=>api(origin,'guest-wifi?device='+kitchen.deviceId,method,body,cookie);
  const read=(device,expected=device.deviceId)=>api(origin,'guest-wifi?expected='+expected,'GET',undefined,device.deviceCookie);
  const network={ssid:'Visitors',security:'WPA',password:'fixture-only-secret'};
  const old=await setup();
  const profile=old.displays.find(p=>p.id==='default');
  const view={...slotView(newWidget('guestwifi')),id:'view-guest',name:'Guests'};
  assert.equal((await put({...old,displays:old.displays.map(p=>p.id===profile.id
    ? {...p,views:[view.id],customViews:[...(p.customViews||[]),view]} : p)})).status,200);
  assert.equal((await control('POST',{...network,password:'short'})).status,400);
  assert.equal((await control('POST',network)).status,200);
  assert.deepEqual(await (await control('GET')).json(),{configured:true});
  assert.deepEqual(await (await read(kitchen)).json(),{network});
  assert.deepEqual(await (await read(ipad)).json(),{});
  assert.equal((await read(ipad,kitchen.deviceId)).status,403);
  assert.equal((await control('POST',network,ipad.deviceCookie)).status,401);
  assert.ok(!JSON.stringify(await setup()).includes(network.password));
  assert.ok(!JSON.stringify(await (await api(origin,'display-preview?device='+kitchen.deviceId,'GET',undefined,plannerCookie)).json()).includes(network.password));
  assert.ok(!db.prepare('SELECT sealed FROM guest_networks WHERE device=?').get(kitchen.deviceId).sealed.includes(network.password));
  assert.equal((await put({...await setup(),displays:old.displays})).status,200);
  assert.deepEqual(await (await read(kitchen)).json(),{});
  assert.deepEqual(await (await control('DELETE')).json(),{configured:false});
}
