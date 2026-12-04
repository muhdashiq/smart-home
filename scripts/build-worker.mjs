import { build } from 'vite';

await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: 'server/worker.js',
    outDir: '.worker-build',
    emptyOutDir: true,
    rollupOptions: {
      external: ['cloudflare:workers'],
      output: { entryFileNames: 'worker.mjs' },
    },
  },
});
