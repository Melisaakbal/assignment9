import { request } from "./books.js";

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
