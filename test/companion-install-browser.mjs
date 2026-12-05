import assert from 'node:assert/strict';
import { once } from 'node:events';

export async function testCompanionInstall({ command, browserCommand, evaluate, waitFor, origin, server }) {
  const manifestId = origin + '/planner/';
  await command('Page.navigate', { url: origin + '/planner?source=install-check#scan' });
  await waitFor(() => evaluate("!!document.querySelector('.unlock input[name=code]')"), 'Companion sign-in');
  assert.equal(await evaluate('location.href'), manifestId + '?source=install-check#scan');
  assert.equal(await evaluate("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Install Companion')"), true);
  await waitFor(() => evaluate("navigator.serviceWorker.controller?.scriptURL === location.origin + '/planner/sw.js'"), 'Companion worker control');
  const { data, errors, url } = await command('Page.getAppManifest');
  assert.deepEqual(errors, []);
  const manifest = JSON.parse(data);
  assert.equal(manifest.short_name, 'Companion');
  for (const key of ['id', 'scope', 'start_url']) assert.equal(new URL(manifest[key], url).href, manifestId);
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual((await command('Page.getInstallabilityErrors')).installabilityErrors, []);
  const sizes = new Set();
  for (const icon of manifest.icons) {
    const response = await fetch(new URL(icon.src, url));
    assert.equal(response.status, 200);
    const png = Buffer.from(await response.arrayBuffer());
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    const size = png.readUInt32BE(16) + 'x' + png.readUInt32BE(20);
    assert.ok(icon.sizes.split(' ').includes(size));
    sizes.add(size);
  }
  assert.ok(sizes.has('192x192') && sizes.has('512x512'));
  for (const path of ['/', '/prepare/']) {
    const sibling = await (await fetch(origin + path + 'manifest.webmanifest')).json();
    assert.equal(sibling.id, path);
    assert.equal(sibling.start_url, path);
  }

  async function launch() {
    // Omitting a URL exercises the installed launcher and its saved start URL.
    const existing = new Set((await browserCommand('Target.getTargets')).targetInfos.map(target => target.targetId));
    await browserCommand('PWA.launch', { manifestId });
    // Chrome versions return either a tab or its renderer. Inspect the new page in this isolated profile.
    const page = await waitFor(async () => {
      const { targetInfos } = await browserCommand('Target.getTargets');
      return targetInfos.find(target => target.type === 'page' && !existing.has(target.targetId));
    }, 'new installed app page');
    const { targetId } = page;
    const { sessionId } = await browserCommand('Target.attachToTarget', { targetId, flatten: true });
    const read = expression => evaluate(expression, sessionId);
    await waitFor(() => read('location.href === ' + JSON.stringify(manifestId)), 'installed Companion destination');
    return { targetId, read };
  }
  async function disconnect(offline) {
    const ack = once(server, 'message');
    server.send({ offline });
    assert.deepEqual((await ack)[0], { offline });
  }

  await browserCommand('PWA.install', { manifestId, installUrlOrBundleUrl: manifestId });
  try {
    await browserCommand('PWA.getOsAppState', { manifestId });
    const first = await launch();
    await waitFor(() => first.read("!!document.querySelector('.unlock')"), 'installed Companion first launch');
    await browserCommand('Target.closeTarget', { targetId: first.targetId });

    // DevTools installs may initially open in a tab. Select Chrome’s real app-window preference.
    await browserCommand('PWA.changeAppUserSettings', { manifestId, displayMode: 'standalone' });
    const app = await launch();
    await waitFor(() => app.read("!!document.querySelector('.unlock')"), 'standalone Companion relaunch');
    assert.equal(await app.read("matchMedia('(display-mode: standalone)').matches"), true);
    assert.equal(await app.read("Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Install Companion')"), false);
    await browserCommand('Target.closeTarget', { targetId: app.targetId });

    if (server) {
      await disconnect(true);
      try {
        const offline = await launch();
        await waitFor(() => offline.read("document.querySelector('h1')?.textContent === 'Companion is offline'"), 'offline Companion relaunch');
        assert.equal(await offline.read("caches.match('/api/household/planner').then(Boolean)"), false);
        await browserCommand('Target.closeTarget', { targetId: offline.targetId });
      } finally {
        await disconnect(false);
      }
    }
    console.log('Chrome installed Companion and relaunched its saved identity at ' + manifestId + ' in a standalone window.');
  } finally {
    await browserCommand('PWA.uninstall', { manifestId });
  }
}
