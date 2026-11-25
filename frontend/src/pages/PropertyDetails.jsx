import { useState } from 'react';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

function formatRent(rent) {
  if (rent === undefined || rent === null || Number.isNaN(Number(rent))) {
    return 'Rent on request';
  }
  return `₹${Number(rent).toLocaleString('en-IN')}/mo`;
}

function GalleryImage({ image, fallbackLabel }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="details-gallery-item">
      {image?.image_url && !failed ? (
        <img
          src={image.image_url}
          alt={image.image_name || fallbackLabel}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="property-thumb-fallback">
          <span>{image?.image_name || `${fallbackLabel} Image Unavailable`}</span>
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
  onBack
}) {
  const locationDetails = property?.location_details || {};
  const owner = property?.owner || {};
  const images = Array.isArray(property?.images) ? property.images : [];
  const amenities = Array.isArray(property?.amenities) ? property.amenities : [];

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          ← Back to Search Results
        </button>
      </div>

      {isLoading ? (
        <Loading message="Loading property details..." />
      ) : error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : !property ? (
        <div className="status-box" role="status">
          <p>The requested property could not be found.</p>
        </div>
      ) : (
        <article className="details-card">
          <header className="details-header">
            <div>
              <span className="property-type-badge">{property.property_type || 'Property'}</span>
              <h1>
                {property.bhk_room_type ? `${property.bhk_room_type} • ` : ''}
                {property.property_type || 'Accommodation'} #{property.property_id}
              </h1>
              <p className="property-location">
                {[locationDetails.area, locationDetails.city, locationDetails.pincode]
                  .filter(Boolean)
                  .join(', ') || property.location || 'Location not specified'}
              </p>
            </div>
            <div className="property-rent" style={{ fontSize: '1.35rem' }}>
              {formatRent(property.rent)}
            </div>
          </header>

          <div className="details-gallery" aria-label="Property images">
            {images.length > 0 ? (
              images.map((image) => (
                <GalleryImage
                  key={image.image_id || image.image_url || image.image_name}
                  image={image}
                  fallbackLabel={property.property_type || 'Property'}
                />
              ))
            ) : (
              <div className="details-gallery-item">
                <div className="property-thumb-fallback">
                  <span>No images uploaded for this property</span>
                </div>
              </div>
            )}
          </div>

          <div className="details-sections">
            <section className="details-section-box">
              <h2>Property Overview &amp; Description</h2>
              <p className="details-kv">
                <strong>Property ID:</strong> {property.property_id}
              </p>
              <p className="details-kv">
                <strong>Type:</strong> {property.property_type || 'Not specified'}
              </p>
              <p className="details-kv">
                <strong>BHK / Room Type:</strong> {property.bhk_room_type || 'Not specified'}
              </p>
              <p className="details-kv">
                <strong>Description:</strong> {property.description || 'No description provided.'}
              </p>

              <div style={{ marginTop: '0.85rem' }}>
                <strong style={{ fontSize: '0.9rem' }}>Amenities</strong>
                {amenities.length > 0 ? (
                  <div className="amenity-chips" style={{ marginTop: '0.45rem' }}>
                    {amenities.map((amenity) => (
                      <span
                        key={amenity.amenity_id || amenity.amenity_name}
                        className="amenity-chip"
                      >
                        {amenity.amenity_name}
                        {amenity.amenity_type ? ` (${amenity.amenity_type})` : ''}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="details-kv">No amenities listed.</p>
                )}
              </div>
            </section>

            <section className="details-section-box">
              <h2>Location Details</h2>
              <p className="details-kv">
                <strong>Address / Locality:</strong> {property.location || 'Not specified'}
              </p>
              <p className="details-kv">
                <strong>Area:</strong> {locationDetails.area || 'Not specified'}
              </p>
              <p className="details-kv">
                <strong>City:</strong> {locationDetails.city || 'Not specified'}
              </p>
              <p className="details-kv">
                <strong>Pincode:</strong> {locationDetails.pincode || 'Not specified'}
              </p>
            </section>

            <section className="details-section-box">
              <h2>Owner Contact Details</h2>
              <p className="details-kv">
                <strong>Owner Name:</strong> {owner.owner_name || 'Not provided'}
              </p>
              <p className="details-kv">
                <strong>Contact Info:</strong> {owner.contact_information || 'Not provided'}
              </p>
              <p className="details-kv">
                <strong>Phone:</strong> {owner.phone || 'Not provided'}
              </p>
              <p className="details-kv">
                <strong>Email:</strong> {owner.email || 'Not provided'}
              </p>
            </section>
          </div>
        </article>
      )}
    </div>
  );
}
