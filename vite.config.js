import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import process from 'node:process';
import deployment from './vercel.json';

const proxy = { '/api': process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000' };
// Exercise the deployed policy in production previews without blocking Vite HMR.
const siteHeaders = deployment.headers.find(rule => rule.source === '/(.*)').headers;
const headers = Object.fromEntries(siteHeaders.map(({ key, value }) => [key, value]));

export default defineConfig({
  plugins: [react()],
  server: { proxy, strictPort: true },
  preview: { proxy, headers, strictPort: true },
});
