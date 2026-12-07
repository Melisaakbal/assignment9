const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Token ve 401 handler'ı burada tutulur; AuthContext bunları ayarlar
let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// Tüm API çağrıları bu fonksiyondan geçer. Bileşenler fetch'i doğrudan çağırmaz.
export async function request(
  path,
  { method = "GET", body, signal, withHeaders = false } = {}
) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const tokenSent = Boolean(authToken);
  if (tokenSent) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  // Token gönderildiği halde 401 geldiyse oturum bitmiştir
  if (response.status === 401 && tokenSent && unauthorizedHandler) {
    unauthorizedHandler();
  }

  let data = null;
  if (response.status !== 204) {
    const contentType = response.headers.get("content-type") || "";
    data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data?.error
        ? data.error
        : typeof data === "string" && data.trim()
        ? data.trim()
        : `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return withHeaders ? { data, headers: response.headers } : data;
}