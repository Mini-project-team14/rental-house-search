import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import SearchBar from '../components/SearchBar.jsx';
import PropertyList from '../components/PropertyList.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { STITCH_ASSETS } from '../utils/stitchAssets.js';

const HERO_SLIDES = [
  {
    src: '/assets/properties/modern_living_interior.jpg',
    alt: 'Sunlit modern apartment living interior with contemporary furnishings',
    tag: 'Modern Apartments',
    caption: 'Contemporary City Living'
  },
  {
    src: '/assets/properties/modern_duplex_exterior.jpg',
    alt: 'Beautiful independent duplex house exterior with landscaped porch',
    tag: 'Independent Houses',
    caption: 'Private Family Residences'
  },
  {
    src: '/assets/properties/hubballi_luxury_villa.jpg',
    alt: 'Architectural luxury villa with warm ambient lighting',
    tag: 'Luxury Villas',
    caption: 'Architectural Signature Homes'
  },
  {
    src: '/assets/properties/modern_bedroom_suite.jpg',
    alt: 'Modern bedroom interior suite with serene minimalist styling',
    tag: 'Bedroom Suites',
    caption: 'Thoughtfully Crafted Interiors'
  },
  {
    src: '/assets/properties/modern_pg_room.jpg',
    alt: 'Clean modern paying guest room and co-living accommodation',
    tag: 'PG Accommodations',
    caption: 'Move-In Ready Co-Living'
  },
  {
    src: '/assets/properties/modern_kitchen_dining.jpg',
    alt: 'Premium residential kitchen and open-plan dining space',
    tag: 'Premium Residences',
    caption: 'Direct From Verified Owners'
  }
];

const SLIDE_INTERVAL_MS = 5000;
const INITIAL_DISCOVERY_COUNT = 9;

