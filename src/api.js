export async function requestApi(path, { body, signal, timeout = 45_000, method = body === undefined ? 'GET' : 'POST' } = {}) {
  const deadline = AbortSignal.timeout(timeout);
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.message || 'The server did not return a valid response.');
    error.status = response.status;
    error.data = data;
    if (error.status === 500 && /^[a-f0-9-]{36}$/i.test(data?.requestId)) {
      error.message += ' Request ID ' + data.requestId;
    }
    throw error;
  }
  return data;
}
