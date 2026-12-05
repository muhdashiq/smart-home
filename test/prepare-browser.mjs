import assert from 'node:assert/strict';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';

export async function testPrepare({ command, evaluate, waitFor, origin, server, click, fill, clickSelector, moveWithKeyboard }) {
  const until = (expression, label) => waitFor(() => evaluate(expression), label);
  const section = title => until("document.querySelector('#section-title')?.textContent === " + JSON.stringify(title), title + ' section');
  const record = title => `Array.from(document.querySelectorAll('.record')).find(row => row.querySelector('h3')?.textContent === ${JSON.stringify(title)})`;
  const recordAction = (title, action) => evaluate(`Array.from(${record(title)}.querySelectorAll('button')).find(b => b.textContent === ${JSON.stringify(action)}).click()`);
  async function setOffline(offline) {
    const acknowledged = once(server, 'message');
    server.send({ offline });
    const [message] = await acknowledged;
    assert.deepEqual(message, { offline });
  }

  await command('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true });
  assert.equal(await evaluate("document.querySelector('a[href=\"/prepare/\"]').textContent.trim()"), 'Open Prepare');
  await clickSelector('a[href="/prepare/"]');
  await section('Tasks');
  assert.equal(await evaluate("location.pathname"), '/prepare/');
  assert.equal(await evaluate("document.querySelector('h1').textContent"), 'Prepare');
  assert.equal(await evaluate("document.documentElement.scrollWidth <= 360"), true);
  const { data, errors, url } = await command('Page.getAppManifest');
  assert.deepEqual(errors, []);
  const manifest = JSON.parse(data);
  assert.equal(manifest.name, 'Prepare');
  for (const key of ['start_url', 'id', 'scope']) assert.equal(new URL(manifest[key], url).href, origin + '/prepare/');
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    const response = await fetch(new URL(icon.src, url));
    assert.ok(response.ok);
    assert.equal(response.headers.get('content-type'), 'image/png');
  }
  const display = await (await fetch(origin + '/manifest.webmanifest')).json();
  assert.equal(display.id, '/');
  assert.equal(display.start_url, '/');
  await until("navigator.serviceWorker.controller !== null", 'scoped Prepare service worker control');
  assert.equal(await evaluate("navigator.serviceWorker.ready.then(r => r.scope)"), origin + '/prepare/');
  assert.equal(await evaluate("navigator.serviceWorker.getRegistration('/planner').then(r => r?.scope === location.origin + '/prepare/')"), false);
  assert.equal(await evaluate("caches.match('/planner').then(Boolean)"), false);

  // The preceding Planner journey signed in as a member. Use that session to create a private list in Prepare.
  await click('New list');
  await fill('input[name=title]', 'Private checklist');
  await click('Create list');
  await until("document.querySelector('option:checked') !== null && Array.from(document.querySelectorAll('option:checked')).some(o => o.textContent.includes('Private checklist'))", 'private list selected');
  await moveWithKeyboard('Add task');
  await until("document.activeElement.name === 'title'", 'keyboard focus on task name');
  await fill('input[name=title]', 'Bring charger');
  await click('Save');
  await until('Boolean(' + record('Bring charger') + ')', 'new task in Prepare');
  await until("document.activeElement.textContent === 'Add task'", 'focus returned after adding task');
  await recordAction('Bring charger', 'Edit');
  await until("document.activeElement.name === 'title'", 'keyboard focus on edited task name');
  await fill('input[name=title]', 'Bring spare charger');
  await click('Save');
  await until('Boolean(' + record('Bring spare charger') + ')', 'updated task');
  assert.equal(await evaluate("document.documentElement.scrollWidth <= 360"), true);
  if (process.env.PREPARE_SCREENSHOT) {
    const { data: screenshot } = await command('Page.captureScreenshot', { format: 'png' });
    writeFileSync(process.env.PREPARE_SCREENSHOT, Buffer.from(screenshot, 'base64'));
  }
  await clickSelector('input[aria-label="Complete Bring spare charger"]');
  await until("document.body.textContent.includes('Completed (1)')", 'task completion');
  await click('Completed (1)');
  await clickSelector('input[aria-label="Reopen Bring spare charger"]');
  await until('Boolean(' + record('Bring spare charger') + ')', 'task reopened');

  await click('Shopping');
  await section('Shopping');
  await click('Add item');
  await fill('input[name=title]', 'Buy apples');
  await click('Save');
  await until('Boolean(' + record('Buy apples') + ')', 'new shopping item');
  await recordAction('Buy apples', 'Mark bought');
  await until(`${record('Buy apples')}?.textContent.includes('Bought by')`, 'marked bought');
  await command('Page.reload', { ignoreCache: true });
  await section('Tasks');
  await click('Shopping');
  await section('Shopping');
  await until(`${record('Buy apples')}?.textContent.includes('Bought by')`, 'purchase persisted after reload');
  await evaluate("window.confirm = () => false");
  await recordAction('Buy apples', 'Remove');
  assert.ok(await evaluate('Boolean(' + record('Buy apples') + ')'));
  await evaluate("window.confirm = () => true");
  await recordAction('Buy apples', 'Remove');
  await until('!(' + record('Buy apples') + ')', 'confirmed shopping removal');

  // A fresh navigation cannot expose any authenticated item or cached API response while disconnected.
  await setOffline(true);
  try {
    await command('Page.navigate', { url: origin + '/prepare/?offline-check=1' });
    await until("document.querySelector('h1')?.textContent === 'Prepare is offline'", 'offline launch');
    assert.equal(await evaluate("document.body.textContent.includes('Bring spare charger')"), false);
    assert.equal(await evaluate("caches.match('/api/household/planner').then(Boolean)"), false);
  } finally {
    await setOffline(false);
  }
  await evaluate("Array.from(document.querySelectorAll('a,button')).find(el => el.textContent.trim() === 'Try again').click()");
  await section('Tasks');
  await evaluate("Array.from(document.querySelectorAll('summary')).find(el => el.textContent.trim() === 'Settings').click()");
  // Hold the authorized reload response until the lock request has completed.
  await evaluate(`(() => {
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...args) {
      if (method === 'GET' && url === '/api/household/planner') {
        XMLHttpRequest.prototype.open = open;
        this.addEventListener('load', event => {
          event.stopImmediatePropagation();
          window.releaseMemberReload = () => this.onload(event);
          window.reloadIncludedMemberList = JSON.parse(this.responseText).lists.some(list => list.title === 'Private checklist');
        }, { once: true });
      }
      return open.call(this, method, url, ...args);
    };
  })()`);
  await click('Reload household data');
  await until("window.reloadIncludedMemberList === true", 'authorized member reload held');
  await click('Lock Planner');
  await until("!!document.querySelector('.unlock')", 'locked Prepare');
  await evaluate("window.releaseMemberReload(); new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
  assert.ok(await evaluate("!!document.querySelector('.unlock') && !document.querySelector('#section-title')"), 'stale reload cannot restore access after lock');
  await fill('input[name=code]', 'TEST-PLANNER');
  await click('Unlock');
  await section('Tasks');
  assert.equal(await evaluate("document.body.textContent.includes('Private checklist')"), false);
  assert.equal(await evaluate("document.body.textContent.includes('Bring spare charger')"), false);
  console.log('Chrome passed the dedicated Prepare identity, 360px item workflows, member isolation, offline launch, and reconnection.');
}
