import { useCallback, useEffect, useState } from "react";
import {
  createBook,
  deleteBook,
  fetchBooks,
  fetchStats,
  patchBook,
  replaceBook,
} from "../api/books.js";
import {
  createAuthor,
  deleteAuthor,
  fetchAuthors,
  updateAuthor,
} from "../api/authors.js";
import { useAuth } from "../AuthContext.jsx";
import AuthorsPanel from "../components/AuthorsPanel";
import BookForm from "../components/BookForm";
import BookList from "../components/BookList";
import FilterBar from "../components/FilterBar";
import StatsPanel from "../components/StatsPanel";

const INITIAL_FILTERS = {
  genre: "",
  authorId: "",
  tag: "",
  read: "",
  q: "",
  sort: "createdAt:desc",
};

const PAGE_LIMIT = 5;

export default function BooksPage() {
  const { user, logout } = useAuth();
  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const triggerReload = useCallback(() => {
    setReloadTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAuthors() {
      try {
        const data = await fetchAuthors({ signal: controller.signal });
        setAuthors(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setActionError(err.message);
        }
      }
    }

    loadAuthors();
    return () => controller.abort();
  }, [reloadTick]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setListError("");

    const queryFilters = {
      genre: filters.genre || undefined,
      authorId: filters.authorId || undefined,
      tag: filters.tag || undefined,
      read:
        filters.read === "true"
          ? true
          : filters.read === "false"
          ? false
          : undefined,
      q: filters.q || undefined,
      sort: filters.sort || undefined,
      page,
      limit: PAGE_LIMIT,
    };

    async function loadData() {
      try {
        const [booksResult, statsData] = await Promise.all([
          fetchBooks(queryFilters, { signal: controller.signal }),
          fetchStats({ signal: controller.signal }),
        ]);
        setBooks(booksResult.books);
        setTotalBooks(booksResult.total);
        setStats(statsData);
      } catch (err) {
        if (err.name !== "AbortError") {
          setListError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, [filters, page, reloadTick]);

  function handleFilterChange(name, value) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleResetFilters() {
    setPage(1);
    setFilters(INITIAL_FILTERS);
  }

  async function handleCreateAuthor(authorData) {
    setActionError("");
    const created = await createAuthor(authorData);
    setAuthors((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    );
    return created;
  }
  // Ekran ancak sunucu onayladıktan sonra güncellenir
  async function handleUpdateAuthor(id, updates) {
    const updated = await updateAuthor(id, updates);
    setAuthors((prev) =>
      prev
        .map((a) => (a.id === updated.id ? updated : a))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    triggerReload();
  }

  async function handleDeleteAuthor(id) {
    await deleteAuthor(id);
    setAuthors((prev) => prev.filter((a) => a.id !== id));
  }
  async function handleCreateBook(bookData) {
    setActionError("");
    await createBook(bookData);
    setPage(1);
    triggerReload();
  }

  async function handleUpdateBook(id, bookData) {
    setActionError("");
    await replaceBook(id, bookData);
    setEditingBook(null);
    triggerReload();
  }

  async function handleToggleRead(book) {
    setBusyId(book.id);
    setActionError("");
    const nextRead = !book.read;
    const patchPayload = {
      read: nextRead,
      rating: nextRead ? book.rating : null,
    };

    try {
      await patchBook(book.id, patchPayload);
      triggerReload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRate(book, nextRating) {
    setBusyId(book.id);
    setActionError("");
    try {
      await patchBook(book.id, { rating: nextRating });
      triggerReload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(book) {
    setBusyId(book.id);
    setActionError("");
    try {
      await deleteBook(book.id);
      if (editingBook && editingBook.id === book.id) {
        setEditingBook(null);
      }
      if (books.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        triggerReload();
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function handleStartEdit(book) {
    setActionError("");
    setEditingBook(book);
  }

  const totalPages = Math.max(1, Math.ceil(totalBooks / PAGE_LIMIT));

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Reading List</h1>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span>
            Signed in as <strong>{user.email}</strong> ({user.role})
          </span>
          <button type="button" className="btn-secondary" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </header>
      <main className="app-main">
        <StatsPanel stats={stats} />
        <BookForm
          authors={authors}
          onCreateAuthor={handleCreateAuthor}
          editingBook={editingBook}
          onCreate={handleCreateBook}
          onUpdate={handleUpdateBook}
          onCancelEdit={() => setEditingBook(null)}
        />
        {actionError && (
          <p className="error-banner" role="alert">
            {actionError}
          </p>
        )}
        <AuthorsPanel
          authors={authors}
          isAdmin={user.role === "admin"}
          onUpdate={handleUpdateAuthor}
          onDelete={handleDeleteAuthor}
        />
        <FilterBar
          filters={filters}
          authors={authors}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />
        <BookList
          books={books}
          loading={loading}
          error={listError}
          busyId={busyId}
          onToggleRead={handleToggleRead}
          onRate={handleRate}
          onEdit={handleStartEdit}
          onDelete={handleDelete}
        />
        {!loading && !listError && (
          <div
            className="pagination-bar"
            style={{
              display: "flex",
              gap: "0.75rem",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "1rem",
            }}
          >
            <span>
              Page {page} of {totalPages} ({totalBooks} total)
            </span>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}