const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

export async function requestApi(path, { token, body, signal, method = body === undefined ? 'GET' : 'POST' } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.message || `Unexpected server response (${response.status}).`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
