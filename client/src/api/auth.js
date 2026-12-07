import { request } from "./request.js";

export function login(email, password) {
  return request("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function register(email, password) {
  return request("/api/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function fetchMe({ signal } = {}) {
  return request("/api/me", { signal });
}