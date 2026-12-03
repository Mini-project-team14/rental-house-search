import {
  ALLOWED_SORT_FIELDS,
  ALLOWED_SORT_ORDERS
} from '../algorithms/quickSort.js';

/**
 * Input validation for E4 Search and Filtering Engine.
 * Validates criteria without inventing default filter conditions or mutating invalid input.
 */

export class SearchValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'SearchValidationError';
    this.code = 'VALIDATION_ERROR';
    this.details = details;
  }
}

function validateOptionalString(value, fieldName, errors) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    errors.push({ field: fieldName, message: `${fieldName} must be a string.` });
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function validateOptionalNonNegativeNumber(value, fieldName, errors) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'boolean') {
    errors.push({ field: fieldName, message: `${fieldName} must be a non-negative number.` });
    return undefined;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    errors.push({ field: fieldName, message: `${fieldName} must be a non-negative number.` });
    return undefined;
  }
  return num;
}

function validateOptionalAmenities(value, errors) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push({ field: 'amenities', message: 'amenities must be an array of amenity names or IDs.' });
    return undefined;
  }

  const normalized = [];
  for (let i = 0; i < value.length; i += 1) {
    const item = value[i];
    if (typeof item === 'number') {
      if (!Number.isInteger(item) || item <= 0) {
        errors.push({
          field: `amenities[${i}]`,
          message: 'Numeric amenity filter values must be positive integers.'
        });
      } else {
        normalized.push(item);
      }
    } else if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length === 0) {
        errors.push({
          field: `amenities[${i}]`,
          message: 'String amenity filter values cannot be empty.'
        });
      } else {
        normalized.push(trimmed);
      }
    } else {
      errors.push({
        field: `amenities[${i}]`,
        message: 'Each amenity filter item must be a non-empty string or positive integer ID.'
      });
    }
  }

  return normalized.length > 0 ? normalized : undefined;
}

function validateOptionalPagination(pagination, flatInput, errors) {
  const source = pagination ?? (
    flatInput.page !== undefined || flatInput.limit !== undefined
      ? { page: flatInput.page, limit: flatInput.limit }
      : undefined
  );

  if (source === undefined || source === null) {
    return undefined;
  }

  if (typeof source !== 'object' || Array.isArray(source)) {
    errors.push({ field: 'pagination', message: 'pagination must be an object.' });
    return undefined;
  }

  let page = 1;
  if (source.page !== undefined && source.page !== null && source.page !== '') {
    const num = Number(source.page);
    if (typeof source.page === 'boolean' || !Number.isInteger(num) || num <= 0) {
      errors.push({ field: 'pagination.page', message: 'page must be a positive integer.' });
    } else {
      page = num;
    }
  }

  let limit = 20;
  if (source.limit !== undefined && source.limit !== null && source.limit !== '') {
    const num = Number(source.limit);
    if (typeof source.limit === 'boolean' || !Number.isInteger(num) || num <= 0 || num > 100) {
      errors.push({ field: 'pagination.limit', message: 'limit must be an integer between 1 and 100.' });
    } else {
      limit = num;
    }
  }

  return { page, limit };
}

function validateOptionalSort(sortInput, flatInput, errors) {
  const source = sortInput ?? (
    flatInput.sort_by !== undefined || flatInput.sort_order !== undefined
      ? { by: flatInput.sort_by, order: flatInput.sort_order }
      : undefined
  );

  if (source === undefined || source === null) {
    return undefined;
  }

  if (typeof source !== 'object' || Array.isArray(source)) {
    errors.push({ field: 'sort', message: 'sort must be an object with { by, order }.' });
    return undefined;
  }

  const by = source.by !== undefined ? source.by : source.sort_by;
  const order = source.order !== undefined ? source.order : source.sort_order;

  if (typeof by !== 'string' || !ALLOWED_SORT_FIELDS.includes(by.trim())) {
    errors.push({
      field: 'sort.by',
      message: `sort.by must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}.`
    });
  }

  let normalizedOrder = 'asc';
  if (order !== undefined && order !== null && order !== '') {
    if (typeof order !== 'string' || !ALLOWED_SORT_ORDERS.includes(order.trim().toLowerCase())) {
      errors.push({
        field: 'sort.order',
        message: `sort.order must be one of: ${ALLOWED_SORT_ORDERS.join(', ')}.`
      });
    } else {
      normalizedOrder = order.trim().toLowerCase();
    }
  }

  return typeof by === 'string' ? { by: by.trim(), order: normalizedOrder } : undefined;
}

/**
 * Validates and normalizes incoming search criteria.
 * Supports both nested `{ query, filters: {...}, pagination }` (E2/E3 contract)
 * and flat filter objects.
 */
export function validateSearchCriteria(rawInput = {}) {
  if (rawInput === null || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new SearchValidationError('Search criteria must be a plain object.');
  }

  const errors = [];

  if (
    rawInput.filters !== undefined &&
    (rawInput.filters === null || typeof rawInput.filters !== 'object' || Array.isArray(rawInput.filters))
  ) {
    errors.push({ field: 'filters', message: 'filters must be a plain object.' });
  }

  const filterSource =
    rawInput.filters && typeof rawInput.filters === 'object' && !Array.isArray(rawInput.filters)
      ? rawInput.filters
      : rawInput;

  const queryText = validateOptionalString(
    rawInput.query !== undefined ? rawInput.query : rawInput.q,
    'query',
    errors
  );

  const propertyType = validateOptionalString(filterSource.property_type, 'property_type', errors);
  const bhkRoomType = validateOptionalString(filterSource.bhk_room_type, 'bhk_room_type', errors);
  const furnishing = validateOptionalString(filterSource.furnishing, 'furnishing', errors);
  const preferredFor = validateOptionalString(filterSource.preferred_for, 'preferred_for', errors);
  const city = validateOptionalString(filterSource.city, 'city', errors);
  const area = validateOptionalString(filterSource.area, 'area', errors);
  const pincode = validateOptionalString(filterSource.pincode, 'pincode', errors);
  const location = validateOptionalString(filterSource.location, 'location', errors);
  const minRent = validateOptionalNonNegativeNumber(filterSource.min_rent, 'min_rent', errors);
  const maxRent = validateOptionalNonNegativeNumber(filterSource.max_rent, 'max_rent', errors);
  const amenities = validateOptionalAmenities(filterSource.amenities, errors);

  if (minRent !== undefined && maxRent !== undefined && minRent > maxRent) {
    errors.push({
      field: 'rent_range',
      message: 'min_rent cannot be greater than max_rent.'
    });
  }

  const pagination = validateOptionalPagination(rawInput.pagination, rawInput, errors);
  const sort = validateOptionalSort(rawInput.sort, rawInput, errors);

  if (errors.length > 0) {
    throw new SearchValidationError('Invalid search criteria provided.', errors);
  }

  return {
    query: queryText ?? '',
    filters: {
      property_type: propertyType,
      bhk_room_type: bhkRoomType,
      furnishing,
      preferred_for: preferredFor,
      city,
      area,
      pincode,
      location,
      min_rent: minRent,
      max_rent: maxRent,
      amenities
    },
    pagination,
    sort
  };
}
