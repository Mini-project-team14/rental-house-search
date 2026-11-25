import Icon from './Icon.jsx';

export default function Footer({ onNavigate, onFilterByType }) {
  return (
    <footer className="rf-footer">
      <div className="rf-container">
        <div className="rf-footer-grid">
          <div className="rf-footer-brand">
            <div className="rf-brand-btn" style={{ cursor: 'default' }}>
              <div className="rf-brand-icon">
                <Icon name="apartment" size={20} />
              </div>
              <span className="rf-brand-name">RentFinder</span>
            </div>
            <p>
              Rental House and PG Search Engine connecting tenants and property owners with fast
              indexed multiprocess search and transparent property specifications.
            </p>
            <div className="rf-footer-pills">
              <span className="rf-footer-pill">
                <Icon name="verified" size={14} />
                <span>PostgreSQL + E1 Index</span>
              </span>
              <span className="rf-footer-pill">
                <Icon name="bolt" size={14} />
                <span>E3 Multiprocess Workers</span>
              </span>
            </div>
          </div>

          <div className="rf-footer-col">
            <h4>Quick Links</h4>
            <ul className="rf-footer-links">
              <li>
                <button type="button" className="rf-footer-link-btn" onClick={() => onNavigate('home')}>
                  Home
                </button>
              </li>
              <li>
                <button type="button" className="rf-footer-link-btn" onClick={() => onNavigate('results')}>
                  Search Properties
                </button>
              </li>
              <li>
                <button type="button" className="rf-footer-link-btn" onClick={() => onNavigate('wishlist')}>
                  Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  onClick={() => onNavigate('owner-add-property')}
                >
                  List Your Property
                </button>
              </li>
              <li>
                <button type="button" className="rf-footer-link-btn" onClick={() => onNavigate('about')}>
                  About Us
                </button>
              </li>
              <li>
                <button type="button" className="rf-footer-link-btn" onClick={() => onNavigate('contact')}>
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="rf-footer-col">
            <h4>Search Categories</h4>
            <ul className="rf-footer-links">
              <li>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  onClick={() => onFilterByType('Rental House')}
                >
                  Rental Houses
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  onClick={() => onFilterByType('PG')}
                >
                  PG Accommodations
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  onClick={() => onFilterByType('', '2 BHK')}
                >
                  2 BHK Homes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  onClick={() => onFilterByType('PG', 'Double Sharing')}
                >
                  Sharing PG Rooms
                </button>
              </li>
            </ul>
          </div>

          <div className="rf-footer-col">
            <h4>Support &amp; Hubs</h4>
            <div className="rf-footer-support-item">
              <Icon name="mail" size={16} />
              <span>support@rentfinder.app</span>
            </div>
            <div className="rf-footer-support-item">
              <Icon name="call" size={16} />
              <span>+91 800-456-7890</span>
            </div>
            <div className="rf-footer-support-item">
              <Icon name="location_on" size={16} />
              <span>Bengaluru • Pune • Hyderabad • Delhi NCR</span>
            </div>
          </div>
        </div>

        <div className="rf-footer-bottom">
          <span>© 2026 RentFinder — Rental House and PG Search Engine.</span>
          <span>All rent values displayed in Indian Rupee (INR / ₹) via E2 API.</span>
        </div>
      </div>
    </footer>
  );
}
