const BASE_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "");
const TOKEN_KEY = "paylink_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const request = async (path, { method = "GET", body, auth = false } = {}) => {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "Cannot reach the server. Check your connection and try again.",
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // A logged-in request was rejected: the session is gone, so tell the app to sign out
    if (res.status === 401 && auth) {
      clearToken();
      window.dispatchEvent(new Event("paylink:unauthorized"));
    }
    throw new ApiError(
      res.status,
      data.error ?? "Something went wrong. Please try again.",
    );
  }

  return data;
};

export const authApi = {
  register: (body) => request("/api/auth/register", { method: "POST", body }),
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  updateMe: (body) =>
    request("/api/auth/me", { method: "PUT", body, auth: true }),
  changePassword: (body) =>
    request("/api/auth/change-password", { method: "POST", body, auth: true }),
  me: () => request("/api/auth/me", { auth: true }),
};

export const linksApi = {
  create: (body) => request("/api/links", { method: "POST", body, auth: true }),
  list: () => request("/api/links", { auth: true }),
  summary: () => request("/api/links/summary", { auth: true }),
  get: (id) => request(`/api/links/${id}`, { auth: true }),
  cancel: (id) =>
    request(`/api/links/${id}/cancel`, { method: "PATCH", auth: true }),
};

export const payApi = {
  getLink: (slug) => request(`/api/pay/${slug}`),
  start: (slug, phone) =>
    request(`/api/pay/${slug}`, { method: "POST", body: { phone } }),
  status: (slug) => request(`/api/pay/${slug}/status`),
};

// The status endpoint returns a relative path; this makes it a full address
export const receiptHref = (receiptUrl) => `${BASE_URL}${receiptUrl}`;
