import { useState } from 'react';
import SearchBar from '../components/SearchBar.jsx';
import SearchFilters from '../components/SearchFilters.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const ENGINES = [
  {
    code: 'E1',
    name: 'Persistent Index Management Engine',
    description: 'Maintains disk-persisted B+ Tree and Inverted Indexes backed by PostgreSQL.'
  },
  {
    code: 'E2',
    name: 'Web Communication Engine',
    description: 'Node.js & Express API gateway validating requests and managing responses.'
  },
  {
    code: 'E3',
    name: 'Multiprocess Search Engine',
    description: 'Windows C++ coordinator distributing partitioned queries across worker processes.'
  },
  {
    code: 'E4',
    name: 'Search and Ranking Engine',
    description: 'Applies multi-criteria filtering, Hash Table deduplication, and Quick Sort.'
  }
];

export default function Home({
  formValues,
  validationErrors,
  onFieldChange,
  onSearchSubmit,
  onResetFilters,
  isLoading,
  error
}) {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div>
      <section className="home-hero">
        <span className="hero-badge">Multiprocess Search Engine with Persistent Index</span>
        <h1>Find Rental Houses &amp; PG Accommodations</h1>
        <p>
          Search verified rental houses and paying guest listings powered by persistent indexing,
          parallel worker execution, and structured property filtering.
        </p>

        <div className="search-panel">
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
        </div>
      </section>

      {error ? (
        <div style={{ marginBottom: '1.5rem' }}>
          <ErrorMessage error={error} onRetry={onSearchSubmit} />
        </div>
      ) : null}

      <section className="intro-section" aria-label="Engine Architecture Overview">
        <h2>Four-Engine Search Architecture</h2>
        <div className="engine-overview-grid">
          {ENGINES.map((engine) => (
            <article key={engine.code} className="engine-overview-card">
              <span className="engine-tag">{engine.code}</span>
              <h3>{engine.name}</h3>
              <p>{engine.description}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
