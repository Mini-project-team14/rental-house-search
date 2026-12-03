import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import SearchBar from '../components/SearchBar.jsx';
import PropertyList from '../components/PropertyList.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { STITCH_ASSETS } from '../utils/stitchAssets.js';

const CATEGORIES = [
  {
    title: 'Rental Houses',
    badge: 'Rental House',
    icon: 'cottage',
    desc: 'Spacious independent houses and family units with verified location and owner details.',
    cta: 'Browse Rental Houses',
    image: STITCH_ASSETS.villaCat,
    criteria: { property_type: 'Rental House' }
  },
  {
    title: 'Girls PG',
    badge: 'Safe & Verified',
    icon: 'woman',
    desc: 'Comfortable girls PG stays with Wi-Fi, home-style meals, CCTV security, and study space.',
    cta: 'Browse Girls PG',
    image: STITCH_ASSETS.privateRoom,
    criteria: { property_type: 'Girls PG' }
  },
  {
    title: 'Boys PG',
    badge: 'Students & Working',
    icon: 'man',
    desc: 'Well-connected boys PG rooms near colleges and tech parks with power backup and parking.',
    cta: 'Browse Boys PG',
    image: STITCH_ASSETS.apartmentCat,
    criteria: { property_type: 'Boys PG' }
  },
  {
    title: 'All PG Accommodations',
    badge: 'Wi-Fi & Meals',
    icon: 'group',
    desc: 'Budget-friendly paying guest and co-living listings with flexible sharing options.',
    cta: 'Browse All PGs',
    image: STITCH_ASSETS.pgCat,
    criteria: { property_type: 'PG' }
  }
];

const BENEFITS = [
  {
    icon: 'speed',
    title: 'Instant Fast Search',
    desc: 'Find matching rental houses and PG accommodations in milliseconds across top residential localities.',
    foot: 'Real-Time Results'
  },
  {
    icon: 'tune',
    title: 'Granular Filters',
    desc: 'Filter accurately by city, locality, budget range, property type, room configuration, and amenities.',
    foot: 'Custom Criteria'
  },
  {
    icon: 'verified_user',
    title: '100% Verified Listings',
    desc: 'Every home includes genuine photographs, transparent monthly rent, amenity lists, and verified locations.',
    foot: 'Trusted Quality'
  },
  {
    icon: 'contact_phone',
    title: 'Direct Landlord Contact',
    desc: 'View direct phone numbers, email addresses, and contact notes to connect with owners with 0% brokerage fees.',
    foot: 'Zero Brokerage'
  }
];

