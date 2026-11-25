export default function SearchBar({
  values,
  onChange,
  onSubmit,
  isLoading = false,
  showFilters = false,
  onToggleFilters
}) {
  return (
    <form className="search-bar-form" onSubmit={onSubmit} noValidate>
      <div className="search-bar-row">
        <div className="form-field">
          <label htmlFor="search-query">Keyword / Property / Amenity</label>
          <input
            id="search-query"
            name="query"
            type="text"
            value={values.query || ''}
            onChange={(event) => onChange('query', event.target.value)}
            placeholder="e.g. 2 BHK, PG, Wi-Fi, Parking"
          />
        </div>

        <div className="form-field">
          <label htmlFor="search-location">Location / City / Area</label>
          <input
            id="search-location"
            name="location"
            type="text"
            value={values.location || ''}
            onChange={(event) => onChange('location', event.target.value)}
            placeholder="e.g. Bengaluru, BTM Layout, Pune"
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {onToggleFilters ? (
        <div className="filters-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>
      ) : null}
    </form>
  );
}
