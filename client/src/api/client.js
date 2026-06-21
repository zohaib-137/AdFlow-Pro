const API = "/api";

function getToken() {
  return localStorage.getItem("adflow_token");
}

export async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const details = Array.isArray(data.errors)
      ? data.errors.map((err) => err.message).join(" ")
      : "";
    const message = [data.message, details].filter(Boolean).join(" - ");
    throw new Error(message || `Request failed: ${res.status}`);
  }
  return data;
}

export const authApi = {
  login: (body) =>
    api("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) =>
    api("/auth/register", { method: "POST", body: JSON.stringify(body) }),
};

export const publicApi = {
  packages: () => api("/packages"),
  categories: () => api("/categories"),
  cities: () => api("/cities"),
  ads: (params) => api(`/ads?${new URLSearchParams(params)}`),
  ad: (slug) => api(`/ads/${slug}`),
  question: () => api("/questions/random"),
};

// ─── Client (own data) ────────────────────────────────────────────────────────
export const clientApi = {
  dashboard: () => api("/client/dashboard"),
  createAd: (body) =>
    api("/client/ads", { method: "POST", body: JSON.stringify(body) }),
  updateAd: (id, body) =>
    api(`/client/ads/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteAd: (id) => api(`/client/ads/${id}`, { method: "DELETE" }),
  getAd: (id) => api(`/client/ads/${id}`),
  submitAd: (id) => api(`/client/ads/${id}/submit`, { method: "POST" }),
  payment: (body) =>
    api("/client/payments", { method: "POST", body: JSON.stringify(body) }),
  myPayments: () => api("/client/payments"),
  readNotif: (id) =>
    api(`/client/notifications/${id}/read`, { method: "PATCH" }),
};

// ─── Moderator ────────────────────────────────────────────────────────────────
export const modApi = {
  queue: (params = {}) =>
    api(`/moderator/review-queue?${new URLSearchParams(params)}`),
  flagged: () => api("/moderator/flagged"),
  getAd: (id) => api(`/moderator/ads/${id}`),
  review: (id, body) =>
    api(`/moderator/ads/${id}/review`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  addNote: (id, note) =>
    api(`/moderator/ads/${id}/note`, {
      method: "PATCH",
      body: JSON.stringify({ note }),
    }),
  stats: () => api("/moderator/stats"),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminApi = {
  // Payments
  paymentQueue: () => api("/admin/payment-queue"),
  verifyPayment: (id, body) =>
    api(`/admin/payments/${id}/verify`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  // Ads
  allAds: (params = {}) => api(`/admin/ads?${new URLSearchParams(params)}`),
  publish: (id, body) =>
    api(`/admin/ads/${id}/publish`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  archiveAd: (id) => api(`/admin/ads/${id}`, { method: "DELETE" }),
  // Analytics
  analytics: () => api("/admin/analytics/summary"),
  auditLogs: (params = {}) =>
    api(`/admin/audit-logs?${new URLSearchParams(params)}`),
  // Users
  users: (params = {}) => api(`/admin/users?${new URLSearchParams(params)}`),
  updateUser: (id, body) =>
    api(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  suspendUser: (id) => api(`/admin/users/${id}`, { method: "DELETE" }),
  // Categories
  adminCategories: () => api("/admin/categories"),
  createCategory: (body) =>
    api("/admin/categories", { method: "POST", body: JSON.stringify(body) }),
  updateCategory: (id, body) =>
    api(`/admin/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteCategory: (id) => api(`/admin/categories/${id}`, { method: "DELETE" }),
  // Cities
  adminCities: () => api("/admin/cities"),
  createCity: (body) =>
    api("/admin/cities", { method: "POST", body: JSON.stringify(body) }),
  updateCity: (id, body) =>
    api(`/admin/cities/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteCity: (id) => api(`/admin/cities/${id}`, { method: "DELETE" }),
  // Packages
  adminPackages: () => api("/admin/packages"),
  createPackage: (body) =>
    api("/admin/packages", { method: "POST", body: JSON.stringify(body) }),
  updatePackage: (id, body) =>
    api(`/admin/packages/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deletePackage: (id) => api(`/admin/packages/${id}`, { method: "DELETE" }),
  // Notifications
  sendNotification: (body) =>
    api("/admin/notifications", { method: "POST", body: JSON.stringify(body) }),
  // Health
  health: () => api("/health/db"),
};
