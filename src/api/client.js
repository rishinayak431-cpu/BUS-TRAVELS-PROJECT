const DEFAULT_PROD_API = 'https://bus-travels-project.onrender.com/api';
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '/api' : DEFAULT_PROD_API)
).replace(/\/+$/, '');
export const AUTH_TOKEN_KEY = 'btb_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new Error(
      import.meta.env.DEV
        ? 'Cannot reach the backend API. Make sure FastAPI is running on http://127.0.0.1:8000.'
        : `Cannot reach the backend API (${API_BASE}). If using Render free tier, wait ~30 seconds for the server to wake up and try again.`
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const detail = data?.detail;
    let message = `Request failed (${response.status})`;
    if (typeof detail === 'string') {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      message = detail.map((d) => d.msg || String(d)).join(', ');
    }
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // System
  health: () => request('/health'),

  // Auth
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminLogin: (payload) =>
    request('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  getMyBookings: () => request('/user/bookings'),

  // Public Buses, Offers & Bookings
  getLocations: () => request('/locations'),
  getBuses: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/buses${suffix}`);
  },
  getBusDetail: (busId, travelDate) => {
    const qs = travelDate ? `?travel_date=${encodeURIComponent(travelDate)}` : '';
    return request(`/buses/${busId}${qs}`);
  },
  getBusSeats: (busId, travelDate) => {
    const qs = travelDate ? `?travel_date=${encodeURIComponent(travelDate)}` : '';
    return request(`/buses/${busId}/seats${qs}`);
  },
  getOffers: () => request('/offers'),
  validateOffer: (code, subtotal) =>
    request('/offers/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  calculatePrice: (busId, seats, promoCode = '') =>
    request('/price/calculate', {
      method: 'POST',
      body: JSON.stringify({
        bus_id: Number(busId),
        seats,
        promo_code: promoCode || null,
      }),
    }),
  createBooking: (payload) =>
    request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  lookupBookings: ({ email = '', bookingRef = '' }) => {
    const qs = new URLSearchParams();
    if (email) qs.set('email', email);
    if (bookingRef) qs.set('booking_ref', bookingRef);
    return request(`/bookings?${qs.toString()}`);
  },
  getBookingByRef: (bookingRef) =>
    request(`/bookings/${encodeURIComponent(bookingRef)}`),
  cancelBooking: (bookingRef) =>
    request(`/bookings/${encodeURIComponent(bookingRef)}/cancel`, {
      method: 'POST',
    }),
  submitContact: (payload) =>
    request('/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin Dashboard
  adminOverview: () => request('/admin/overview'),
  adminBookings: ({ status = '', search = '' } = {}) => {
    const qs = new URLSearchParams();
    if (status && status !== 'all') qs.set('status', status);
    if (search) qs.set('search', search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/admin/bookings${suffix}`);
  },
  adminCancelBooking: (bookingRef) =>
    request(`/admin/bookings/${encodeURIComponent(bookingRef)}/cancel`, {
      method: 'POST',
    }),
  adminBuses: () => request('/admin/buses'),
  adminCreateBus: (payload) =>
    request('/admin/buses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateBus: (busId, payload) =>
    request(`/admin/buses/${busId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteBus: (busId) =>
    request(`/admin/buses/${busId}`, { method: 'DELETE' }),
  adminUsers: () => request('/admin/users'),
  adminToggleUserActive: (userId) =>
    request(`/admin/users/${userId}/toggle-active`, { method: 'PATCH' }),
  adminOffers: () => request('/admin/offers'),
  adminCreateOffer: (payload) =>
    request('/admin/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminToggleOffer: (offerId) =>
    request(`/admin/offers/${offerId}/toggle`, { method: 'PATCH' }),
  adminMessages: () => request('/admin/messages'),
};
