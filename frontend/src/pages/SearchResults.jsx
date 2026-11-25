import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import SearchFilters from '../components/SearchFilters.jsx';
import PropertyList from '../components/PropertyList.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function SearchResults({
  formValues,
  validationErrors,
  onFieldChange,
  onSearchSubmit,
  onSortChange,
  onResetFilters,
  searchResult,
  isLoading,
  error,
  onRetry,
  savedIds,
  onToggleSave,
  onViewDetails,
  onContactOwner
}) {
  const [viewMode, setViewMode] = useState('grid');
  const items = searchResult?.items || [];
  const totalResults =
    typeof searchResult?.total_results === 'number' ? searchResult.total_results : items.length;

  const sortValue = formValues.sort_by
    ? `${formValues.sort_by}:${formValues.sort_order || 'asc'}`
    : '';

  const handleSortSelect = (e) => {
    const val = e.target.value;
    if (!val) {
      onSortChange('', 'asc');
      return;
    }
    const [sortBy, sortOrder] = val.split(':');
    onSortChange(sortBy, sortOrder || 'asc');
  };

  return (
    <div>
      {/* TOP FILTER BANNER */}
      <section className="rf-search-banner">
        <div className="rf-container">
          <div className="rf-search-banner-head">
            <span className="rf-footer-pill">
              <Icon name="verified" size={15} />
              <span>E2 → E3 Named Pipes → E4 Filtering &amp; Quick Sort → E1 Index</span>
            </span>
            <h1>Find Your Perfect Rental Home</h1>
            <p>
              Search verified rental houses and PG accommodations across locations, rent budgets,
              room configurations, and amenities.
            </p>
          </div>

          <SearchFilters
            values={formValues}
            errors={validationErrors}
            onChange={onFieldChange}
            onReset={onResetFilters}
            onSubmit={onSearchSubmit}
            isLoading={isLoading}
          />
        </div>
      </section>

      {/* RESULTS AREA */}
      <section className="rf-page-pad">
        <div className="rf-container">
          <div className="rf-results-bar">
            <div className="rf-results-title-wrap">
              <span className="rf-live-dot" />
              <div>
                <h2>
                  {isLoading
                    ? 'Searching Properties...'
                    : `Showing ${items.length} of ${totalResults} Available Propert${totalResults === 1 ? 'y' : 'ies'}`}
                </h2>
                <p>
                  {searchResult?.engine_mode === 'E3_MULTIPROCESS'
                    ? `${searchResult.worker_count ?? 2} E3 workers • ${
                        typeof searchResult.execution_time_ms === 'number'
                          ? `${searchResult.execution_time_ms} ms`
                          : 'indexed search'
                      } • Multiprocess Search`
                    : 'Catalog view (E2/E1) • Enter a query or apply filters above to run E3 multiprocess search'}
                </p>
              </div>
            </div>

            <div className="rf-results-controls">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="rf-label">Sort by:</span>
                <select
                  aria-label="Sort search results"
                  className="rf-input-box"
                  style={{ width: 'auto', padding: '0.45rem 0.75rem', fontSize: '13px' }}
                  value={sortValue}
                  onChange={handleSortSelect}
                >
                  <option value="">Default Order</option>
                  <option value="rent:asc">Price: Low to High</option>
                  <option value="rent:desc">Price: High to Low</option>
                  <option value="property_type:asc">Property Type (A–Z)</option>
                </select>
              </div>

              <div className="rf-view-toggle" role="group" aria-label="View layout">
                <button
                  type="button"
                  aria-label="Grid View"
                  className={`rf-icon-btn${viewMode === 'grid' ? ' active' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  <Icon name="grid_view" size={18} />
                </button>
                <button
                  type="button"
                  aria-label="List View"
                  className={`rf-icon-btn${viewMode === 'list' ? ' active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  <Icon name="view_list" size={18} />
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <Loading message="Searching properties across multiprocess workers..." />
          ) : error ? (
            <ErrorMessage error={error} onRetry={onRetry} />
          ) : (
            <PropertyList
              items={items}
              savedIds={savedIds}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
              onContactOwner={onContactOwner}
              onResetFilters={onResetFilters}
              viewMode={viewMode}
              cols={3}
            />
          )}
        </div>
      </section>
    </div>
  );
}
