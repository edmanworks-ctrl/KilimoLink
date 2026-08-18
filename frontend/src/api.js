// Central API client for KilimoLink frontend
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('kilimolink_access_token');
}

async function api(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  // Handle token expiry by trying refresh once
  if (res.status === 401) {
    const body = await res.clone().json().catch(() => ({}));
    if (body.code === 'TOKEN_EXPIRED') {
      const refreshed = await refreshToken();
      if (refreshed) {
        // Retry original request
        return api(path, options);
      }
    }
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: 'Request failed' }));
    const error = new Error(errBody.error || 'Request failed');
    error.status = res.status;
    error.body = errBody;
    throw error;
  }

  if (res.status === 204) return null;
  return res.json();
}

// Auth endpoints
export const auth = {
  register: (data) => api('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => api('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => {
    const refreshToken = localStorage.getItem('kilimolink_refresh_token');
    return api('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  },
  me: () => api('/auth/me'),
};

// Token management
export function setTokens(access, refresh) {
  localStorage.setItem('kilimolink_access_token', access);
  if (refresh) {
    localStorage.setItem('kilimolink_refresh_token', refresh);
  }
}

export function clearTokens() {
  localStorage.removeItem('kilimolink_access_token');
  localStorage.removeItem('kilimolink_refresh_token');
}

async function refreshToken() {
  const refreshToken = localStorage.getItem('kilimolink_refresh_token');
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      clearTokens();
      return false;
    }

    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

// Image upload (multipart — multer on backend)
export const upload = {
  images: async (files) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    const url = `${API_BASE}/upload`;
    const token = getToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Upload failed' }));
      const error = new Error(errBody.error || 'Upload failed');
      error.status = res.status;
      error.body = errBody;
      throw error;
    }
    return res.json(); // { urls: [...], count }
  }
};

// Additional API functions for marketplace operations
export const marketplace = {
  // Product operations
  listProducts: () => api('/products/marketplace'),
  listSupplierProducts: () => api('/products/supplier'),
  listPendingProducts: () => api('/products/pending'),
  createProduct: (productData) => api('/products', {
    method: 'POST',
    body: JSON.stringify(productData)
  }),
  updateProductQuantity: (productId, quantityMt) => api(`/products/${productId}/quantity`, {
    method: 'PATCH',
    body: JSON.stringify({ quantityMt })
  }),
  approveProduct: (productId) => api(`/products/${productId}/approve`, {
    method: 'POST'
  }),
  rejectProduct: (productId) => api(`/products/${productId}/reject`, {
    method: 'POST'
  }),

  // Order operations
  listOrders: () => api('/orders'),
  createOrder: (orderData) => api('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData)
  }),
  updateOrderStatus: (orderId, status) => api(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  }),
  updateTracking: (orderId, tracking) => api(`/orders/${orderId}/tracking`, {
    method: 'PATCH',
    body: JSON.stringify({ tracking })
  }),
  confirmDelivery: (orderId) => api(`/orders/${orderId}/confirm`, {
    method: 'POST'
  }),
  raiseDispute: (orderId) => api(`/orders/${orderId}/dispute`, {
    method: 'POST'
  }),

  // Escrow operations
  getEscrowSummary: () => api('/escrow/summary'),
  getEscrowDetails: (escrowId) => api(`/escrow/${escrowId}`),
  releaseEscrow: (escrowId) => api(`/escrow/${escrowId}/release`, {
    method: 'POST'
  }),

  // Admin operations
  listAllOrders: () => api('/orders/all'),
  listOrdersByStatus: (status) => api(`/orders/status/${status}`),
  listEscrowsByStatus: (status) => api(`/escrow/status/${status}`)
};

export default api;
