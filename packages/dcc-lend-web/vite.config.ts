import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      'dcc-lend-sdk': path.resolve(__dirname, '../dcc-lend-sdk/src/index.ts'),
      'dcc-lend-config': path.resolve(__dirname, '../dcc-lend-config/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3100',
        changeOrigin: true,
      },
    },
  },
});
