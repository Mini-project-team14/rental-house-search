import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';
import OwnerAddProperty from './OwnerAddProperty.jsx';
import {
  deletePropertyApi,
  fetchAllPropertiesApi,
  updatePropertyApi
} from '../services/searchService.js';
import { getOwnerByIdApi } from '../services/userService.js';
import { formatPropertyLocation, formatRupees } from '../utils/searchValidation.js';
import { getPropertyCoverFallback } from '../utils/stitchAssets.js';

export default function OwnerPortal({
  activeTab,
  currentUser,
  onNavigate,
  onViewProperty,
  onOpenAuth,
  onLogout,
  onNotify
}) {
  const [properties, setProperties] = useState([]);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [filterText, setFilterText] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'house' | 'pg'
  const [editingProp, setEditingProp] = useState(null);
  const [editRent, setEditRent] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const isOwner = currentUser?.role === 'OWNER';
  const ownerIdFilter = isOwner ? currentUser.owner_id : null;

  const loadOwnerData = useCallback(async (signal) => {
    if (!ownerIdFilter) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllPropertiesApi({ ownerId: ownerIdFilter, signal });
      setProperties(Array.isArray(list) ? list : []);
      const ownerData = await getOwnerByIdApi(ownerIdFilter, { signal });
      setOwnerProfile(ownerData);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [ownerIdFilter]);

  useEffect(() => {
    if (ownerIdFilter) {
      const controller = new AbortController();
      loadOwnerData(controller.signal);
      return () => controller.abort();
    }
  }, [ownerIdFilter, loadOwnerData]);

  const handleDelete = async (propertyId) => {
    setActionError(null);
    try {
      await deletePropertyApi(propertyId);
      setProperties((prev) => prev.filter((p) => p.property_id !== propertyId));
      onNotify?.(`Property #${propertyId} deleted successfully.`);
    } catch (err) {
      setActionError(err);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingProp) return;
    setActionError(null);
    try {
      const updated = await updatePropertyApi(editingProp.property_id, {
        rent: Number(editRent),
        description: editDesc
      });
      setProperties((prev) =>
        prev.map((p) => (p.property_id === updated.property_id ? updated : p))
      );
      setEditingProp(null);
      onNotify?.(`Property #${updated.property_id} updated successfully.`);
    } catch (err) {
      setActionError(err);
    }
  };

  const filteredProps = properties.filter((p) => {
    const pType = String(p.property_type || '').toLowerCase();
    if (typeFilter === 'house' && !pType.includes('house')) {
      return false;
    }
    if (typeFilter === 'girls-pg' && pType !== 'girls pg') {
      return false;
    }
    if (typeFilter === 'boys-pg' && pType !== 'boys pg') {
      return false;
    }
    if (typeFilter === 'pg' && !pType.includes('pg')) {
      return false;
    }
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      String(p.property_type || '').toLowerCase().includes(q) ||
      String(p.bhk_room_type || '').toLowerCase().includes(q) ||
      String(p.location_details?.area || '').toLowerCase().includes(q) ||
      String(p.location_details?.city || '').toLowerCase().includes(q)
    );
  });

  const navGroups = [
    {
      label: 'MANAGEMENT',
      items: [
        { key: 'owner-dashboard', icon: 'dashboard', label: 'Dashboard Overview' },
        { key: 'owner-properties', icon: 'apartment', label: 'My Properties', badge: properties.length },
        { key: 'owner-add-property', icon: 'add_circle_outline', label: 'Add New Property' },
        { key: 'owner-inquiries', icon: 'chat_bubble_outline', label: 'Property Inquiries' }
      ]
    },
    {
      label: 'ACCOUNT',
      items: [
        { key: 'owner-profile', icon: 'person_outline', label: 'Owner Profile' },
        { key: 'owner-settings', icon: 'settings', label: 'Settings' }
      ]
    }
  ];

  // If user is not authenticated as an Owner, guard the owner suite securely!
  if (!isOwner) {
    return (
      <div className="rf-container" style={{ padding: '3rem 1rem', maxWidth: '600px', margin: '0 auto' }}>
        <div className="rf-status-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
          <div className="rf-status-icon" style={{ margin: '0 auto 1rem' }}>
            <Icon name="real_estate_agent" size={36} />
          </div>
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '24px' }}>Owner Suite Access Required</h2>
          <p style={{ color: 'var(--rf-on-variant)', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
            {currentUser?.role === 'TENANT'
              ? 'You are currently logged in as a Tenant. To list and manage rental accommodations, please sign in with your Property Owner account.'
              : 'Please sign in or register as a Property Owner to manage your rental listings, update pricing, and view tenant inquiries.'}
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="rf-btn rf-btn-secondary"
              onClick={() => onOpenAuth('login')}
            >
              <Icon name="login" size={17} />
              <span>Sign In as Property Owner</span>
            </button>
            <button
              type="button"
              className="rf-btn rf-btn-outline"
              onClick={() => onOpenAuth('register')}
            >
              <span>Register as Owner</span>
            </button>
            <button
              type="button"
              className="rf-btn rf-btn-soft"
              onClick={() => onNavigate('home')}
            >
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rf-owner-shell">
      <aside className="rf-owner-sidebar" aria-label="Owner Suite navigation">
        <div>
          <div style={{ padding: '0 0.75rem 1rem', borderBottom: '1px solid #f1f5f9', marginBottom: '1rem' }}>
            <div style={{ fontWeight: 700, fontSize: '15px' }}>RentFinder Owner Suite</div>
            <div style={{ fontSize: '12px', color: 'var(--rf-secondary)', fontWeight: 600 }}>
              Logged in: {currentUser.owner_name}
            </div>
          </div>

          {navGroups.map((group) => (
            <div key={group.label} className="rf-owner-nav-group">
              <div className="rf-owner-nav-label">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`rf-owner-nav-btn${activeTab === item.key ? ' active' : ''}`}
                  onClick={() => onNavigate(item.key)}
                >
                  <span className="rf-owner-nav-left">
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' ? (
                    <span className="rf-nav-badge">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <button type="button" className="rf-owner-nav-btn" onClick={() => onNavigate('home')}>
            <span className="rf-owner-nav-left">
              <Icon name="open_in_new" size={18} />
              <span>View Public Search</span>
            </span>
          </button>
          <button type="button" className="rf-owner-nav-btn" style={{ color: 'var(--rf-error)' }} onClick={onLogout}>
            <span className="rf-owner-nav-left">
              <Icon name="logout" size={18} />
              <span>Logout</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="rf-owner-main">
        {/* OWNER TOPBAR */}
        <div className="rf-owner-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '220px' }}>
            <strong style={{ fontSize: '15px', whiteSpace: 'nowrap' }}>
              {activeTab === 'owner-dashboard'
                ? 'Owner Dashboard'
                : activeTab === 'owner-add-property'
                  ? 'Add New Property'
                  : 'My Properties'}
            </strong>
            <input
              type="search"
              className="rf-input-box"
              style={{ maxWidth: '340px', padding: '0.45rem 0.75rem', fontSize: '13px' }}
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter my listings by type, locality..."
            />
          </div>
          <button
            type="button"
            className="rf-btn rf-btn-secondary"
            onClick={() => onNavigate('owner-add-property')}
          >
            <Icon name="add" size={17} />
            <span>Add Property</span>
          </button>
        </div>

        {actionError ? (
          <div style={{ marginBottom: '1rem' }}>
            <ErrorMessage error={actionError} />
          </div>
        ) : null}

        {activeTab === 'owner-add-property' ? (
          <OwnerAddProperty
            currentUser={currentUser}
            knownProperties={properties}
            onCreated={(created) => {
              setProperties((prev) => [created, ...prev]);
              onNotify?.(`Property #${created.property_id} published successfully!`);
              onNavigate('owner-properties');
            }}
            onCancel={() => onNavigate('owner-properties')}
          />
        ) : activeTab === 'owner-inquiries' ? (
          <div>
            <div className="rf-page-head">
              <div>
                <div className="rf-eyebrow">LEAD INQUIRIES</div>
                <h1>Property Inquiries</h1>
                <p>Manage prospective tenant inquiries and viewing requests for your listed properties.</p>
              </div>
            </div>
            <PendingIntegrationBanner
              feature="Direct Tenant Inquiries Feed"
              description="Direct tenant-to-owner messaging and lead management will be available in the upcoming release."
            />
          </div>
        ) : activeTab === 'owner-settings' ? (
          <div>
            <div className="rf-page-head">
              <div>
                <div className="rf-eyebrow">ACCOUNT SETTINGS</div>
                <h1>Owner Settings</h1>
                <p>Configure notification preferences and visibility settings.</p>
              </div>
            </div>
            <PendingIntegrationBanner
              feature="Notification & Contact Preferences"
              description="Owner notification preferences and availability schedules will be configurable in the next update."
            />
          </div>
        ) : activeTab === 'owner-profile' ? (
          <div>
            <div className="rf-page-head">
              <div>
                <div className="rf-eyebrow">ACCOUNT CENTER</div>
                <h1>Owner Profile</h1>
                <p>Your registered contact details displayed to prospective tenants.</p>
              </div>
            </div>

            <div className="rf-two-col">
              <div className="rf-surface-card">
                <h3>Registered Owner Profile</h3>
                <div className="rf-detail-row">
                  <span>Owner Account ID</span>
                  <strong>#{ownerProfile?.owner_id || currentUser.owner_id}</strong>
                </div>
                <div className="rf-detail-row">
                  <span>Full Name</span>
                  <strong>{ownerProfile?.owner_name || currentUser.owner_name}</strong>
                </div>
                <div className="rf-detail-row">
                  <span>Registered Email</span>
                  <strong>{ownerProfile?.email || currentUser.email}</strong>
                </div>
                <div className="rf-detail-row">
                  <span>Phone Number</span>
                  <strong className="tabular-nums">{ownerProfile?.phone || currentUser.phone}</strong>
                </div>
                <div className="rf-detail-row">
                  <span>Availability / Notes</span>
                  <strong>{ownerProfile?.contact_information || currentUser.contact_information || 'Not specified'}</strong>
                </div>
              </div>
              <PendingIntegrationBanner
                feature="Profile Photo & Verification Badge"
                description="Verified landlord badges and digital document verification are coming soon."
              />
            </div>
          </div>
        ) : (
          /* DASHBOARD & PROPERTIES OVERVIEW */
          <div>
            <div className="rf-page-head">
              <div>
                <div className="rf-eyebrow">
                  {activeTab === 'owner-dashboard' ? 'PORTFOLIO DASHBOARD' : 'MY LISTINGS'}
                </div>
                <h1>
                  {activeTab === 'owner-dashboard'
                    ? `Welcome back, ${currentUser?.owner_name || 'Property Owner'}`
                    : 'My Listed Properties'}
                </h1>
                <p>
                  Manage your active rental houses and PG accommodations.
                </p>
              </div>

              <div className="rf-tabs-bar">
                {[
                  { key: 'all', label: `All (${properties.length})` },
                  {
                    key: 'house',
                    label: `Rental Houses (${properties.filter((p) => String(p.property_type).toLowerCase().includes('house')).length})`
                  },
                  {
                    key: 'girls-pg',
                    label: `Girls PG (${properties.filter((p) => String(p.property_type).toLowerCase() === 'girls pg').length})`
                  },
                  {
                    key: 'boys-pg',
                    label: `Boys PG (${properties.filter((p) => String(p.property_type).toLowerCase() === 'boys pg').length})`
                  },
                  {
                    key: 'pg',
                    label: `All PGs (${properties.filter((p) => String(p.property_type).toLowerCase().includes('pg')).length})`
                  }
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`rf-tab-btn${typeFilter === t.key ? ' active' : ''}`}
                    onClick={() => setTypeFilter(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <Loading message="Loading your properties..." />
            ) : error ? (
              <ErrorMessage error={error} onRetry={() => loadOwnerData()} />
            ) : (
              <>
                <div className="rf-kpi-grid">
                  <div className="rf-kpi-card">
                    <div className="rf-kpi-top">
                      <span>Total Properties</span>
                      <Icon name="apartment" size={18} />
                    </div>
                    <div className="rf-kpi-val tabular-nums">{properties.length}</div>
                    <div style={{ fontSize: '12px', color: 'var(--rf-secondary)', fontWeight: 600 }}>
                      Active on Platform
                    </div>
                  </div>

                  <div className="rf-kpi-card">
                    <div className="rf-kpi-top">
                      <span>Rental Houses</span>
                      <Icon name="cottage" size={18} />
                    </div>
                    <div className="rf-kpi-val tabular-nums">
                      {properties.filter((p) => String(p.property_type).toLowerCase().includes('house')).length}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>Live Listings</div>
                  </div>

                  <div className="rf-kpi-card">
                    <div className="rf-kpi-top">
                      <span>PG Accommodations</span>
                      <Icon name="group" size={18} />
                    </div>
                    <div className="rf-kpi-val tabular-nums">
                      {properties.filter((p) => String(p.property_type).toLowerCase().includes('pg')).length}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>Live Listings</div>
                  </div>

                  <div className="rf-kpi-card">
                    <div className="rf-kpi-top">
                      <span>Tenant Views</span>
                      <Icon name="visibility" size={18} />
                    </div>
                    <div className="rf-kpi-val" style={{ fontSize: '16px', marginTop: '0.7rem' }}>
                      Active
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>
                      Available for bookings
                    </div>
                  </div>
                </div>

                <div className="rf-table-wrap">
                  <table className="rf-table">
                    <thead>
                      <tr>
                        <th>Property Details</th>
                        <th>Configuration</th>
                        <th>Monthly Rent</th>
                        <th>Location</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProps.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--rf-on-variant)' }}>
                            No properties found. Click &quot;Add Property&quot; to publish your first listing!
                          </td>
                        </tr>
                      ) : (
                        filteredProps.map((prop) => (
                          <tr key={prop.property_id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <img
                                  className="rf-table-thumb"
                                  src={prop.images?.[0]?.image_url || getPropertyCoverFallback(prop)}
                                  alt={prop.property_type || 'Property'}
                                />
                                <div>
                                  <strong>#{prop.property_id} {prop.property_type}</strong>
                                  <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>
                                    {prop.description || 'No description provided'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>{prop.bhk_room_type || '—'}</td>
                            <td>
                              <span className="rf-price-pill tabular-nums" style={{ fontSize: '14px', padding: '0.2rem 0.6rem' }}>
                                {formatRupees(prop.rent)}/mo
                              </span>
                            </td>
                            <td>{formatPropertyLocation(prop)}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="rf-btn rf-btn-outline"
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '12px' }}
                                  onClick={() => onViewProperty(prop.property_id)}
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="rf-btn rf-btn-soft"
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '12px' }}
                                  onClick={() => {
                                    setEditingProp(prop);
                                    setEditRent(String(prop.rent));
                                    setEditDesc(prop.description || '');
                                  }}
                                >
                                  Edit Rent
                                </button>
                                <button
                                  type="button"
                                  className="rf-btn rf-btn-danger"
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '12px' }}
                                  onClick={() => handleDelete(prop.property_id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {editingProp ? (
          <div className="rf-modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit Property">
            <div className="rf-modal-panel">
              <button type="button" className="rf-modal-close" onClick={() => setEditingProp(null)}>
                <Icon name="close" size={20} />
              </button>
              <h2 style={{ marginTop: 0 }}>Edit Property #{editingProp.property_id}</h2>
              <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="edit-rent">
                    Monthly Rent (INR ₹)
                  </label>
                  <input
                    id="edit-rent"
                    className="rf-input-box"
                    type="number"
                    min="0"
                    required
                    value={editRent}
                    onChange={(e) => setEditRent(e.target.value)}
                  />
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="edit-desc">
                    Description
                  </label>
                  <textarea
                    id="edit-desc"
                    className="rf-input-box"
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                  <button type="button" className="rf-btn rf-btn-outline" onClick={() => setEditingProp(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="rf-btn rf-btn-secondary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
