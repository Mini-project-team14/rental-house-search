import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyPropertyFilters,
  matchesAmenities,
  matchesBhkRoomType,
  matchesFurnishing,
  matchesKeyword,
  matchesLocation,
  matchesPreferredFor,
  matchesPropertyType,
  matchesRentRange
} from '../src/search/filterService.js';

// ISOLATED UNIT TEST FIXTURES ONLY (not production database records)
const FIXTURE_PROPERTIES = [
  {
    property_id: 101,
    property_type: 'Rental House',
    bhk_room_type: '2 BHK',
    rent: 18000,
    location: 'Near Udupi Garden, BTM Layout',
    description: 'Semi-furnished family house with balcony',
    location_details: { location_id: 1, area: 'BTM Layout', city: 'Bengaluru', pincode: '560076' },
    amenities: [
      { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' },
      { amenity_id: 2, amenity_name: 'Parking', amenity_type: 'Utility' }
    ]
  },
  {
    property_id: 102,
    property_type: 'PG',
    bhk_room_type: 'Double Sharing',
    rent: 7500,
    location: 'Paud Road, Kothrud',
    description: 'Clean twin sharing PG with meals',
    location_details: { location_id: 2, area: 'Kothrud', city: 'Pune', pincode: '411038' },
    amenities: [
      { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' },
      { amenity_id: 3, amenity_name: 'Meals Included', amenity_type: 'Food' }
    ]
  },
  {
    property_id: 103,
    property_type: 'PG',
    bhk_room_type: 'Single Sharing',
    rent: 11000,
    location: '100 Feet Road, Indiranagar',
    description: 'Single room PG near metro station',
    location_details: { location_id: 3, area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
    amenities: [
      { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' }
    ]
  }
];

test('F1. Individual filter: property_type and bhk_room_type (case-insensitive)', () => {
  assert.equal(matchesPropertyType(FIXTURE_PROPERTIES[0], 'rental house'), true);
  assert.equal(matchesPropertyType(FIXTURE_PROPERTIES[1], 'rental house'), false);
  assert.equal(matchesBhkRoomType(FIXTURE_PROPERTIES[1], 'double sharing'), true);
});

test('F2. Individual filter: location (city, area, pincode, text)', () => {
  assert.equal(matchesLocation(FIXTURE_PROPERTIES[0], { city: 'bengaluru' }), true);
  assert.equal(matchesLocation(FIXTURE_PROPERTIES[1], { city: 'bengaluru' }), false);
  assert.equal(matchesLocation(FIXTURE_PROPERTIES[2], { area: 'Indiranagar' }), true);
  assert.equal(matchesLocation(FIXTURE_PROPERTIES[1], { pincode: '411038' }), true);
  assert.equal(matchesLocation(FIXTURE_PROPERTIES[0], { location: 'udupi garden' }), true);
});

test('F3. Rent boundary checks (inclusive min_rent and max_rent)', () => {
  assert.equal(matchesRentRange(FIXTURE_PROPERTIES[1], 7500, 11000), true);
  assert.equal(matchesRentRange(FIXTURE_PROPERTIES[2], 7500, 11000), true);
  assert.equal(matchesRentRange(FIXTURE_PROPERTIES[0], 7500, 11000), false);
  assert.equal(matchesRentRange(FIXTURE_PROPERTIES[1], 0, 7500), true);
});

test('F4. Individual filter: amenities (by name and ID) and keyword', () => {
  assert.equal(matchesAmenities(FIXTURE_PROPERTIES[0], ['wi-fi', 'Parking']), true);
  assert.equal(matchesAmenities(FIXTURE_PROPERTIES[0], [1, 3]), false);
  assert.equal(matchesKeyword(FIXTURE_PROPERTIES[2], 'metro single'), true);
  assert.equal(matchesKeyword(FIXTURE_PROPERTIES[2], 'balcony'), false);
});

test('F5. Combining multiple filters returns exact matching records', () => {
  const results = applyPropertyFilters(FIXTURE_PROPERTIES, {
    query: 'metro',
    filters: {
      property_type: 'PG',
      city: 'Bengaluru',
      min_rent: 8000,
      max_rent: 12000,
      amenities: ['Wi-Fi']
    }
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].property_id, 103);
});

test('F6. Does not mutate original property dataset and handles missing optional fields', () => {
  const sparseFixture = [{ property_id: 201, property_type: 'PG', rent: 6000 }];
  const snapshot = JSON.stringify(FIXTURE_PROPERTIES);

  const all = applyPropertyFilters(FIXTURE_PROPERTIES, {});
  assert.equal(all.length, 3);
  assert.equal(JSON.stringify(FIXTURE_PROPERTIES), snapshot);

  const sparseMatch = applyPropertyFilters(sparseFixture, { filters: { property_type: 'PG' } });
  assert.equal(sparseMatch.length, 1);

  const sparseNoLocation = applyPropertyFilters(sparseFixture, { filters: { city: 'Pune' } });
  assert.equal(sparseNoLocation.length, 0);
});

test('F7. Supports Girls PG, Boys PG, Rental House, furnishing, and preferred_for filters', () => {
  const pgFixtures = [
    {
      property_id: 301,
      property_type: 'Girls PG',
      bhk_room_type: 'Double Sharing',
      rent: 7000,
      description: 'Semi-Furnished safe girls hostel with meals. Ideal for students.'
    },
    {
      property_id: 302,
      property_type: 'Boys PG',
      bhk_room_type: 'Single Sharing',
      rent: 8500,
      description: 'Fully Furnished boys accommodation near tech park. Ideal for bachelors.'
    },
    {
      property_id: 303,
      property_type: 'Rental House',
      bhk_room_type: '2 BHK',
      rent: 16000,
      description: 'Unfurnished independent family house. Ideal for family.'
    }
  ];

  assert.equal(applyPropertyFilters(pgFixtures, { filters: { property_type: 'Girls PG' } }).length, 1);
  assert.equal(applyPropertyFilters(pgFixtures, { filters: { property_type: 'Boys PG' } }).length, 1);
  assert.equal(applyPropertyFilters(pgFixtures, { filters: { property_type: 'PG' } }).length, 2);
  assert.equal(applyPropertyFilters(pgFixtures, { filters: { property_type: 'Rental House' } }).length, 1);

  assert.equal(matchesFurnishing(pgFixtures[0], 'Semi-Furnished'), true);
  assert.equal(matchesFurnishing(pgFixtures[0], 'Fully Furnished'), false);
  assert.equal(matchesPreferredFor(pgFixtures[1], 'Bachelors'), true);
  assert.equal(
    applyPropertyFilters(pgFixtures, {
      filters: { property_type: 'Girls PG', furnishing: 'Semi-Furnished', preferred_for: 'Students' }
    })[0].property_id,
    301
  );
});
