import assert from 'node:assert/strict';
import {
  Pool,
  buildPoolConfig,
  closePool,
  query
} from '../src/config/db.js';
import {
  createProperty,
  deleteProperty,
  getPropertiesByOwner,
  getPropertyById,
  updateProperty
} from '../src/services/propertyService.js';

const EXPECTED_INDEXES = [
  { tablename: 'location', indexname: 'idx_location_city' },
  { tablename: 'location', indexname: 'idx_location_pincode' },
  { tablename: 'property', indexname: 'idx_property_bhk_room_type' },
  { tablename: 'property', indexname: 'idx_property_location_id' },
  { tablename: 'property', indexname: 'idx_property_owner_id' },
  { tablename: 'property', indexname: 'idx_property_property_type' },
  { tablename: 'property', indexname: 'idx_property_rent' },
  { tablename: 'property_amenity', indexname: 'idx_property_amenity_amenity_id' },
  { tablename: 'property_image', indexname: 'idx_property_image_property_id' }
];

let passed = 0;

async function runTest(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

async function main() {
  let tempPropertyId = null;

  try {
    // 1. Index creation & existence verification
    await runTest('INDEX EXISTS - All 9 approved B-tree indexes exist in pg_indexes', async () => {
      const res = await query(
        `SELECT tablename, indexname, indexdef
         FROM pg_indexes
         WHERE schemaname = 'public'
           AND indexname LIKE 'idx_%'
         ORDER BY tablename, indexname`
      );

      assert.equal(res.rows.length, EXPECTED_INDEXES.length);
      for (const expected of EXPECTED_INDEXES) {
        const match = res.rows.find(
          (r) => r.tablename === expected.tablename && r.indexname === expected.indexname
        );
        assert.ok(match, `Missing index ${expected.indexname} on ${expected.tablename}`);
        assert.ok(match.indexdef.includes('USING btree'), `${expected.indexname} must use B-tree`);
      }
    });

    // 2. Redundant / duplicate index check
    await runTest('REDUNDANCY CHECK - No duplicate index definitions on same table/columns', async () => {
      const res = await query(
        `SELECT indrelid::regclass::text AS table_name, indkey::text AS col_list, COUNT(*)::int AS cnt
         FROM pg_index
         JOIN pg_class c ON c.oid = pg_index.indexrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
         GROUP BY indrelid, indkey
         HAVING COUNT(*) > 1`
      );
      assert.equal(res.rows.length, 0);
    });

    // 3. Validity check in PostgreSQL system catalog
    await runTest('CATALOG CHECK - All indexes are valid and ready in pg_index', async () => {
      const res = await query(
        `SELECT c.relname AS indexname, i.indisvalid, i.indisready
         FROM pg_index i
         JOIN pg_class c ON c.oid = i.indexrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relname LIKE 'idx_%'`
      );
      assert.equal(res.rows.length, EXPECTED_INDEXES.length);
      for (const row of res.rows) {
        assert.equal(row.indisvalid, true, `${row.indexname} is not valid`);
        assert.equal(row.indisready, true, `${row.indexname} is not ready`);
      }
    });

    // 4. Automatic index maintenance on INSERT, UPDATE, DELETE
    await runTest('MAINTENANCE (INSERT) - Insert property via CRUD and retrieve using indexed attributes', async () => {
      const created = await createProperty({
        owner_id: 1,
        location_id: 1,
        property_type: 'PG',
        bhk_room_type: 'Single Sharing',
        rent: 9500,
        location: 'Index Maintenance Test Lane',
        description: 'Step 4 index maintenance test record',
        amenity_ids: [1]
      });
      tempPropertyId = created.property_id;

      const byOwner = await getPropertiesByOwner(1);
      assert.ok(byOwner.some((p) => p.property_id === tempPropertyId));

      const byRent = await query(
        'SELECT property_id, rent FROM property WHERE property_id = $1 AND rent = $2',
        [tempPropertyId, 9500]
      );
      assert.equal(byRent.rows.length, 1);
    });

    await runTest('MAINTENANCE (UPDATE) - Update indexed rent and property_type and verify lookup', async () => {
      const updated = await updateProperty(tempPropertyId, {
        rent: 10200,
        property_type: 'Rental House'
      });
      assert.equal(updated.rent, 10200);
      assert.equal(updated.property_type, 'Rental House');

      const oldRentCheck = await query(
        'SELECT property_id FROM property WHERE property_id = $1 AND rent = $2',
        [tempPropertyId, 9500]
      );
      assert.equal(oldRentCheck.rows.length, 0);

      const newRentCheck = await query(
        'SELECT property_id, property_type FROM property WHERE property_id = $1 AND rent = $2',
        [tempPropertyId, 10200]
      );
      assert.equal(newRentCheck.rows.length, 1);
      assert.equal(newRentCheck.rows[0].property_type, 'Rental House');
    });

    await runTest('MAINTENANCE (DELETE) - Delete test property and verify indexes remain valid and consistent', async () => {
      const deleted = await deleteProperty(tempPropertyId);
      assert.equal(deleted.deleted, true);
      tempPropertyId = null;

      await assert.rejects(() => getPropertyById(deleted.property.property_id));

      const validity = await query(
        `SELECT COUNT(*)::int AS valid_count
         FROM pg_index i
         JOIN pg_class c ON c.oid = i.indexrelid
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public' AND c.relname LIKE 'idx_%' AND i.indisvalid = true`
      );
      assert.equal(validity.rows[0].valid_count, EXPECTED_INDEXES.length);
    });

    // 5. Persistence verification across a fresh connection pool
    await runTest('PERSISTENCE - Indexes remain intact and queryable across fresh database connection', async () => {
      await closePool();

      const freshPool = new Pool(buildPoolConfig());
      try {
        const idxRes = await freshPool.query(
          `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE 'idx_%'`
        );
        assert.equal(idxRes.rows.length, EXPECTED_INDEXES.length);

        const dataRes = await freshPool.query(
          `SELECT property_id, property_type, rent FROM property WHERE property_type = 'PG'`
        );
        assert.ok(dataRes.rows.length >= 1);
      } finally {
        await freshPool.end();
      }
    });

    console.log(`\nALL ${passed} E1 PERSISTENT INDEX TESTS PASSED.`);
  } finally {
    if (tempPropertyId !== null) {
      try {
        await query('DELETE FROM property WHERE property_id = $1', [tempPropertyId]);
      } catch {
        // Ignore cleanup failure
      }
    }
    await closePool();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
