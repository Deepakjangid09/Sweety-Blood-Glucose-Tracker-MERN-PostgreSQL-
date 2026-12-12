const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data.error || 'Something went wrong. Please try again.',
      response.status,
      data
    );
  }

  return data;
}

export const api = {
  register(payload) {
    return request('/auth/register', { method: 'POST', body: payload });
  },
  login(payload) {
    return request('/auth/login', { method: 'POST', body: payload });
  },
  me(token) {
    return request('/auth/me', { token });
  },
  getReadings(token, { page = 1, limit = 20, date } = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (date) params.set('date', date);
    return request(`/readings?${params.toString()}`, { token });
  },
  createReading(token, payload) {
    return request('/readings', { method: 'POST', body: payload, token });
  },
  updateReading(token, id, payload) {
    return request(`/readings/${id}`, { method: 'PUT', body: payload, token });
  },
  deleteReading(token, id) {
    return request(`/readings/${id}`, { method: 'DELETE', token });
  },
  getReports(token, date) {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/reports${query}`, { token });
  },
};
