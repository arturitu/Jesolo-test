import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base ensures assets resolve cleanly both on GitHub Pages (/Jesolo-test/) and locally
  base: './',
  build: {
    target: 'esnext',
    sourcemap: false,
  },
});
