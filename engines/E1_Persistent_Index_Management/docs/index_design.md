# Approved Index Design (E1 – Persistent Index Management Engine)

- **Status:** **APPROVED & IMPLEMENTED** in [database/schema/05_create_indexes.sql](../../../database/schema/05_create_indexes.sql)
- **Database:** PostgreSQL (`neondb` / `rental_house_pg_db`)

---

## 1. Existing Automatic Indexes (`pg_indexes`)

| Table | Existing Index | Columns |
|---|---|---|
| `amenity` | `pk_amenity`, `uq_amenity_name` | `(amenity_id)`, `(amenity_name)` |
| `chat_message` | `pk_chat_message` | `(message_id)` |
| `conversation` | `pk_conversation` | `(conversation_id)` |
| `location` | `pk_location`, `uq_location_area_city_pincode` | `(location_id)`, `(area, city, pincode)` |
| `property` | `pk_property` | `(property_id)` |
| `property_amenity` | `pk_property_amenity` | `(property_id, amenity_id)` |
| `property_image` | `pk_property_image` | `(image_id)` |
| `property_owner` | `pk_property_owner`, `uq_property_owner_email` | `(owner_id)`, `(email)` |
| `tenant` | `pk_tenant`, `uq_tenant_email` | `(tenant_id)`, `(email)` |

---

## 2. Implemented B-Tree Search & Join Indexes

| Search / Query Purpose | Table & Column(s) | Index Name | Type | Justification & Redundancy Check |
|---|---|---|---|---|
| **Location (FK Join)** | `property(location_id)` | `idx_property_location_id` | B-tree | Speeds up `JOIN location` and filtering by `location_id`. |
| **Location (City)** | `location(city)` | `idx_location_city` | B-tree | `uq_location_area_city_pincode` leads with `area`, so city-only queries need this index. |
| **Location (Pincode)** | `location(pincode)` | `idx_location_pincode` | B-tree | Supports pincode-only filters without scanning `location`. (`area` is already covered by `uq_location_area_city_pincode`.) |
| **Rent Filtering** | `property(rent)` | `idx_property_rent` | B-tree | Supports range filters (`<=`, `BETWEEN`) and sorted rent scans. |
| **Property Type** | `property(property_type)` | `idx_property_property_type` | B-tree | Supports equality filtering (`'Rental House'` / `'PG'`). |
| **BHK / Room Type** | `property(bhk_room_type)` | `idx_property_bhk_room_type` | B-tree | Supports filtering by `'1 BHK'`, `'2 BHK'`, `'Double Sharing'`, etc. |
| **Amenity Filtering** | `property_amenity(amenity_id)` | `idx_property_amenity_amenity_id` | B-tree | `pk_property_amenity` leads with `property_id`; reverse lookups by `amenity_id` require leading `amenity_id`. |
| **Owner Lookup (E1 CRUD)** | `property(owner_id)` | `idx_property_owner_id` | B-tree | Supports `getPropertiesByOwner(ownerId)` and FK checks. |
| **Property Images (E1 CRUD)** | `property_image(property_id)` | `idx_property_image_property_id` | B-tree | Supports `WHERE property_id = ANY($1::int[])` batch retrieval in E1. |
