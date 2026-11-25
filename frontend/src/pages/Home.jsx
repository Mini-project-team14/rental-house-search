import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import SearchBar from '../components/SearchBar.jsx';
import PropertyList from '../components/PropertyList.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const HERO_BG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDHuR9LmB099nuCEw19SACylishzuoVkyltvStJacppT7bAB35LcNkCWUCAeJ1Fi4aBDQiWV3HYb2p7UxLBaSpzZ-2xVkn5iOKd5mbYoR_FYTdyq340J-wceQuHXQhHeIxEjxnFxzf05W6kuxKFK1D25P8ER59huMbX-h61usdWyV5Dq9vqAsqQl-_Si2I7Yrdn_9s9mvYkNqGLhxnnh78v24tI4DK6DuruCIDZUyg';

const CATEGORIES = [
  {
    title: 'Independent Houses',
    badge: 'Rental House',
    icon: 'cottage',
    desc: 'Spacious independent houses and family units with verified location and owner details.',
    cta: 'Browse Houses',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBgmByeZu6Dx-OpqQ2jiwKxq3bDQMwWMrPkZ2bUPLI-3E0FAF_jTqNIU9M93eTPU11qm-Un-RBXD8ebvgkAdSSo38PC17OPui2xCXq1wrTgV3fxbzaMqMH45b9igWZ63eNvQfxFSnq5eCUQMtf2ZNJz7B9qW_TRosK0OB2a9yXM_MUlIaOg7MpuaV7KEfJV6LoruVrgAC-mTxlTZPrzrnC3f7Pji1Ln4EMSEJZMwwc',
    criteria: { property_type: 'Rental House' }
  },
  {
    title: '2 & 3 BHK Homes',
    badge: 'Family & Sharing',
    icon: 'domain',
    desc: 'Multi-room apartments and rental houses across Bengaluru, Pune, and residential hubs.',
    cta: 'Browse 2 BHK',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCUbxPjPwZVOWmn2zDqALjTX_RpaqVmR65LcXu_c8HqXXAJ-L7AE1MVlyajEI1bV_B-AU8UMR2_dMyvLXkFJqCyKvK6k4TxRCE9S1F-D4dvl7a-FiUpOtRGyliny6XG5TivyZqCB4C7TVNiQYdhnHlzpfkvqhmoLlreZUazN2wukjtxARb6zcYKRhNP4GwYZusHrKIfi2YFWdGnswE52MofGbUDiEh3G2kbg8Rmshk',
    criteria: { bhk_room_type: '2 BHK' }
  },
  {
    title: 'Private & Sharing Rooms',
    badge: 'Working Professionals',
    icon: 'bed',
    desc: 'Single and double sharing accommodations tailored for students and professionals.',
    cta: 'Browse Sharing Rooms',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBWMrLyy6f9mXHf5iujX3PFRBwzcQPnbB2hgHCMPDB2nnBsfZK1hWwBVfDY_0mPFdDgDQpb04kzmGmouMkiRk4rlX9n_LZ1R3zFEYacxD4Ag3f5N4EvXCp69h32ALhHXEJkx-aFXq-TPRmfTbgE_Hm6-HrbQ8GjWbVa6_9tcUo5DrpzCLSF-lBOsutaDls0Cy0Rhype9_G2_wX8chQE7l5a3YdimITsLOwUy5lqegg',
    criteria: { bhk_room_type: 'Double Sharing' }
  },
  {
    title: 'PG Accommodations',
    badge: 'Wi-Fi & Meals',
    icon: 'group',
    desc: 'Budget-friendly paying guest listings with Wi-Fi connectivity and daily meal options.',
    cta: 'Browse PGs',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCu-TcrEIzwNPxOHM9RSMn15Q6b3vN52x_XK3IX0BUafddfWssGQs_O-iqD4V4CWmGq3AX73WWzIDOqHdEhw3JuU_152SfoTRdZogm-X4PXxQtnQxxzoww1Z0aTc8Ji4RuItaU22rK5N6Gd_Xw4_0wQk7iZjdAw181y6o5B_mSqtWiXQahPOPbSJg8acovHi-H3BOIPNXURL40mn6lcFjy9p02v_xcaWOc0D5aOz_g',
    criteria: { property_type: 'PG' }
  }
];

