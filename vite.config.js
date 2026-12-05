import { randomUUID } from 'node:crypto';
import { defineConfig } from 'vite';
import { widgetRenderers } from './scripts/widget-renderers.mjs';
import { displayOffline } from './scripts/display-offline.mjs';
import legacy from '@vitejs/plugin-legacy';
import { householdApi } from './server/household-api.js';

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
    rollupOptions: { input: { display: 'index.html', prepare: 'prepare/index.html' } },
  },
  server: {
    allowedHosts: ['mac-mini.local'],
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.home-display/**'] },
  },
  preview: {
    port: 80,
    strictPort: true,
  },
  plugins: [widgetRenderers(), displayBuildVersion(), displayOffline(), householdApi(), legacy({ targets: ['Chrome >= 56', 'Safari >= 15'] })],
});
