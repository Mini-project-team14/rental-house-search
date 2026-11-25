import { useState } from 'react';
import SearchBar from '../components/SearchBar.jsx';
import SearchFilters from '../components/SearchFilters.jsx';
import PropertyList from '../components/PropertyList.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function SearchResults({
  formValues,
  validationErrors,
  onFieldChange,
  onSearchSubmit,
  onResetFilters,
  searchResult,
  isLoading,
  error,
  onRetry,
  onViewDetails
}) {
  const [showFilters, setShowFilters] = useState(true);
  const items = searchResult?.items || [];
  const totalResults =
    typeof searchResult?.total_results === 'number' ? searchResult.total_results : items.length;

  return (
    <div>
      <section className="search-panel" style={{ marginBottom: '1.5rem' }}>
        <SearchBar
          values={formValues}
          onChange={onFieldChange}
          onSubmit={onSearchSubmit}
          isLoading={isLoading}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((prev) => !prev)}
        />

        {showFilters ? (
          <SearchFilters
            values={formValues}
            errors={validationErrors}
            onChange={onFieldChange}
            onReset={onResetFilters}
            onApply={onSearchSubmit}
            isLoading={isLoading}
          />
        ) : null}
      </section>

      <div className="results-header">
        <div>
          <h1>Property Search Results</h1>
          {!isLoading && !error && searchResult ? (
            <p className="results-meta">
              Showing {items.length} of {totalResults} matching propert
              {totalResults === 1 ? 'y' : 'ies'}
              {typeof searchResult.execution_time_ms === 'number'
                ? ` • ${searchResult.execution_time_ms} ms`
                : ''}
              {typeof searchResult.worker_count === 'number'
                ? ` • ${searchResult.worker_count} E3 workers`
                : ''}
            </p>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <Loading message="Searching properties across multiprocess workers..." />
      ) : error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : (
        <PropertyList
          items={items}
          onViewDetails={onViewDetails}
          onResetFilters={onResetFilters}
        />
      )}
    </div>
  );
}
