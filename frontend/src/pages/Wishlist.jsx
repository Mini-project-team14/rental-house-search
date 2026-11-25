import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import PropertyList from '../components/PropertyList.jsx';

export default function Wishlist({
  savedProperties = [],
  savedIds = [],
  onToggleSave,
  onClearWishlist,
  onViewDetails,
  onContactOwner,
  onBrowseProperties
}) {
  const [sortOrder, setSortOrder] = useState('recent');

  const sorted = [...savedProperties].sort((a, b) => {
    if (sortOrder === 'price-asc') return Number(a.rent || 0) - Number(b.rent || 0);
    if (sortOrder === 'price-desc') return Number(b.rent || 0) - Number(a.rent || 0);
    return Number(b.property_id || 0) - Number(a.property_id || 0);
  });

  return (
    <section className="rf-page-pad">
      <div className="rf-container">
        <div className="rf-page-head">
          <div>
            <div className="rf-eyebrow">
              <span>SAVED COLLECTIONS</span>
              <span>•</span>
              <span className="rf-nav-badge">{savedProperties.length} Saved</span>
            </div>
            <h1>My Wishlist</h1>
            <p>
              Compare saved rental houses and PG listings side by side. Wishlist items are persisted
              locally in your browser session.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {savedProperties.length > 0 ? (
              <button type="button" className="rf-btn rf-btn-soft" onClick={onClearWishlist}>
                <Icon name="delete_sweep" size={17} />
                <span>Clear Wishlist</span>
              </button>
            ) : null}

            <select
              aria-label="Sort wishlist"
              className="rf-input-box"
              style={{ width: 'auto' }}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="recent">Recently Saved</option>
              <option value="price-asc">Rent: Low to High</option>
              <option value="price-desc">Rent: High to Low</option>
            </select>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="rf-status-card" role="status">
            <div className="rf-status-icon">
              <Icon name="favorite_border" size={30} />
            </div>
            <h3 style={{ margin: 0 }}>Your wishlist is currently empty</h3>
            <p style={{ margin: 0, color: 'var(--rf-on-variant)', maxWidth: '46ch' }}>
              Click the heart icon on any Rental House or PG card during search to save it here for
              comparison.
            </p>
            <button type="button" className="rf-btn rf-btn-secondary" onClick={onBrowseProperties}>
              <Icon name="search" size={17} />
              <span>Explore Properties</span>
            </button>
          </div>
        ) : (
          <PropertyList
            items={sorted}
            savedIds={savedIds}
            onToggleSave={onToggleSave}
            onViewDetails={onViewDetails}
            onContactOwner={onContactOwner}
            cols={3}
          />
        )}
      </div>
    </section>
  );
}
