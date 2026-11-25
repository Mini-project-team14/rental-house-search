import { errorResponse } from '../utils/responseFormatter.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Middleware factory to validate positive integer route parameters (e.g., :id, :ownerId).
 */
export function validateIdParam(paramName = 'id') {
  return (req, res, next) => {
    const rawVal = req.params[paramName];
    const num = Number(rawVal);

    if (!rawVal || !Number.isInteger(num) || num <= 0) {
      return errorResponse(
        res,
        `Invalid parameter '${paramName}': must be a positive integer.`,
        'VALIDATION_ERROR',
        { parameter: paramName, received: rawVal },
        400
      );
    }

    req.params[paramName] = num;
    next();
  };
}

/**
 * Middleware to validate property creation payload.
 */
export function validateCreatePropertyInput(req, res, next) {
  const body = req.body;
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(res, 'Request body must be a JSON object.', 'VALIDATION_ERROR', null, 400);
  }

  // Required: owner_id
  if (body.owner_id === undefined || body.owner_id === null) {
    errors.push({ field: 'owner_id', message: 'owner_id is required.' });
  } else if (!Number.isInteger(Number(body.owner_id)) || Number(body.owner_id) <= 0) {
    errors.push({ field: 'owner_id', message: 'owner_id must be a positive integer.' });
  }

  // Required: location_id
  if (body.location_id === undefined || body.location_id === null) {
    errors.push({ field: 'location_id', message: 'location_id is required.' });
  } else if (!Number.isInteger(Number(body.location_id)) || Number(body.location_id) <= 0) {
    errors.push({ field: 'location_id', message: 'location_id must be a positive integer.' });
  }

  // Required: property_type
  if (!body.property_type || typeof body.property_type !== 'string' || !body.property_type.trim()) {
    errors.push({ field: 'property_type', message: 'property_type is required as a non-empty string.' });
  }

  // Required: rent
  if (body.rent === undefined || body.rent === null || body.rent === '') {
    errors.push({ field: 'rent', message: 'rent is required.' });
  } else {
    const rentNum = Number(body.rent);
    if (isNaN(rentNum) || rentNum < 0) {
      errors.push({ field: 'rent', message: 'rent must be a non-negative number.' });
    }
  }

  // Optional: bhk_room_type
  if (body.bhk_room_type !== undefined && body.bhk_room_type !== null && typeof body.bhk_room_type !== 'string') {
    errors.push({ field: 'bhk_room_type', message: 'bhk_room_type must be a string.' });
  }

  // Optional: location (string landmark)
  if (body.location !== undefined && body.location !== null && typeof body.location !== 'string') {
    errors.push({ field: 'location', message: 'location must be a string.' });
  }

  // Optional: images (array of objects)
  if (body.images !== undefined) {
    if (!Array.isArray(body.images)) {
      errors.push({ field: 'images', message: 'images must be an array of image objects.' });
    } else {
      for (let i = 0; i < body.images.length; i++) {
        const img = body.images[i];
        if (!img || typeof img !== 'object' || !img.image_url || typeof img.image_url !== 'string') {
          errors.push({ field: `images[${i}]`, message: 'Each image must have a valid string image_url.' });
        }
      }
    }
  }

  // Optional: amenity_ids (array of positive integers)
  if (body.amenity_ids !== undefined) {
    if (!Array.isArray(body.amenity_ids)) {
      errors.push({ field: 'amenity_ids', message: 'amenity_ids must be an array of integers.' });
    } else {
      for (let i = 0; i < body.amenity_ids.length; i++) {
        const id = Number(body.amenity_ids[i]);
        if (!Number.isInteger(id) || id <= 0) {
          errors.push({ field: `amenity_ids[${i}]`, message: 'Each amenity_id must be a positive integer.' });
        }
      }
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for property creation payload.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate property update payload.
 */
export function validateUpdatePropertyInput(req, res, next) {
  const body = req.body;
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(res, 'Request body must be a JSON object.', 'VALIDATION_ERROR', null, 400);
  }

  const updatableKeys = [
    'owner_id',
    'location_id',
    'property_type',
    'bhk_room_type',
    'rent',
    'location',
    'description'
  ];

  const presentKeys = Object.keys(body).filter((k) => updatableKeys.includes(k));
  if (presentKeys.length === 0) {
    return errorResponse(
      res,
      `At least one updatable field must be provided: ${updatableKeys.join(', ')}`,
      'VALIDATION_ERROR',
      null,
      400
    );
  }

  if (body.owner_id !== undefined) {
    const ownerId = Number(body.owner_id);
    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      errors.push({ field: 'owner_id', message: 'owner_id must be a positive integer.' });
    }
  }

  if (body.location_id !== undefined) {
    const locId = Number(body.location_id);
    if (!Number.isInteger(locId) || locId <= 0) {
      errors.push({ field: 'location_id', message: 'location_id must be a positive integer.' });
    }
  }

  if (body.property_type !== undefined) {
    if (typeof body.property_type !== 'string' || !body.property_type.trim()) {
      errors.push({ field: 'property_type', message: 'property_type cannot be empty.' });
    }
  }

  if (body.rent !== undefined) {
    const rentNum = Number(body.rent);
    if (isNaN(rentNum) || rentNum < 0) {
      errors.push({ field: 'rent', message: 'rent must be a non-negative number.' });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for property update payload.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate image attachment payload.
 */
export function validatePropertyImagesInput(req, res, next) {
  const { images } = req.body || {};
  if (!Array.isArray(images) || images.length === 0) {
    return errorResponse(
      res,
      'Field "images" must be a non-empty array of image objects.',
      'VALIDATION_ERROR',
      null,
      400
    );
  }

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    if (!img || typeof img !== 'object' || !img.image_url || typeof img.image_url !== 'string') {
      return errorResponse(
        res,
        `Image at index ${i} must have a non-empty "image_url" string.`,
        'VALIDATION_ERROR',
        null,
        400
      );
    }
  }

  next();
}

/**
 * Middleware to validate amenity attachment payload.
 */
export function validatePropertyAmenitiesInput(req, res, next) {
  const { amenity_ids } = req.body || {};
  if (!Array.isArray(amenity_ids) || amenity_ids.length === 0) {
    return errorResponse(
      res,
      'Field "amenity_ids" must be a non-empty array of integer IDs.',
      'VALIDATION_ERROR',
      null,
      400
    );
  }

  for (let i = 0; i < amenity_ids.length; i++) {
    const id = Number(amenity_ids[i]);
    if (!Number.isInteger(id) || id <= 0) {
      return errorResponse(
        res,
        `Amenity ID at index ${i} must be a positive integer.`,
        'VALIDATION_ERROR',
        null,
        400
      );
    }
  }

  next();
}

/**
 * Middleware to validate tenant creation payload.
 */
export function validateTenantInput(req, res, next) {
  const { tenant_name, email, phone } = req.body || {};
  const errors = [];

  if (!tenant_name || typeof tenant_name !== 'string' || !tenant_name.trim()) {
    errors.push({ field: 'tenant_name', message: 'tenant_name is required as a non-empty string.' });
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    errors.push({ field: 'phone', message: 'phone is required as a non-empty string.' });
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for tenant registration.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate owner creation payload.
 */
export function validateOwnerInput(req, res, next) {
  const { owner_name, email, phone, contact_information } = req.body || {};
  const errors = [];

  if (!owner_name || typeof owner_name !== 'string' || !owner_name.trim()) {
    errors.push({ field: 'owner_name', message: 'owner_name is required as a non-empty string.' });
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    errors.push({ field: 'phone', message: 'phone is required as a non-empty string.' });
  }

  if (contact_information !== undefined && typeof contact_information !== 'string') {
    errors.push({ field: 'contact_information', message: 'contact_information must be a string.' });
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for owner registration.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate search query (accepts GET query params or POST JSON body).
 */
export function validateSearchQuery(req, res, next) {
  const source = req.method === 'GET' ? req.query : req.body || {};
  const errors = [];

  let minRent = source.min_rent;
  let maxRent = source.max_rent;

  if (minRent !== undefined && minRent !== null && minRent !== '') {
    minRent = Number(minRent);
    if (isNaN(minRent) || minRent < 0) {
      errors.push({ field: 'min_rent', message: 'min_rent must be a non-negative number.' });
    }
  } else {
    minRent = undefined;
  }

  if (maxRent !== undefined && maxRent !== null && maxRent !== '') {
    maxRent = Number(maxRent);
    if (isNaN(maxRent) || maxRent < 0) {
      errors.push({ field: 'max_rent', message: 'max_rent must be a non-negative number.' });
    }
  } else {
    maxRent = undefined;
  }

  if (minRent !== undefined && maxRent !== undefined && minRent > maxRent) {
    errors.push({
      field: 'rent_range',
      message: 'min_rent cannot be greater than max_rent.'
    });
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for search query parameters.', 'VALIDATION_ERROR', errors, 400);
  }

  // Attach sanitized search params to req.searchParams
  req.searchParams = {
    query: typeof source.query === 'string' ? source.query.trim() : (typeof source.q === 'string' ? source.q.trim() : ''),
    property_type: typeof source.property_type === 'string' ? source.property_type.trim() : '',
    bhk_room_type: typeof source.bhk_room_type === 'string' ? source.bhk_room_type.trim() : '',
    city: typeof source.city === 'string' ? source.city.trim() : '',
    area: typeof source.area === 'string' ? source.area.trim() : '',
    min_rent: minRent,
    max_rent: maxRent
  };

  next();
}
