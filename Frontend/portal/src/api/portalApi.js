async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof data === 'object' && data?.error ? data.error : `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const portalApi = {
  health: () => request('/api/health'),
  login: (username, password) =>
    request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  // The fixed portal verifies a real password here, so the shared UI sends one.
  // The vulnerable portal ignores the password field and trusts the username,
  // which is exactly what V2 demonstrates.
  quickLogin: (username, password) =>
    request('/api/quick-login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request('/api/me'),
  dashboard: () => request('/api/dashboard'),
  admin: () => request('/api/admin'),
  profile: (id) => request(`/api/profile/${encodeURIComponent(id)}`),
  logout: () => request('/api/logout', { method: 'POST' }),
};
