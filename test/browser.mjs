import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const server = spawn(process.execPath, [new URL('./worker.mjs', import.meta.url).pathname, 'serve'], { stdio: ['ignore', 'pipe', 'inherit'] });
const profile = mkdtempSync(join(tmpdir(), 'home-display-test-'));
const executable = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const chrome = spawn(executable, [
  '--headless', '--no-first-run', '--disable-background-networking', '--disable-component-update',
  '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' });
const chromeClosed = new Promise(resolve => chrome.once('close', resolve));
let chromeError;
chrome.once('error', error => { chromeError = error; });

async function waitFor(fn, label) {
  for (let index = 0; index < 150; index++) {
    if (chromeError) throw chromeError;
    const value = await fn();
    if (value) return value;
    await sleep(100);
  }
  throw new Error('Timed out waiting for ' + label);
}

let socket;
try {
  let output = '';
  server.stdout.on('data', (chunk) => { output += chunk; });
  const port = (await waitFor(() => /Browser server: (\d+)/.exec(output), 'test server'))[1];
  const origin = 'http://127.0.0.1:' + port;
  const debugPort = await waitFor(() => {
    try { return readFileSync(profile + '/DevToolsActivePort', 'utf8').split('\n')[0]; }
    catch { return null; }
  }, 'headless Chrome');
  const tabs = await (await fetch('http://127.0.0.1:' + debugPort + '/json/list')).json();
  socket = new WebSocket(tabs.find((item) => item.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const pending = new Map();
  let sequence = 0;
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    const callback = pending.get(message.id);
    if (callback) { pending.delete(message.id); callback(message); }
  });
  function command(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, (message) => message.error ? reject(new Error(message.error.message)) : resolve(message.result));
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.result.description);
    return result.result.value;
  }

  const pairStart = await fetch(origin + '/api/household/pair-start', { method: 'POST', headers: { Origin: origin } });
  const pairing = await pairStart.json();
  assert.equal(pairStart.status, 200);
  await command('Page.navigate', { url: origin + '/planner#pair=' + pairing.id });
  await waitFor(() => evaluate("document.querySelector('input[name=code]') !== null"), 'Planner unlock');
  await evaluate("document.querySelector('input[name=code]').value = 'TEST-PLANNER'; document.querySelector('.unlock button').click()");
  await waitFor(() => evaluate("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Approve device')"), 'the Account pairing form');
  assert.equal(await evaluate("document.querySelector('.planner-tabs button[aria-current]').textContent"), 'Account');
  await evaluate(`const input = document.querySelector('input[placeholder="Kitchen TV"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Browser Test Display');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.form.requestSubmit();`);
  await waitFor(() => evaluate("document.querySelector('.device-record h4')?.textContent === 'Browser Test Display'"), 'the new device listing');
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
  await command('Page.navigate', { url: origin + '/?demo=1' });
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
  await command('Page.navigate', { url: origin + '/planner#pair=' + pairing.id });
  await waitFor(() => evaluate("Boolean(document.querySelector('.device-record button'))"), 'device list');
  await evaluate("window.confirm = () => true; document.querySelector('.device-record button').click()");
  await waitFor(() => evaluate("document.body.textContent.includes('Browser Test Display was removed.') && !document.querySelector('.device-record')"), 'device removal');
  assert.equal((await fetch(origin + '/api/household/display', { headers: { Cookie: cookie } })).status, 401);
  console.log('Chrome passed pairing, fullscreen entry and exit, external fullscreen exit, and device removal.');
} finally {
  socket?.close();
  chrome.kill();
  server.kill();
  await chromeClosed;
  rmSync(profile, { recursive: true, force: true });
}
