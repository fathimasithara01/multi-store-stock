const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data?.error?.message || 'Request failed';
    throw new Error(message);
  }

  return data;
}

export const api = {
  register: (email, password, role) =>
    request('/auth/register', { method: 'POST', body: { email, password, role } }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),
  logout: (token) => request('/auth/logout', { method: 'POST', token }),

  listProducts: (token) => request('/products', { token }),
  createProduct: (token, name, sku) =>
    request('/products', { method: 'POST', body: { name, sku }, token }),

  listStores: (token) => request('/stores', { token }),
  createStore: (token, name, location) =>
    request('/stores', { method: 'POST', body: { name, location }, token }),

  listStock: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/stock${qs ? `?${qs}` : ''}`, { token });
  },
  adjustStock: (token, productId, storeId, delta) =>
    request('/stock/adjust', { method: 'POST', body: { productId, storeId, delta }, token }),
  transferStock: (token, productId, fromStoreId, toStoreId, quantity) =>
    request('/stock/transfer', {
      method: 'POST',
      body: { productId, fromStoreId, toStoreId, quantity },
      token,
    }),
};
