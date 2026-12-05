import { readFile } from 'node:fs/promises';
import { validateManifest } from '../src/widget-manifest.js';
import { widgetCatalog } from '../src/widget-catalog.js';

try {
  const files = process.argv.slice(2);
  const manifests = files.length
    ? await Promise.all(files.map(async file => JSON.parse(await readFile(file, 'utf8'))))
    : Object.values(widgetCatalog);
  for (const manifest of manifests) {
    validateManifest(manifest);
    console.log(manifest.packageId + ' ' + manifest.version + ' passed.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
