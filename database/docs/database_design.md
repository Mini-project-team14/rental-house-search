# Database Design Documentation (E1 – Persistent Index Management Engine)

- **Project:** Rental House and PG Search Engine
- **Engine:** E1 – Persistent Index Management Engine (Owner: Vaishnavi S Achari)
- **Database Name:** `rental_house_pg_db`
- **DBMS:** PostgreSQL (SQL DDL directly, no ORM)

---

## 1. Approved ER Entities and Attributes

| # | Entity | Columns | Primary Key | Foreign Keys |
|---|---|---|---|---|
| 1 | `property_owner` | `owner_id`, `owner_name`, `contact_information`, `phone`, `email` | `owner_id` | — |
| 2 | `location` | `location_id`, `area`, `city`, `pincode` | `location_id` | — |
| 3 | `property` | `property_id`, `owner_id`, `location_id`, `property_type`, `bhk_room_type`, `rent`, `location`, `description` | `property_id` | `owner_id -> property_owner`, `location_id -> location` |
| 4 | `property_image` | `image_id`, `property_id`, `image_url`, `image_name` | `image_id` | `property_id -> property` |
| 5 | `amenity` | `amenity_id`, `amenity_name`, `amenity_type` | `amenity_id` | — |
| 6 | `property_amenity` | `property_id`, `amenity_id` | `(property_id, amenity_id)` | `property_id -> property`, `amenity_id -> amenity` |
| 7 | `tenant` | `tenant_id`, `tenant_name`, `email`, `phone` | `tenant_id` | — |
| 8 | `conversation` | `conversation_id`, `property_id`, `owner_id`, `tenant_id`, `created_at` | `conversation_id` | `property_id -> property`, `owner_id -> property_owner`, `tenant_id -> tenant` |
| 9 | `chat_message` | `message_id`, `conversation_id`, `message_text`, `timestamp`, `sender_type`, `is_read` | `message_id` | `conversation_id -> conversation` |

---

## 2. Approved ER Relationships Implemented

1. `PROPERTY_OWNER` **LISTS** `PROPERTY` (`1:N` via `property.owner_id`)
2. `PROPERTY` **LOCATED_IN** `LOCATION` (`N:1` via `property.location_id`, preserving `property.location` text)
3. `PROPERTY` **HAS** `PROPERTY_IMAGE` (`1:N` via `property_image.property_id`)
4. `PROPERTY` **HAS** `PROPERTY_AMENITY` *(confirmed clarification of `PROPERTY_IMAGE HAS PROPERTY_AMENITY` to match `property_amenity.property_id`)*
5. `PROPERTY_AMENITY` **REFERENCES_TO** `AMENITY` (`N:1` via `property_amenity.amenity_id`)
6. `PROPERTY` **ABOUT** `CONVERSATION` (`1:N` via `conversation.property_id`)
7. `PROPERTY_OWNER` **RECEIVES** `CONVERSATION` (`1:N` via `conversation.owner_id`)
8. `TENANT` **STARTS** `CONVERSATION` (`1:N` via `conversation.tenant_id`)
9. `CONVERSATION` **CONTAINS** `CHAT_MESSAGE` (`1:N` via `chat_message.conversation_id`)

---

## 3. Execution Order

### Option A: Local PostgreSQL (`rental_house_pg_db`)

```powershell
psql -U postgres -f database/schema/01_create_database.sql
psql -U postgres -d rental_house_pg_db -f database/schema/02_create_tables.sql
psql -U postgres -d rental_house_pg_db -f database/schema/03_primary_foreign_keys.sql
psql -U postgres -d rental_house_pg_db -f database/schema/04_constraints.sql
psql -U postgres -d rental_house_pg_db -f database/seeds/sample_data.sql
```

### Option B: Cloud PostgreSQL (e.g., Neon `DATABASE_URL` in `.env`)

*(When using a managed cloud database like Neon, the target database `neondb` is already created, so skip `01_create_database.sql` and run the remaining scripts against your `DATABASE_URL`.)*

```powershell
psql "$env:DATABASE_URL" -f database/schema/02_create_tables.sql -f database/schema/03_primary_foreign_keys.sql -f database/schema/04_constraints.sql -f database/seeds/sample_data.sql
```
