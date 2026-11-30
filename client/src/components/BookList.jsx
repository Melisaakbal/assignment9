export default function BookList({
  books,
  loading,
  error,
  busyId,
  onToggleRead,
  onRate,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return <p className="status-text">Loading books...</p>;
  }

  if (error) {
    return (
      <p className="error-banner" role="alert">
        {error}
      </p>
    );
  }

  if (books.length === 0) {
    return (
      <p className="status-text">
        No books found matching the current filters.
      </p>
    );
  }

  return (
    <section className="book-list" aria-label="Books">
      {books.map((book) => {
        const isBusy = busyId === book.id;
        const authorName =
          typeof book.author === "object" && book.author !== null
            ? book.author.name
            : book.author || "Unknown Author";

        return (
          <article key={book.id} className="book-card">
            <div className="book-card-header">
              <div>
                <h3 className="book-title">{book.title}</h3>
                <p className="book-meta">
                  {authorName} · {book.year} · {book.genre}
                </p>
                {Array.isArray(book.tags) && book.tags.length > 0 && (
                  <div
                    className="book-tags"
                    style={{
                      display: "flex",
                      gap: "0.35rem",
                      flexWrap: "wrap",
                      marginTop: "0.35rem",
                    }}
                  >
                    {book.tags.map((tag) => (
                      <span
                        key={tag}
                        className="badge"
                        style={{ fontSize: "0.75rem" }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span className={`badge ${book.read ? "read" : "unread"}`}>
                {book.read ? "Read" : "Unread"}
              </span>
            </div>

            <div className="book-card-controls">
              <button
                type="button"
                className="btn-secondary"
                disabled={isBusy}
                onClick={() => onToggleRead(book)}
              >
                {book.read ? "Mark as Unread" : "Mark as Read"}
              </button>

              <label className="rating-control">
                <span>Rating:</span>
                <select
                  value={book.rating === null ? "" : String(book.rating)}
                  disabled={isBusy || !book.read}
                  onChange={(e) =>
                    onRate(
                      book,
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                >
                  <option value="">No rating</option>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <option key={num} value={num}>
                      {num} / 5
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="btn-secondary"
                disabled={isBusy}
                onClick={() => onEdit(book)}
              >
                Edit
              </button>

              <button
                type="button"
                className="btn-danger"
                disabled={isBusy}
                onClick={() => onDelete(book)}
              >
                Delete
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
