import assert from 'node:assert/strict';

export async function testTvPairingRecovery({ browserCommand, command, evaluate, waitFor, origin }) {
  const contexts = [];
  async function openPage(path) {
    const { browserContextId } = await browserCommand('Target.createBrowserContext');
    contexts.push(browserContextId);
    const { targetId } = await browserCommand('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await browserCommand('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params) => command(method, params, sessionId);
    const read = expression => evaluate(expression, sessionId);
    await send('Page.navigate', { url: origin + path });
    return { send, read, until: (expression, label) => waitFor(() => read(expression), label) };
  }

  try {
    const tv = await openPage('/');
    const phone = await openPage('/planner/#scan');
    // Keep the physical display foregrounded throughout, as it would be on a separate device.
    await tv.send('Page.bringToFront');
    const codeExpression = "document.querySelector('.pair-qr img')?.naturalWidth > 0 && document.querySelector('.pair-code')?.textContent.replace(/[^A-Z0-9]/g, '')";
    const readCode = () => waitFor(async () => {
      const code = await tv.read(codeExpression);
      return /^[A-Z0-9]{6}$/.test(code || '') && code;
    }, 'visible TV QR and six-character manual code');

    const click = label => phone.read(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === ${JSON.stringify(label)} && !b.disabled).click()`);
    const fill = (selector, value) => phone.read(`(() => {
      const input = document.querySelector(${JSON.stringify(selector)});
      const select = input instanceof HTMLSelectElement;
      const prototype = select ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, ${JSON.stringify(value)});
      input.dispatchEvent(new Event(select ? 'change' : 'input', { bubbles: true }));
    })()`);
    async function approve(code, name, layout) {
      const manual = ".phone-scan input[maxlength='6']";
      await phone.until("!!document.querySelector('.phone-scan')", 'Companion pairing screen');
      await phone.read("Array.from(document.querySelectorAll('button')).find(b => b.textContent === 'Enter pairing code')?.click()");
      await phone.until(`!!document.querySelector(${JSON.stringify(manual)})`, 'manual pairing entry');
      await fill(manual, code);
      await click('Find display');
      await phone.until("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Continue · choose layout' && !b.disabled)", 'phone recognized TV code');
      await fill("input[placeholder='Kitchen TV']", name);
      await click('Continue · choose layout');
      await fill('.tv-scan-panel select', layout);
      await click('Approve device');
      await phone.until(`!!document.querySelector('button[aria-label="Open ${name}"]')`, 'approved device in Companion');
    }

    await tv.until("document.querySelector('#pair-device-title')?.textContent === 'Set up this display'", 'first-time setup');
    const initialCode = await readCode();
    await phone.until("!!document.querySelector('.unlock input[name=code]')", 'Companion sign-in');
    await fill('.unlock input[name=code]', 'TEST-PLANNER');
    await phone.read("document.querySelector('.unlock button').click()");
    await approve(initialCode, 'Recovery test TV', 'template-family');
    await tv.until("!!document.querySelector('.family-hub')", 'original household board');
    await click('Home');
    await phone.until("document.querySelector('.comp-display-strip')?.textContent.includes('Recovery test TV')", 'Home display list');
    await click('Remote');
    if (await phone.read("!!document.querySelector('.comp-quick + form select')")) {
      const target = await phone.read("Array.from(document.querySelector('.comp-quick + form select').options).find(option => option.text === 'Recovery test TV').value");
      await fill('.comp-quick + form select', target);
      await click('Open remote');
    }
    await phone.until("document.querySelector('.fleet-panel h1')?.textContent === 'Remote control'", 'Home remote shortcut');
    await click('Show fullscreen');
    await tv.until("!!document.querySelector('.hub-agenda.hub-expanded')", 'remote fullscreen schedule');
    await phone.until("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Exit fullscreen' && !b.disabled)", 'remote acknowledged fullscreen');
    await click('Exit fullscreen');
    await tv.until("!!document.querySelector('.family-hub') && !document.querySelector('.hub-expanded')", 'normal board restored');
    await click('Displays');
    await phone.until("!!document.querySelector('button[aria-label=\"Open Recovery test TV\"]')", 'return to displays');

    await phone.read("document.querySelector('button[aria-label=\"Open Recovery test TV\"]').click()");
    await phone.until("!!document.querySelector('.device-quick-controls')", 'Companion device controls');
    await click('Night');
    await tv.until("!!document.querySelector('.sleep-display')", 'TV in night mode');
    // A TV wall clock can differ from the server that issued the pairing code.
    await tv.read('Date.now = ((now) => () => now() + 10 * 60_000)(Date.now)');
    await tv.send('Network.enable');
    await tv.send('Network.setBlockedURLs', { urls: ['*/api/household/pair-start'] });
    await phone.read("document.querySelector('button[aria-label=\"Device settings\"]').click()");
    await phone.read('window.confirm = message => { window.removalPrompt = message; return true; }');
    await click('Remove display');
    assert.match(await phone.read('window.removalPrompt'), /Recovery test TV/);
    assert.match(await phone.read('window.removalPrompt'), /online/i);
    assert.match(await phone.read('window.removalPrompt'), /setup/i);
    await phone.until("document.body.textContent.includes('Recovery test TV was removed.')", 'Companion confirmed removal');
    await tv.until("document.querySelector('#pair-device-title')?.textContent === 'This display is no longer paired'", 'open TV automatically showing recovery');
    assert.ok(await tv.read("document.querySelector('#pair-device-title').checkVisibility({ opacityProperty: true, visibilityProperty: true })"), 'Recovery heading is visible while codes are unavailable');
    assert.equal(await tv.read("!!document.querySelector('.sleep-display, .dashboard')"), false);
    assert.equal(await tv.read("localStorage.getItem('home-display-cached-board-v2')"), null);
    await tv.until("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Try again')", 'visible recovery while code service is unavailable');

    await tv.send('Network.setBlockedURLs', { urls: [] });
    const recoveryCode = await readCode();
    await phone.send('Page.navigate', { url: origin + '/planner/#scan' });
    await approve(recoveryCode, 'Recovered TV', 'template-morning-brief');
    await tv.until("document.querySelector('.custom-view h1')?.textContent === 'Morning brief'", 'newly assigned board on the same TV tab');
    assert.equal(await tv.read("!!document.querySelector('.pair-welcome, .sleep-display, .family-hub')"), false);
    console.log('Chrome kept the TV open through night mode, Companion removal, a failed pairing request, automatic retry, manual-code re-pairing, and the new Morning brief board.');
  } finally {
    for (const browserContextId of contexts) await browserCommand('Target.disposeBrowserContext', { browserContextId });
  }
}
