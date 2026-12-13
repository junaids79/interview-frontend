import { preview } from 'vite';

// Start and stop Vite directly so cleanup also works on Windows.
export default async function startPreview(config) {
  const url = new URL(config.projects[0].use.baseURL);
  const server = await preview({ preview: { host: url.hostname, port: Number(url.port) } });
  return () => server.close();
}