const CATEGORIES = [
  {
    title: 'Independent Houses',
    badge: 'Rental House',
    icon: 'cottage',
    desc: 'Spacious independent houses and family units with verified location and owner details.',
    cta: 'Browse Houses',
    image: STITCH_ASSETS.villaCat,
    criteria: { property_type: 'Rental House' }
  },
  {
    title: '2 & 3 BHK Homes',
    badge: 'Family & Sharing',
    icon: 'domain',
    desc: 'Multi-room apartments and rental houses across Bengaluru, Pune, and residential hubs.',
    cta: 'Browse 2 BHK',
    image: STITCH_ASSETS.apartmentCat,
    criteria: { bhk_room_type: '2 BHK' }
  },
  {
    title: 'Private & Sharing Rooms',
    badge: 'Working Professionals',
    icon: 'bed',
    desc: 'Single and double sharing accommodations tailored for students and professionals.',
    cta: 'Browse Sharing Rooms',
    image: STITCH_ASSETS.privateRoom,
    criteria: { bhk_room_type: 'Double Sharing' }
  },
  {
    title: 'PG Accommodations',
    badge: 'Wi-Fi & Meals',
    icon: 'group',
    desc: 'Budget-friendly paying guest listings with Wi-Fi connectivity and daily meal options.',
    cta: 'Browse PGs',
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
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showAllFeatured, setShowAllFeatured] = useState(false);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const handleExploreScroll = () => {
    const target = document.getElementById('featured-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate('results');
    }
  };

  const allItems = featuredResult?.items || [];
  const filteredFeatured = allItems.filter((item) => {
    if (activeTab === 'all') return true;
    const typeLower = String(item.property_type || '').toLowerCase();
    const descLower = String(item.description || '').toLowerCase();
    if (activeTab === 'house') {
      return typeLower.includes('house');
    }
    if (activeTab === 'apartment') {
      return typeLower.includes('apartment') || descLower.includes('apartment');
    }
    if (activeTab === 'pg') {
      return typeLower.includes('pg');
    }
    return true;
  });

  const visibleFeatured = showAllFeatured
    ? filteredFeatured
    : filteredFeatured.slice(0, INITIAL_DISCOVERY_COUNT);

  const isOwner = currentUser?.role === 'OWNER';
  const isTenant = currentUser?.role === 'TENANT';
  const currentSlide = HERO_SLIDES[activeSlide];

  return (
    <div>
      {/* CINEMATIC HERO SECTION */}
      <section
        className="rf-hero"
        aria-label="Featured rental showcase"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="rf-hero-slides" aria-hidden="true">
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.src}
              className={`rf-hero-slide${idx === activeSlide ? ' is-active' : ''}`}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
          ))}
        </div>

        <div className="rf-hero-scrim" aria-hidden="true" />

        <div className="rf-container rf-hero-inner">
          <div className="rf-hero-stage">
            <div className="rf-hero-copy">
              <div className="rf-hero-eyebrow">
                <span className="rf-pulse-dot" />
                <span>Direct Owner Rentals • 0% Brokerage</span>
              </div>

              <h1>Find a Place You&apos;ll Love to Call Home.</h1>

              <p className="rf-hero-sub">
                Discover verified rental homes and PG accommodations directly from property owners.
                No brokerage. No hidden charges.
              </p>

              <div className="rf-hero-ctas">
                <button
                  type="button"
                  className="rf-btn rf-hero-cta-primary"
                  onClick={handleExploreScroll}
                >
                  <span>Explore Properties</span>
                  <Icon name="arrow_downward" size={18} />
                </button>
                <button
                  type="button"
                  className="rf-btn rf-hero-cta-secondary"
                  onClick={() => onNavigate('owner-add-property')}
                >
                  <Icon name="add_home_work" size={18} />
                  <span>List Your Property</span>
                </button>
              </div>
            </div>

            <div className="rf-hero-slider-ui">
              <div className="rf-slide-meta-pill">
                <span className="rf-slide-tag">{currentSlide.tag}</span>
                <span className="rf-slide-caption">{currentSlide.caption}</span>
              </div>

              <div className="rf-slider-controls">
                <button
                  type="button"
                  className="rf-slider-arrow"
                  onClick={handlePrevSlide}
                  aria-label="Previous property slide"
                >
                  <Icon name="chevron_left" size={20} />
                </button>

                <div className="rf-slider-dots" role="tablist" aria-label="Hero slide indicators">
                  {HERO_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.src}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeSlide}
                      aria-label={`Show slide ${idx + 1}: ${slide.tag}`}
                      className={`rf-slider-dot${idx === activeSlide ? ' active' : ''}`}
                      onClick={() => setActiveSlide(idx)}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  className="rf-slider-arrow"
                  onClick={handleNextSlide}
                  aria-label="Next property slide"
                >
                  <Icon name="chevron_right" size={20} />
                </button>
              </div>
            </div>
          </div>

          <SearchBar
            values={formValues}
            errors={validationErrors}
            onChange={onFieldChange}
            onBatchChange={onBatchChange}
            onSubmit={onSearchSubmit}
          />
        </div>
      </section>

      {/* PROPERTY DISCOVERY SECTION IMMEDIATELY BELOW HERO */}
      <section className="rf-section rf-discovery-section" id="featured-section">
        <div className="rf-container">
          <div className="rf-section-head">
            <div>
              <div className="rf-eyebrow">
                <Icon name="verified" size={15} />
                <span>Curated Discovery</span>
              </div>
              <h2>Explore Homes That Match Your Lifestyle</h2>
              <p>
                Verified rental houses, apartments, and PG stays ready for direct owner contact.
              </p>
            </div>

            <div className="rf-discovery-actions">
              <div className="rf-tabs-bar" role="tablist" aria-label="Filter discovery listings">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'all'}
                  className={`rf-tab-btn${activeTab === 'all' ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTab('all');
                    setShowAllFeatured(false);
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'house'}
                  className={`rf-tab-btn${activeTab === 'house' ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTab('house');
                    setShowAllFeatured(false);
                  }}
                >
                  Rental Houses
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'apartment'}
                  className={`rf-tab-btn${activeTab === 'apartment' ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTab('apartment');
                    setShowAllFeatured(false);
                  }}
                >
                  Apartments
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'pg'}
                  className={`rf-tab-btn${activeTab === 'pg' ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTab('pg');
                    setShowAllFeatured(false);
                  }}
                >
                  PG Accommodations
                </button>
              </div>

              <button
                type="button"
                className="rf-btn rf-btn-outline"
                onClick={() => onNavigate('results')}
              >
                <span>View all</span>
                <Icon name="arrow_forward" size={16} />
              </button>
            </div>
          </div>

          {featuredLoading ? (
            <Loading message="Loading available properties..." />
          ) : featuredError ? (
            <ErrorMessage error={featuredError} onRetry={onRetryFeatured} />
          ) : (
            <>
              <PropertyList
                items={visibleFeatured}
                properties={visibleFeatured}
                savedIds={savedIds}
                onToggleSave={onToggleSave}
                onViewDetails={onViewDetails}
                onContactOwner={onContactOwner}
                emptyMessage="No properties found in this category right now. Check back soon!"
              />

              {filteredFeatured.length > INITIAL_DISCOVERY_COUNT ? (
                <div className="rf-discovery-more">
                  <button
                    type="button"
                    className="rf-btn rf-btn-outline"
                    onClick={() => setShowAllFeatured((prev) => !prev)}
                  >
                    <span>
                      {showAllFeatured
                        ? 'Show Fewer Listings'
                        : `Show All ${filteredFeatured.length} Listings`}
                    </span>
                    <Icon name={showAllFeatured ? 'expand_less' : 'expand_more'} size={18} />
                  </button>
                  <button
                    type="button"
                    className="rf-btn rf-btn-secondary"
                    onClick={() => onNavigate('results')}
                  >
                    <span>Open Advanced Search</span>
                    <Icon name="tune" size={17} />
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      {/* EXPLORE BY PROPERTY TYPE */}
      <section className="rf-section rf-section-tinted">
        <div className="rf-container">
          <div className="rf-section-head">
            <div>
              <div className="rf-eyebrow">
                <Icon name="category" size={15} />
                <span>Categories</span>
              </div>
              <h2>Browse by Living Style</h2>
              <p>Find independent homes, family apartments, or co-living PGs tailored to your budget.</p>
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
            <div className="rf-owner-banner">
              <div>
                <div className="rf-hero-eyebrow" style={{ marginBottom: '0.75rem' }}>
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
            <div className="rf-owner-banner">
              <div>
                <div className="rf-hero-eyebrow" style={{ marginBottom: '0.75rem' }}>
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
            <div className="rf-owner-banner">
              <div>
                <div className="rf-hero-eyebrow" style={{ marginBottom: '0.75rem' }}>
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
