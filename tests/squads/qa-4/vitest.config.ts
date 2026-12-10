import path from 'path';
import { defineConfig } from 'vitest/config';

const rootDir = path.resolve(__dirname, '../../..');

export default defineConfig({
  root: rootDir,
  resolve: {
    alias: {
      '@': rootDir,
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/squads/qa-4/unit/**/*.{test,spec}.ts'],
    reporters: ['verbose'],
  },
});
