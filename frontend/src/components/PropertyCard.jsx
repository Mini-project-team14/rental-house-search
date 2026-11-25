import { useState } from 'react';

function formatRent(rent) {
  if (rent === undefined || rent === null || Number.isNaN(Number(rent))) {
    return 'Rent on request';
  }
  return `₹${Number(rent).toLocaleString('en-IN')}/mo`;
}

function formatLocation(property) {
  const details = property.location_details;
  const parts = [];
  if (details?.area) {
    parts.push(details.area);
  }
  if (details?.city) {
    parts.push(details.city);
  }
  if (details?.pincode) {
    parts.push(details.pincode);
  }
  if (parts.length > 0) {
    return parts.join(', ');
  }
  return property.location || 'Location not specified';
}

export default function PropertyCard({ property, onViewDetails }) {
  const [imgFailed, setImgFailed] = useState(false);
  const firstImage = Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null;
  const amenities = Array.isArray(property.amenities) ? property.amenities : [];

  return (
    <article className="property-card">
      <div className="property-thumb">
        {firstImage?.image_url && !imgFailed ? (
          <img
            src={firstImage.image_url}
            alt={firstImage.image_name || `${property.property_type || 'Property'} thumbnail`}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="property-thumb-fallback">
            <span>{property.property_type || 'Property'} Image Unavailable</span>
          </div>
        )}
      </div>

      <div className="property-card-body">
        <div className="property-card-top">
          <span className="property-type-badge">{property.property_type || 'Property'}</span>
          <span className="property-rent">{formatRent(property.rent)}</span>
        </div>

        <h3 className="property-title">
          {property.bhk_room_type ? `${property.bhk_room_type} • ` : ''}
          {property.property_type || 'Accommodation'} #{property.property_id}
        </h3>

        <p className="property-location">{formatLocation(property)}</p>

        {property.description ? <p className="property-desc">{property.description}</p> : null}

        {amenities.length > 0 ? (
          <div className="amenity-chips" aria-label="Amenities">
            {amenities.map((amenity) => (
              <span
                key={amenity.amenity_id || amenity.amenity_name}
                className="amenity-chip"
              >
                {amenity.amenity_name}
              </span>
            ))}
          </div>
        ) : null}

        <div className="property-card-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onViewDetails(property.property_id)}
          >
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}
