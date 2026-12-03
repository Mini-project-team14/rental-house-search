import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { createPropertyApi } from '../services/searchService.js';
import { formatRupees, PROPERTY_TYPE_OPTIONS } from '../utils/searchValidation.js';
import { getPropertyCoverFallback } from '../utils/stitchAssets.js';

export default function OwnerAddProperty({
  currentUser,
  knownProperties = [],
  onCreated,
  onCancel
}) {
  const knownLocations = useMemo(() => {
    const map = new Map();
    for (const p of knownProperties) {
      if (p.location_details?.location_id) {
        map.set(p.location_details.location_id, p.location_details);
      }
    }
    if (map.size === 0) {
      map.set(1, { location_id: 1, area: 'BTM Layout', city: 'Bengaluru', pincode: '560076' });
      map.set(2, { location_id: 2, area: 'Kothrud', city: 'Pune', pincode: '411038' });
    }
    return Array.from(map.values());
  }, [knownProperties]);

  const knownAmenities = useMemo(() => {
    const map = new Map();
    for (const p of knownProperties) {
      for (const a of p.amenities || []) {
        if (a.amenity_id) {
          map.set(a.amenity_id, a);
        }
      }
    }
    if (map.size === 0) {
      map.set(1, { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' });
      map.set(2, { amenity_id: 2, amenity_name: 'Parking', amenity_type: 'Utility' });
      map.set(3, { amenity_id: 3, amenity_name: 'Meals Included', amenity_type: 'Food' });
    }
    return Array.from(map.values());
  }, [knownProperties]);

  const defaultOwnerId = String(currentUser?.owner_id || 1);
  const [ownerId, setOwnerId] = useState(defaultOwnerId);
  const [propertyType, setPropertyType] = useState('Rental House');
  const [bhkRoomType, setBhkRoomType] = useState('2 BHK');
  const [locationId, setLocationId] = useState(String(knownLocations[0]?.location_id || 1));
  const [locationText, setLocationText] = useState('');
  const [rent, setRent] = useState('18000');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const selectedLocObj = knownLocations.find((l) => String(l.location_id) === String(locationId));

  const toggleAmenity = (id) => {
    setSelectedAmenityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const readinessChecks = [
    { label: 'Core Configuration', ok: Boolean(propertyType && bhkRoomType.trim()) },
    { label: 'Location Selected', ok: Boolean(locationId) },
    { label: 'Monthly Rent Set', ok: Number(rent) > 0 },
    { label: 'Description Added', ok: description.trim().length > 10 },
    { label: 'Amenities Linked', ok: selectedAmenityIds.length > 0 }
  ];
  const scorePct = Math.round(
    (readinessChecks.filter((c) => c.ok).length / readinessChecks.length) * 100
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        owner_id: Number(currentUser?.owner_id || ownerId),
        location_id: Number(locationId),
        property_type: propertyType.trim(),
        bhk_room_type: bhkRoomType.trim() || undefined,
        rent: Number(rent),
        location: locationText.trim() || undefined,
        description: description.trim() || undefined,
        amenity_ids: selectedAmenityIds.length > 0 ? selectedAmenityIds : undefined,
        images: imageUrl.trim()
          ? [{ image_url: imageUrl.trim(), image_name: imageName.trim() || 'cover.jpg' }]
          : undefined
      };

      const created = await createPropertyApi(payload);
      onCreated(created);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const previewCover = imageUrl.trim() || getPropertyCoverFallback({ property_type: propertyType, bhk_room_type: bhkRoomType });

  return (
    <div>
      <div className="rf-page-head">
        <div>
          <div className="rf-eyebrow">OWNER LISTING PORTAL</div>
          <h1>Add New Property</h1>
          <p>Publish a verified Rental House or PG listing directly to prospective tenants.</p>
        </div>
        <button type="button" className="rf-btn rf-btn-outline" onClick={onCancel}>
          Back to My Properties
        </button>
      </div>

      {error ? (
        <div style={{ marginBottom: '1.25rem' }}>
          <ErrorMessage error={error} />
        </div>
      ) : null}

      <div className="rf-two-col" style={{ alignItems: 'flex-start' }}>
        <form onSubmit={handleSubmit} className="rf-surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {/* Owner Account */}
          <div className="rf-field">
            <label className="rf-label" htmlFor="prop-owner-id">
              Owner Account ID
            </label>
            <input
              id="prop-owner-id"
              className="rf-input-box"
              type="number"
              min="1"
              required
              readOnly={Boolean(currentUser?.owner_id)}
              value={currentUser?.owner_id ? String(currentUser.owner_id) : ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              style={currentUser?.owner_id ? { backgroundColor: '#f8fafc', color: '#64748b' } : {}}
            />
            <span style={{ fontSize: '11px', color: 'var(--rf-on-variant)' }}>
              {currentUser?.owner_name
                ? `Listing will be published under ${currentUser.owner_name} (ID #${currentUser.owner_id})`
                : 'Enter your registered Owner Account ID.'}
            </span>
          </div>

          {/* Property Category */}
          <div className="rf-two-col" style={{ gap: '0.85rem' }}>
            <div className="rf-field">
              <label className="rf-label" htmlFor="prop-type">
                Property Category *
              </label>
              <select
                id="prop-type"
                className="rf-input-box"
                value={propertyType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setPropertyType(nextType);
                  const isNextPg = nextType.toLowerCase().includes('pg');
                  if (isNextPg && !bhkRoomType.includes('Sharing') && !bhkRoomType.includes('Room')) {
                    setBhkRoomType('Single Sharing');
                  } else if (!isNextPg && !bhkRoomType.includes('BHK') && bhkRoomType !== '1 RK') {
                    setBhkRoomType('2 BHK');
                  }
                }}
              >
                {PROPERTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rf-field">
              <label className="rf-label" htmlFor="prop-bhk">
                BHK / Room Type *
              </label>
              <select
                id="prop-bhk"
                className="rf-input-box"
                value={bhkRoomType}
                onChange={(e) => setBhkRoomType(e.target.value)}
              >
                {propertyType.toLowerCase().includes('pg') ? (
                  <>
                    <option value="Single Room">Single Room</option>
                    <option value="Single Sharing">Single Sharing</option>
                    <option value="Double Sharing">Double Sharing</option>
                    <option value="Triple Sharing">Triple Sharing</option>
                    <option value="4+ Sharing">4+ Sharing</option>
                  </>
                ) : (
                  <>
                    <option value="1 RK">1 RK</option>
                    <option value="1 BHK">1 BHK</option>
                    <option value="2 BHK">2 BHK</option>
                    <option value="3 BHK">3 BHK</option>
                    <option value="4+ BHK">4+ BHK</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Location Selection */}
          <div className="rf-field">
            <label className="rf-label" htmlFor="prop-loc-id">
              Area &amp; City *
            </label>
            <select
              id="prop-loc-id"
              className="rf-input-box"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
            >
              {knownLocations.map((loc) => (
                <option key={loc.location_id} value={loc.location_id}>
                  {loc.area}, {loc.city} ({loc.pincode})
                </option>
              ))}
            </select>
          </div>

          {/* Street Address */}
          <div className="rf-field">
            <label className="rf-label" htmlFor="prop-loc-text">
              Street / Landmark Address
            </label>
            <input
              id="prop-loc-text"
              className="rf-input-box"
              type="text"
              placeholder="e.g. 5th Main Road, Near Water Tank"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
            />
          </div>

          {/* Monthly Rent */}
          <div className="rf-field">
            <label className="rf-label" htmlFor="prop-rent">
              Monthly Rent (INR ₹) *
            </label>
            <input
              id="prop-rent"
              className="rf-input-box"
              type="number"
              min="0"
              required
              value={rent}
              onChange={(e) => setRent(e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>

          {/* Description */}
          <div className="rf-field">
            <label className="rf-label" htmlFor="prop-desc">
              Property Description
            </label>
            <textarea
              id="prop-desc"
              className="rf-input-box"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Highlight nearby transit, furnishing status, power backup, food options..."
            />
          </div>

          {/* Image URL */}
          <div className="rf-two-col" style={{ gap: '0.85rem' }}>
            <div className="rf-field">
              <label className="rf-label" htmlFor="prop-img-url">
                Photo URL
              </label>
              <input
                id="prop-img-url"
                className="rf-input-box"
                type="url"
                placeholder="https://images.example.com/flat.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor="prop-img-name">
                Photo Caption
              </label>
              <input
                id="prop-img-name"
                className="rf-input-box"
                type="text"
                placeholder="e.g. Living room, Balcony"
                value={imageName}
                onChange={(e) => setImageName(e.target.value)}
              />
            </div>
          </div>

          {/* Amenities */}
          <div className="rf-field">
            <label className="rf-label">Included Amenities</label>
            <div className="rf-amenity-grid">
              {knownAmenities.map((amenity) => {
                const checked = selectedAmenityIds.includes(amenity.amenity_id);
                return (
                  <button
                    key={amenity.amenity_id}
                    type="button"
                    className={`rf-filter-chip${checked ? ' active' : ''}`}
                    onClick={() => toggleAmenity(amenity.amenity_id)}
                  >
                    <Icon name={checked ? 'check' : 'add'} size={15} />
                    <span>{amenity.amenity_name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="rf-btn rf-btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              className="rf-btn rf-btn-secondary"
              disabled={submitting}
              style={{ minWidth: '180px' }}
            >
              {submitting ? 'Publishing...' : 'Publish Property Listing'}
            </button>
          </div>
        </form>

        {/* LIVE LISTING PREVIEW CARD */}
        <div style={{ position: 'sticky', top: '90px', width: '100%', maxWidth: '360px' }}>
          <div className="rf-surface-card" style={{ padding: '1rem' }}>
            <div className="rf-eyebrow" style={{ marginBottom: '0.4rem' }}>LIVE PREVIEW</div>
            <h3 style={{ margin: '0 0 0.85rem', fontSize: '16px' }}>Tenant Card Preview</h3>

            <div className="rf-card" style={{ margin: 0 }}>
              <div className="rf-card-media" style={{ backgroundImage: `url('${previewCover}')`, height: '170px' }}>
                <span className="rf-badge">{propertyType}</span>
                <div className="rf-card-overlay-meta">
                  <span className="rf-price-pill tabular-nums">
                    {formatRupees(Number(rent) || 0)}/mo
                  </span>
                </div>
              </div>
              <div className="rf-card-body" style={{ padding: '0.85rem' }}>
                <strong style={{ fontSize: '15px' }}>
                  {bhkRoomType} {propertyType}
                </strong>
                <p style={{ margin: '0.2rem 0 0.5rem', fontSize: '12px', color: 'var(--rf-on-variant)' }}>
                  {locationText || selectedLocObj?.area || 'Locality'}, {selectedLocObj?.city || 'City'}
                </p>
                <div style={{ fontSize: '12px', color: '#16a34a', fontWeight: 600 }}>
                  ✓ Direct Owner Listing
                </div>
              </div>
            </div>

            <div style={{ marginTop: '1rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '0.35rem' }}>
                <span>Listing Completeness</span>
                <strong>{scorePct}%</strong>
              </div>
              <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${scorePct}%`, backgroundColor: scorePct >= 80 ? '#16a34a' : '#f59e0b', transition: 'width 0.3s ease' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
