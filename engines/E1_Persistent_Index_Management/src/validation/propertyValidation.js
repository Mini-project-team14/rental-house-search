/**
 * Input validation helpers for E1 Property CRUD operations.
 * Uses only the approved ER schema attributes without inventing extra columns or rules.
 */

const ALLOWED_UPDATE_FIELDS = [
  'owner_id',
  'location_id',
  'property_type',
  'bhk_room_type',
  'rent',
  'location',
  'description'
];

export class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
    this.details = details;
  }
}

/**
 * Validates that a value is a positive integer identifier.
 */
export function validatePositiveId(value, fieldName = 'id') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`${fieldName} must be a positive integer.`);
  }
  return num;
}

function validateOptionalText(value, fieldName, maxLength = null) {
  if (value === undefined || value === null) {
    return value ?? null;
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (maxLength !== null && trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must not exceed ${maxLength} characters.`);
  }
  return trimmed;
}

function validateRequiredText(value, fieldName, maxLength = null) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} is required and must be a non-empty string.`);
  }
  const trimmed = value.trim();
  if (maxLength !== null && trimmed.length > maxLength) {
    throw new ValidationError(`${fieldName} must not exceed ${maxLength} characters.`);
  }
  return trimmed;
}

function validateRent(value) {
  const num = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isFinite(num)) {
    throw new ValidationError('rent is required and must be a valid number.');
  }
  if (num < 0) {
    throw new ValidationError('rent must be non-negative.');
  }
  return num;
}

/**
 * Validates images array for PROPERTY_IMAGE association.
 */
export function validateImagesInput(images) {
  if (images === undefined) {
    return [];
  }
  if (!Array.isArray(images)) {
    throw new ValidationError('images must be an array.');
  }
  return images.map((img, index) => {
    if (!img || typeof img !== 'object') {
      throw new ValidationError(`images[${index}] must be an object.`);
    }
    return {
      image_url: validateRequiredText(img.image_url, `images[${index}].image_url`),
      image_name: validateOptionalText(img.image_name, `images[${index}].image_name`, 255)
    };
  });
}

/**
 * Validates amenity IDs array for PROPERTY_AMENITY association.
 */
export function validateAmenityIdsInput(amenityIds) {
  if (amenityIds === undefined) {
    return [];
  }
  if (!Array.isArray(amenityIds)) {
    throw new ValidationError('amenity_ids must be an array.');
  }
  return [...new Set(amenityIds.map((id, idx) => validatePositiveId(id, `amenity_ids[${idx}]`)))];
}

/**
 * Validates payload for creating a PROPERTY record (and optional images/amenities).
 */
export function validateCreateProperty(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Property input must be an object.');
  }

  const sanitized = {
    owner_id: validatePositiveId(input.owner_id, 'owner_id'),
    location_id: validatePositiveId(input.location_id, 'location_id'),
    property_type: validateRequiredText(input.property_type, 'property_type', 100),
    bhk_room_type: validateOptionalText(input.bhk_room_type, 'bhk_room_type', 100),
    rent: validateRent(input.rent),
    location: validateOptionalText(input.location, 'location'),
    description: validateOptionalText(input.description, 'description'),
    images: validateImagesInput(input.images),
    amenity_ids: validateAmenityIdsInput(input.amenity_ids)
  };

  return sanitized;
}

/**
 * Validates partial payload for updating an existing PROPERTY record.
 * Only validates and returns fields explicitly provided (not undefined).
 */
export function validateUpdateProperty(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Update payload must be an object.');
  }

  const updates = {};

  if (input.owner_id !== undefined) {
    updates.owner_id = validatePositiveId(input.owner_id, 'owner_id');
  }
  if (input.location_id !== undefined) {
    updates.location_id = validatePositiveId(input.location_id, 'location_id');
  }
  if (input.property_type !== undefined) {
    updates.property_type = validateRequiredText(input.property_type, 'property_type', 100);
  }
  if (input.bhk_room_type !== undefined) {
    updates.bhk_room_type = validateOptionalText(input.bhk_room_type, 'bhk_room_type', 100);
  }
  if (input.rent !== undefined) {
    updates.rent = validateRent(input.rent);
  }
  if (input.location !== undefined) {
    updates.location = validateOptionalText(input.location, 'location');
  }
  if (input.description !== undefined) {
    updates.description = validateOptionalText(input.description, 'description');
  }

  const keys = Object.keys(updates).filter((k) => ALLOWED_UPDATE_FIELDS.includes(k));
  if (keys.length === 0) {
    throw new ValidationError(
      `At least one updatable field is required (${ALLOWED_UPDATE_FIELDS.join(', ')}).`
    );
  }

  return updates;
}
