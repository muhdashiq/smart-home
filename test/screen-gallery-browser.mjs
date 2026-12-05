import assert from 'node:assert/strict';
import { screens } from '../public/screens/registry.js';

export async function testScreenGallery({ command, evaluate, waitFor, origin }) {
  await command('Page.navigate', { url: origin + '/screens/' });
  await waitFor(() => evaluate("document.querySelectorAll('#groups a').length === 47"), '47 artboards in the gallery');
  const panel = "document.querySelector('#sample').shadowRoot.querySelector('[data-sample]')";
  async function open(screen) {
    await evaluate(`document.querySelector('#chooser').value=${JSON.stringify(screen.id)};
      document.querySelector('#chooser').dispatchEvent(new Event('change'))`);
    await waitFor(() => evaluate(`!!(${panel})`), screen.title);
  }
  for (const screen of screens) {
    await open(screen);
    const result = await evaluate(`(() => {
      const el = ${panel};
      return { height:el.clientHeight, width:el.clientWidth, text:el.textContent.trim().length,
        unresolved:el.innerHTML.includes('{{') || !!el.querySelector('sc-if,sc-for,dc-import'),
        links:[...el.querySelectorAll('a')].map(a => new URL(a.href).searchParams.get('screen')) };
    })()`);
    assert.equal(result.width, screen.width, screen.id);
    if (screen.width === 1440) assert.ok(result.height > 1000, screen.id); // Reference sheets have content-driven height.
    else assert.equal(result.height, screen.height, screen.id);
    assert.ok(result.text > 20, screen.id);
    assert.equal(result.unresolved, false, screen.id);
    assert.ok(result.links.every(id => screens.some(entry => entry.id === id)), screen.id);
  }
  await open({ id: 'AppWidgetSettings', title: 'Clock settings' });
  const seconds = panel + '.querySelector(\'[aria-label="Show seconds"]\')';
  assert.equal(await evaluate(`${seconds}.getAttribute('aria-checked')`), 'false');
  await evaluate(`${seconds}.click()`);
  assert.equal(await evaluate(`${seconds}.getAttribute('aria-checked')`), 'true');
  await evaluate(`${panel}.querySelector('a').click()`);
  await waitFor(() => evaluate("location.search === '?screen=AppBoardEditor'"), 'clock settings back link');
  await evaluate('history.back()');
  await waitFor(() => evaluate(`!!(${panel}) && ${seconds}?.getAttribute('aria-checked') === 'true'`), 'history restored the edited sample');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/api/household/'))"), false);
  console.log('Chrome rendered all 47 Handoff 2 artboards, checked their links and dimensions, and exercised an interactive example and browser history.');
}
