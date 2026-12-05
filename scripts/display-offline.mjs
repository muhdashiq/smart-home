import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export function displayOffline() {
  let output;
  return {
    name: 'display-offline-shell',
    apply: 'build',
    configResolved(config) { output = config.build.outDir; },
    async closeBundle() {
      const shell = await readFile(join(output, 'index.html'), 'utf8');
      const build = /name="home-display-build" content="([^"]+)"/.exec(shell)[1];
      const assets = (await readdir(join(output, 'assets'))).filter(name => /\.(js|css)$/.test(name));
      const urls = ['/', '/fonts/Inter-latin.woff2', '/fonts/Sora-latin.woff2', ...assets.map(name => '/assets/' + name)];
      const worker = await readFile(new URL('./display-offline-worker.js', import.meta.url), 'utf8');
      await writeFile(join(output, 'display-sw.js'), 'const build = ' + JSON.stringify(build)
        + ';\nconst staticFiles = ' + JSON.stringify(urls) + ';\n' + worker);
    },
  };
}
