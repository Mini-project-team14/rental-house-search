import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { formatPropertyLocation, formatRupees } from '../utils/searchValidation.js';

function GalleryTile({ image, label }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="rf-details-img-box">
      {image?.image_url && !failed ? (
        <img
          src={image.image_url}
          alt={image.image_name || label}
          onError={() => setFailed(true)}
        />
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

  return (
    <section className="rf-details-layout">
      <div className="rf-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.75rem', flexWrap: 'wrap' }}>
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
          <Loading message="Loading property details from E2..." />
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
                <span className="rf-id-chip" style={{ marginBottom: '0.5rem', display: 'inline-block' }}>
                  {property.property_type || 'Property'} • ID #{property.property_id}
                </span>
                <h1 style={{ margin: '0.35rem 0 0.25rem', fontSize: 'clamp(22px, 3vw, 28px)' }}>
                  {property.bhk_room_type ? `${property.bhk_room_type} ` : ''}
                  {property.property_type || 'Rental Property'} in{' '}
                  {locationDetails.area || locationDetails.city || 'City'}
                </h1>
                <p className="rf-prop-loc">
                  <Icon name="location_on" size={17} />
                  <span>{formatPropertyLocation(property)}</span>
                </p>
              </div>

              <div className="rf-price-pill tabular-nums" style={{ fontSize: '22px', padding: '0.45rem 1rem' }}>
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
                    label={property.property_type || 'Property'}
                  />
                ))
              ) : (
                <div className="rf-details-img-box">
                  <div className="rf-prop-fallback">
                    <Icon name="apartment" size={34} />
                    <span>No images attached to this listing</span>
                  </div>
                </div>
              )}
            </div>

            <div className="rf-details-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <section className="rf-detail-panel">
                  <h2>Property Overview &amp; Specifications</h2>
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
                  <div className="rf-detail-row">
                    <span>Description</span>
                    <strong style={{ textAlign: 'right', maxWidth: '60%' }}>
                      {property.description || 'No description provided.'}
                    </strong>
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
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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

                <section className="rf-detail-panel">
                  <h2>Owner Contact Information</h2>
                  <div className="rf-detail-row">
                    <span>Owner Name</span>
                    <strong>{owner.owner_name || 'Not provided'}</strong>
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
                    <span>Contact Notes</span>
                    <strong>{owner.contact_information || 'Not provided'}</strong>
                  </div>

                  <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                    {owner.phone ? (
                      <a href={`tel:${owner.phone}`} className="rf-btn rf-btn-secondary" style={{ flex: 1 }}>
                        <Icon name="call" size={16} />
                        <span>Call Owner</span>
                      </a>
                    ) : null}
                    <button
                      type="button"
                      className="rf-btn rf-btn-primary"
                      style={{ flex: 1 }}
                      onClick={onOpenChat}
                    >
                      <Icon name="chat" size={16} />
                      <span>Open Chat</span>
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
