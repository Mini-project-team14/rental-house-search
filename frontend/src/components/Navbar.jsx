export default function Navbar({ currentPage, onNavigate, hasResults }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="navbar-brand"
          onClick={() => onNavigate('home')}
          aria-label="Go to Rental House and PG Search Engine Home"
        >
          <span className="brand-mark" aria-hidden="true">
            PG
          </span>
          <span className="brand-text">
            <span className="brand-title">Rental House &amp; PG Search</span>
            <span className="brand-subtitle">Multiprocess Search Engine</span>
          </span>
        </button>

        <nav className="navbar-links" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-link${currentPage === 'home' ? ' active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`nav-link${currentPage === 'results' ? ' active' : ''}`}
            onClick={() => onNavigate('results')}
          >
            Search Results{hasResults ? ' •' : ''}
          </button>
        </nav>
      </div>
    </header>
  );
}
