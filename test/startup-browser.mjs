import assert from 'node:assert/strict';
import { defaultScreen } from '../src/display-settings.js';

export async function testStartup({ command, events, evaluate, waitFor, origin }) {
  // Freeze the actual network boundaries so even a single intermediate render is observable.
  await command('Network.setBypassServiceWorker', { bypass: true });
  async function holdRequest(path, pattern, inspect) {
    const pending = [];
    const collect = request => pending.push(request);
    events.on('Fetch.requestPaused', collect);
    try {
      await command('Fetch.enable', { patterns: [pattern] });
      await command('Page.navigate', { url: origin + path });
      const request = await waitFor(() => pending[0], 'held request during launch of ' + path);
      await inspect(request);
    } finally {
      await command('Fetch.disable');
      events.off('Fetch.requestPaused', collect);
    }
  }

  async function checkSurface(path) {
    await waitFor(() => evaluate("Boolean(document.querySelector('.launch-screen'))"), 'launch surface at ' + path);
    // Script interception can pause before Chrome finishes loading the render-blocking CSS.
    await waitFor(() => evaluate(`(() => {
      const styles = [...document.querySelectorAll('link[rel=stylesheet]')];
      return styles.length > 0 && styles.every(link => link.sheet);
    })()`), 'launch styles at ' + path);
    const screen = await evaluate(`(() => {
      const surface = document.querySelector('.launch-screen');
      const status = surface.matches('[role=status]') ? surface : surface.querySelector('[role=status]');
      return {
        message: status?.textContent.trim(), background: getComputedStyle(surface).backgroundColor,
        fullHeight: surface.getBoundingClientRect().height >= innerHeight,
        controls: document.querySelectorAll('#root button, #root a, #root input, #root .dashboard').length
      };
    })()`);
    assert.ok(screen.message, 'Accessible launch status at ' + path);
    assert.equal(screen.background, 'rgb(230, 234, 227)', 'Daylight canvas at ' + path);
    assert.ok(screen.fullHeight, 'Full-height launch surface at ' + path);
    assert.equal(screen.controls, 0, 'Only launch UI while resolving ' + path);
  }

  try {
    for (const path of ['/planner/', '/prepare/', '/']) {
      await holdRequest(path, { resourceType: 'Script' }, () => checkSurface(path));
    }

    for (const path of ['/planner/', '/prepare/']) {
      await evaluate("localStorage.setItem('home-display-planner-theme',JSON.stringify('custom:glacier:ember:ab0571:texture'))");
      await holdRequest(path, { urlPattern: '*/api/household/planner' }, () => checkSurface(path));
      await waitFor(() => evaluate("Boolean(document.querySelector('form.unlock'))"), 'resolved access at ' + path);
      assert.equal(await evaluate("JSON.parse(localStorage.getItem('home-display-planner-theme'))"), 'custom:daylight:midnight:ab0571:texture');
      await evaluate("localStorage.removeItem('home-display-planner-theme')");
    }

    const key = 'home-display-cached-board-v2';
    const snapshot = {
      screenId: 'default', syncedAt: Date.now(), photoOverride:true,
      actions:[{kind:'view',value:'family',expires:Date.now()+60000}],
      board: { screen: { ...defaultScreen, theme:'pine', views:['family'] }, photos:[{id:'fixture'}], tasks:[], people:[], events:[], shopping:[], sharedItems:[] },
    };
    await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(snapshot))})`);
    const sync = { urlPattern: '*/api/household/display-sync' };
    await holdRequest('/', sync, async ({ requestId }) => {
      await checkSurface('online TV with a saved board');
      await command('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
    });
    await waitFor(() => evaluate("Boolean(document.querySelector('.family-hub') && document.querySelector('.kiosk-offline'))"), 'saved board on connection failure');

    const migrated = await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}))`);
    assert.equal(migrated.board.screen.theme,'midnight');
    assert.deepEqual(migrated.board.screen.views,snapshot.board.screen.views);
    assert.deepEqual(migrated.board.photos,snapshot.board.photos);
    assert.deepEqual(migrated.actions,snapshot.actions);
    assert.equal(migrated.photoOverride,true);

    // A successful network response denying access supersedes the same eligible snapshot.
    await holdRequest('/', sync, () => checkSurface('TV awaiting authorization'));
    await waitFor(() => evaluate("Boolean(document.querySelector('.pair-welcome'))"), 'pairing after authorization check');
    assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(key)})`), null);
    console.log('Chrome verified the initial documents, deferred launches, session resolution, saved TV recovery and pairing.');
  } finally {
    await command('Network.setBypassServiceWorker', { bypass: false });
  }
}
