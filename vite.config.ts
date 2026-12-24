import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig(({ command }) => ({
  base: './', plugins: command === 'build' ? [viteSingleFile()] : [],
  build: { target: 'es2022', assetsInlineLimit: 1e9, chunkSizeWarningLimit: 1e6 },
  test: { testTimeout: 60000 },
}));
