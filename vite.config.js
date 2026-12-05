import { randomUUID } from 'node:crypto';
import { defineConfig } from 'vite';
import { widgetRenderers } from './scripts/widget-renderers.mjs';
import { displayOffline } from './scripts/display-offline.mjs';
import legacy from '@vitejs/plugin-legacy';
import { householdApi } from './server/household-api.js';

// Match the production asset host's directory-index redirect for existing pairing links.
function companionDirectory() {
  function configure(server) {
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname !== '/planner' || !['GET', 'HEAD'].includes(req.method)) return next();
      res.writeHead(308, { Location: '/planner/' + url.search });
      res.end();
    });
  }
  return { name: 'companion-directory', configureServer: configure, configurePreviewServer: configure };
}

function displayBuildVersion() {
  const version = randomUUID();
  return {
    name: 'home-display-build-version',
    apply: 'build',
    transformIndexHtml() {
      return [{ tag: 'meta', attrs: { name: 'home-display-build', content: version }, injectTo: 'head' }];
    },
  };
}

export default defineConfig({
  build: {
    rollupOptions: { input: { display: 'index.html', prepare: 'prepare/index.html', companion: 'planner/index.html' } },
  },
  server: {
    allowedHosts: ['mac-mini.local'],
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.home-display/**'] },
  },
  preview: {
    port: 80,
    strictPort: true,
  },
  plugins: [widgetRenderers(), displayBuildVersion(), displayOffline(), companionDirectory(), householdApi(), legacy({ targets: ['Chrome >= 56', 'Safari >= 15'] })],
});
