import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { createPropertyApi } from '../services/searchService.js';
import { formatRupees } from '../utils/searchValidation.js';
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

  const [ownerId, setOwnerId] = useState(String(currentUser?.owner_id || 1));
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

  // Calculate dynamic Stitch listing readiness score from actual form inputs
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
        owner_id: Number(ownerId),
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
          <div className="rf-eyebrow">OWNER SUITE LISTING ENGINE</div>
          <h1>Add New Property</h1>
          <p>Publish a verified Rental House or PG listing directly to PostgreSQL &amp; E1 via E2.</p>
        </div>
        <button type="button" className="rf-btn rf-btn-outline" onClick={onCancel}>
          Back to My Properties
        </button>
      </div>

      {/* 5-STEP STITCH PROGRESS INDICATOR */}
      <div className="rf-stepper-grid" aria-label="Listing progress">
        {[
          { n: 1, title: '1. Basic Info', ok: readinessChecks[0].ok },
          { n: 2, title: '2. Location', ok: readinessChecks[1].ok },
          { n: 3, title: '3. Pricing', ok: readinessChecks[2].ok },
          { n: 4, title: '4. Amenities', ok: readinessChecks[4].ok },
          { n: 5, title: '5. Media', ok: Boolean(imageUrl.trim()) }
        ].map((step) => (
          <div
            key={step.n}
            className={`rf-step-pill${step.ok ? ' done' : step.n === 4 ? ' active' : ''}`}
          >
            <div className="rf-step-circle">{step.ok ? '✓' : step.n}</div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700 }}>{step.title}</div>
              <div style={{ fontSize: '11px', opacity: 0.75 }}>
                {step.ok ? 'Completed' : 'Optional / Pending'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <div style={{ marginBottom: '1rem' }}>
          <ErrorMessage error={error} />
        </div>
      ) : null}

      <div className="rf-two-col">
        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        >
          <div className="rf-surface-card">
            <h3>1. Basic Information</h3>

            <div className="rf-field" style={{ marginBottom: '1rem' }}>
              <span className="rf-label">Property Type *</span>
              <div className="rf-type-tile-grid">
                <button
                  type="button"
                  className={`rf-type-tile${propertyType === 'Rental House' ? ' active' : ''}`}
                  onClick={() => setPropertyType('Rental House')}
                >
                  <Icon name="cottage" size={24} />
                  <span>Rental House</span>
                </button>
                <button
                  type="button"
                  className={`rf-type-tile${propertyType === 'PG' ? ' active' : ''}`}
                  onClick={() => setPropertyType('PG')}
                >
                  <Icon name="hotel" size={24} />
                  <span>PG / Co-living</span>
                </button>
              </div>
            </div>

            <div className="rf-form-grid-2">
              <div className="rf-field">
                <label className="rf-label" htmlFor="add-owner-id">
                  Owner ID *
                </label>
                <input
                  id="add-owner-id"
                  className="rf-input-box"
                  type="number"
                  min="1"
                  required
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                />
              </div>

              <div className="rf-field">
                <label className="rf-label" htmlFor="add-bhk">
                  BHK / Room Type
                </label>
                <input
                  id="add-bhk"
                  className="rf-input-box"
                  type="text"
                  value={bhkRoomType}
                  onChange={(e) => setBhkRoomType(e.target.value)}
                  placeholder="e.g. 2 BHK, Single Sharing, Double Sharing"
                />
              </div>
            </div>
          </div>

          <div className="rf-surface-card">
            <h3>2. Location &amp; Geographics</h3>
            <div className="rf-form-grid-2">
              <div className="rf-field">
                <label className="rf-label" htmlFor="add-location-id">
                  Registered Location *
                </label>
                <select
                  id="add-location-id"
                  className="rf-input-box"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                >
                  {knownLocations.map((loc) => (
                    <option key={loc.location_id} value={loc.location_id}>
                      #{loc.location_id} — {loc.area}, {loc.city} ({loc.pincode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rf-field">
                <label className="rf-label" htmlFor="add-location-text">
                  Street / Landmark Description
                </label>
                <input
                  id="add-location-text"
                  className="rf-input-box"
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. Near Metro Station, 12th Main"
                />
              </div>
            </div>
          </div>

          <div className="rf-surface-card">
            <h3>3. Monthly Rent &amp; Details</h3>
            <div className="rf-field" style={{ marginBottom: '0.9rem' }}>
              <label className="rf-label" htmlFor="add-rent">
                Monthly Rent (INR ₹) *
              </label>
              <input
                id="add-rent"
                className="rf-input-box"
                type="number"
                min="0"
                required
                value={rent}
                onChange={(e) => setRent(e.target.value)}
              />
            </div>

            <div className="rf-field">
              <label className="rf-label" htmlFor="add-desc">
                Detailed Description
              </label>
              <textarea
                id="add-desc"
                className="rf-input-box"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe furnishing, nearby transit, and house highlights..."
              />
            </div>
          </div>

          <div className="rf-surface-card">
            <h3>4. Available Amenities &amp; 5. Photo URL</h3>
            <div className="rf-amenity-check-grid" style={{ marginBottom: '1rem' }}>
              {knownAmenities.map((amenity) => {
                const checked = selectedAmenityIds.includes(amenity.amenity_id);
                return (
                  <label
                    key={amenity.amenity_id}
                    className={`rf-amenity-check-card${checked ? ' checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAmenity(amenity.amenity_id)}
                    />
                    <span>{amenity.amenity_name}</span>
                  </label>
                );
              })}
            </div>

            <div className="rf-form-grid-2">
              <div className="rf-field">
                <label className="rf-label" htmlFor="add-img-url">
                  Image URL (Optional)
                </label>
                <input
                  id="add-img-url"
                  className="rf-input-box"
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="rf-field">
                <label className="rf-label" htmlFor="add-img-name">
                  Image Filename (Optional)
                </label>
                <input
                  id="add-img-name"
                  className="rf-input-box"
                  type="text"
                  value={imageName}
                  onChange={(e) => setImageName(e.target.value)}
                  placeholder="living_room.jpg"
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="rf-btn rf-btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="rf-btn rf-btn-secondary" disabled={submitting}>
              <Icon name="publish" size={18} />
              <span>{submitting ? 'Publishing...' : 'Publish Listing'}</span>
            </button>
          </div>
        </form>

        {/* RIGHT STICKY COLUMN: PREVIEW + READINESS SCORE */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: '100px' }}>
          <div className="rf-surface-card">
            <div className="rf-eyebrow">PUBLIC CARD PREVIEW</div>
            <div className="rf-prop-card" style={{ marginTop: '0.75rem' }}>
              <div className="rf-prop-media">
                <img src={previewCover} alt="Listing preview" />
                <span className={`rf-prop-type-overlay${propertyType === 'PG' ? ' pg' : ''}`}>
                  {bhkRoomType || propertyType}
                </span>
              </div>
              <div className="rf-prop-body">
                <div>
                  <div className="rf-prop-price-row">
                    <span className="rf-price-pill tabular-nums">
                      {formatRupees(rent)}
                      <span className="rf-price-unit">/mo</span>
                    </span>
                    <span className="rf-id-chip">{propertyType}</span>
                  </div>
                  <h3 className="rf-prop-title">
                    {bhkRoomType ? `${bhkRoomType} ` : ''}
                    {propertyType} in {selectedLocObj?.area || 'Locality'}
                  </h3>
                  <p className="rf-prop-loc">
                    <Icon name="place" size={15} />
                    <span>
                      {selectedLocObj
                        ? `${selectedLocObj.area}, ${selectedLocObj.city}, ${selectedLocObj.pincode}`
                        : locationText || 'Select location'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rf-surface-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>Listing Health Score</h3>
              <span className="rf-nav-badge">{scorePct}%</span>
            </div>
            {readinessChecks.map((check) => (
              <div key={check.label} className="rf-detail-row">
                <span>{check.label}</span>
                <strong style={{ color: check.ok ? 'var(--rf-secondary)' : 'var(--rf-outline)' }}>
                  {check.ok ? 'Done' : 'Optional'}
                </strong>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
