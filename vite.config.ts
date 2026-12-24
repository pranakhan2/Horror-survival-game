import { defineConfig } from 'vite';

// `base: './'` keeps asset URLs relative so the build works on GitHub Pages
// (served from /<repo-name>/) as well as from a local preview server.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
