# Index Maintenance (E1 – Persistent Index Management Engine)

## 1. Automatic Maintenance in PostgreSQL

PostgreSQL automatically maintains every B-tree index in sync with heap table data during normal SQL operations:

- **INSERT (`createProperty`):** Adds new heap row to `property` (plus `property_image` and `property_amenity`) and inserts corresponding key/TID entries into `idx_property_location_id`, `idx_property_owner_id`, `idx_property_rent`, `idx_property_property_type`, `idx_property_bhk_room_type`, `idx_property_image_property_id`, and `idx_property_amenity_amenity_id`.
- **UPDATE (`updateProperty`):** Updates indexed attributes (`rent`, `property_type`, etc.) in a new row version and updates index entries so queries for the old value no longer return the updated row while queries for the new value return it immediately.
- **DELETE (`deleteProperty`):** Removes the property record (when permitted by FK constraints) while keeping all indexes valid (`pg_index.indisvalid = true`) and consistent.

## 2. Verification Coverage

Automated verification in [tests/persistentIndex.test.js](../tests/persistentIndex.test.js) tests:
1. Inserting a property via E1 `createProperty()` and querying it by `owner_id` and `rent`.
2. Updating `rent` and `property_type` via E1 `updateProperty()` and verifying old-value misses and new-value hits.
3. Deleting the isolated test property via E1 `deleteProperty()` and verifying `pg_index.indisvalid = true` for all `9` indexes.
