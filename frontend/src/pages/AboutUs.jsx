import Icon from '../components/Icon.jsx';

const ADVANTAGES = [
  { icon: 'manage_search', title: 'Fast Search', desc: 'C++ E3 multiprocess workers search partitioned property IDs via Windows Named Pipes.' },
  { icon: 'domain', title: 'Houses & PGs', desc: 'Unified discovery for independent rental houses, apartments, and paying guest rooms.' },
  { icon: 'payments', title: 'Budget Filtering', desc: 'Transparent Indian Rupee (₹) rent range filters and E4 Quick Sort ordering.' },
  { icon: 'forum', title: 'Owner Contact', desc: 'Direct access to owner name, phone, email, and availability notes without brokers.' }
];

export default function AboutUs({ onNavigate }) {
  return (
    <section className="rf-page-pad">
      <div className="rf-container" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        <div className="rf-two-col" style={{ alignItems: 'center' }}>
          <div>
            <span className="rf-footer-pill" style={{ marginBottom: '0.85rem' }}>
              <Icon name="verified_user" size={15} />
              <span>DIRECT TENANT-TO-OWNER DISCOVERY</span>
            </span>
            <h1 style={{ fontSize: 'clamp(30px, 4vw, 44px)', lineHeight: 1.15, margin: '0 0 0.85rem' }}>
              Making Your Rental Search <span style={{ color: 'var(--rf-secondary)' }}>Simpler.</span>
            </h1>
            <p style={{ color: 'var(--rf-on-variant)', fontSize: '17px', margin: '0 0 1.4rem' }}>
              RentFinder is a Multiprocess Search Engine with Persistent Index designed to connect
              tenants and students directly with Rental House and PG listings.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
              <button type="button" className="rf-btn rf-btn-secondary" onClick={() => onNavigate('results')}>
                <span>Browse Verified Listings</span>
                <Icon name="arrow_forward" size={17} />
              </button>
              <button type="button" className="rf-btn rf-btn-outline" onClick={() => onNavigate('home')}>
                <span>Back to Search Home</span>
              </button>
            </div>
            <div className="rf-prop-spec-strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="rf-prop-spec-item">
                <Icon name="money_off" size={18} />
                <span>0% Brokerage</span>
              </div>
              <div className="rf-prop-spec-item">
                <Icon name="currency_rupee" size={18} />
                <span>INR Transparent</span>
              </div>
              <div className="rf-prop-spec-item">
                <Icon name="bolt" size={18} />
                <span>E1–E4 Architecture</span>
              </div>
            </div>
          </div>

          <div className="rf-surface-card" style={{ padding: '1rem' }}>
            <div
              className="rf-cat-media"
              style={{
                height: '290px',
                borderRadius: '0.75rem',
                backgroundImage:
                  "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDR63-c1Elot8_Havg6_l0AbVnyvO4bvRHRdxgDBRc5MqyjPc3aIfbzavwnwfx7ohj8WMLuoZVAn8CC1Zgrdl1ObBlNN3SX5DFplz9TR6XwxSkVmR1edtTDVNhvwxAncAhNst5PpcxrF2WobKRKSXyCSSGFaR9UpTXQGAHBk2ekV_xmqJ8fGVtVgQAwAf3yyIaw7ILkM20_-oFrT2Q4H0lYRgh2mlKhcLEif5XwVcc')"
              }}
            >
              <div className="rf-cat-overlay" />
              <div className="rf-cat-title">
                <div className="rf-cat-icon">
                  <Icon name="apartment" size={18} />
                </div>
                <span>E1 Persistent Index + E3 C++ Search</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="rf-section-head">
            <div>
              <div className="rf-eyebrow">Core Architecture</div>
              <h2>Core Platform Advantages</h2>
            </div>
          </div>
          <div className="rf-benefits-grid">
            {ADVANTAGES.map((a) => (
              <article key={a.title} className="rf-benefit-card">
                <div>
                  <div className="rf-benefit-icon">
                    <Icon name={a.icon} size={24} />
                  </div>
                  <h3>{a.title}</h3>
                  <p>{a.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="rf-owner-banner">
          <div>
            <h2>Ready to Find Your Next Home?</h2>
            <p>
              Search rental houses and PG accommodations across approved database records right now.
            </p>
          </div>
          <div className="rf-owner-banner-actions">
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button type="button" className="rf-btn rf-btn-secondary" onClick={() => onNavigate('results')}>
                <Icon name="search" size={18} />
                <span>Explore Properties</span>
              </button>
              <button type="button" className="rf-btn rf-btn-outline" onClick={() => onNavigate('contact')}>
                <span>Contact Support</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
