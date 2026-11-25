import { useState } from 'react';
import Icon from './Icon.jsx';
import {
  loginUserApi,
  registerOwnerApi,
  registerTenantApi
} from '../services/userService.js';

export default function AuthModal({ initialMode = 'login', onClose, onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [role, setRole] = useState('TENANT'); // 'TENANT' | 'OWNER'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      let userData;
      if (mode === 'login') {
        userData = await loginUserApi({ email, role });
      } else if (role === 'TENANT') {
        const created = await registerTenantApi({
          tenant_name: name,
          email,
          phone
        });
        userData = { ...created, role: 'TENANT' };
      } else {
        const created = await registerOwnerApi({
          owner_name: name,
          email,
          phone,
          contact_information: contactInfo
        });
        userData = { ...created, role: 'OWNER' };
      }
      onAuthSuccess(userData);
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillSeededDemo = (selectedRole) => {
    setMode('login');
    setRole(selectedRole);
    setErrorMsg('');
    setEmail(selectedRole === 'OWNER' ? 'ramesh.demo@example.com' : 'aarav.demo@example.com');
  };

  return (
    <div className="rf-modal-backdrop" role="dialog" aria-modal="true" aria-label="Account Access">
      <div className="rf-modal-panel">
        <button type="button" className="rf-modal-close" onClick={onClose} aria-label="Close modal">
          <Icon name="close" size={22} />
        </button>

        <div className="rf-eyebrow">
          <Icon name="verified_user" size={15} />
          <span>RentFinder Account</span>
        </div>
        <h2 style={{ margin: '0.2rem 0 0.35rem', fontSize: '22px' }}>
          {mode === 'login' ? 'Sign In to RentFinder' : 'Create Your Account'}
        </h2>
        <p style={{ margin: '0 0 1rem', fontSize: '13px', color: 'var(--rf-on-variant)' }}>
          {mode === 'login'
            ? 'Sign in with your registered email address to access your profile.'
            : 'Register your details to save favorites or publish rental listings.'}
        </p>

        <div className="rf-tabs-bar" style={{ width: '100%', marginBottom: '0.85rem' }}>
          <button
            type="button"
            className={`rf-tab-btn${mode === 'login' ? ' active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`rf-tab-btn${mode === 'register' ? ' active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
          >
            Sign Up
          </button>
        </div>

        {errorMsg ? (
          <div className="rf-alert rf-alert-error" style={{ marginBottom: '0.85rem' }}>
            <p style={{ margin: 0 }}>{errorMsg}</p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* Account Role Selector */}
          <div className="rf-field">
            <label className="rf-label">Account Role</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className={`rf-filter-chip${role === 'TENANT' ? ' active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setRole('TENANT')}
              >
                <Icon name="person" size={16} />
                <span>Tenant / Renter</span>
              </button>
              <button
                type="button"
                className={`rf-filter-chip${role === 'OWNER' ? ' active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setRole('OWNER')}
              >
                <Icon name="real_estate_agent" size={16} />
                <span>Property Owner</span>
              </button>
            </div>
          </div>

          {mode === 'register' ? (
            <>
              <div className="rf-field">
                <label className="rf-label" htmlFor="auth-name">
                  {role === 'OWNER' ? 'Owner Full Name *' : 'Tenant Full Name *'}
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  className="rf-input-box"
                  placeholder="e.g. Ramesh Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="rf-field">
                <label className="rf-label" htmlFor="auth-phone">
                  Phone Number *
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  className="rf-input-box"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              {role === 'OWNER' ? (
                <div className="rf-field">
                  <label className="rf-label" htmlFor="auth-contact-info">
                    Visiting Hours / Notes
                  </label>
                  <input
                    id="auth-contact-info"
                    type="text"
                    className="rf-input-box"
                    placeholder="e.g. Available daily 9 AM - 7 PM"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                  />
                </div>
              ) : null}
            </>
          ) : null}

          <div className="rf-field">
            <label className="rf-label" htmlFor="auth-email">
              Registered Email *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              className="rf-input-box"
              placeholder="e.g. ramesh.demo@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="rf-btn rf-btn-secondary"
            disabled={loading}
            style={{ width: '100%', marginTop: '0.35rem' }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo Fast Login */}
        <div style={{ marginTop: '1rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem' }}>
          <div style={{ fontSize: '11px', color: 'var(--rf-on-variant)', marginBottom: '0.5rem', fontWeight: 600 }}>
            QUICK DEMO SIGN IN:
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="rf-btn rf-btn-soft"
              style={{ flex: 1, fontSize: '12px', padding: '0.35rem' }}
              onClick={() => fillSeededDemo('TENANT')}
            >
              Demo Tenant
            </button>
            <button
              type="button"
              className="rf-btn rf-btn-soft"
              style={{ flex: 1, fontSize: '12px', padding: '0.35rem' }}
              onClick={() => fillSeededDemo('OWNER')}
            >
              Demo Owner
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
