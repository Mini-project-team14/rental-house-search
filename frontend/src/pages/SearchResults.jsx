import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import SearchFilters from '../components/SearchFilters.jsx';
import PropertyList from '../components/PropertyList.jsx';
import { formatRupees } from '../utils/searchValidation.js';

export default function SearchResults({
  formValues,
  validationErrors,
  onFieldChange,
  onBatchChange,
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
              <span>Verified Rentals • Direct Owner Contact • 0% Brokerage</span>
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
            onBatchChange={onBatchChange}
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
                  Verified listings updated in real time • Direct contact with landlords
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
                  <option value="">Default Ranking</option>
                  <option value="rent:asc">Rent: Low to High</option>
                  <option value="rent:desc">Rent: High to Low</option>
                  <option value="property_id:desc">Newest Listings</option>
                </select>
              </div>

              <div className="rf-view-toggle" role="group" aria-label="Result layout view mode">
                <button
                  type="button"
                  className={`rf-view-btn${viewMode === 'grid' ? ' active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid layout"
                >
                  <Icon name="grid_view" size={17} />
                </button>
                <button
                  type="button"
                  className={`rf-view-btn${viewMode === 'list' ? ' active' : ''}`}
                  onClick={() => setViewMode('list')}
                  aria-label="Compact list layout"
                >
                  <Icon name="view_list" size={17} />
                </button>
              </div>
            </div>
          </div>

          <PropertyList
            items={items}
            properties={items}
            isLoading={isLoading}
            error={error}
            onRetry={onRetry}
            savedIds={savedIds}
            onToggleSave={onToggleSave}
            onViewDetails={onViewDetails}
            onContactOwner={onContactOwner}
            viewMode={viewMode}
            onResetFilters={onResetFilters}
            emptyMessage="No rental listings matched your search criteria. Try widening your rent range or choosing another locality."
          />
        </div>
      </section>
    </div>
  );
}
