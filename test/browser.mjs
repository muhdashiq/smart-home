import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { testSlotBoards } from './slot-board-browser.mjs';
import { testV1WidgetJourney } from './v1-widgets-browser.mjs';
import { testScreenGallery } from './screen-gallery-browser.mjs';
import { testCompanionInstall } from './companion-install-browser.mjs';
import { testResponsiveInputs } from './responsive-inputs-browser.mjs';
import { testStartup } from './startup-browser.mjs';
import { testPrepare } from './prepare-browser.mjs';
import { testTvPairingRecovery } from './tv-pairing-recovery-browser.mjs';

const installOnly = process.argv[2] === '--companion-install';
const startupOnly = process.argv[2] === '--startup';
const publicOrigin = (installOnly || startupOnly) && process.argv[3] ? new URL(process.argv[3]).origin : undefined;
const server = publicOrigin ? undefined : spawn(process.execPath, [new URL('./worker.mjs', import.meta.url).pathname, 'serve'], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
const profile = mkdtempSync(join(tmpdir(), 'home-display-test-'));
const executable = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const chrome = spawn(executable, [
  '--headless', '--no-first-run', '--disable-background-networking', '--disable-component-update',
  '--remote-debugging-pipe', '--user-data-dir=' + profile, 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
const chromeClosed = new Promise(resolve => chrome.once('close', resolve));
let failureContext;
let chromeError;
chrome.once('error', error => { chromeError = error; });

async function waitFor(fn, label) {
  for (let index = 0; index < 150; index++) {
    if (chromeError) throw chromeError;
    const value = await fn();
    if (value) return value;
    await sleep(100);
  }
  throw new Error('Timed out waiting for ' + label + (failureContext ? ' · ' + await failureContext().catch(()=>'page unavailable') : ''));
}

async function testBrowser() {
  let output = '';
  server?.stdout.on('data', (chunk) => { output += chunk; });
  const port = !publicOrigin && (await waitFor(() => /Browser server: (\d+)/.exec(output), 'test server'))[1];
  const origin = publicOrigin || 'http://127.0.0.1:' + port;
  const pending = new Map();
  const events = new EventEmitter();
  let sequence = 0;
  let pageSession;
  let buffer = '';
  // Chrome exposes PWA automation only through its local debugging pipe.
  chrome.stdio[4].setEncoding('utf8');
  chrome.stdio[4].on('data', chunk => {
    buffer += chunk;
    let boundary;
    while ((boundary = buffer.indexOf('\0')) !== -1) {
      const message = JSON.parse(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 1);
      const callback = pending.get(message.id);
      if (callback) {
        pending.delete(message.id);
        callback(message);
      } else if (message.sessionId === pageSession && message.method) {
        events.emit(message.method, message.params);
      }
    }
  });
  function command(method, params = {}, sessionId = pageSession) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, message => message.error ? reject(new Error(method + ': ' + message.error.message)) : resolve(message.result));
      chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId: sessionId || undefined }) + '\0');
    });
  }
  const { targetInfos } = await command('Target.getTargets');
  const targetId = targetInfos.find(target => target.type === 'page').targetId;
  pageSession = (await command('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  const browserCommand = (method, params) => command(method, params, null);
  async function evaluate(expression, sessionId) {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (result.exceptionDetails) throw new Error(result.result.description);
    return result.result.value;
  }

  if (process.argv[2] === '--slot-boards') return testSlotBoards({ browserCommand,command,evaluate,waitFor,origin });

  if (!publicOrigin) failureContext = () => evaluate("location.pathname + location.hash + ' · ' + (document.body?.innerText || '').slice(0,600)");
  if (process.argv[2] === '--v1-widgets') return testV1WidgetJourney({ command, evaluate, waitFor, origin });
  if (process.argv[2] === '--screen-gallery') return testScreenGallery({ command, evaluate, waitFor, origin });

  const runTvPairingRecovery = () => testTvPairingRecovery({ browserCommand, command, evaluate, waitFor, origin });
  if (process.argv[2] === '--tv-pairing-recovery') return runTvPairingRecovery();

  if (!installOnly) await testStartup({ command, events, evaluate, waitFor, origin });
  if (startupOnly) return;

  await testCompanionInstall({ command, browserCommand, evaluate, waitFor, origin, server });
  if (installOnly) return;
  await testScreenGallery({ command, evaluate, waitFor, origin });

  await command('Page.navigate', { url: origin + '/?widget-preview=1' });
  await waitFor(() => evaluate("document.querySelectorAll('.widget-slot .clock-card').length === 7"), 'sample clock in every published size');
  await evaluate("document.querySelector('input[type=checkbox]').click()");
  await waitFor(() => evaluate("document.body.textContent.includes('This widget is unavailable.')"), 'isolated tile failure');
  assert.equal(await evaluate("document.querySelectorAll('.widget-slot .clock-card').length"), 6);
  await evaluate("document.querySelector('input[type=checkbox]').click()");
  await evaluate("Array.from(document.querySelectorAll('button')).find(button => button.textContent === 'Retry widget').click()");
  await waitFor(() => evaluate("document.querySelectorAll('.widget-slot .clock-card').length === 7"), 'tile retry');
  for (const [type, selector, count] of [['current', '.current-card', 8], ['forecast', '.forecast-card', 7],
    ['todo', '.due-board li', 8], ['photos', '.photo-frame img', 9]]) {
    await evaluate(`document.querySelector('select').value = ${JSON.stringify(type)};
      document.querySelector('select').dispatchEvent(new Event('change', { bubbles: true }))`);
    await waitFor(() => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length === ${count}`), type + ' preview');
  }
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(entry => entry.name.includes('/api/household') || entry.name.includes('open-meteo.com'))"), false);
  console.log('Preview passed for all widget sizes, synthetic data, isolated renderer failure and retry.');
  const pairStart = await fetch(origin + '/api/household/pair-start', { method: 'POST', headers: { Origin: origin } });
  const pairing = await pairStart.json();
  assert.equal(pairStart.status, 200);
  await command('Page.navigate', { url: origin + '/planner#pair=' + pairing.id });
  await waitFor(() => evaluate("document.querySelector('input[name=code]') !== null"), 'Planner unlock');
  await evaluate("document.querySelector('.comp-entry-options .theme-picker summary').click(); document.querySelector('.comp-entry-options .theme-picker input[value=ocean]').click()");
  assert.equal(await evaluate("getComputedStyle(document.documentElement).backgroundColor"), 'rgb(14, 26, 43)');
  await evaluate("document.querySelector('input[name=code]').value = 'TEST-PLANNER'; document.querySelector('.unlock button').click()");
  await waitFor(() => evaluate("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Continue · choose layout' && !b.disabled)"), 'the recognized display setup');
  assert.equal(await evaluate("document.querySelector('.comp-nav button[aria-current]').textContent"), 'Displays');
  await evaluate(`const input = document.querySelector('input[placeholder="Kitchen TV"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Browser Test Display');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.form.requestSubmit();`);
  await waitFor(() => evaluate("!!Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Approve device')"), 'layout approval');
  await evaluate("Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Approve device').click()");
  await waitFor(() => evaluate("document.querySelector('.device-record strong')?.textContent.trim() === 'Browser Test Display'"), 'the new device listing');
  const click = (label) => evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent === ${JSON.stringify(label)})?.click()`);
  const fill = (selector, value) => evaluate(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    const isSelect = input instanceof HTMLSelectElement;
    const prototype = isSelect ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event(isSelect ? 'change' : 'input', { bubbles: true }));
  })()`);
  const clickSelector = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const openProfileSettings = () => evaluate("document.querySelector('details.profile-settings:not([open]) > summary')?.click()");
  async function chooseLayout(name) {
    await click('Choose layouts');
    await evaluate(`Array.from(document.querySelectorAll('.layout-cards button')).find(el=>el.querySelector('strong').textContent===${JSON.stringify(name)}).click()`);
    await click('Add 1 layout');
  }
  async function fillBlock(number, type, viewName) {
    await clickSelector('.slot-grid button[aria-label^="Block '+number+' ·"]');
    await click('Choose widget');
    await clickSelector('button[data-widget-type="'+type+'"]');
    await click('Add to '+viewName+' · block '+number);
  }
  const toggleDefault = () => clickSelector('[aria-label="Include Family hub in rotation"]');
  await clickSelector('.device-list-row');
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-boards button'))"), 'paired device board');
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 350, deviceScaleFactor: 1, mobile: true });
  await clickSelector('button[aria-label="Device settings"]');
  const longRoom = 'R'.repeat(60);
  await evaluate("Array.from(document.querySelectorAll('.phone-setting-row button')).find(b => b.querySelector('strong')?.textContent === 'Room').click()");
  await fill('.phone-setting-row form input', longRoom);
  await clickSelector('.phone-setting-row form button:not([type=button])');
  await waitFor(() => evaluate(`document.querySelector('.phone-settings')?.textContent.includes(${JSON.stringify(longRoom)}) && !document.querySelector('.phone-setting-row form')`), 'saved long room');
  assert.ok(await evaluate('document.documentElement.scrollWidth <= 321'), 'Saved room fits the settings screen');
  await clickSelector('button[aria-label="Back to display"]');
  assert.ok(await evaluate(`document.querySelector('.device-detail-name').textContent.includes(${JSON.stringify(longRoom)})`));
  assert.ok(await evaluate('document.documentElement.scrollWidth <= 321'), 'Saved room fits display details');
  await command('Emulation.clearDeviceMetricsOverride');
  await clickSelector('.device-boards button');
  await waitFor(() => evaluate("Boolean(document.querySelector('.spatial-map'))"), 'spatial board editor');
  await click('Paper');
  await clickSelector('.spatial-bar button:first-child');
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-boards button'))"), 'return to the paired device on Cancel');
  await clickSelector('.device-boards button');
  await waitFor(() => evaluate("document.querySelector('.spatial-styles [aria-pressed=true]')?.textContent === 'Clean'"), 'discarded Family hub edit');
  await click('Paper');
  await clickSelector('.spatial-bar button:last-child');
  await waitFor(() => evaluate("document.querySelector('.device-preview iframe')?.contentDocument?.querySelector('.hub-groceries')?.dataset.variant === 'Paper'"), 'saved Family hub style on the paired preview');
  await click('Household');
  await click('Our home ⌄');
  await click('Account');
  // Replace the consent page at Chrome's network boundary. The application still starts
  // authorization, navigates back with state, and exchanges the code through the Worker.
  let consentingName;
  await command('Fetch.enable', { patterns: [{ urlPattern: 'https://app.todoist.com/oauth/authorize*' }] });
  events.on('Fetch.requestPaused', ({ requestId, request }) => {
    const authorize = new URL(request.url);
    const callback = new URL(authorize.searchParams.get('redirect_uri'));
    callback.searchParams.set('state', authorize.searchParams.get('state'));
    callback.searchParams.set('code', consentingName);
    void command('Fetch.fulfillRequest', { requestId, responseCode: 302, responseHeaders: [{ name: 'Location', value: callback.href }] });
  });
  for (const name of ['Personal', 'Work']) {
    consentingName = name;
    await waitFor(() => evaluate("Boolean(document.querySelector('input[placeholder=\"Personal or work\"]'))"), 'Todoist connection form');
    await fill('input[placeholder="Personal or work"]', name);
    await click('Connect Todoist account');
    await waitFor(() => evaluate(`document.body.textContent.includes(${JSON.stringify(name + ' is connected.')})`), name + ' consent callback');
  }
  await command('Fetch.disable');
  assert.equal(await evaluate("document.querySelector('.planner-section .theme-picker input:checked').value"), 'ocean');
  assert.equal(await evaluate("getComputedStyle(document.documentElement).backgroundColor"), 'rgb(14, 26, 43)');
  await click('Displays');
  await click('Board layouts');
  await click('Add display');
  await waitFor(() => evaluate("Boolean(document.querySelector('.display-editor input'))"), 'display profile editor');
  await fill('input[name=displayName]', 'Night Test');
  await openProfileSettings();
  await fill('.display-editor input[placeholder="Household default"]', 'UTC');
  await fill('select:has(option[value="24"])', '24');
  await chooseLayout('Kitchen');
  await fillBlock(1,'clock','Kitchen');
  await evaluate("Array.from(document.querySelectorAll('.display-editor label')).find(label => label.textContent.trim() === 'Show date').querySelector('input').click()");
  const longBoard = 'B'.repeat(60);
  await fill('input[name=viewName]', longBoard);
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 350, deviceScaleFactor: 1, mobile: true });
  await clickSelector('.slot-grid button[aria-label^="Block 2 ·"]');
  await click('Choose widget');
  await waitFor(() => evaluate(`document.querySelector('.ws-add')?.textContent === 'Add to ' + ${JSON.stringify(longBoard)} + ' · block 2'`), 'long board name in widget picker');
  assert.ok(await evaluate("Array.from(document.querySelectorAll('.widget-picker, .ws-picker-sheet, .ws-add')).every(el => el.scrollWidth <= el.clientWidth + 1)"), 'Long board name fits its sheet and Add button');
  await fill('input[aria-label="Search widgets"]', 'no such result');
  assert.equal(await evaluate("document.querySelectorAll('button[data-widget-type]').length"), 0);
  await click('Clear search');
  assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), 'Search widgets');
  await fill('input[aria-label="Search widgets"]', 'temperature');
  assert.ok(await evaluate("Boolean(document.querySelector('button[data-widget-type=current]'))"));
  await clickSelector('button[data-widget-type=current]');
  await click('Add to ' + longBoard + ' · block 2');
  await fill('input[name=viewName]', 'View 1');
  await command('Emulation.clearDeviceMetricsOverride');
  for (const [index,type] of ['forecast', 'todo', 'photos'].entries()) await fillBlock(index+3, type, 'View 1');
  await click('Preview draft');
  const previewFrame = 'iframe[title="Draft display preview"]';
  await waitFor(() => evaluate(`document.querySelector('${previewFrame}')?.contentDocument?.querySelectorAll('.widget-slot').length === 5`), 'authored slot preview');
  assert.equal(await evaluate(`document.querySelector('${previewFrame}').contentWindow.innerWidth`), 1920);
  assert.equal(await evaluate(`document.querySelector('${previewFrame}').contentDocument.querySelectorAll('.widget-slot').length`), 5);
  await click('Back to view');
  await waitFor(() => evaluate("!!document.querySelector('.slot-editor')"), 'return to slot editor');
  await toggleDefault();
  await evaluate("document.querySelector('.sleep-settings input[type=checkbox]').click()");
  const wallTime = (offset) => new Date(Date.now() + offset * 60_000).toISOString().slice(11, 16);
  await fill('.sleep-settings input[type=time]', wallTime(-5));
  await fill('.sleep-settings .form-grid label:nth-child(2) input', wallTime(60));
  await fill('.sleep-settings select', 'amber');
  // Advance the saved revision while the editor is open, as another editor could do.
  assert.equal(await evaluate(`fetch('/api/household/planner').then(r => r.json()).then(state =>
    fetch('/api/household/planner', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state) })
  ).then(r => r.status)`), 200);
  await click('Save display');
  await waitFor(() => evaluate("document.body.textContent.includes('another device') && !document.querySelector('.display-editor button[type=submit]').disabled"), 'editable draft after save conflict');
  assert.equal(await evaluate("document.querySelector('[name=displayName]').value"), 'Night Test');
  await click('Save display');
  await waitFor(() => evaluate("!document.querySelector('.display-editor') && document.body.textContent.includes('Night Test')"), 'saved sleep profile');
  await click('Paired displays');
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-list-row'))"), 'paired device list');
  await click('Select');
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-record input'))"), 'device selection');
  await evaluate("document.querySelector('.device-record input').click()");
  await fill('.device-actions select', 'night-test');
  await click('Assign profile');
  await waitFor(() => evaluate("document.querySelector('.device-record small')?.textContent.includes('Night Test')"), 'remote profile assignment');
  await fill('.device-actions form input', 'Dinner is ready');
  await click('Send message');
  await waitFor(() => evaluate("document.querySelector('.device-action-status')?.textContent.includes('Display message · pending')"), 'queued message');

  const poll = await fetch(origin + '/api/household/pair-poll', { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(pairing) });
  const cookie = poll.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(origin + '/api/household/display', { headers: { Cookie: cookie } })).status, 200);
  await command('Network.setCookie', {
    url: origin + '/api/household',
    name: 'home_display_display',
    value: cookie.split('=')[1],
    path: '/api/household',
  });
  await command('Page.bringToFront');
  await command('Page.navigate', { url: origin + '/' });
  await waitFor(() => evaluate("Boolean(document.querySelector('.sleep-display .sleep-clock'))"), 'scheduled sleep display');
  assert.match(await evaluate("document.querySelector('.sleep-clock time').textContent"), /^\d{1,2}:\d{2}$/);
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.sleep-clock')).color"), 'rgb(228, 163, 77)');
  const deviceId = pairing.id.split('.')[0];
  const remoteAction = async (kind, value) => evaluate(`fetch('/api/household/devices', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(${JSON.stringify({ type: 'action', ids: [deviceId], kind, value, minutes: 30 })}),
  }).then(response => response.status)`);
  assert.equal(await remoteAction('mode', 'wake'), 200);
  await waitFor(() => evaluate("document.querySelector('.display-notice')?.textContent === 'Dinner is ready'"), 'wake override and message');
  await waitFor(() => evaluate("document.querySelectorAll('.widget-slot').length === 5"), 'five widgets on the assigned custom view');
  assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.custom-view h1, .custom-view h2'), el => el.textContent.trim())"),
    ['View 1', 'Clock', 'Current weather · Bengaluru', 'Upcoming weather', 'Tasks due', 'Photo frame']);
  assert.equal(await evaluate("document.querySelector('.widget-slot .clock-card .date-label') === null"), true);
  const fullscreenLabel = () => evaluate("document.querySelector('.display-controls button')?.textContent");
  async function clickFullscreen() {
    await evaluate("document.querySelector('.display-controls button').scrollIntoView({ block: 'center' })");
    const { x, y } = await evaluate(`(() => {
      const rect = document.querySelector('.display-controls button').getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()`);
    const hit = await evaluate(`document.elementFromPoint(${x}, ${y}) === document.querySelector('.display-controls button')`);
    assert.ok(hit, 'Fullscreen button should be clickable');
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  await waitFor(async () => await fullscreenLabel() === 'Full screen', 'fullscreen button');
  await clickFullscreen();
  await waitFor(async () => {
    const error = await evaluate("document.querySelector('.display-controls [role=status]')?.textContent");
    assert.equal(error, undefined, 'Chrome should accept the fullscreen request');
    return await fullscreenLabel() === 'Exit full screen';
  }, 'fullscreen entry');
  assert.equal(await evaluate('document.fullscreenElement === document.documentElement'), true);
  await clickFullscreen();
  await waitFor(async () => await fullscreenLabel() === 'Full screen', 'fullscreen exit');
  assert.equal(await evaluate('document.fullscreenElement === null'), true);
  await clickFullscreen();
  await waitFor(async () => await fullscreenLabel() === 'Exit full screen', 'fullscreen re-entry');
  await evaluate('document.exitFullscreen()');
  await waitFor(async () => await fullscreenLabel() === 'Full screen', 'label after external exit');
  await evaluate('window.reloadTestMarker = true');
  assert.equal(await remoteAction('reload', ''), 200);
  await waitFor(() => evaluate("!window.reloadTestMarker && document.querySelector('.display-notice')?.textContent === 'Dinner is ready'"), 'remote reload');
  assert.equal(await evaluate('window.location.search'), '');
  await waitFor(() => evaluate(`fetch('/api/household/devices').then(response => response.json()).then(({ devices }) =>
    devices.find(({ id }) => id === ${JSON.stringify(deviceId)}).actions.some(({ kind, status }) => kind === 'reload' && status === 'applied'))`),
  'the reloaded display acknowledging the action');
  await command('Page.navigate', { url: origin + '/planner/#displays' });
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-record button'))"), 'device list');
  await click('Board layouts');
  await waitFor(() => evaluate("Boolean(document.querySelector('.managed-displays'))"), 'display profiles');

  // Keep the paired dashboard open while Planner saves edits in the parent page.
  const openDisplay = (id, path) => evaluate(`(() => {
    const frame = document.createElement('iframe');
    frame.id = ${JSON.stringify(id)};
    frame.src = ${JSON.stringify(path)};
    frame.width = '1024';
    frame.height = '768';
    document.body.appendChild(frame);
  })()`);
  const frameDocument = id => `document.getElementById(${JSON.stringify(id)}).contentDocument`;
  const paired = frameDocument('paired');
  await openDisplay('paired', '/');
  await waitFor(() => evaluate(`${paired}.querySelector('.custom-view h1')?.textContent === 'View 1'`), 'paired dashboard');
  await evaluate(`${paired}.documentElement.dataset.openSession = 'paired'`);

  await click('Add display');
  await fill('input[name=displayName]', 'Hall');
  await openProfileSettings();
  await evaluate("document.querySelector('.display-editor .theme-picker summary').click(); document.querySelector('.display-editor input[value=sky]').click()");
  await chooseLayout('Kitchen');
  await fill('input[name=viewName]', 'Hall clock');
  await fillBlock(1,'clock','Hall clock');
  const connected = await evaluate("fetch('/api/household/todoist-accounts').then(r => r.json()).then(data => data.accounts)");
  for (const [index, account] of connected.entries()) {
    await fillBlock(index+2, 'todo', 'Hall clock');
    await fill('.slot-controls select:has(option[value="'+account.id+'"])',account.id);
  }

  const moveWithKeyboard = async label => {
    await evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    await evaluate(`Array.from(document.querySelectorAll('button')).find(button => button.textContent.trim() === ${JSON.stringify(label)} && !button.disabled).focus()`);
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
    await command('Input.dispatchKeyEvent', { ...enter, type: 'keyDown', text: '\r', unmodifiedText: '\r' });
    await command('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' });
  };
  await moveWithKeyboard('Clear block');
  await waitFor(() => evaluate("document.querySelector('.slot-grid button[aria-pressed=true]')?.getAttribute('aria-label').endsWith('Empty')"), 'keyboard cleared selected block');
  await moveWithKeyboard('Undo');
  const privateReads = () => evaluate("performance.getEntriesByType('resource').filter(entry => entry.name.includes('/widget-tasks')).length");
  const readsBeforePreview = await privateReads();
  await click('Preview draft');
  await waitFor(() => evaluate(`document.querySelector('${previewFrame}')?.contentDocument?.querySelectorAll('.due-board li').length >= 2`), 'synthetic draft task samples');
  assert.equal(await evaluate(`document.querySelector('${previewFrame}').contentDocument.body.textContent.includes('Personal task')`), false);
  assert.deepEqual(await evaluate(`Array.from(document.querySelector('${previewFrame}').contentDocument.querySelectorAll('.due-board h2'), h => h.textContent)`), connected.map(account => account.name));
  assert.equal(await privateReads(), readsBeforePreview);
  await click('Back to view');
  await toggleDefault();
  await click('Save display');
  await waitFor(() => evaluate("!document.querySelector('.display-editor') && !!document.querySelector('input[aria-label=\"Hall link\"]')"), 'saved Hall profile');
  const hall = frameDocument('hall');
  await openDisplay('hall', '/?display=hall&preview=1');
  const hallLayout = `${hall}.querySelector('.custom-view h1')?.textContent === 'Hall clock'
    && Boolean(${hall}.querySelector('.authored-landscape .size-L .clock-card'))`;
  await waitFor(() => evaluate(hallLayout), 'independent Hall layout');
  await waitFor(() => evaluate(`Array.from(${hall}.querySelectorAll('.due-board li strong'), el => el.textContent).join(',') === 'Personal task,Work task'`), 'two separate account feeds');


  // Exercise a discarded, full-capacity edit on the phone layout.
  const savedPlanner = () => evaluate("fetch('/api/household/planner').then(r => r.json()).then(state => state.displays)");
  const savedProfiles = await savedPlanner();
  await evaluate("document.querySelector('input[aria-label=\"Default display link\"]').closest('.record').querySelector('button').click()");
  await chooseLayout('Ambient');
  await click('Cancel');
  assert.deepEqual(await savedPlanner(), savedProfiles, 'Opening and cancelling a profile preserves its stored shape');
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await click('Add display');
  await fill('input[name=displayName]', 'Discard this draft');
  await chooseLayout('Tiles');
  await click('Suggested fill');
  assert.equal(await evaluate("document.querySelectorAll('.slot-grid button').length"), 14);
  assert.ok(await evaluate("Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Suggested fill').disabled"));
  assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
  await click('Preview draft');
  await fill('select[aria-label="Target screen"]', '2');
  await waitFor(() => evaluate(`document.querySelector('${previewFrame}')?.contentWindow.innerWidth === 390`), 'phone-sized preview');
  await click('Back to view');
  await click('Cancel');
  assert.deepEqual(await savedPlanner(), savedProfiles, 'Cancelling the previewed draft preserves all saved profiles');
  await command('Emulation.clearDeviceMetricsOverride');

  await evaluate("Array.from(document.querySelectorAll('.managed-displays .record')).find(row => row.querySelector('h3').textContent === 'Night Test').querySelector('button').click()");
  await chooseLayout('Ambient');
  await click('Suggested fill');
  await fill('input[name=viewName]', 'Bedside clock');
  await openProfileSettings();
  await fill('.display-editor select:has(option[value="25"])', '10');
  await evaluate("document.querySelector('button[aria-label=\"Move Bedside clock earlier\"]').click()");
  await click('Save display');
  const headingIs = name => evaluate(`${paired}.querySelector('.custom-view h1')?.textContent === ${JSON.stringify(name)}`);
  await waitFor(() => headingIs('Bedside clock'), 'new first view on the open paired screen');
  await waitFor(() => headingIs('View 1'), 'rotation to the five-widget view');
  assert.equal(await evaluate(`${paired}.documentElement.dataset.openSession`), 'paired');
  assert.equal(await evaluate(hallLayout), true);
  // Exercise both sides of the layout breakpoint on the actual rendered cards.
  for (const width of [768, 1920, 390]) {
    await evaluate(`document.getElementById('paired').width = '${width}'`);
    const overflow = await evaluate(`Array.from(${paired}.querySelectorAll('.widget-slot .panel'))
      .filter(panel => panel.scrollWidth > panel.clientWidth + 1)
      .map(panel => panel.className)`);
    assert.deepEqual(overflow, [], 'Widget content at ' + width + 'px');
  }

  for (const id of ['paired', 'hall']) {
    await evaluate(`${frameDocument(id)}.location.reload()`);
  }
  await waitFor(() => headingIs('Bedside clock'), 'saved rotation order after reload');
  await waitFor(() => evaluate(hallLayout), 'saved Hall layout after reload');
  assert.equal(await evaluate(`getComputedStyle(${hall}.documentElement).backgroundColor`), 'rgb(220, 230, 242)');
  assert.equal(await evaluate(`getComputedStyle(${paired}.documentElement).backgroundColor`), 'rgb(230, 234, 227)');
  const retiredWrite = await evaluate(`fetch('/api/household/planner').then(r=>r.json()).then(state=>{
    const profile=state.displays.find(p=>p.id==='hall');
    profile.views=['today'];
    return fetch('/api/household/planner',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(state)}).then(r=>r.status);
  })`);
  assert.equal(retiredWrite,400,'A retired Today board cannot replace a saved Handoff board');
  assert.equal(await evaluate(hallLayout),true);
  console.log('Chrome passed live slot editing, board reordering and rotation, independent saved displays, and rejection of retired board types.');

  await click('Paired displays');
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-list-row'))"), 'device list after layout review');
  await clickSelector('button[aria-label="Open Browser Test Display"]');
  await waitFor(() => evaluate("document.querySelector('.device-detail-name h1')?.textContent === 'Browser Test Display'"), 'display detail');
  assert.equal(await evaluate("document.querySelectorAll('.device-quick-controls button').length"), 4);
  assert.equal(await evaluate("document.querySelectorAll('.device-boards button').length"), 2);
  await click('Next board');
  await waitFor(() => evaluate("!!document.querySelector('.device-preview iframe')?.contentDocument?.querySelector('.custom-view h1')"), 'remote board change in live device preview');
  await clickSelector('.device-toolbar button[aria-label="Device settings"]');
  await evaluate('window.confirm = () => true');
  await click('Remove display');
  await waitFor(() => evaluate("document.body.textContent.includes('Browser Test Display was removed.') && !document.querySelector('.device-record')"), 'device removal');
  assert.equal((await fetch(origin + '/api/household/display', { headers: { Cookie: cookie } })).status, 401);
  console.log('Chrome passed pairing, sleep scheduling and colors, remote assignment, wake and message actions, reload acknowledgement, fullscreen, and removal.');
  await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await command('Page.navigate', {url: origin + '/planner?journey=membership#people'});
  await waitFor(() => evaluate("document.querySelector('#section-title')?.textContent === 'Family'"), 'household people');
  await click('Add person');
  await fill('input[name=name]', 'Mobile member');
  await click('Save');
  await waitFor(() => evaluate("document.querySelector('.record h3')?.textContent === 'Mobile member'"), 'new family member');
  await click('Account');
  const person = await evaluate("document.querySelector('.planner-user select option:last-child').value");
  await fill('.planner-user select', person);
  await evaluate("document.querySelector('.planner-section details.edit-form summary').click()");
  await click('Create my member code');
  await waitFor(() => evaluate("Boolean(document.querySelector('input[readonly]'))"), 'member code issued');
  const memberCode = await evaluate("document.querySelector('input[readonly]').value");
  await click('I saved my code');
  await waitFor(() => evaluate("document.querySelector('.comp-subnav [aria-current]')?.textContent === 'Tasks' && !document.querySelector('.comp-account-tools')"), 'member sign-in');
  await click('New list');
  await fill('input[name=title]', 'Errands');
  await click('Create list');
  await waitFor(() => evaluate("document.querySelector('.planner-section select option:checked')?.textContent.includes('Errands')"), 'selected personal list');
  await click('Add task');
  await fill('input[name=title]', 'Parcel');
  await click('Save');
  const checkbox = 'input[aria-label="Complete Parcel"]';
  await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(checkbox) + '))'), 'new task');
  await evaluate('document.querySelector(' + JSON.stringify(checkbox) + ').click()');
  await waitFor(() => evaluate("document.body.textContent.includes('Completed (1)')"), 'completed parcel');
  await click('Completed (1)');
  assert.equal(await evaluate('document.querySelector(' + JSON.stringify(checkbox) + ').checked'), true);
  await evaluate('document.querySelector(' + JSON.stringify(checkbox) + ').click()');
  await waitFor(() => evaluate("document.body.textContent.includes('Completed (0)')"), 'reopened parcel');
  await click('Add task');
  await fill('input[name=title]', 'Monthly bill');
  await fill('input[name=due]', '2030-01-31');
  await fill('select[name=repeat]', 'monthly');
  await click('Save');
  const monthly = 'input[aria-label="Complete Monthly bill"]';
  await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(monthly) + '))'), 'monthly task');
  await evaluate('document.querySelector(' + JSON.stringify(monthly) + ').click()');
  const occurrence = 'input[aria-label^="Complete Monthly bill "]:checked';
  await waitFor(() => evaluate('Boolean(document.querySelector(' + JSON.stringify(occurrence) + '))'), 'completed monthly occurrence');
  await evaluate('document.querySelector(' + JSON.stringify(occurrence) + ').click()');
  await waitFor(() => evaluate("fetch('/api/household/planner').then(r => r.json()).then(s => { const t = s.tasks.find(t => t.title === 'Monthly bill'); return t.due === '2030-01-31' && t.history?.length === 0; })"), 'restored monthly due date');
  await evaluate('window.confirm = () => true');
  await click('Share with family');
  await waitFor(() => evaluate("document.querySelector('optgroup:last-child')?.textContent.includes('Errands')"), 'family sharing');
  await click('Content');
  await waitFor(() => evaluate("location.hash === '#content' && !!document.querySelector('.comp-data-row')"), 'Content landing');
  await clickSelector('button[aria-label="Private Errands"]');
  await waitFor(() => evaluate(`document.querySelector('button[aria-label="Private Errands"]')?.getAttribute('aria-pressed') === 'true'`), 'private list on Content');
  await clickSelector('button[aria-label="Shared Errands"]');
  await waitFor(() => evaluate(`document.querySelector('button[aria-label="Shared Errands"]')?.getAttribute('aria-pressed') === 'true'`), 'shared list on Content');
  await click('Household');
  await waitFor(() => evaluate("location.hash === '#household' && document.querySelector('.comp-person')?.textContent.includes('Mobile member')"), 'Household landing');
  assert.equal(await evaluate("!!document.querySelector('.comp-invite')"), false);
  await click('Our home ⌄');
  await click('Account');
  await click('Lock Planner');
  await waitFor(() => evaluate("Boolean(document.querySelector('.unlock'))"), 'locked planner');
  await evaluate("document.querySelector('.comp-signin details.edit-form summary').click()");
  await fill('.comp-signin details input[autocomplete=current-password]', memberCode);
  await click('Sign in with member code');
  await waitFor(() => evaluate("document.querySelector('.planner-user select')?.disabled && document.querySelector('.comp-subnav [aria-current]')?.textContent === 'Account'"), 'mobile member login');
  console.log('Chrome passed member enrollment, personal list creation, checking, reopening, sharing and member sign-in at phone width.');
  await click('Home');
  assert.equal(await evaluate("Array.from(document.querySelectorAll('.comp-nav button'), b => b.textContent).join(',')"), 'Home,Displays,Content,Household');
  assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
  await click('Add to list');
  await fill('input[name=title]', 'Milk for the shared board');
  await click('Save');
  await waitFor(() => evaluate("fetch('/api/household/display').then(r => r.json()).then(s => s.sharedItems?.some(i => i.title === 'Milk for the shared board'))"), 'Home quick add on shared board');
  await click('Home');
  await click('Add event');
  await fill('input[name=title]', 'Personal appointment');
  await fill('input[name=startAt]', '2030-01-18T18:00');
  assert.equal(await evaluate("document.querySelector('[name=visibility]').value"), 'private');
  await click('Save');
  await waitFor(() => evaluate("document.querySelector('.record-list')?.textContent.includes('Private · Only you')"), 'private member event');
  assert.equal(await evaluate("fetch('/api/household/display').then(r => r.text()).then(t => t.includes('Personal appointment'))"), false);
  await click('Edit');
  await fill('select[name=visibility]', 'shared');
  await evaluate("const share = document.querySelector('input[name=showOnDisplay]'); if (!share.checked) share.click()");
  await click('Save');
  await waitFor(() => evaluate("fetch('/api/household/display').then(r => r.json()).then(s => s.events.some(e => e.title === 'Personal appointment'))"), 'shared event on board');
  await command('Page.reload');
  await waitFor(() => evaluate("document.querySelector('.record-list')?.textContent.includes('Personal appointment')"), 'calendar route and event after reload');
  await click('Household');
  await click('Our home ⌄');
  await click('Account');
  console.log('Chrome passed mobile Companion quick actions, list sharing, private event isolation, sharing an event, and persistence.');
  await testPrepare({ command, evaluate, waitFor, origin, server, click, fill, clickSelector, moveWithKeyboard });
  await testResponsiveInputs({ command, evaluate, waitFor, origin, click, fill });
  await runTvPairingRecovery();
  await testSlotBoards({ browserCommand,command,evaluate,waitFor,origin });
}

try {
  await testBrowser();
} finally {
  chrome.kill();
  server?.kill();
  await chromeClosed;
  rmSync(profile, { recursive: true, force: true });
}
