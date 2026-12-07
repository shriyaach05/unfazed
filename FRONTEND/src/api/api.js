
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function request(path, options = {}) {
  if (!BASE_URL) {
    throw new Error('API URL is not configured. Check Vercel environment variables.');
  }

  const token = localStorage.getItem('token');

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Read response safely instead of assuming JSON
  const raw = await res.text();
  let data = null;

  if (raw.trim()) {
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `Server returned invalid JSON (HTTP ${res.status}). Check your backend.`
      );
    }
  }

  if (!res.ok) {
    const err = new Error(
      data?.message ||
      data?.errors?.[0]?.msg ||
      `Request failed (HTTP ${res.status})`
    );

    err.code = data?.code;
    err.data = data;
    throw err;
  }

  return data;
}

export const apiGet = (path) => request(path);

export const apiPost = (path, body) =>
  request(path, { method: 'POST', body: JSON.stringify(body) });

export const apiPut = (path, body) =>
  request(path, { method: 'PUT', body: JSON.stringify(body) });

export const apiPatch = (path, body) =>
  request(path, { method: 'PATCH', body: JSON.stringify(body) });

export const apiDelete = (path) =>
  request(path, { method: 'DELETE' });

export async function apiBlob(path) {
  const token = localStorage.getItem('token');

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {},
  });

  if (!res.ok) {
    throw new Error('Could not load file');
  }

  return res.blob();
}
