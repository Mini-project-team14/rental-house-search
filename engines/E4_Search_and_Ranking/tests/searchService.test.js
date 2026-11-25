import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  DataProviderError,
  SearchValidationError,
  createE1PropertyDataProvider,
  createFixturePropertyDataProvider,
  createSearchEngine,
  executeSearchTask,
  searchProperties
} from '../src/index.js';
import { closePool } from '../../E1_Persistent_Index_Management/src/config/db.js';

// ISOLATED UNIT TEST FIXTURES ONLY (not production database records)
const TEST_FIXTURES = [
  {
    property_id: 1,
    owner_id: 1,
    location_id: 1,
    property_type: 'Rental House',
    bhk_room_type: '2 BHK',
    rent: 18000,
    location: 'Near Udupi Garden Signal, BTM Layout',
    description: 'Demo 2 BHK semi-furnished rental house near bus stop',
    location_details: { location_id: 1, area: 'BTM Layout', city: 'Bengaluru', pincode: '560076' },
    amenities: [
      { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' },
      { amenity_id: 2, amenity_name: 'Parking', amenity_type: 'Utility' }
    ]
  },
  {
    property_id: 2,
    owner_id: 2,
    location_id: 2,
    property_type: 'PG',
    bhk_room_type: 'Double Sharing',
    rent: 7500,
    location: 'Paud Road, Kothrud',
    description: 'Demo PG accommodation with twin sharing room',
    location_details: { location_id: 2, area: 'Kothrud', city: 'Pune', pincode: '411038' },
    amenities: [
      { amenity_id: 1, amenity_name: 'Wi-Fi', amenity_type: 'Connectivity' },
      { amenity_id: 3, amenity_name: 'Meals Included', amenity_type: 'Food' }
    ]
  }
];

const fixtureProvider = createFixturePropertyDataProvider(TEST_FIXTURES);

after(async () => {
  await closePool();
});

test('S1. Search with valid multiple criteria returns matching properties', async () => {
  const res = await searchProperties(
    {
      query: 'BTM',
      filters: {
        property_type: 'Rental House',
        city: 'Bengaluru',
        min_rent: 15000,
        max_rent: 20000,
        amenities: ['Parking']
      }
    },
    { dataProvider: fixtureProvider }
  );

  assert.equal(res.engine_source, 'E4_Search_and_Ranking');
  assert.equal(res.total_results, 1);
  assert.equal(res.items[0].property_id, 1);
});

test('S2. Search with no optional filters returns all records without inventing defaults', async () => {
  const res = await searchProperties({}, { dataProvider: fixtureProvider });
  assert.equal(res.total_results, 2);
  assert.deepEqual(res.filters_applied, {});
  assert.equal(res.items.length, 2);
});

test('S3. Search returns empty array when no property matches', async () => {
  const res = await searchProperties(
    { filters: { city: 'Mumbai', max_rent: 2000 } },
    { dataProvider: fixtureProvider }
  );
  assert.equal(res.total_results, 0);
  assert.deepEqual(res.items, []);
});

test('S4. Search handles empty property dataset cleanly', async () => {
  const emptyProvider = createFixturePropertyDataProvider([]);
  const res = await searchProperties({ query: 'PG' }, { dataProvider: emptyProvider });
  assert.equal(res.total_results, 0);
  assert.deepEqual(res.items, []);
});

test('S5. Search handles rent boundaries and pagination properly', async () => {
  const exactMin = await searchProperties(
    { filters: { min_rent: 7500, max_rent: 7500 } },
    { dataProvider: fixtureProvider }
  );
  assert.equal(exactMin.total_results, 1);
  assert.equal(exactMin.items[0].property_id, 2);

  const paged = await searchProperties(
    { pagination: { page: 2, limit: 1 } },
    { dataProvider: fixtureProvider }
  );
  assert.equal(paged.total_results, 2);
  assert.equal(paged.page, 2);
  assert.equal(paged.limit, 1);
  assert.equal(paged.items.length, 1);
  assert.equal(paged.items[0].property_id, 2);
});

test('S6. Rejects invalid search criteria with SearchValidationError', async () => {
  await assert.rejects(
    () => searchProperties({ filters: { min_rent: 20000, max_rent: 5000 } }, { dataProvider: fixtureProvider }),
    SearchValidationError
  );
});

test('S7. Wraps data-provider failure in DataProviderError cleanly', async () => {
  const failingProvider = createE1PropertyDataProvider(async () => {
    throw new Error('Simulated E1 PostgreSQL outage');
  });

  await assert.rejects(
    () => searchProperties({ query: 'PG' }, { dataProvider: failingProvider }),
    DataProviderError
  );
});

test('S8. Documented E3 callable interface (executeSearchTask & createSearchEngine) works', async () => {
  const engine = createSearchEngine({ dataProvider: fixtureProvider });
  const viaEngine = await engine.executeSearchTask({ filters: { bhk_room_type: 'Double Sharing' } });
  assert.equal(viaEngine.total_results, 1);
  assert.equal(viaEngine.items[0].property_id, 2);

  const direct = await executeSearchTask(
    { filters: { city: 'Pune' } },
    { dataProvider: fixtureProvider }
  );
  assert.equal(direct.total_results, 1);
});

test('S9. Live E1 integration: E4 retrieves and filters seeded properties from PostgreSQL via E1', async () => {
  const liveRes = await searchProperties({
    filters: { property_type: 'PG', city: 'Pune' }
  });

  assert.equal(liveRes.data_source, 'E1_PROPERTY_DATA_PROVIDER');
  assert.ok(liveRes.total_results >= 1);
  assert.ok(liveRes.items.some((item) => item.location_details?.city === 'Pune'));
});
