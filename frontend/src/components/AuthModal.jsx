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
          <span>RentFinder Identity</span>
        </div>
        <h2 style={{ margin: '0.2rem 0 0.35rem', fontSize: '22px' }}>
          {mode === 'login' ? 'Sign In to RentFinder' : 'Create Your Account'}
        </h2>
        <p style={{ margin: '0 0 1rem', fontSize: '13px', color: 'var(--rf-on-variant)' }}>
          Connected to E2 user endpoints. Uses approved email &amp; role lookup (password column is
          pending schema approval).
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

        <div className="rf-field" style={{ marginBottom: '0.9rem' }}>
          <span className="rf-label">Select Role</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button
              type="button"
              className={`rf-btn ${role === 'TENANT' ? 'rf-btn-primary' : 'rf-btn-outline'}`}
              onClick={() => setRole('TENANT')}
            >
              <Icon name="person" size={16} />
              <span>Tenant</span>
            </button>
            <button
              type="button"
              className={`rf-btn ${role === 'OWNER' ? 'rf-btn-primary' : 'rf-btn-outline'}`}
              onClick={() => setRole('OWNER')}
            >
              <Icon name="real_estate_agent" size={16} />
              <span>Property Owner</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          {mode === 'register' ? (
            <div className="rf-field">
              <label className="rf-label" htmlFor="auth-name">
                {role === 'OWNER' ? 'Owner Name' : 'Full Name'}
              </label>
              <input
                id="auth-name"
                className="rf-input-box"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'OWNER' ? 'e.g. Rajesh Sharma' : 'e.g. Aditi Rao'}
              />
            </div>
          ) : null}

          <div className="rf-field">
            <label className="rf-label" htmlFor="auth-email">
              Registered Email Address
            </label>
            <input
              id="auth-email"
              className="rf-input-box"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>

          {mode === 'register' ? (
            <>
              <div className="rf-field">
                <label className="rf-label" htmlFor="auth-phone">
                  Phone Number
                </label>
                <input
                  id="auth-phone"
                  className="rf-input-box"
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>

              {role === 'OWNER' ? (
                <div className="rf-field">
                  <label className="rf-label" htmlFor="auth-contact-info">
                    Contact Availability (Optional)
                  </label>
                  <input
                    id="auth-contact-info"
                    className="rf-input-box"
                    type="text"
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="Available 9 AM - 8 PM"
                  />
                </div>
              ) : null}
            </>
          ) : null}

          {errorMsg ? <p className="rf-field-error">{errorMsg}</p> : null}

          <button type="submit" className="rf-btn rf-btn-secondary" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? `Continue as ${role === 'OWNER' ? 'Owner' : 'Tenant'}`
                : `Register as ${role === 'OWNER' ? 'Owner' : 'Tenant'}`}
          </button>
        </form>

        <div
          style={{
            marginTop: '1rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>Seeded demo accounts:</span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              className="rf-pill-btn"
              onClick={() => fillSeededDemo('TENANT')}
            >
              Demo Tenant
            </button>
            <button
              type="button"
              className="rf-pill-btn"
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
