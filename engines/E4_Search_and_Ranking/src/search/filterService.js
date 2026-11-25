/**
 * Modular Filtering Logic for E4 Search and Filtering Engine.
 *
 * All functions are pure and never mutate the input property array or property objects.
 * Uses only approved ER schema attributes:
 * - property: property_type, bhk_room_type, rent, location, description
 * - location_details: area, city, pincode
 * - amenities: amenity_id, amenity_name
 */

function normalizeText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Filter by property_type (case-insensitive exact match).
 */
export function matchesPropertyType(property, propertyType) {
  if (!propertyType) {
    return true;
  }
  return normalizeText(property?.property_type) === normalizeText(propertyType);
}

/**
 * Filter by bhk_room_type (case-insensitive exact match).
 */
export function matchesBhkRoomType(property, bhkRoomType) {
  if (!bhkRoomType) {
    return true;
  }
  return normalizeText(property?.bhk_room_type) === normalizeText(bhkRoomType);
}

/**
 * Filter by location fields (city, area, pincode, or general location text).
 */
export function matchesLocation(property, { city, area, pincode, location } = {}) {
  const locDetails = property?.location_details || {};

  if (city && normalizeText(locDetails.city) !== normalizeText(city)) {
    return false;
  }

  if (area && !normalizeText(locDetails.area).includes(normalizeText(area)) && !normalizeText(property?.location).includes(normalizeText(area))) {
    return false;
  }

  if (pincode && String(locDetails.pincode ?? '').trim() !== pincode.trim()) {
    return false;
  }

  if (location) {
    const target = normalizeText(location);
    const haystack = [
      property?.location,
      locDetails.area,
      locDetails.city,
      locDetails.pincode
    ]
      .map(normalizeText)
      .join(' ');

    if (!haystack.includes(target)) {
      return false;
    }
  }

  return true;
}

/**
 * Filter by inclusive rent range [min_rent, max_rent].
 */
export function matchesRentRange(property, minRent, maxRent) {
  if (minRent === undefined && maxRent === undefined) {
    return true;
  }

  const rent = Number(property?.rent);
  if (!Number.isFinite(rent)) {
    return false;
  }

  if (minRent !== undefined && rent < minRent) {
    return false;
  }
  if (maxRent !== undefined && rent > maxRent) {
    return false;
  }

  return true;
}

/**
 * Filter by required amenities (supports amenity_id numbers or amenity_name strings).
 * A property matches when it contains all requested amenities.
 */
export function matchesAmenities(property, requiredAmenities) {
  if (!requiredAmenities || requiredAmenities.length === 0) {
    return true;
  }

  const propertyAmenities = Array.isArray(property?.amenities) ? property.amenities : [];
  if (propertyAmenities.length === 0) {
    return false;
  }

  const availableIds = new Set();
  const availableNames = new Set();

  for (const item of propertyAmenities) {
    if (typeof item === 'string') {
      availableNames.add(normalizeText(item));
    } else if (typeof item === 'number') {
      availableIds.add(item);
    } else if (item && typeof item === 'object') {
      if (Number.isInteger(Number(item.amenity_id))) {
        availableIds.add(Number(item.amenity_id));
      }
      if (typeof item.amenity_name === 'string') {
        availableNames.add(normalizeText(item.amenity_name));
      }
    }
  }

  return requiredAmenities.every((reqAmenity) => {
    if (typeof reqAmenity === 'number') {
      return availableIds.has(reqAmenity);
    }
    return availableNames.has(normalizeText(reqAmenity));
  });
}

/**
 * Filter by keyword query across approved searchable property, location, and amenity text fields.
 * Splits multi-word queries by whitespace and requires all terms to appear.
 */
export function matchesKeyword(property, keywordQuery) {
  const normalizedQuery = normalizeText(keywordQuery);
  if (!normalizedQuery) {
    return true;
  }

  const locDetails = property?.location_details || {};
  const amenityText = Array.isArray(property?.amenities)
    ? property.amenities
        .map((a) => (typeof a === 'string' ? a : a?.amenity_name || ''))
        .join(' ')
    : '';

  const searchableText = [
    property?.property_type,
    property?.bhk_room_type,
    property?.location,
    property?.description,
    locDetails.area,
    locDetails.city,
    locDetails.pincode,
    amenityText
  ]
    .map(normalizeText)
    .join(' ');

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  return terms.every((term) => searchableText.includes(term));
}

/**
 * Applies all approved search filters to a property dataset without mutating the source array.
 */
export function applyPropertyFilters(properties, criteria = {}) {
  if (!Array.isArray(properties)) {
    throw new TypeError('properties dataset must be an array.');
  }

  const filters = criteria.filters || {};
  const query = criteria.query || '';

  return properties.filter(
    (property) =>
      property &&
      typeof property === 'object' &&
      matchesPropertyType(property, filters.property_type) &&
      matchesBhkRoomType(property, filters.bhk_room_type) &&
      matchesLocation(property, {
        city: filters.city,
        area: filters.area,
        pincode: filters.pincode,
        location: filters.location
      }) &&
      matchesRentRange(property, filters.min_rent, filters.max_rent) &&
      matchesAmenities(property, filters.amenities) &&
      matchesKeyword(property, query)
  );
}
