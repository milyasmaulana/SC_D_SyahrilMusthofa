const BASE = import.meta.env.VITE_API_URL || '/api';

export const getToken = () => localStorage.getItem('token');
export const setSession = (token, user) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); };
export const clearSession = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); };
export const getUser = () => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } };

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Tidak dapat terhubung ke server.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && t) { clearSession(); window.location.href = '/login'; }
  if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan.');
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b || {}),
  put: (p, b) => request('PUT', p, b),
  patch: (p, b) => request('PATCH', p, b || {}),
  del: (p) => request('DELETE', p),
};
