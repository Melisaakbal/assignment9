import { request } from "./request.js";

export function fetchAuthors({ signal } = {}) {
  return request("/api/authors", { signal });
}

export function fetchAuthor(id, { signal } = {}) {
  return request(`/api/authors/${id}`, { signal });
}

export function createAuthor(authorData) {
  return request("/api/authors", {
    method: "POST",
    body: authorData,
  });
}

export function updateAuthor(id, updates) {
  return request(`/api/authors/${id}`, {
    method: "PATCH",
    body: updates,
  });
}

export function deleteAuthor(id) {
  return request(`/api/authors/${id}`, {
    method: "DELETE",
  });
}