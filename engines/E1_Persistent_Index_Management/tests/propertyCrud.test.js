import assert from 'node:assert/strict';
import {
  closePool,
  Pool,
  buildPoolConfig,
  query,
  withTransaction
} from '../src/config/db.js';
import {
  createProperty,
  deleteProperty,
  getAllProperties,
  getPropertiesByOwner,
  getPropertyById,
  updateProperty,
  addPropertyImages,
  addPropertyAmenities,
  NotFoundError,
  DatabaseOperationError
} from '../src/services/propertyService.js';
import { ValidationError } from '../src/validation/propertyValidation.js';

const createdPropertyIdsForCleanup = [];
let passedCount = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passedCount += 1;
    console.log(`PASS: ${name}`);
  } catch (error) {
    console.error(`FAIL: ${name}`);
    console.error(error);
    throw error;
  }
}

async function runAllTests() {
  let createdPropertyId = null;

  try {
    // ------------------------------------------------------------------------
    // CREATE TESTS
    // ------------------------------------------------------------------------
    await runTest('CREATE - Insert valid property with images and amenities', async () => {
      const created = await createProperty({
        owner_id: 1,
        location_id: 1,
        property_type: 'Rental House',
        bhk_room_type: '1 BHK',
        rent: 12500,
        location: 'Test Lane, BTM Layout',
        description: 'Automated E1 CRUD test property',
        images: [
          {
            image_url: 'https://example.com/test/room1.jpg',
            image_name: 'test_room1.jpg'
          }
        ],
        amenity_ids: [1, 2]
      });

      assert.ok(created.property_id > 0);
      assert.equal(created.property_type, 'Rental House');
      assert.equal(created.bhk_room_type, '1 BHK');
      assert.equal(created.rent, 12500);
      assert.equal(created.owner.owner_id, 1);
      assert.equal(created.location_details.location_id, 1);
      assert.equal(created.images.length, 1);
      assert.equal(created.amenities.length, 2);

      createdPropertyId = created.property_id;
      createdPropertyIdsForCleanup.push(createdPropertyId);
    });

    await runTest('CREATE - Reject missing or invalid required fields', async () => {
      await assert.rejects(
        () =>
          createProperty({
            owner_id: 1,
            location_id: 1,
            property_type: '',
            rent: -100
          }),
        ValidationError
      );
    });

    await runTest('CREATE - Reject invalid foreign-key reference (nonexistent owner_id)', async () => {
      await assert.rejects(
        () =>
          createProperty({
            owner_id: 999999,
            location_id: 1,
            property_type: 'PG',
            rent: 6000
          }),
        NotFoundError
      );
    });

    await runTest('CREATE - Prevent SQL injection via parameterized queries', async () => {
      const payloadText = "1 BHK'; DROP TABLE property; --";
      const created = await createProperty({
        owner_id: 1,
        location_id: 1,
        property_type: 'PG',
        bhk_room_type: payloadText,
        rent: 7000,
        location: 'Safe Parameterized Street',
        description: 'SQL injection safety verification'
      });

      createdPropertyIdsForCleanup.push(created.property_id);
      assert.equal(created.bhk_room_type, payloadText);

      // Verify property table still exists and is queryable
      const countRes = await query('SELECT COUNT(*)::int AS total FROM property');
      assert.ok(countRes.rows[0].total >= 2);
    });

    // ------------------------------------------------------------------------
    // READ TESTS
    // ------------------------------------------------------------------------
    await runTest('READ - Retrieve existing property by ID with joins', async () => {
      const found = await getPropertyById(createdPropertyId);
      assert.equal(found.property_id, createdPropertyId);
      assert.equal(found.owner.owner_name, 'Ramesh Kulkarni');
      assert.equal(found.location_details.city, 'Bengaluru');
    });

    await runTest('READ - Reject nonexistent property ID', async () => {
      await assert.rejects(() => getPropertyById(999999), NotFoundError);
    });

    await runTest('READ - Retrieve all properties', async () => {
      const all = await getAllProperties();
      assert.ok(Array.isArray(all));
      assert.ok(all.length >= 2);
    });

    await runTest('READ - Retrieve properties by owner ID', async () => {
      const ownerProperties = await getPropertiesByOwner(1);
      assert.ok(ownerProperties.length >= 1);
      assert.ok(ownerProperties.every((p) => p.owner_id === 1));
    });

    // ------------------------------------------------------------------------
    // UPDATE TESTS
    // ------------------------------------------------------------------------
    await runTest('UPDATE - Update rent and description while preserving other fields', async () => {
      const updated = await updateProperty(createdPropertyId, {
        rent: 14000,
        description: 'Updated automated test description'
      });

      assert.equal(updated.rent, 14000);
      assert.equal(updated.description, 'Updated automated test description');
      // Untouched fields must remain preserved
      assert.equal(updated.property_type, 'Rental House');
      assert.equal(updated.bhk_room_type, '1 BHK');
      assert.equal(updated.location, 'Test Lane, BTM Layout');
      assert.equal(updated.owner_id, 1);
      assert.equal(updated.location_id, 1);
    });

    await runTest('UPDATE - Reject nonexistent property ID', async () => {
      await assert.rejects(
        () => updateProperty(999999, { rent: 15000 }),
        NotFoundError
      );
    });

    await runTest('ASSOCIATIONS - Add extra image and amenity to property', async () => {
      const imgs = await addPropertyImages(createdPropertyId, [
        { image_url: 'https://example.com/test/room2.jpg', image_name: 'test_room2.jpg' }
      ]);
      assert.equal(imgs.length, 1);

      const ams = await addPropertyAmenities(createdPropertyId, [3]);
      assert.equal(ams.length, 1);

      const refreshed = await getPropertyById(createdPropertyId);
      assert.equal(refreshed.images.length, 2);
      assert.equal(refreshed.amenities.length, 3);
    });

    // ------------------------------------------------------------------------
    // TRANSACTION ROLLBACK & DUPLICATE KEY TESTS
    // ------------------------------------------------------------------------
    await runTest('TRANSACTION - Rollback multi-step insert when amenity FK fails', async () => {
      const markerDesc = `ROLLBACK_CHECK_${Date.now()}`;
      await assert.rejects(
        () =>
          createProperty({
            owner_id: 1,
            location_id: 1,
            property_type: 'Rental House',
            rent: 11000,
            description: markerDesc,
            amenity_ids: [999999]
          }),
        DatabaseOperationError
      );

      const checkRes = await query(
        'SELECT COUNT(*)::int AS count FROM property WHERE description = $1',
        [markerDesc]
      );
      assert.equal(checkRes.rows[0].count, 0);
    });

    await runTest('CONSTRAINTS - Reject duplicate primary key via transaction', async () => {
      await assert.rejects(
        () =>
          withTransaction(async (client) => {
            await client.query(
              `INSERT INTO property (property_id, owner_id, location_id, property_type, rent)
               VALUES (1, 1, 1, 'Rental House', 9000)`
            );
          }),
        (err) => err?.code === '23505'
      );
    });

    // ------------------------------------------------------------------------
    // DELETE TESTS
    // ------------------------------------------------------------------------
    await runTest('DELETE - Reject deleting seeded property referenced by conversation (FK restriction)', async () => {
      await assert.rejects(
        () => deleteProperty(1),
        (err) => err instanceof DatabaseOperationError && err.code === 'FOREIGN_KEY_CONSTRAINT'
      );
      const stillExists = await getPropertyById(1);
      assert.equal(stillExists.property_id, 1);
    });

    await runTest('DELETE - Delete isolated test property and verify final state', async () => {
      const result = await deleteProperty(createdPropertyId);
      assert.equal(result.deleted, true);
      assert.equal(result.property.property_id, createdPropertyId);

      // Remove from cleanup list since already deleted
      const idx = createdPropertyIdsForCleanup.indexOf(createdPropertyId);
      if (idx !== -1) createdPropertyIdsForCleanup.splice(idx, 1);

      await assert.rejects(() => getPropertyById(createdPropertyId), NotFoundError);
    });

    await runTest('DELETE - Reject nonexistent property ID', async () => {
      await assert.rejects(() => deleteProperty(999999), NotFoundError);
    });

    // ------------------------------------------------------------------------
    // INVALID SQL & DATABASE UNAVAILABLE TESTS
    // ------------------------------------------------------------------------
    await runTest('ERROR HANDLING - Invalid SQL input raises PostgreSQL error cleanly', async () => {
      await assert.rejects(() => query('SELECT * FROM non_existent_table_xyz'), (err) => Boolean(err?.code));
    });

    await runTest('ERROR HANDLING - Database unavailable handled cleanly', async () => {
      const unreachablePool = new Pool(
        buildPoolConfig({
          connectionString: '',
          host: '127.0.0.1',
          port: 59999,
          database: 'unavailable_db',
          user: 'postgres',
          password: 'invalid',
          ssl: false,
          connectionTimeoutMillis: 1000
        })
      );

      try {
        await assert.rejects(() => unreachablePool.query('SELECT 1'));
      } finally {
        await unreachablePool.end();
      }
    });

    console.log(`\nALL ${passedCount} E1 PROPERTY CRUD TESTS PASSED.`);
  } finally {
    // Ensure all temporary test records are removed even if a test fails
    for (const id of createdPropertyIdsForCleanup) {
      try {
        await query('DELETE FROM property WHERE property_id = $1', [id]);
      } catch {
        // Ignore cleanup errors
      }
    }
    await closePool();
  }
}

runAllTests().catch(() => {
  process.exitCode = 1;
});
