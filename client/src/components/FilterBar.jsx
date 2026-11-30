const GENRES = ["", "fiction", "non-fiction", "science", "history", "fantasy", "other"];

export default function FilterBar({ filters, authors = [], onChange, onReset }) {
  function handleFieldChange(e) {
    const { name, value } = e.target;
    onChange(name, value);
  }

  const hasActiveFilters =
    filters.genre !== "" ||
    filters.authorId !== "" ||
    filters.tag !== "" ||
    filters.read !== "" ||
    filters.q !== "" ||
    filters.sort !== "createdAt:desc";

  return (
    <section className="filter-bar" aria-label="Filter and sort books">
      <div className="filter-grid">
        <div className="filter-group">
          <label htmlFor="filter-q">Search</label>
          <input
            id="filter-q"
            name="q"
            type="search"
            value={filters.q}
            onChange={handleFieldChange}
            placeholder="Title or author..."
          />
        </div>

        <div className="filter-group">
          <label htmlFor="filter-author">Author</label>
          <select
            id="filter-author"
            name="authorId"
            value={filters.authorId}
            onChange={handleFieldChange}
          >
            <option value="">All authors</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-genre">Genre</label>
          <select
            id="filter-genre"
            name="genre"
            value={filters.genre}
            onChange={handleFieldChange}
          >
            {GENRES.map((option) => (
              <option key={option || "all"} value={option}>
                {option === "" ? "All genres" : option}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-tag">Tag</label>
          <input
            id="filter-tag"
            name="tag"
            type="text"
            value={filters.tag}
            onChange={handleFieldChange}
            placeholder="e.g. sci-fi"
          />
        </div>

        <div className="filter-group">
          <label htmlFor="filter-read">Status</label>
          <select
            id="filter-read"
            name="read"
            value={filters.read}
            onChange={handleFieldChange}
          >
            <option value="">All</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-sort">Sort By</label>
          <select
            id="filter-sort"
            name="sort"
            value={filters.sort}
            onChange={handleFieldChange}
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="title:asc">Title (A–Z)</option>
            <option value="title:desc">Title (Z–A)</option>
            <option value="year:desc">Year (newest)</option>
            <option value="year:asc">Year (oldest)</option>
            <option value="rating:desc">Rating (highest)</option>
          </select>
        </div>

        <div className="filter-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onReset}
            disabled={!hasActiveFilters}
          >
            Reset Filters
          </button>
        </div>
      </div>
    </section>
  );
}
