import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SearchValidationError,
  validateSearchCriteria
} from '../src/search/searchValidator.js';

test('V1. Valid nested search criteria passes validation cleanly', () => {
  const result = validateSearchCriteria({
    query: '  2 BHK BTM  ',
    filters: {
      property_type: 'Rental House',
      bhk_room_type: '2 BHK',
      city: 'Bengaluru',
      area: 'BTM Layout',
      pincode: '560076',
      min_rent: '10000',
      max_rent: 20000,
      amenities: ['Wi-Fi', 2]
    },
    pagination: { page: 1, limit: 10 }
  });

  assert.equal(result.query, '2 BHK BTM');
  assert.equal(result.filters.property_type, 'Rental House');
  assert.equal(result.filters.min_rent, 10000);
  assert.equal(result.filters.max_rent, 20000);
  assert.deepEqual(result.filters.amenities, ['Wi-Fi', 2]);
  assert.deepEqual(result.pagination, { page: 1, limit: 10 });
});

test('V2. Empty criteria without optional filters is valid and invents no defaults', () => {
  const result = validateSearchCriteria({});
  assert.equal(result.query, '');
  assert.equal(result.filters.property_type, undefined);
  assert.equal(result.filters.min_rent, undefined);
  assert.equal(result.filters.max_rent, undefined);
  assert.equal(result.pagination, undefined);
});

test('V3. Rejects non-object input', () => {
  assert.throws(() => validateSearchCriteria(null), SearchValidationError);
  assert.throws(() => validateSearchCriteria([]), SearchValidationError);
  assert.throws(() => validateSearchCriteria('invalid'), SearchValidationError);
});

test('V4. Rejects negative min_rent, negative max_rent, and min_rent > max_rent', () => {
  assert.throws(
    () => validateSearchCriteria({ filters: { min_rent: -100 } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ filters: { max_rent: -50 } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ filters: { min_rent: 20000, max_rent: 10000 } }),
    SearchValidationError
  );
});

test('V5. Rejects invalid filter types, invalid amenities, and invalid pagination', () => {
  assert.throws(
    () => validateSearchCriteria({ query: 12345 }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ filters: { city: ['Bengaluru'] } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ filters: { amenities: [''] } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ filters: { amenities: 'Wi-Fi' } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ pagination: { page: 0, limit: 10 } }),
    SearchValidationError
  );
  assert.throws(
    () => validateSearchCriteria({ pagination: { page: 1, limit: 200 } }),
    SearchValidationError
  );
});
