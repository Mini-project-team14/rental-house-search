import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { formatPropertyLocation, formatRupees } from '../utils/searchValidation.js';
import { getPropertyCoverFallback } from '../utils/stitchAssets.js';

function GalleryTile({ image, fallbackSrc, label }) {
  const [stage, setStage] = useState(0);
  const src = stage === 0 && image?.image_url ? image.image_url : stage <= 1 ? fallbackSrc : null;

  const handleErr = () => {
    setStage((prev) => (prev === 0 && image?.image_url ? 1 : 2));
  };

  return (
    <div className="rf-details-img-box">
      {src ? (
        <img src={src} alt={image?.image_name || label} onError={handleErr} />
      ) : (
        <div className="rf-prop-fallback">
          <Icon name="image" size={30} />
          <span>{image?.image_name || `${label} Image Preview`}</span>
        </div>
      )}
    </div>
  );
}

export default function PropertyDetails({
  property,
  isLoading,
  error,
  onRetry,
  onBack,
  isSaved = false,
  onToggleSave,
  onOpenChat
}) {
  const locationDetails = property?.location_details || {};
  const owner = property?.owner || {};
  const images = Array.isArray(property?.images) ? property.images : [];
  const amenities = Array.isArray(property?.amenities) ? property.amenities : [];
  const coverFallback = getPropertyCoverFallback(property || {});

  return (
    <section className="rf-details-layout">
      <div className="rf-container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.25rem',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          <button type="button" className="rf-btn rf-btn-outline" onClick={onBack}>
            <Icon name="arrow_back" size={17} />
            <span>Back to Search Results</span>
          </button>

          {property && onToggleSave ? (
            <button
              type="button"
              className="rf-btn rf-btn-outline"
              onClick={() => onToggleSave(property)}
            >
              <Icon name="favorite" filled={isSaved} size={17} />
              <span>{isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
            </button>
          ) : null}
        </div>

        {isLoading ? (
          <Loading message="Loading property details..." />
        ) : error ? (
          <ErrorMessage error={error} onRetry={onRetry} />
        ) : !property ? (
          <div className="rf-status-card" role="status">
            <Icon name="search_off" size={32} />
            <h3 style={{ margin: 0 }}>The requested property could not be found.</h3>
          </div>
        ) : (
          <article className="rf-details-card">
            <header className="rf-details-top">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  <span className="rf-id-chip">
                    {property.property_type || 'Property'} • ID #{property.property_id}
                  </span>
                  <span className="rf-verified-note">
                    <Icon name="verified" size={15} />
                    <span>Verified Listing</span>
                  </span>
                </div>
                <h1 style={{ margin: '0.2rem 0 0.25rem', fontSize: 'clamp(22px, 3vw, 30px)' }}>
                  {property.bhk_room_type ? `${property.bhk_room_type} ` : ''}
                  {property.property_type || 'Rental Property'} in{' '}
                  {locationDetails.area || locationDetails.city || 'City'}
                </h1>
                <p className="rf-prop-loc">
                  <Icon name="location_on" size={17} />
                  <span>{formatPropertyLocation(property)}</span>
                </p>
              </div>

              <div className="rf-price-pill tabular-nums" style={{ fontSize: '22px', padding: '0.5rem 1.05rem' }}>
                {formatRupees(property.rent)}
                <span className="rf-price-unit">/ month</span>
              </div>
            </header>

            <div className="rf-details-gallery" aria-label="Property gallery">
              {images.length > 0 ? (
                images.map((image) => (
                  <GalleryTile
                    key={image.image_id || image.image_url || image.image_name}
                    image={image}
                    fallbackSrc={coverFallback}
                    label={property.property_type || 'Property'}
                  />
                ))
              ) : (
                <GalleryTile
                  image={null}
                  fallbackSrc={coverFallback}
                  label={property.property_type || 'Property'}
                />
              )}
            </div>

            <div className="rf-details-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <section className="rf-detail-panel">
                  <h2>Property Overview &amp; Description</h2>
                  <p style={{ margin: '0 0 1rem', color: 'var(--rf-on-variant)', lineHeight: 1.6 }}>
                    {property.description || 'No description provided for this property.'}
                  </p>
                  <div className="rf-detail-row">
                    <span>Property Type</span>
                    <strong>{property.property_type || 'Not specified'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>BHK / Room Configuration</span>
                    <strong>{property.bhk_room_type || 'Not specified'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Monthly Rent</span>
                    <strong className="tabular-nums">{formatRupees(property.rent)}</strong>
                  </div>
                </section>

                <section className="rf-detail-panel">
                  <h2>Location Breakdown</h2>
                  <div className="rf-detail-row">
                    <span>Street / Landmark</span>
                    <strong>{property.location || 'Not specified'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Area</span>
                    <strong>{locationDetails.area || 'Not specified'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>City</span>
                    <strong>{locationDetails.city || 'Not specified'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Pincode</span>
                    <strong className="tabular-nums">{locationDetails.pincode || 'Not specified'}</strong>
                  </div>
                </section>

                <section className="rf-detail-panel">
                  <h2>Included Amenities</h2>
                  {amenities.length > 0 ? (
                    <div className="rf-amenity-row" style={{ marginTop: 0 }}>
                      {amenities.map((a) => (
                        <span key={a.amenity_id || a.amenity_name} className="rf-amenity-tag">
                          {a.amenity_name}
                          {a.amenity_type ? ` (${a.amenity_type})` : ''}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, color: 'var(--rf-on-variant)', fontSize: '14px' }}>
                      No amenities listed for this property.
                    </p>
                  )}
                </section>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <section className="rf-detail-panel" style={{ position: 'sticky', top: '100px', border: '1px solid #e2e8f0', backgroundColor: 'var(--rf-surface-lowest)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div className="rf-avatar-circle" style={{ width: '44px', height: '44px' }}>
                      <Icon name="person" size={22} />
                    </div>
                    <div>
                      <div className="rf-eyebrow" style={{ marginBottom: 0 }}>VERIFIED PROPERTY OWNER</div>
                      <h2 style={{ margin: 0 }}>{owner.owner_name || 'Owner Details'}</h2>
                    </div>
                  </div>

                  <div className="rf-detail-row">
                    <span>Phone</span>
                    <strong className="tabular-nums">{owner.phone || 'Not provided'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Email</span>
                    <strong>{owner.email || 'Not provided'}</strong>
                  </div>
                  <div className="rf-detail-row">
                    <span>Availability</span>
                    <strong>{owner.contact_information || 'Standard hours'}</strong>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '1.15rem' }}>
                    {owner.phone ? (
                      <a href={`tel:${owner.phone}`} className="rf-btn rf-btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                        <Icon name="call" size={17} />
                        <span>Call Landlord Now</span>
                      </a>
                    ) : null}
                    <button
                      type="button"
                      className="rf-btn rf-btn-primary"
                      style={{ width: '100%' }}
                      onClick={onOpenChat}
                    >
                      <Icon name="chat" size={17} />
                      <span>Send Direct Message</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