const BENEFITS = [
  {
    icon: 'speed',
    title: 'Multiprocess Search',
    desc: 'C++ E3 coordinator partitions lookups across worker processes and E4 ranking engines via Windows Named Pipes.',
    foot: 'Parallel E3 Execution'
  },
  {
    icon: 'tune',
    title: 'Granular Filters',
    desc: 'Filter accurately by city, area, pincode, property type, BHK/room configuration, rent budget, and amenities.',
    foot: 'E4 Multi-Criteria Filter'
  },
  {
    icon: 'storage',
    title: 'Persistent Indexing',
    desc: 'Backed by E1 persistent B+ Tree & Inverted Indexes synchronized directly with PostgreSQL property tables.',
    foot: 'E1 Disk-Persisted Index'
  },
  {
    icon: 'contact_phone',
    title: 'Direct Owner Access',
    desc: 'Inspect full owner contact details directly on every listing without middleman brokerage barriers.',
    foot: 'Verified Owner Records'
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
  onNavigate
}) {
  const [activeTab, setActiveTab] = useState('all');

  const allItems = featuredResult?.items || [];
  const filteredFeatured = allItems.filter((item) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'house') {
      return String(item.property_type || '').toLowerCase().includes('house');
    }
    if (activeTab === 'pg') {
      return String(item.property_type || '').toLowerCase().includes('pg');
    }
    return true;
  });

  return (
    <div>
      {/* HERO SECTION */}
      <section className="rf-hero">
        <div className="rf-hero-bg" style={{ backgroundImage: `url('${HERO_BG}')` }} />
        <div className="rf-hero-scrim" />

        <div className="rf-container rf-hero-inner">
          <div className="rf-hero-pill">
            <span className="rf-pulse-dot" />
            <span>Multiprocess Search Engine with Persistent Index</span>
          </div>

          <h1>
            Find Your Perfect <span className="rf-hero-accent">Rental Home</span>
          </h1>
          <p className="rf-hero-sub">
            Discover rental houses and PG accommodations powered by our E1–E4 multiprocess
            indexed search architecture and PostgreSQL inventory.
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
                <div className="rf-assurance-val">{allItems.length || 'Live'} Listings</div>
                <div className="rf-assurance-lbl">PostgreSQL Backed</div>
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
                <div className="rf-assurance-val">E3 Named Pipes</div>
                <div className="rf-assurance-lbl">2 Parallel Workers</div>
              </div>
            </div>
            <div className="rf-assurance-item">
              <div className="rf-assurance-icon">
                <Icon name="shield_person" size={22} />
              </div>
              <div>
                <div className="rf-assurance-val">E4 Quick Sort</div>
                <div className="rf-assurance-lbl">Deduplicated Results</div>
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
              <span>View all inventory</span>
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
                <span>Live E2 → E3 → E4 → E1 Results</span>
              </div>
              <h2>Featured Rental Properties</h2>
              <p>Live listings retrieved from the PostgreSQL &amp; E1 indexed inventory.</p>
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
                className={`rf-tab-btn${activeTab === 'pg' ? ' active' : ''}`}
                onClick={() => setActiveTab('pg')}
              >
                PGs
              </button>
            </div>
          </div>

          {featuredLoading ? (
            <Loading message="Loading live properties from E2 backend..." />
          ) : featuredError ? (
            <ErrorMessage error={featuredError} onRetry={onRetryFeatured} />
          ) : (
            <PropertyList
              items={filteredFeatured}
              savedIds={savedIds}
              onToggleSave={onToggleSave}
              onViewDetails={onViewDetails}
              onContactOwner={onContactOwner}
              cols={4}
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
              Engineered as a four-engine multiprocess search architecture eliminating duplicate
              listings and unverified pricing.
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
              <span>Simple Onboarding</span>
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
                Enter your preferred city, area, pincode, budget range, and accommodation preference.
              </p>
              <span className="rf-step-tag">Partitioned across E3 workers</span>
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
                Review rent pricing (₹), room types, amenities, and exact locality details side by
                side or save favorites to Wishlist.
              </p>
              <span className="rf-step-tag">E4 HashTable deduplication</span>
            </article>

            <article className="rf-step-card">
              <div className="rf-step-top">
                <span className="rf-step-num">03</span>
                <div className="rf-step-badge">
                  <Icon name="key" size={20} />
                </div>
              </div>
              <h3>Contact the property owner</h3>
              <p>
                Open any listing to inspect verified owner contact phone, email, and availability
                notes directly.
              </p>
              <span className="rf-step-tag">Zero brokerage contact</span>
            </article>
          </div>
        </div>
      </section>

      {/* OWNER CTA BANNER */}
      <section className="rf-section">
        <div className="rf-container">
          <div className="rf-owner-banner">
            <div>
              <div className="rf-hero-pill" style={{ marginBottom: '0.75rem' }}>
                <Icon name="real_estate_agent" size={16} />
                <span>For Independent Owners &amp; PG Operators</span>
              </div>
              <h2>Have a Property to Rent?</h2>
              <p>
                List your independent house or PG in minutes and manage your inventory directly in
                the Owner Portal powered by E2 &amp; E1.
              </p>
              <div className="rf-owner-perks">
                <span className="rf-owner-perk">
                  <Icon name="check_circle" size={16} />
                  <span>Direct Owner Portal</span>
                </span>
                <span className="rf-owner-perk">
                  <Icon name="flash_on" size={16} />
                  <span>Live Index Sync</span>
                </span>
                <span className="rf-owner-perk">
                  <Icon name="dashboard" size={16} />
                  <span>CRUD Listing Controls</span>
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
                onClick={() => onNavigate('owner-dashboard')}
              >
                <span>Open Owner Dashboard</span>
                <Icon name="arrow_forward" size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
