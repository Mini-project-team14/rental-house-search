import { errorResponse } from '../utils/responseFormatter.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPositiveInteger(value) {
  if (typeof value === 'boolean' || value === null || value === undefined || value === '') {
    return false;
  }
  const num = Number(value);
  return Number.isInteger(num) && num > 0;
}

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
 * Validates optional ?owner_id=... query parameter on GET /api/properties.
 * Never silently falls back to returning all properties if owner_id is invalid.
 */
export function validateOptionalOwnerIdQuery(req, res, next) {
  const rawOwnerId = req.query.owner_id;
  if (rawOwnerId === undefined) {
    return next();
  }

  if (Array.isArray(rawOwnerId) || !isPositiveInteger(rawOwnerId)) {
    return errorResponse(
      res,
      "Invalid query parameter 'owner_id': must be a positive integer.",
      'VALIDATION_ERROR',
      { parameter: 'owner_id', received: rawOwnerId },
      400
    );
  }

  req.validatedOwnerId = Number(rawOwnerId);
  next();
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
  } else if (!isPositiveInteger(body.owner_id)) {
    errors.push({ field: 'owner_id', message: 'owner_id must be a positive integer.' });
  }

  // Required: location_id
  if (body.location_id === undefined || body.location_id === null) {
    errors.push({ field: 'location_id', message: 'location_id is required.' });
  } else if (!isPositiveInteger(body.location_id)) {
    errors.push({ field: 'location_id', message: 'location_id must be a positive integer.' });
  }

  // Required: property_type
  if (!body.property_type || typeof body.property_type !== 'string' || !body.property_type.trim()) {
    errors.push({ field: 'property_type', message: 'property_type is required as a non-empty string.' });
  }

  // Required: rent
  if (body.rent === undefined || body.rent === null || body.rent === '' || typeof body.rent === 'boolean') {
    errors.push({ field: 'rent', message: 'rent is required.' });
  } else {
    const rentNum = Number(body.rent);
    if (!Number.isFinite(rentNum) || rentNum < 0) {
      errors.push({ field: 'rent', message: 'rent must be a non-negative number.' });
    }
  }

  // Optional string fields
  if (body.bhk_room_type !== undefined && body.bhk_room_type !== null && typeof body.bhk_room_type !== 'string') {
    errors.push({ field: 'bhk_room_type', message: 'bhk_room_type must be a string.' });
  }

  if (body.location !== undefined && body.location !== null && typeof body.location !== 'string') {
    errors.push({ field: 'location', message: 'location must be a string.' });
  }

  if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
    errors.push({ field: 'description', message: 'description must be a string.' });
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
        } else if (
          img.image_name !== undefined &&
          img.image_name !== null &&
          typeof img.image_name !== 'string'
        ) {
          errors.push({ field: `images[${i}].image_name`, message: 'image_name must be a string.' });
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
        if (!isPositiveInteger(body.amenity_ids[i])) {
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
 * Middleware to validate property update payload (PUT / PATCH).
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

  if (body.owner_id !== undefined && !isPositiveInteger(body.owner_id)) {
    errors.push({ field: 'owner_id', message: 'owner_id must be a positive integer.' });
  }

  if (body.location_id !== undefined && !isPositiveInteger(body.location_id)) {
    errors.push({ field: 'location_id', message: 'location_id must be a positive integer.' });
  }

  if (body.property_type !== undefined) {
    if (typeof body.property_type !== 'string' || !body.property_type.trim()) {
      errors.push({ field: 'property_type', message: 'property_type cannot be empty.' });
    }
  }

  if (body.bhk_room_type !== undefined && body.bhk_room_type !== null && typeof body.bhk_room_type !== 'string') {
    errors.push({ field: 'bhk_room_type', message: 'bhk_room_type must be a string.' });
  }

  if (body.location !== undefined && body.location !== null && typeof body.location !== 'string') {
    errors.push({ field: 'location', message: 'location must be a string.' });
  }

  if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
    errors.push({ field: 'description', message: 'description must be a string.' });
  }

  if (body.rent !== undefined) {
    if (body.rent === null || body.rent === '' || typeof body.rent === 'boolean') {
      errors.push({ field: 'rent', message: 'rent must be a non-negative number.' });
    } else {
      const rentNum = Number(body.rent);
      if (!Number.isFinite(rentNum) || rentNum < 0) {
        errors.push({ field: 'rent', message: 'rent must be a non-negative number.' });
      }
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
    if (img.image_name !== undefined && img.image_name !== null && typeof img.image_name !== 'string') {
      return errorResponse(
        res,
        `Image at index ${i} has invalid "image_name": must be a string.`,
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
    if (!isPositiveInteger(amenity_ids[i])) {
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
 * Middleware to validate tenant registration payload.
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
 * Middleware to validate owner registration payload.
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

  if (contact_information !== undefined && contact_information !== null && typeof contact_information !== 'string') {
    errors.push({ field: 'contact_information', message: 'contact_information must be a string.' });
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for owner registration.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate user login payload.
 */
export function validateLoginInput(req, res, next) {
  const body = req.body;
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(res, 'Request body must be a JSON object.', 'VALIDATION_ERROR', null, 400);
  }

  if (!body.email || typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }

  if (body.role !== undefined) {
    if (
      typeof body.role !== 'string' ||
      !['TENANT', 'OWNER'].includes(body.role.trim().toUpperCase())
    ) {
      errors.push({ field: 'role', message: "role must be either 'TENANT' or 'OWNER'." });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for user login.', 'VALIDATION_ERROR', errors, 400);
  }

  next();
}

/**
 * Middleware to validate search query (accepts GET query params or POST JSON body).
 * Rejects invalid types or ranges rather than silently mutating search criteria.
 */
export function validateSearchQuery(req, res, next) {
  if (req.method !== 'GET' && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
    return errorResponse(res, 'Search request body must be a JSON object.', 'VALIDATION_ERROR', null, 400);
  }

  const source = req.method === 'GET' ? req.query : req.body;
  const errors = [];

  const stringFields = [
    'query',
    'q',
    'property_type',
    'bhk_room_type',
    'furnishing',
    'preferred_for',
    'city',
    'area',
    'pincode',
    'location',
    'sort_by',
    'sort_order'
  ];
  for (const field of stringFields) {
    if (source[field] !== undefined && source[field] !== null && typeof source[field] !== 'string') {
      errors.push({ field, message: `${field} must be a string.` });
    }
  }

  let amenities;
  if (source.amenities !== undefined && source.amenities !== null) {
    if (Array.isArray(source.amenities)) {
      amenities = source.amenities;
    } else if (typeof source.amenities === 'string') {
      amenities = source.amenities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      errors.push({ field: 'amenities', message: 'amenities must be an array or comma-separated string.' });
    }
  }

  if (source.sort_by !== undefined && source.sort_by !== null && source.sort_by !== '') {
    if (typeof source.sort_by === 'string' && !['rent', 'property_id', 'relevance_score'].includes(source.sort_by.trim())) {
      errors.push({ field: 'sort_by', message: 'sort_by must be one of: rent, property_id, relevance_score.' });
    }
  }
  if (source.sort_order !== undefined && source.sort_order !== null && source.sort_order !== '') {
    if (typeof source.sort_order === 'string' && !['asc', 'desc'].includes(source.sort_order.trim().toLowerCase())) {
      errors.push({ field: 'sort_order', message: 'sort_order must be asc or desc.' });
    }
  }

  let minRent = source.min_rent;
  let maxRent = source.max_rent;

  if (minRent !== undefined && minRent !== null && minRent !== '') {
    if (typeof minRent === 'boolean') {
      errors.push({ field: 'min_rent', message: 'min_rent must be a non-negative number.' });
    } else {
      minRent = Number(minRent);
      if (!Number.isFinite(minRent) || minRent < 0) {
        errors.push({ field: 'min_rent', message: 'min_rent must be a non-negative number.' });
      }
    }
  } else {
    minRent = undefined;
  }

  if (maxRent !== undefined && maxRent !== null && maxRent !== '') {
    if (typeof maxRent === 'boolean') {
      errors.push({ field: 'max_rent', message: 'max_rent must be a non-negative number.' });
    } else {
      maxRent = Number(maxRent);
      if (!Number.isFinite(maxRent) || maxRent < 0) {
        errors.push({ field: 'max_rent', message: 'max_rent must be a non-negative number.' });
      }
    }
  } else {
    maxRent = undefined;
  }

  if (
    typeof minRent === 'number' &&
    typeof maxRent === 'number' &&
    minRent > maxRent
  ) {
    errors.push({
      field: 'rent_range',
      message: 'min_rent cannot be greater than max_rent.'
    });
  }

  let page = 1;
  if (source.page !== undefined && source.page !== null && source.page !== '') {
    if (!isPositiveInteger(source.page)) {
      errors.push({ field: 'page', message: 'page must be a positive integer.' });
    } else {
      page = Number(source.page);
    }
  }

  let limit = 20;
  if (source.limit !== undefined && source.limit !== null && source.limit !== '') {
    if (!isPositiveInteger(source.limit) || Number(source.limit) > 100) {
      errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 100.' });
    } else {
      limit = Number(source.limit);
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed for search query parameters.', 'VALIDATION_ERROR', errors, 400);
  }

  const rawQuery = typeof source.query === 'string' ? source.query : source.q;

  req.searchParams = {
    query: typeof rawQuery === 'string' ? rawQuery.trim() : '',
    property_type: typeof source.property_type === 'string' ? source.property_type.trim() : '',
    bhk_room_type: typeof source.bhk_room_type === 'string' ? source.bhk_room_type.trim() : '',
    furnishing: typeof source.furnishing === 'string' ? source.furnishing.trim() : '',
    preferred_for: typeof source.preferred_for === 'string' ? source.preferred_for.trim() : '',
    city: typeof source.city === 'string' ? source.city.trim() : '',
    area: typeof source.area === 'string' ? source.area.trim() : '',
    pincode: typeof source.pincode === 'string' ? source.pincode.trim() : '',
    location: typeof source.location === 'string' ? source.location.trim() : '',
    amenities,
    min_rent: minRent,
    max_rent: maxRent,
    sort_by: typeof source.sort_by === 'string' && source.sort_by.trim() ? source.sort_by.trim() : undefined,
    sort_order: typeof source.sort_order === 'string' && source.sort_order.trim()
      ? source.sort_order.trim().toLowerCase()
      : undefined,
    sort: source.sort,
    __test_fault: source.__test_fault,
    page,
    limit
  };

  next();
}
