import { request } from "./request.js";

// Form "authorId" kullanıyor, API ise "author" bekliyor
function toApiBook({ authorId, ...rest }) {
  return authorId !== undefined ? { ...rest, author: authorId } : rest;
}

export async function fetchBooks(filters = {}, { signal } = {}) {
  const params = new URLSearchParams();

  if (filters.genre) {
    params.set("genre", filters.genre);
  }
  if (filters.authorId) {
    params.set("author", filters.authorId);
  }
  if (filters.tag && filters.tag.trim()) {
    params.set("tag", filters.tag.trim());
  }
  if (filters.read === true || filters.read === false) {
    params.set("read", String(filters.read));
  }
  if (filters.q && filters.q.trim()) {
    params.set("q", filters.q.trim());
  }
  if (filters.sort) {
    const [sortField, sortOrder] = filters.sort.split(":");
    if (sortField) params.set("sort", sortField);
    if (sortOrder) params.set("order", sortOrder);
  }
  if (filters.page) {
    params.set("page", String(filters.page));
  }
  if (filters.limit) {
    params.set("limit", String(filters.limit));
  }

  const queryString = params.toString();
  const path = queryString ? `/api/books?${queryString}` : "/api/books";

  const { data, headers } = await request(path, { signal, withHeaders: true });
  const totalHeader = headers.get("X-Total-Count");
  const total = totalHeader !== null ? Number(totalHeader) : data.length;

  return { books: data, total };
}

export function fetchStats({ signal } = {}) {
  return request("/api/stats", { signal });
}

export function createBook(bookData) {
  return request("/api/books", {
    method: "POST",
    body: toApiBook(bookData),
  });
}

export function replaceBook(id, bookData) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: toApiBook(bookData),
  });
}

export function patchBook(id, partialData) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: partialData,
  });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, {
    method: "DELETE",
  });
}