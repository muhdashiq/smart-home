// Real phone-sized Companion controlled through a private Chrome DevTools pipe.
import { spawn } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

export async function openCompanion(directory, origin) {
  const certificate = new X509Certificate(await readFile(join(directory, 'server.pem')));
  const spki = certificate.publicKey.export({ format: 'der', type: 'spki' });
  const fingerprint = createHash('sha256').update(spki).digest('base64');
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless', '--no-first-run', '--disable-background-networking', '--disable-component-update',
    '--remote-debugging-pipe', '--user-data-dir=' + join(directory, 'phone-profile'),
    '--ignore-certificate-errors-spki-list=' + fingerprint, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

  let sequence = 0;
  let buffer = '';
  let sessionId;
  const pending = new Map();
  const close = () => chrome.kill();
  process.once('exit', close);
  const fail = error => {
    process.removeListener('exit', close);
    for (const callback of pending.values()) callback.reject(error);
    pending.clear();
  };
  chrome.once('error', fail);
  chrome.once('close', code => fail(new Error('Test Chrome exited with ' + code)));
  chrome.stdio[3].on('error', fail);
  chrome.stdio[4].setEncoding('utf8');
  chrome.stdio[4].on('data', chunk => {
    buffer += chunk;
    for (let end; (end = buffer.indexOf('\0')) !== -1;) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const callback = pending.get(message.id);
      if (!callback) continue;
      pending.delete(message.id);
      if (message.error) callback.reject(new Error(message.error.message));
      else callback.resolve(message.result);
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      if (chrome.exitCode !== null || chrome.killed) return reject(new Error('Test Chrome closed'));
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      chrome.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + '\0');
    });
  }

  async function run(fn, ...args) {
    const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
    const result = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.result.description);
    return result.result.value;
  }

  async function until(label, fn, ...args) {
    for (let i = 0; i < 120; i++) {
      const result = await run(fn, ...args);
      if (result) return result;
      await delay(100);
    }
    throw new Error('Companion did not show ' + label);
  }

  const click = selector => until(selector, selector => {
    const target = document.querySelector(selector);
    if (!target || target.disabled) return false;
    const clickedAt = Date.now();
    target.click();
    return clickedAt;
  }, selector);
  const button = label => until(label, label => {
    const target = Array.from(document.querySelectorAll('button')).find(b => !b.disabled && b.textContent.trim() === label);
    if (!target) return false;
    const clickedAt = Date.now();
    target.click();
    return clickedAt;
  }, label);
  const fill = (selector, value) => until(selector, (selector, value) => {
    const input = document.querySelector(selector);
    if (!input) return false;
    const select = input instanceof HTMLSelectElement;
    Object.getOwnPropertyDescriptor(select ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event(select ? 'change' : 'input', { bubbles: true }));
    return input.value === value;
  }, selector, value);

  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: origin + '/planner/#scan' });
    await fill('.unlock input[name=code]', 'SIMULATOR-HOUSEHOLD-ONLY');
    await click('.unlock button');
    await until('Scan', () => !!document.querySelector('.phone-scan'));
    return {
      close,
      async pair(code) {
        await run(() => Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Enter pairing code')?.click());
        await fill('.phone-scan input[maxlength="6"]', code);
        const startedAt = await button('Find display');
        await fill('input[placeholder="Kitchen TV"]', 'CI Apple TV');
        await button('Continue · choose layout');
        await fill('.tv-scan-panel select', 'template-ambient');
        await button('Approve device');
        await until('paired display', () => !!document.querySelector('button[aria-label="Open CI Apple TV"]'));
        return { startedAt };
      },
      async showSeconds() {
        await click('button[aria-label="Open CI Apple TV"]');
        await click('.device-boards button');
        await click('.spatial-map [aria-label="Clock, F"]');
        await button('Widget settings');
        await click('[role=switch][aria-label="Show seconds"][aria-checked="false"]');
        await button('Save');
        const startedAt = await click('.spatial-bar button:last-child');
        return { startedAt };
      },
    };
  } catch (error) {
    close();
    throw error;
  }
}
