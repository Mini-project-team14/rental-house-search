import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';
import { getTenantByIdApi } from '../services/userService.js';

export default function ProfilePage({ currentUser, onOpenAuth }) {
  const [profile, setProfile] = useState(currentUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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
            <p>View your registered tenant account record retrieved from E2 &amp; PostgreSQL.</p>
          </div>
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
          <div className="rf-two-col">
            <div className="rf-surface-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                <div className="rf-avatar-circle" style={{ width: '56px', height: '56px' }}>
                  <Icon name="person" size={28} />
                </div>
                <div>
                  <h2 style={{ margin: 0 }}>{profile?.tenant_name || 'Tenant'}</h2>
                  <span className="rf-id-chip">Tenant ID #{profile?.tenant_id}</span>
                </div>
              </div>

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

            <div>
              <PendingIntegrationBanner
                feature="Profile Update, Password & Session Management"
                description="PUT /api/users/tenants/:id, password hashing, and active device management are pending schema & backend approval."
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
