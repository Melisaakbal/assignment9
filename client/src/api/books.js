const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function request(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data?.error
        ? data.error
        : typeof data === "string" && data.trim()
        ? data.trim()
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export async function fetchBooks(filters = {}, { signal } = {}) {
  const params = new URLSearchParams();

  if (filters.genre) {
    params.set("genre", filters.genre);
  }
  if (filters.authorId) {
    params.set("authorId", filters.authorId);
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

  const response = await fetch(`${BASE_URL}${path}`, { signal });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }

  const totalHeader = response.headers.get("X-Total-Count");
  const total = totalHeader !== null ? Number(totalHeader) : data.length;

  return { books: data, total };
}

export function fetchStats({ signal } = {}) {
  return request("/api/stats", { signal });
}

export function createBook(bookData) {
  return request("/api/books", {
    method: "POST",
    body: bookData,
  });
}

export function replaceBook(id, bookData) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: bookData,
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
