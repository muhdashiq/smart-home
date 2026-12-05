import { access, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { validateManifest } from '../src/widget-manifest.js';
import { widgetCatalog } from '../src/widget-catalog.js';

try {
  const files = process.argv.slice(2);
  const entries = files.length
    ? await Promise.all(files.map(async file => [JSON.parse(await readFile(file, 'utf8')), join(dirname(file), 'Widget.jsx')]))
    : Object.entries(widgetCatalog).map(([type, manifest]) => [manifest, new URL('../src/widgets/' + type + '/Widget.jsx', import.meta.url)]);
  for (const [manifest, renderer] of entries) {
    validateManifest(manifest);
    await access(renderer).catch(() => { throw new Error('Missing Widget.jsx renderer for ' + manifest.packageId); });
    console.log(manifest.packageId + ' ' + manifest.version + ' passed.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
