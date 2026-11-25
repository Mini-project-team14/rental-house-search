# E1 Property CRUD Documentation

- **Engine:** E1 – Persistent Index Management Engine
- **Owner:** Vaishnavi S Achari
- **Driver:** `pg` (`node-postgres`, raw parameterized SQL, no ORM)

---

## 1. Module Layout

- [src/config/db.js](../src/config/db.js) — PostgreSQL `Pool` setup from `.env` (`DATABASE_URL` or `DB_*`), `query()`, `withTransaction()`, and `closePool()`.
- [src/validation/propertyValidation.js](../src/validation/propertyValidation.js) — input validation for `CREATE`, partial `UPDATE`, IDs, `images`, and `amenity_ids`.
- [src/repositories/propertyRepository.js](../src/repositories/propertyRepository.js) — parameterized SQL queries (`INSERT`, `SELECT` + `JOIN`, `UPDATE`, `DELETE`) for `property`, `property_image`, and `property_amenity`.
- [src/services/propertyService.js](../src/services/propertyService.js) — property CRUD orchestration, foreign-key existence checks, transaction management, and PostgreSQL error mapping.
- [src/index.js](../src/index.js) — clean public exports for E1.
- [tests/propertyCrud.test.js](../tests/propertyCrud.test.js) — automated CRUD, FK, transaction rollback, SQL injection, and error-handling test suite.

---

## 2. Parameterized SQL Queries Used

### CREATE (`property`, `property_image`, `property_amenity` in transaction)

```sql
INSERT INTO property
  (owner_id, location_id, property_type, bhk_room_type, rent, location, description)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description;
```

### READ (By ID / All / By Owner with JOINs)

```sql
SELECT
  p.property_id, p.owner_id, p.location_id, p.property_type,
  p.bhk_room_type, p.rent, p.location, p.description,
  po.owner_name, po.contact_information AS owner_contact_information,
  po.phone AS owner_phone, po.email AS owner_email,
  l.area AS location_area, l.city AS location_city, l.pincode AS location_pincode
FROM property p
JOIN property_owner po ON po.owner_id = p.owner_id
JOIN location l ON l.location_id = p.location_id
WHERE p.property_id = $1;
```

Related `property_image` and `property_amenity` + `amenity` records are retrieved in batch via `WHERE property_id = ANY($1::int[])`.

### UPDATE (Partial update preserving unspecified fields)

```sql
UPDATE property
SET rent = $1, description = $2
WHERE property_id = $3
RETURNING property_id, owner_id, location_id, property_type, bhk_room_type, rent, location, description;
```

### DELETE (Respecting Foreign-Key Constraints)

- Checks `SELECT COUNT(*)::int AS count FROM conversation WHERE property_id = $1`.
- If conversations exist, deletion is rejected (`FOREIGN_KEY_CONSTRAINT`) and no `conversation`, `owner`, or `tenant` records are deleted.
- Otherwise executes:

```sql
DELETE FROM property
WHERE property_id = $1
RETURNING property_id, owner_id, location_id, property_type;
```

---

## 3. Running Tests

```powershell
cd engines/E1_Persistent_Index_Management
npm.cmd test
```
