import { useEffect, useState } from "react";

const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const EMPTY_FORM = {
  title: "",
  authorId: "",
  year: String(new Date().getFullYear()),
  genre: "fiction",
  tags: "",
  read: false,
  rating: "",
};

function getAuthorId(book) {
  if (!book) return "";
  if (book.authorId) return book.authorId;
  if (book.author && typeof book.author === "object") return book.author.id || "";
  return typeof book.author === "string" ? book.author : "";
}

export default function BookForm({
  authors = [],
  onCreateAuthor,
  editingBook,
  onCreate,
  onUpdate,
  onCancelEdit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [addingAuthor, setAddingAuthor] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newAuthorCountry, setNewAuthorCountry] = useState("");
  const [newAuthorBorn, setNewAuthorBorn] = useState("");
  const [authorSubmitting, setAuthorSubmitting] = useState(false);
  const [authorError, setAuthorError] = useState("");

  useEffect(() => {
    if (editingBook) {
      setForm({
        title: editingBook.title ?? "",
        authorId: getAuthorId(editingBook),
        year: String(editingBook.year ?? new Date().getFullYear()),
        genre: editingBook.genre ?? "fiction",
        tags: Array.isArray(editingBook.tags) ? editingBook.tags.join(", ") : "",
        read: Boolean(editingBook.read),
        rating:
          editingBook.rating !== null && editingBook.rating !== undefined
            ? String(editingBook.rating)
            : "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
    setSubmitError("");
  }, [editingBook]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "read" && !checked) {
        next.rating = "";
      }
      return next;
    });
  }

  function validate() {
    const nextErrors = {};
    const trimmedTitle = form.title.trim();
    const parsedYear = Number(form.year);
    const currentYear = new Date().getFullYear();

    if (!trimmedTitle) {
      nextErrors.title = "Title is required";
    } else if (trimmedTitle.length > 100) {
      nextErrors.title = "Title cannot exceed 100 characters";
    }

    if (!form.authorId) {
      nextErrors.authorId = "Please select an author";
    }

    if (!Number.isInteger(parsedYear) || parsedYear < 1000 || parsedYear > currentYear) {
      nextErrors.year = `Year must be an integer between 1000 and ${currentYear}`;
    }

    if (form.read && form.rating !== "") {
      const parsedRating = Number(form.rating);
      if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        nextErrors.rating = "Rating must be an integer between 1 and 5";
      }
    }

    return nextErrors;
  }

  async function handleQuickAuthorCreate() {
    const trimmedName = newAuthorName.trim();
    if (!trimmedName) {
      setAuthorError("Author name is required");
      return;
    }

    setAuthorSubmitting(true);
    setAuthorError("");
    try {
      const created = await onCreateAuthor({
        name: trimmedName,
        country: newAuthorCountry.trim() || undefined,
        born: newAuthorBorn !== "" ? Number(newAuthorBorn) : undefined,
      });
      setForm((prev) => ({ ...prev, authorId: created.id }));
      setNewAuthorName("");
      setNewAuthorCountry("");
      setNewAuthorBorn("");
      setAddingAuthor(false);
    } catch (err) {
      setAuthorError(err.message);
    } finally {
      setAuthorSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const parsedTags = form.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      title: form.title.trim(),
      authorId: form.authorId,
      year: Number(form.year),
      genre: form.genre,
      tags: [...new Set(parsedTags)],
      read: Boolean(form.read),
      rating: form.read && form.rating !== "" ? Number(form.rating) : null,
    };

    setSubmitting(true);
    setSubmitError("");
    try {
      if (editingBook) {
        await onUpdate(editingBook.id, payload);
      } else {
        await onCreate(payload);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card" aria-labelledby="book-form-heading">
      <h2 id="book-form-heading">
        {editingBook ? `Edit Book: ${editingBook.title}` : "Add a New Book"}
      </h2>

      {submitError && (
        <p className="error-banner" role="alert">
          {submitError}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="book-title">Title</label>
            <input
              id="book-title"
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              placeholder="Book title"
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="book-author">Author</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <select
                id="book-author"
                name="authorId"
                value={form.authorId}
                onChange={handleChange}
                style={{ flex: 1 }}
              >
                <option value="">Select an author...</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {onCreateAuthor && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setAddingAuthor((prev) => !prev);
                    setAuthorError("");
                  }}
                >
                  {addingAuthor ? "Close" : "+ New"}
                </button>
              )}
            </div>
            {errors.authorId && <span className="field-error">{errors.authorId}</span>}
          </div>

          {addingAuthor && (
            <div
              className="form-group"
              style={{
                gridColumn: "1 / -1",
                padding: "0.75rem",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                background: "#f9fafb",
              }}
            >
              <strong>Create New Author</strong>
              {authorError && <span className="field-error">{authorError}</span>}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                <input
                  type="text"
                  placeholder="Author name *"
                  value={newAuthorName}
                  onChange={(e) => setNewAuthorName(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Country (optional)"
                  value={newAuthorCountry}
                  onChange={(e) => setNewAuthorCountry(e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Birth year (optional)"
                  value={newAuthorBorn}
                  onChange={(e) => setNewAuthorBorn(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={authorSubmitting}
                  onClick={handleQuickAuthorCreate}
                >
                  {authorSubmitting ? "Adding..." : "Save Author"}
                </button>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="book-year">Publication Year</label>
            <input
              id="book-year"
              name="year"
              type="number"
              value={form.year}
              onChange={handleChange}
            />
            {errors.year && <span className="field-error">{errors.year}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="book-genre">Genre</label>
            <select
              id="book-genre"
              name="genre"
              value={form.genre}
              onChange={handleChange}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="book-tags">Tags (comma-separated)</label>
            <input
              id="book-tags"
              name="tags"
              type="text"
              value={form.tags}
              onChange={handleChange}
              placeholder="classic, sci-fi, favorite"
            />
          </div>

          <div className="form-group checkbox-group">
            <label htmlFor="book-read">
              <input
                id="book-read"
                name="read"
                type="checkbox"
                checked={form.read}
                onChange={handleChange}
              />
              Already read
            </label>
          </div>

          {form.read && (
            <div className="form-group">
              <label htmlFor="book-rating">Rating (1–5)</label>
              <select
                id="book-rating"
                name="rating"
                value={form.rating}
                onChange={handleChange}
              >
                <option value="">No rating</option>
                {[1, 2, 3, 4, 5].map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
              {errors.rating && <span className="field-error">{errors.rating}</span>}
            </div>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? "Saving..."
              : editingBook
              ? "Save Changes"
              : "Add Book"}
          </button>
          {editingBook && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancelEdit}
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
