import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      'dcc-lend-config': resolve(__dirname, '../dcc-lend-config/src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    globals: false,
  },
});
