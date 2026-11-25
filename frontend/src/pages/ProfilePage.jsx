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
            <div className="rf-eyebrow">MY ACCOUNT • TENANT PROFILE</div>
            <h1>Tenant Profile</h1>
            <p>Manage your registered tenant account details and launch personalized searches.</p>
          </div>
          {profile ? (
            <span className="rf-footer-pill">
              <Icon name="shield_person" size={16} />
              <span>Verified Tenant Account</span>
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
          <Loading message="Loading your profile..." />
        ) : error ? (
          <ErrorMessage error={error} />
        ) : (
          <div className="rf-two-col">
            <div className="rf-surface-card">
              <h3>Registered Tenant Details</h3>
              <div className="rf-detail-row">
                <span>Tenant ID</span>
                <strong>#{profile?.tenant_id || currentUser.tenant_id || '—'}</strong>
              </div>
              <div className="rf-detail-row">
                <span>Full Name</span>
                <strong>{profile?.tenant_name || currentUser.tenant_name || 'Guest'}</strong>
              </div>
              <div className="rf-detail-row">
                <span>Email Address</span>
                <strong>{profile?.email || currentUser.email}</strong>
              </div>
              <div className="rf-detail-row">
                <span>Phone Number</span>
                <strong className="tabular-nums">{profile?.phone || currentUser.phone || 'Not provided'}</strong>
              </div>
              <div className="rf-detail-row">
                <span>Account Role</span>
                <span className="rf-badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                  Tenant / Renter
                </span>
              </div>
            </div>

            <div className="rf-surface-card">
              <h3>Rental Search Preferences</h3>
              <p style={{ margin: '0 0 1rem', fontSize: '13px', color: 'var(--rf-on-variant)' }}>
                Configure your preferred city, accommodation type, and rent budget.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="pref-city">Target City</label>
                  <select
                    id="pref-city"
                    className="rf-input-box"
                    value={prefCity}
                    onChange={(e) => setPrefCity(e.target.value)}
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Pune">Pune</option>
                  </select>
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="pref-type">Property Category</label>
                  <select
                    id="pref-type"
                    className="rf-input-box"
                    value={prefType}
                    onChange={(e) => setPrefType(e.target.value)}
                  >
                    <option value="">Any (Rental Houses &amp; PGs)</option>
                    <option value="Rental House">Rental House Only</option>
                    <option value="PG">PG Accommodation Only</option>
                  </select>
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="pref-rent">Maximum Monthly Rent (INR ₹)</label>
                  <input
                    id="pref-rent"
                    type="number"
                    className="rf-input-box"
                    value={prefMaxRent}
                    onChange={(e) => setPrefMaxRent(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="rf-btn rf-btn-secondary"
                  onClick={() =>
                    onApplyPreferencesSearch({
                      city: prefCity,
                      property_type: prefType,
                      max_rent: prefMaxRent
                    })
                  }
                >
                  <Icon name="search" size={17} />
                  <span>Launch Search with Preferences</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