export default function Home({
  formValues,
  validationErrors,
  onFieldChange,
  onBatchChange,
  onSearchSubmit,
  onCategorySearch,
  featuredResult,
  featuredLoading,
  featuredError,
  onRetryFeatured,
  savedIds,
  onToggleSave,
  onViewDetails,
  onContactOwner,
  onNavigate,
  currentUser = null
}) {
  const [activeTab, setActiveTab] = useState('all');

  const allItems = featuredResult?.items || [];
  const filteredFeatured = allItems.filter((item) => {
    const type = String(item.property_type || '').toLowerCase();
    const desc = String(item.description || '').toLowerCase();
    if (activeTab === 'all') return true;
    if (activeTab === 'house') {
      return type.includes('house');
    }
    if (activeTab === 'girls-pg') {
      return type === 'girls pg' || (type.includes('pg') && /\b(girls?|ladies|women|female)\b/.test(desc));
    }
    if (activeTab === 'boys-pg') {
      return type === 'boys pg' || (type.includes('pg') && /\b(boys?|gents|men|male)\b/.test(desc));
    }
    if (activeTab === 'pg') {
      return type.includes('pg');
    }
    return true;
  });

  const isOwner = currentUser?.role === 'OWNER';
  const isTenant = currentUser?.role === 'TENANT';

  return (
    <div>
      {/* HERO SECTION */}
      <section className="rf-hero">
        <div className="rf-hero-bg" style={{ backgroundImage: `url('${STITCH_ASSETS.heroBg}')` }} />
        <div className="rf-hero-scrim" />

        <div className="rf-container rf-hero-inner">
          <div className="rf-hero-pill">
            <span className="rf-pulse-dot" />
            <span>Direct Tenant-to-Owner Rental Discovery • 0% Brokerage</span>
          </div>

          <h1>
            Find Your Perfect <span className="rf-hero-accent">Rental Home</span>
          </h1>
          <p className="rf-hero-sub">
            Discover verified rental houses and PG accommodations with transparent pricing,
            amenities, and direct owner contact details.
          </p>

          <SearchBar
            values={formValues}
            errors={validationErrors}
            onChange={onFieldChange}
            onBatchChange={onBatchChange}
            onSubmit={onSearchSubmit}
          />

          <div className="rf-assurance-grid">
            <div className="rf-assurance-item">
              <div className="rf-assurance-icon">
                <Icon name="verified" size={22} />
              </div>
              <div>
                <div className="rf-assurance-val">{allItems.length || '100+'} Listings</div>
                <div className="rf-assurance-lbl">Verified Properties</div>
              </div>
            </div>
            <div className="rf-assurance-item">
              <div className="rf-assurance-icon">
                <Icon name="money_off" size={22} />
              </div>
              <div>
                <div className="rf-assurance-val">₹0 Brokerage</div>
                <div className="rf-assurance-lbl">Direct Owner Contact</div>
              </div>
            </div>
            <div className="rf-assurance-item">
              <div className="rf-assurance-icon">
                <Icon name="bolt" size={22} />
              </div>
              <div>
                <div className="rf-assurance-val">Instant Search</div>
                <div className="rf-assurance-lbl">Real-Time Availability</div>
              </div>
            </div>
            <div className="rf-assurance-item">
              <div className="rf-assurance-icon">
                <Icon name="shield_person" size={22} />
              </div>
              <div>
                <div className="rf-assurance-val">Verified Owners</div>
                <div className="rf-assurance-lbl">Transparent Pricing</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE BY PROPERTY TYPE */}
      <section className="rf-section">
        <div className="rf-container">
          <div className="rf-section-head">
            <div>
              <div className="rf-eyebrow">
                <Icon name="category" size={15} />
                <span>Categories</span>
              </div>
              <h2>Explore by Property Type</h2>
              <p>Browse verified rental houses and PG rooms tailored to your budget and city.</p>
            </div>
            <button
              type="button"
              className="rf-btn rf-btn-outline"
              onClick={() => onNavigate('results')}
            >
              <span>View all listings</span>
              <Icon name="arrow_forward" size={16} />
            </button>
          </div>

          <div className="rf-category-grid">
            {CATEGORIES.map((cat) => (
              <article key={cat.title} className="rf-cat-card">
                <div className="rf-cat-media" style={{ backgroundImage: `url('${cat.image}')` }}>
                  <div className="rf-cat-overlay" />
                  <span className="rf-cat-badge">{cat.badge}</span>
                  <div className="rf-cat-title">
                    <div className="rf-cat-icon">
                      <Icon name={cat.icon} size={18} />
                    </div>
                    <span>{cat.title}</span>
                  </div>
                </div>
                <div className="rf-cat-body">
                  <p>{cat.desc}</p>
                  <button
                    type="button"
                    className="rf-cat-cta"
                    onClick={() => onCategorySearch(cat.criteria)}
                  >
                    <span>{cat.cta}</span>
                    <Icon name="east" size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE FEATURED PROPERTIES */}
      <section className="rf-section rf-section-tinted" id="featured-section">
        <div className="rf-container">
          <div className="rf-section-head">
            <div>
              <div className="rf-eyebrow">
                <Icon name="verified" size={15} />
                <span>Available Rentals</span>
              </div>
              <h2>Featured Rental Properties</h2>
              <p>Handpicked verified houses and PG accommodations ready for immediate occupancy.</p>
            </div>

            <div className="rf-tabs-bar" role="tablist" aria-label="Filter featured listings">
              <button
                type="button"
                className={`rf-tab-btn${activeTab === 'all' ? ' active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                All
              </button>
              <button
                type="button"
                className={`rf-tab-btn${activeTab === 'house' ? ' active' : ''}`}
                onClick={() => setActiveTab('house')}
              >
                Rental Houses
              </button>
              <button
                type="button"
                className={`rf-tab-btn${activeTab === 'girls-pg' ? ' active' : ''}`}
                onClick={() => setActiveTab('girls-pg')}
              >
                Girls PG
              </button>
              <button
                type="button"
                className={`rf-tab-btn${activeTab === 'boys-pg' ? ' active' : ''}`}
                onClick={() => setActiveTab('boys-pg')}
              >
                Boys PG
              </button>
              <button
                type="button"
                className={`rf-tab-btn${activeTab === 'pg' ? ' active' : ''}`}
                onClick={() => setActiveTab('pg')}
              >
                All PGs
              </button>
            </div>
          </div>

          {featuredLoading ? (
            <Loading message="Loading available properties..." />
          ) : featuredError ? (
            <ErrorMessage error={featuredError} onRetry={onRetryFeatured} />
          ) : (
            <PropertyList
              items={filteredFeatured}
              properties={filteredFeatured}
              savedIds={savedIds}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
              onContactOwner={onContactOwner}
              emptyMessage="No properties found in this category right now. Check back soon!"
            />
          )}
        </div>
      </section>

      {/* WHY SEARCH WITH RENTFINDER */}
      <section className="rf-section">
        <div className="rf-container">
          <div className="rf-section-head center">
            <div className="rf-eyebrow">
              <Icon name="star" size={15} />
              <span>Platform Advantages</span>
            </div>
            <h2>Why Search with RentFinder?</h2>
            <p>
              Designed to connect prospective tenants directly with genuine landlords while
              eliminating middlemen and fake listings.
            </p>
          </div>

          <div className="rf-benefits-grid">
            {BENEFITS.map((item) => (
              <article key={item.title} className="rf-benefit-card">
                <div>
                  <div className="rf-benefit-icon">
                    <Icon name={item.icon} size={24} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
                <div className="rf-benefit-foot">
                  <span>{item.foot}</span>
                  <Icon name="arrow_forward" size={14} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="rf-section rf-section-tinted">
        <div className="rf-container">
          <div className="rf-section-head center">
            <div className="rf-eyebrow">
              <Icon name="route" size={15} />
              <span>Simple 3-Step Process</span>
            </div>
            <h2>How RentFinder Works</h2>
            <p>Find and verify your next rental home or PG in three straightforward steps.</p>
          </div>

          <div className="rf-steps-grid">
            <article className="rf-step-card">
              <div className="rf-step-top">
                <span className="rf-step-num">01</span>
                <div className="rf-step-badge">
                  <Icon name="search" size={20} />
                </div>
              </div>
              <h3>Search for properties</h3>
              <p>
                Enter your preferred city, locality, budget range, and room or BHK configuration.
              </p>
              <span className="rf-step-tag">Fast &amp; Accurate</span>
            </article>

            <article className="rf-step-card">
              <div className="rf-step-top">
                <span className="rf-step-num">02</span>
                <div className="rf-step-badge">
                  <Icon name="compare" size={20} />
                </div>
              </div>
              <h3>Compare details and rent</h3>
              <p>
                Review transparent rent pricing (₹), amenities, and photos, and save favorites to your Wishlist.
              </p>
              <span className="rf-step-tag">Transparent Pricing</span>
            </article>

            <article className="rf-step-card">
              <div className="rf-step-top">
                <span className="rf-step-num">03</span>
                <div className="rf-step-badge">
                  <Icon name="key" size={20} />
                </div>
              </div>
              <h3>Contact the owner directly</h3>
              <p>
                View direct phone numbers, email addresses, and availability notes to finalize your visit.
              </p>
              <span className="rf-step-tag">0% Brokerage</span>
            </article>
          </div>
        </div>
      </section>

      {/* ROLE-AWARE CALLOUT BANNER */}
      <section className="rf-section">
        <div className="rf-container">
          {isOwner ? (
            /* OWNER VIEW */
            <div className="rf-owner-banner">
              <div>
                <div className="rf-hero-pill" style={{ marginBottom: '0.75rem' }}>
                  <Icon name="dashboard" size={16} />
                  <span>Property Owner Dashboard</span>
                </div>
                <h2>Manage Your Property Listings</h2>
                <p>
                  View tenant inquiries, update monthly rents, and publish new rental houses or PG listings.
                </p>
                <div className="rf-owner-perks">
                  <span className="rf-owner-perk">
                    <Icon name="check_circle" size={16} />
                    <span>My Properties Portfolio</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="add_circle" size={16} />
                    <span>Instant Listing Publishing</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="chat" size={16} />
                    <span>Tenant Inquiries</span>
                  </span>
                </div>
              </div>

              <div className="rf-owner-banner-actions">
                <button
                  type="button"
                  className="rf-btn rf-btn-secondary"
                  style={{ padding: '0.85rem 1.75rem', fontSize: '15px' }}
                  onClick={() => onNavigate('owner-add-property')}
                >
                  <Icon name="add_home_work" size={20} />
                  <span>+ Add New Property</span>
                </button>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  style={{ color: 'var(--rf-secondary-fixed)', display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}
                  onClick={() => onNavigate('owner-dashboard')}
                >
                  <span>Open Owner Dashboard</span>
                  <Icon name="arrow_forward" size={15} />
                </button>
              </div>
            </div>
          ) : isTenant ? (
            /* TENANT VIEW */
            <div className="rf-owner-banner" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
              <div>
                <div className="rf-hero-pill" style={{ marginBottom: '0.75rem' }}>
                  <Icon name="favorite" size={16} />
                  <span>Looking for Your Ideal Place?</span>
                </div>
                <h2>Browse &amp; Save Verified Rental Homes</h2>
                <p>
                  Save your favorite listings to compare later, or contact verified property owners directly.
                </p>
                <div className="rf-owner-perks">
                  <span className="rf-owner-perk">
                    <Icon name="check_circle" size={16} />
                    <span>Zero Brokerage Fees</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="favorite" size={16} />
                    <span>Saved Wishlist</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="call" size={16} />
                    <span>Direct Landlord Access</span>
                  </span>
                </div>
              </div>

              <div className="rf-owner-banner-actions">
                <button
                  type="button"
                  className="rf-btn rf-btn-secondary"
                  style={{ padding: '0.85rem 1.75rem', fontSize: '15px' }}
                  onClick={() => onNavigate('results')}
                >
                  <Icon name="search" size={20} />
                  <span>Search Properties</span>
                </button>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  style={{ color: 'var(--rf-secondary-fixed)', display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}
                  onClick={() => onNavigate('wishlist')}
                >
                  <span>View Saved Wishlist ({savedIds.length})</span>
                  <Icon name="arrow_forward" size={15} />
                </button>
              </div>
            </div>
          ) : (
            /* GUEST VIEW */
            <div className="rf-owner-banner">
              <div>
                <div className="rf-hero-pill" style={{ marginBottom: '0.75rem' }}>
                  <Icon name="real_estate_agent" size={16} />
                  <span>For Independent Owners &amp; PG Operators</span>
                </div>
                <h2>Have a Property to Rent?</h2>
                <p>
                  List your independent house, flat, or PG in minutes and connect directly with verified tenants.
                </p>
                <div className="rf-owner-perks">
                  <span className="rf-owner-perk">
                    <Icon name="check_circle" size={16} />
                    <span>Dedicated Owner Suite</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="flash_on" size={16} />
                    <span>Instant Live Publishing</span>
                  </span>
                  <span className="rf-owner-perk">
                    <Icon name="dashboard" size={16} />
                    <span>Complete Listing Controls</span>
                  </span>
                </div>
              </div>

              <div className="rf-owner-banner-actions">
                <button
                  type="button"
                  className="rf-btn rf-btn-secondary"
                  style={{ padding: '0.85rem 1.75rem', fontSize: '15px' }}
                  onClick={() => onNavigate('owner-add-property')}
                >
                  <Icon name="add_home_work" size={20} />
                  <span>List Your Property Free</span>
                </button>
                <button
                  type="button"
                  className="rf-footer-link-btn"
                  style={{ color: 'var(--rf-secondary-fixed)', display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}
                  onClick={() => onNavigate('results')}
                >
                  <span>Explore All Rentals</span>
                  <Icon name="arrow_forward" size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
