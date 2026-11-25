import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';
import { getTenantByIdApi } from '../services/userService.js';

export default function ProfilePage({ currentUser, onOpenAuth, onApplyPreferencesSearch }) {
  const [profile, setProfile] = useState(currentUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [prefCity, setPrefCity] = useState('Bengaluru');
  const [prefType, setPrefType] = useState('');
  const [prefMaxRent, setPrefMaxRent] = useState('25000');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      if (!currentUser?.tenant_id) {
        setProfile(currentUser);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const fresh = await getTenantByIdApi(currentUser.tenant_id, { signal: controller.signal });
        if (active) {
          setProfile({ ...fresh, role: 'TENANT' });
        }
      } catch (err) {
        if (err?.name !== 'AbortError' && active) {
          setError(err);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [currentUser]);

  return (
    <section className="rf-page-pad">
      <div className="rf-container">
        <div className="rf-page-head">
          <div>
            <div className="rf-eyebrow">ACCOUNT OVERVIEW • TENANT PORTAL</div>
            <h1>My Profile</h1>
            <p>Manage your registered tenant account record and launch personalized searches.</p>
          </div>
          {profile ? (
            <span className="rf-footer-pill">
              <Icon name="shield_person" size={16} />
              <span>Registered Tenant Record</span>
            </span>
          ) : null}
        </div>

        {!currentUser ? (
          <div className="rf-status-card">
            <div className="rf-status-icon">
              <Icon name="person_outline" size={30} />
            </div>
            <h3 style={{ margin: 0 }}>Sign in as a Tenant to view your profile</h3>
            <p style={{ margin: 0, color: 'var(--rf-on-variant)' }}>
              Log in with a registered email (such as demo tenant aarav.demo@example.com) or sign up.
            </p>
            <button type="button" className="rf-btn rf-btn-secondary" onClick={() => onOpenAuth('login')}>
              Login / Sign Up
            </button>
          </div>
        ) : loading ? (
          <Loading message="Fetching tenant profile from E2..." />
        ) : error ? (
          <ErrorMessage error={error} />
        ) : (
          <>
            {/* STITCH HERO BENTO PROFILE CARD */}
            <div className="rf-profile-hero">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', flexWrap: 'wrap' }}>
                <div className="rf-avatar-circle" style={{ width: '72px', height: '72px', fontSize: '26px', fontWeight: 700 }}>
                  {(profile?.tenant_name || 'T').slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '22px' }}>{profile?.tenant_name || 'Tenant'}</h2>
                    <span className="rf-id-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Icon name="verified" filled size={14} />
                      <span>Active Tenant Profile</span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.4rem', fontSize: '13px', color: 'var(--rf-on-variant)' }}>
                    <span>Tenant ID #{profile?.tenant_id}</span>
                    <span>•</span>
                    <span>{profile?.email}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--rf-surface-low)', padding: '0.65rem 1rem', borderRadius: '0.65rem' }}>
                <span style={{ fontSize: '13px', color: 'var(--rf-on-variant)', fontWeight: 600 }}>Profile Completeness</span>
                <strong style={{ color: 'var(--rf-secondary)', fontSize: '15px' }}>100%</strong>
              </div>
            </div>

            <div className="rf-two-col">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="rf-surface-card">
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Icon name="badge" size={21} />
                    <span>Profile Information</span>
                  </h2>
                  <div className="rf-detail-row">
                    <span>Full Name</span>
                    <strong>{profile?.tenant_name || 'Not set'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Email Address</span>
                    <strong>{profile?.email || 'Not set'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Phone Number</span>
                    <strong className="tabular-nums">{profile?.phone || 'Not set'}</strong>
                  </div>
                </div>

                {/* INTERACTIVE RENTAL PREFERENCES */}
                <div className="rf-surface-card">
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Icon name="tune" size={21} />
                    <span>Quick Search Preferences</span>
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--rf-on-variant)', marginTop: 0 }}>
                    Select your preferred city, accommodation type, and rent ceiling to run a live search.
                  </p>
                  <div className="rf-form-grid-2" style={{ marginBottom: '1rem' }}>
                    <div className="rf-field">
                      <label className="rf-label" htmlFor="pref-city">
                        Preferred City
                      </label>
                      <input
                        id="pref-city"
                        className="rf-input-box"
                        type="text"
                        value={prefCity}
                        onChange={(e) => setPrefCity(e.target.value)}
                      />
                    </div>
                    <div className="rf-field">
                      <label className="rf-label" htmlFor="pref-max-rent">
                        Max Monthly Budget (₹)
                      </label>
                      <input
                        id="pref-max-rent"
                        className="rf-input-box"
                        type="number"
                        min="0"
                        value={prefMaxRent}
                        onChange={(e) => setPrefMaxRent(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="rf-filter-group" style={{ marginBottom: '1rem' }}>
                    <span className="rf-label">Property Type:</span>
                    {['', 'Rental House', 'PG'].map((t) => (
                      <button
                        key={t || 'Any'}
                        type="button"
                        className={`rf-pill-btn${prefType === t ? ' active' : ''}`}
                        onClick={() => setPrefType(t)}
                      >
                        {t || 'All Types'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="rf-btn rf-btn-secondary"
                    onClick={() =>
                      onApplyPreferencesSearch?.({
                        city: prefCity,
                        property_type: prefType,
                        max_rent: prefMaxRent
                      })
                    }
                  >
                    <Icon name="search" size={17} />
                    <span>Search with My Preferences</span>
                  </button>
                </div>
              </div>

              <div>
                <PendingIntegrationBanner
                  feature="Profile Update, Password & Session Management"
                  description="PUT /api/users/tenants/:id, password hashing, and active device management are pending schema & backend approval."
                />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
