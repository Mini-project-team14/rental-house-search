import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  DataProviderError,
  SearchValidationError,
  createE1PropertyDataProvider,
  createFixturePropertyDataProvider,
  searchProperties
} from '../src/index.js';
import { closePool } from '../../E1_Persistent_Index_Management/src/config/db.js';

// Sample fixtures for integration tests
const INTEGRATION_FIXTURES = [
  {
    property_id: 10,
    property_type: 'Rental House',
    bhk_room_type: '2 BHK',
    rent: 24000,
    location: 'HSR Layout',
    description: '2 BHK near Agara Lake',
    location_details: { location_id: 10, area: 'HSR Layout', city: 'Bengaluru', pincode: '560102' },
    amenities: [{ amenity_id: 1, amenity_name: 'Wi-Fi' }]
  },
  {
    property_id: 11,
    property_type: 'PG',
    bhk_room_type: 'Single Sharing',
    rent: 11000,
    location: 'BTM Layout',
    description: 'Single room PG with Wi-Fi',
    location_details: { location_id: 11, area: 'BTM Layout', city: 'Bengaluru', pincode: '560076' },
    amenities: [{ amenity_id: 1, amenity_name: 'Wi-Fi' }]
  },
  {
    property_id: 12,
    property_type: 'Rental House',
    bhk_room_type: '1 BHK',
    rent: 15000,
    location: 'Indiranagar',
    description: '1 BHK near metro',
    location_details: { location_id: 12, area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
    amenities: [{ amenity_id: 1, amenity_name: 'Wi-Fi' }]
  },
  // Duplicate property_id=11 to test Hash Table deduplication
  {
    property_id: 11,
    property_type: 'PG',
    bhk_room_type: 'Single Sharing',
    rent: 11000,
    location: 'BTM Layout',
    description: 'Single room PG with Wi-Fi',
    location_details: { location_id: 11, area: 'BTM Layout', city: 'Bengaluru', pincode: '560076' },
    amenities: [{ amenity_id: 1, amenity_name: 'Wi-Fi' }]
  }
];

const fixtureProvider = createFixturePropertyDataProvider(INTEGRATION_FIXTURES);

after(async () => {
  await closePool();
});

test('I1. Filters results from Step 6, deduplicates via Hash Table, and sorts ascending with Quick Sort', async () => {
  const res = await searchProperties(
    {
      filters: { city: 'Bengaluru', amenities: ['Wi-Fi'] },
      sort: { by: 'rent', order: 'asc' }
    },
    { dataProvider: fixtureProvider }
  );

  assert.equal(res.total_results, 3);
  assert.equal(res.dsa_metadata.hash_table_size, 3);
  assert.equal(res.dsa_metadata.sorting_algorithm, 'QUICK_SORT');
  assert.deepEqual(res.sort_applied, { by: 'rent', order: 'asc' });
  assert.deepEqual(
    res.items.map((p) => ({ id: p.property_id, rent: p.rent })),
    [
      { id: 11, rent: 11000 },
      { id: 12, rent: 15000 },
      { id: 10, rent: 24000 }
    ]
  );
});

test('I2. Filters and sorts descending by rent via flat sort_by/sort_order parameters', async () => {
  const res = await searchProperties(
    {
      city: 'Bengaluru',
      sort_by: 'rent',
      sort_order: 'desc'
    },
    { dataProvider: fixtureProvider }
  );

  assert.deepEqual(
    res.items.map((p) => p.rent),
    [24000, 15000, 11000]
  );
});

test('I3. Preserves natural filtered order without inventing sort when sort is omitted', async () => {
  const res = await searchProperties(
    { filters: { city: 'Bengaluru' } },
    { dataProvider: fixtureProvider }
  );

  assert.equal(res.sort_applied, null);
  assert.equal(res.dsa_metadata.sorting_algorithm, null);
  assert.deepEqual(res.items.map((p) => p.property_id), [10, 11, 12]);
});

test('I4. Rejects invalid sort fields/orders and handles data-provider errors cleanly', async () => {
  await assert.rejects(
    () => searchProperties({ sort: { by: 'invalid_field' } }, { dataProvider: fixtureProvider }),
    SearchValidationError
  );

  await assert.rejects(
    () => searchProperties({ sort: { by: 'rent', order: 'sideways' } }, { dataProvider: fixtureProvider }),
    SearchValidationError
  );

  const failingProvider = createE1PropertyDataProvider(async () => {
    throw new Error('DB down');
  });
  await assert.rejects(
    () => searchProperties({ sort: { by: 'rent' } }, { dataProvider: failingProvider }),
    DataProviderError
  );
});

test('I5. Live E1 integration: Filters and Quick-Sorts seeded PostgreSQL properties by rent asc', async () => {
  const liveRes = await searchProperties({
    sort: { by: 'rent', order: 'asc' }
  });

  assert.equal(liveRes.data_source, 'E1_PROPERTY_DATA_PROVIDER');
  assert.equal(liveRes.dsa_metadata.sorting_algorithm, 'QUICK_SORT');
  assert.ok(liveRes.items.length >= 2);
  for (let i = 1; i < liveRes.items.length; i += 1) {
    assert.ok(liveRes.items[i - 1].rent <= liveRes.items[i].rent);
  }
});
