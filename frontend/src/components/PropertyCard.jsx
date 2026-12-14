import { useState } from 'react';
import Icon from './Icon.jsx';
import { formatPropertyLocation, formatRupees } from '../utils/searchValidation.js';
import { getPropertyCoverFallback } from '../utils/stitchAssets.js';

function getFurnishingStatus(property = {}) {
  if (typeof property.furnishing_status === 'string' && property.furnishing_status.trim()) {
    return property.furnishing_status.trim();
  }
  const desc = String(property.description || '').toLowerCase();
  if (desc.includes('semi-furnished') || desc.includes('semi furnished')) {
    return 'Semi-Furnished';
  }
  if (desc.includes('unfurnished')) {
    return 'Unfurnished';
  }
  if (desc.includes('fully furnished') || desc.includes('furnished')) {
    return 'Fully Furnished';
  }
  return 'Ready to Move';
}

export default function PropertyCard({
  property,
  isSaved = false,
  onToggleSave,
  onViewDetails,
  onContactOwner,
  variant = 'grid'
}) {
  const [stage, setStage] = useState(0); // 0 = db image, 1 = stitch fallback photo, 2 = gradient block
  const images = Array.isArray(property.images) ? property.images : [];
  const firstImage = images.length > 0 ? images[0] : null;
  const amenities = Array.isArray(property.amenities) ? property.amenities : [];
  const isPg = String(property.property_type || '').toLowerCase().includes('pg');
  const furnishing = getFurnishingStatus(property);
  const visibleAmenities = amenities.slice(0, 4);
  const extraAmenityCount = Math.max(0, amenities.length - visibleAmenities.length);

  const stitchCover = getPropertyCoverFallback(property);
  const activeSrc =
    stage === 0 && firstImage?.image_url ? firstImage.image_url : stage <= 1 ? stitchCover : null;

  const handleImgError = () => {
    setStage((prev) => (prev === 0 && firstImage?.image_url ? 1 : 2));
  };

  return (
    <article className={`rf-prop-card${variant === 'list' ? ' list-row' : ''}`}>
      <div className="rf-prop-media">
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={firstImage?.image_name || `${property.property_type || 'Property'} photo`}
            loading="lazy"
            decoding="async"
            onError={handleImgError}
          />
        ) : (
          <div className="rf-prop-fallback">
            <Icon name={isPg ? 'group' : 'cottage'} size={36} />
            <span>
              {property.bhk_room_type ? `${property.bhk_room_type} • ` : ''}
              {property.property_type || 'Property'}
            </span>
          </div>
        )}

        <div className="rf-prop-media-scrim" aria-hidden="true" />

        <span className={`rf-prop-type-overlay${isPg ? ' pg' : ''}`}>
          {property.property_type || 'Property'}
        </span>

        {onToggleSave ? (
          <button
            type="button"
            className={`rf-wishlist-heart${isSaved ? ' saved' : ''}`}
            onClick={() => onToggleSave(property)}
            aria-label={isSaved ? 'Remove from Wishlist' : 'Save to Wishlist'}
          >
            <Icon name="favorite" filled={isSaved} size={19} />
          </button>
        ) : null}

        <div className="rf-photo-count">
          <Icon name="photo_camera" size={14} />
          <span>
            {images.length > 0 ? `${images.length} Photo${images.length > 1 ? 's' : ''}` : 'Preview'}
          </span>
        </div>

        <span className="rf-verified-badge-overlay">
          <Icon name="verified" filled size={14} />
          <span>Verified Owner</span>
        </span>
      </div>

      <div className="rf-prop-body">
        <div>
          <div className="rf-prop-price-row">
            <span className="rf-price-pill tabular-nums">
              {formatRupees(property.rent)}
              <span className="rf-price-unit">/mo</span>
            </span>
            <span className="rf-id-chip">#{property.property_id}</span>
          </div>

          <h3 className="rf-prop-title">
            {property.bhk_room_type ? `${property.bhk_room_type} ` : ''}
            {property.property_type || 'Rental Property'} in{' '}
            {property.location_details?.area || property.location_details?.city || 'City'}
          </h3>

          <p className="rf-prop-loc">
            <Icon name="place" size={16} />
            <span>{formatPropertyLocation(property)}</span>
          </p>

          <div className="rf-prop-spec-strip">
            <div className="rf-prop-spec-item">
              <Icon name={isPg ? 'group' : 'bed'} size={16} />
              <span>{property.bhk_room_type || property.property_type}</span>
            </div>
            <div className="rf-prop-spec-item">
              <Icon name="chair" size={16} />
              <span>{furnishing}</span>
            </div>
          </div>

          {visibleAmenities.length > 0 ? (
            <div className="rf-amenity-row">
              {visibleAmenities.map((a) => (
                <span key={a.amenity_id || a.amenity_name} className="rf-amenity-tag">
                  {a.amenity_name}
                </span>
              ))}
              {extraAmenityCount > 0 ? (
                <span className="rf-amenity-tag rf-amenity-more">+{extraAmenityCount} more</span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="rf-prop-foot">
          {onContactOwner ? (
            <button
              type="button"
              className="rf-btn rf-btn-soft"
              style={{ flex: 1 }}
              onClick={() => onContactOwner(property)}
            >
              <Icon name="call" size={15} />
              <span>Contact Owner</span>
            </button>
          ) : (
            <span className="rf-verified-note">
              <Icon name="verified" size={15} />
              <span>Verified Owner</span>
            </span>
          )}

          <button
            type="button"
            className="rf-btn rf-btn-primary"
            onClick={() => onViewDetails(property.property_id)}
          >
            <span>View Details</span>
            <Icon name="arrow_forward" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
