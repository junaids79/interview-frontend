import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import process from 'node:process';

const proxy = { '/api': process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000' };

export default defineConfig({
  plugins: [react()],
  server: { proxy, strictPort: true },
  preview: { proxy, strictPort: true },
});
