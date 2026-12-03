export const PROPERTY_TYPE_OPTIONS = [
  { value: 'Rental House', label: 'Rental House' },
  { value: 'Girls PG', label: 'Girls PG' },
  { value: 'Boys PG', label: 'Boys PG' },
  { value: 'PG', label: 'PG / Co-Living' }
];

export const INITIAL_SEARCH_FILTERS = {
  query: '',
  location: '',
  property_type: '',
  bhk_room_type: '',
  furnishing: '',
  preferred_for: '',
  city: '',
  area: '',
  pincode: '',
  min_rent: '',
  max_rent: '',
  amenities: '',
  sort_by: '',
  sort_order: 'asc'
};

/**
 * Client-side validation for the Property Search Form.
 * Returns field-level validation errors without mutating invalid input.
 */
export function validateSearchForm(values = {}) {
  const errors = {};

  const rawMin = values.min_rent;
  const rawMax = values.max_rent;

  let minRentNum;
  if (rawMin !== undefined && rawMin !== null && String(rawMin).trim() !== '') {
    minRentNum = Number(rawMin);
    if (!Number.isFinite(minRentNum) || minRentNum < 0) {
      errors.min_rent = 'Minimum rent must be a non-negative number.';
    }
  }

  let maxRentNum;
  if (rawMax !== undefined && rawMax !== null && String(rawMax).trim() !== '') {
    maxRentNum = Number(rawMax);
    if (!Number.isFinite(maxRentNum) || maxRentNum < 0) {
      errors.max_rent = 'Maximum rent must be a non-negative number.';
    }
  }

  if (
    minRentNum !== undefined &&
    maxRentNum !== undefined &&
    Number.isFinite(minRentNum) &&
    Number.isFinite(maxRentNum) &&
    minRentNum > maxRentNum
  ) {
    errors.rent_range = 'Minimum rent cannot be greater than maximum rent.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Converts form state into clean search criteria matching E2 /api/search contract.
 * Omits empty optional fields so no unapproved defaults are invented.
 */
export function buildSearchPayload(values = {}) {
  const payload = {};

  if (typeof values.query === 'string' && values.query.trim()) {
    payload.query = values.query.trim();
  }
  if (typeof values.location === 'string' && values.location.trim()) {
    payload.location = values.location.trim();
  }
  if (typeof values.city === 'string' && values.city.trim()) {
    payload.city = values.city.trim();
  }
  if (typeof values.area === 'string' && values.area.trim()) {
    payload.area = values.area.trim();
  }
  if (typeof values.pincode === 'string' && values.pincode.trim()) {
    payload.pincode = values.pincode.trim();
  }
  if (typeof values.property_type === 'string' && values.property_type.trim()) {
    payload.property_type = values.property_type.trim();
  }
  if (typeof values.bhk_room_type === 'string' && values.bhk_room_type.trim()) {
    payload.bhk_room_type = values.bhk_room_type.trim();
  }
  if (typeof values.furnishing === 'string' && values.furnishing.trim()) {
    payload.furnishing = values.furnishing.trim();
  }
  if (typeof values.preferred_for === 'string' && values.preferred_for.trim()) {
    payload.preferred_for = values.preferred_for.trim();
  }

  if (values.min_rent !== undefined && values.min_rent !== null && String(values.min_rent).trim() !== '') {
    payload.min_rent = Number(values.min_rent);
  }
  if (values.max_rent !== undefined && values.max_rent !== null && String(values.max_rent).trim() !== '') {
    payload.max_rent = Number(values.max_rent);
  }

  if (Array.isArray(values.amenities) && values.amenities.length > 0) {
    payload.amenities = values.amenities.map((item) => String(item).trim()).filter(Boolean);
  } else if (typeof values.amenities === 'string' && values.amenities.trim()) {
    const parsedAmenities = values.amenities
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (parsedAmenities.length > 0) {
      payload.amenities = parsedAmenities;
    }
  }

  if (typeof values.sort_by === 'string' && values.sort_by.trim()) {
    payload.sort_by = values.sort_by.trim();
    payload.sort_order = values.sort_order === 'desc' ? 'desc' : 'asc';
  }

  if (values.page !== undefined) {
    payload.page = Number(values.page) || 1;
  }
  if (values.limit !== undefined) {
    payload.limit = Number(values.limit) || 20;
  }

  return payload;
}

export function formatRupees(amount) {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    return 'Price on request';
  }
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatPropertyLocation(property = {}) {
  const details = property.location_details || {};
  const parts = [details.area, details.city, details.pincode].filter(Boolean);
  if (parts.length > 0) {
    return parts.join(', ');
  }
  return property.location || 'Location not specified';
}

const SEARCH_CRITERIA_KEYS = [
  'query',
  'location',
  'city',
  'area',
  'pincode',
  'property_type',
  'bhk_room_type',
  'furnishing',
  'preferred_for',
  'min_rent',
  'max_rent',
  'amenities',
  'sort_by'
];

/**
 * Returns true only when the user has entered or applied at least one search query, filter, or sort.
 */
export function hasActiveSearchCriteria(values = {}) {
  const payload = buildSearchPayload(values);
  return SEARCH_CRITERIA_KEYS.some((key) => payload[key] !== undefined);
}
