import { useState } from "react";

// Yazar listesi. Düzenle/Sil butonlarını sadece admin görür; bu sadece
// sunucudaki kuralın yansımasıdır. Sunucu 403 dönerse mesajı gösterilir.
export default function AuthorsPanel({ authors, isAdmin, onUpdate, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  function startEdit(author) {
    setError("");
    setEditingId(author.id);
    setDraftName(author.name);
  }

  async function saveEdit(author) {
    setBusyId(author.id);
    setError("");
    try {
      await onUpdate(author.id, { name: draftName.trim() });
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(author) {
    setBusyId(author.id);
    setError("");
    try {
      await onDelete(author.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="form-panel" aria-labelledby="authors-heading">
      <h2 id="authors-heading">Authors</h2>
      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}
      {authors.length === 0 ? (
        <p className="status-message">No authors yet.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {authors.map((author) => {
            const isBusy = busyId === author.id;
            const isEditing = editingId === author.id;
            return (
              <li
                key={author.id}
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                  padding: "0.35rem 0",
                }}
              >
                {isEditing ? (
                  <>
                    <input
                      aria-label="Author name"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={isBusy}
                      onClick={() => saveEdit(author)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={isBusy}
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span style={{ flex: 1 }}>
                      {author.name}
                      {author.born ? ` (${author.born})` : ""}
                    </span>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={isBusy}
                          onClick={() => startEdit(author)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={isBusy}
                          onClick={() => remove(author)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}