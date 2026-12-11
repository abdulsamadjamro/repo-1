const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export const TOKEN_STORAGE_KEY = 'khanaiq_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? getStoredToken()
  const headers = { 'Content-Type': 'application/json' }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = {}
  }

  if (!res.ok) {
    const err = new Error(data.error || `API error (${res.status})`)
    err.status = res.status
    throw err
  }

  return data
}

export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  adminLogin: (payload) => apiRequest('/auth/admin/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/auth/me'),
}

export const catalogApi = {
  getCategories: (includeInactive = false) =>
    apiRequest(`/categories${includeInactive ? '?includeInactive=true' : ''}`),
  createCategory: (payload) => apiRequest('/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) =>
    apiRequest(`/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  createSubcategory: (categoryId, payload) =>
    apiRequest(`/categories/${encodeURIComponent(categoryId)}/subcategories`, {
      method: 'POST',
      body: payload,
    }),

  getSellers: () => apiRequest('/sellers'),
  getSeller: (id) => apiRequest(`/sellers/${encodeURIComponent(id)}`),
  updateSeller: (id, payload) =>
    apiRequest(`/sellers/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  toggleSellerVerify: (id) =>
    apiRequest(`/sellers/${encodeURIComponent(id)}/verify`, { method: 'PATCH' }),

  getProducts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString()
    return apiRequest(`/products${qs ? `?${qs}` : ''}`)
  },
  getProduct: (id) => apiRequest(`/products/${encodeURIComponent(id)}`),
  createProduct: (payload) => apiRequest('/products', { method: 'POST', body: payload }),
  updateProduct: (id, payload) =>
    apiRequest(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteProduct: (id) =>
    apiRequest(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getDeals: (activeOnly = false) =>
    apiRequest(`/deals${activeOnly ? '?activeOnly=true' : ''}`),
  createDeal: (payload) => apiRequest('/deals', { method: 'POST', body: payload }),
  toggleDeal: (id, isActive) =>
    apiRequest(`/deals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: isActive !== undefined ? { isActive } : {},
    }),
  deleteDeal: (id) => apiRequest(`/deals/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getReviews: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString()
    return apiRequest(`/reviews${qs ? `?${qs}` : ''}`)
  },
  createReview: (payload) => apiRequest('/reviews', { method: 'POST', body: payload }),
}

export const ordersApi = {
  create: (payload) => apiRequest('/orders', { method: 'POST', body: payload }),
  getMyOrders: () => apiRequest('/orders/my'),
  getSellerOrders: () => apiRequest('/orders/seller'),
  getAllOrders: () => apiRequest('/orders'),
  updateStatus: (id, status) =>
    apiRequest(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
}

export const customerApi = {
  updateProfile: (payload) => apiRequest('/customer/profile', { method: 'PATCH', body: payload }),
  addAddress: (payload) => apiRequest('/customer/addresses', { method: 'POST', body: payload }),
  setDefaultAddress: (id) =>
    apiRequest(`/customer/addresses/${encodeURIComponent(id)}/default`, { method: 'PATCH' }),
  deleteAddress: (id) =>
    apiRequest(`/customer/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  toggleWishlist: (productId) =>
    apiRequest(`/customer/wishlist/${encodeURIComponent(productId)}`, { method: 'POST' }),
  toggleFavoriteSeller: (sellerId) =>
    apiRequest(`/customer/favorite-sellers/${encodeURIComponent(sellerId)}`, { method: 'POST' }),
}

export const sellerApi = {
  getDashboard: (sellerId) =>
    apiRequest(`/seller/dashboard${sellerId ? `?sellerId=${encodeURIComponent(sellerId)}` : ''}`),
  toggleAutomation: (ruleId) =>
    apiRequest(`/seller/automation/${encodeURIComponent(ruleId)}`, { method: 'PATCH' }),
}

export const adminApi = {
  getDashboard: () => apiRequest('/admin/dashboard'),
}

export const reportsApi = {
  getIndustryReport: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString()
    return apiRequest(`/reports/industry${qs ? `?${qs}` : ''}`)
  },
}
