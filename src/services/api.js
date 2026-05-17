const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Helper function for API calls
const fetchWithAuth = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers
    }
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Products API
export const productAPI = {
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth(`/products?${query}`);
  },
  
  getById: (id) => fetchWithAuth(`/products/${id}`),
  
  getRelated: (id) => fetchWithAuth(`/products/${id}/related`)
};

// Auth API
export const authAPI = {
  register: (userData) => fetchWithAuth('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  }),
  
  login: (credentials) => fetchWithAuth('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),

  adminLogin: (credentials) => fetchWithAuth('/auth/admin-login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),
  
  getProfile: () => fetchWithAuth('/auth/profile'),
  
  updateProfile: (data) => fetchWithAuth('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(data)
  })
};

// Cart API
export const cartAPI = {
  get: () => fetchWithAuth('/cart'),
  
  addItem: (productId, quantity = 1) => fetchWithAuth('/cart/add', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity })
  }),
  
  updateQuantity: (productId, quantity) => fetchWithAuth('/cart/update', {
    method: 'PUT',
    body: JSON.stringify({ productId, quantity })
  }),
  
  removeItem: (productId) => fetchWithAuth(`/cart/remove/${productId}`, {
    method: 'DELETE'
  }),
  
  clear: () => fetchWithAuth('/cart/clear', {
    method: 'DELETE'
  })
};

// Orders API
export const orderAPI = {
  getAll: () => fetchWithAuth('/orders'),
  
  getById: (id) => fetchWithAuth(`/orders/${id}`),
  
  create: (orderData) => fetchWithAuth('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData)
  })
};

// Payments API
export const paymentAPI = {
  getGateways: () => fetchWithAuth('/payments/gateways'),

  createSession: (orderId, gateway) => fetchWithAuth('/payments/create-session', {
    method: 'POST',
    body: JSON.stringify({ orderId, gateway })
  }),

  verify: (sessionId, gateway) => fetchWithAuth(`/payments/verify?session_id=${sessionId}&gateway=${gateway}`),

  getTransactions: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchWithAuth(`/payments/transactions?${query}`);
  },

  getStats: () => fetchWithAuth('/payments/stats'),
};

export default { productAPI, authAPI, cartAPI, orderAPI, paymentAPI };
