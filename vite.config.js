import { defineConfig } from 'vite';
import legacy from '@vitejs/plugin-legacy';
import { householdApi } from './server/household-api.js';

export default defineConfig({
  server: {
    allowedHosts: ['mac-mini.local'],
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.home-display/**'] },
  },
  plugins: [householdApi(), legacy({ targets: ['Chrome >= 56', 'Safari >= 15'] })],
});
