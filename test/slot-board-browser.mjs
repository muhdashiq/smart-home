import assert from 'node:assert/strict';

export async function testSlotBoards({ browserCommand,command,evaluate,waitFor,origin }) {
  const {browserContextId} = await browserCommand('Target.createBrowserContext');
  try {
    const {targetId} = await browserCommand('Target.createTarget',{url:'about:blank',browserContextId});
    const {sessionId} = await browserCommand('Target.attachToTarget',{targetId,flatten:true});
    const send = (cmd,params={})=>command(cmd,params,sessionId);
    const read = expression=>evaluate(expression,sessionId);
    const until = (expression,label)=>waitFor(()=>read(expression),label);
    const button = label=>`Array.from(document.querySelectorAll('button')).find(el=>el.textContent.trim()===${JSON.stringify(label)} && !el.disabled)`;
    async function click(label) {
      await until(`Boolean(${button(label)})`,label);
      await read(button(label)+'.click()');
    }
    await send('Page.navigate',{url:origin+'/planner/'});
    await until("document.querySelector('input[name=code]')!==null",'unlock');
    await read("document.querySelector('input[name=code]').value='TEST-PLANNER'; document.querySelector('.unlock button').click()");
    await click('Displays');
    await click('Board layouts');
    await click('Add display');
    await until("!!document.querySelector('input[name=displayName]')",'profile');
    await read(`const name=document.querySelector('input[name=displayName]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(name,'Handoff layout test');name.dispatchEvent(new Event('input',{bubbles:true}));`);
    await click('Choose layouts');
    await read("Array.from(document.querySelectorAll('.layout-cards button')).find(el=>el.querySelector('strong').textContent==='Kitchen').click()");
    await click('Add 1 layout');
    await click('Choose widget');
    await click('Categories');
    await until("document.querySelector('.library-browse')?.textContent.includes('Meal plan')",'catalog categories');
    await click('Collections');
    await read("Array.from(document.querySelectorAll('.library-item')).find(el=>el.textContent.startsWith('Kitchen essentials')).click()");
    await read("Array.from(document.querySelectorAll('.library-item')).find(el=>el.querySelector('strong').textContent==='Calendar').click()");
    await click('Install in this profile');
    await click('Add to Kitchen · block 1');
    await click('Suggested fill');
    assert.equal(await read("document.querySelector('.slot-toolbar strong').textContent"),'5 of 5 filled');
    await click('portrait');
    assert.equal(await read("document.querySelector('.slot-toolbar strong').textContent"),'6 of 6 filled');
    await read("document.querySelector('[aria-label=\"Include Family hub in rotation\"]').click()");
    await click('Save display');
    await until("!document.querySelector('.display-editor')",'published display profile');
    const saved = await read("fetch('/api/household/planner').then(r=>r.json()).then(s=>s.displays.find(d=>d.id==='handoff-layout-test'))");
    assert.equal(saved.widgetLibrary.calendar,'1.0.0');
    assert.equal(saved.customViews[0].widgets.length,11);
    await send('Page.navigate',{url:origin+'/?display=handoff-layout-test&preview=1'});
    await until("document.querySelectorAll('.authored-landscape > .widget-slot').length===5",'published landscape layout');
    await send('Emulation.setDeviceMetricsOverride',{width:820,height:1180,deviceScaleFactor:1,mobile:false});
    await until("document.querySelectorAll('.authored-portrait > .widget-slot').length===6",'saved portrait adaptation');
    assert.ok(await read("Array.from(document.querySelectorAll('.authored-portrait > .widget-slot')).every(el=>el.getBoundingClientRect().width>0)"));
    await send('Page.navigate',{url:origin+'/planner/'});
    await click('Household');
    await until("Array.from(document.querySelectorAll('button')).some(el=>el.querySelector('strong')?.textContent==='Widget library')",'household library link');
    await read("Array.from(document.querySelectorAll('button')).find(el=>el.querySelector('strong')?.textContent==='Widget library').click()");
    await read("const picker=document.querySelector('.library-profile select');picker.value='handoff-layout-test';picker.dispatchEvent(new Event('change',{bubbles:true}));");
    await click('Browse widgets');
    await click('Installed');
    await until("document.querySelector('.library-browse')?.textContent.includes('Calendar')",'previously installed calendar');
    await click('Discover');
    await read("document.querySelector('[data-widget-type=note]').click()");
    await click('Choose a board');
    await click('Add widget to board');
    await until("document.querySelector('.library-profile [role=status]')?.textContent.includes('Added to')",'library insertion');
    assert.equal(await read("fetch('/api/household/planner').then(r=>r.json()).then(s=>s.displays.find(d=>d.id==='handoff-layout-test').familyTiles?.some(t=>t.type==='note') || s.displays.find(d=>d.id==='handoff-layout-test').customViews.some(v=>v.name==='Note board'))"),true);
    console.log('Verified a published Kitchen board, both display orientations, installed packages, compatible collection fills and adding a widget from Household.');
  } finally {
    await browserCommand('Target.disposeBrowserContext',{browserContextId});
  }
}
