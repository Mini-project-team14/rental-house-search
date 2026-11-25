# Engine Communication Contracts (`engine_interfaces.md`)

- **Authoring Engine:** E2 – Web Communication Engine (Owner: Nivrutti Patil)
- **Purpose:** Defines request/response contracts across E2 ↔ E1, E2 ↔ E3, and E3 ↔ E4 without implementing other engines' internals or selecting an unapproved E3 IPC transport.

---

## 1. E2 ↔ E1 (Persistent Index Management Engine)

- **E1 Owner:** Vaishnavi S Achari
- **Status:** **CONNECTED AND VERIFIED** (in-process ES Module interface; all SQL remains strictly inside E1)

### 1.1 Property Operations (`E1/src/services/propertyService.js`)
- `getAllProperties()` → returns array of properties with owner, location, images, and amenities
- `getPropertyById(propertyId)` → returns single property or throws `NotFoundError`
- `getPropertiesByOwner(ownerId)` → returns owner's properties or throws `NotFoundError`
- `createProperty(propertyInput)` → validates & inserts property + optional images/amenities in a transaction
- `updateProperty(propertyId, updateInput)` → updates only provided columns in a transaction
- `deleteProperty(propertyId)` → checks dependent `conversation` rows (`ON DELETE RESTRICT`) before deleting
- `addPropertyImages(propertyId, images)` / `addPropertyAmenities(propertyId, amenityIds)`

### 1.2 User Profile Operations (`E1/src/services/userService.js`)
- `registerTenant(tenantData)` / `getTenantById(tenantId)`
- `registerOwner(ownerData)` / `getOwnerById(ownerId)`
- `authenticateUser({ email, role })`

### 1.3 Pending E1 Interfaces (Not Yet Implemented — `PENDING APPROVAL`)
1. **Password Authentication & Session Store:** Step 2 ER schema (`tenant`, `property_owner`) has no `password_hash` or session/token table. Password-based login (`401`/`403`) and stateful logout require schema/design approval.
2. **Property Comparison & Owner Contact / Conversation APIs:** Endpoints for side-by-side comparison and `CONVERSATION` / `CHAT_MESSAGE` persistence await dedicated E1 repository/service contracts.

---

## 2. E2 ↔ E3 (Multiprocess Search Engine)

- **E3 Owner:** Kempanna (`C++`)
- **IPC Mechanism:** **PENDING APPROVAL** (do not assume pipes, sockets, shared memory, mutexes, or semaphores yet)
- **Status:** Contract & `503 ENGINE_UNAVAILABLE` live fallback implemented; `mockSearchAdapter` is used only in tests.

### 2.1 Search Request Contract (E2 → E3)
```json
{
  "query": "2 BHK BTM Layout",
  "filters": {
    "property_type": "Rental House",
    "bhk_room_type": "2 BHK",
    "city": "Bengaluru",
    "area": "BTM Layout",
    "min_rent": 10000,
    "max_rent": 25000
  },
  "pagination": {
    "page": 1,
    "limit": 20
  }
}
```

### 2.2 Search Result Contract (E3 → E2)
```json
{
  "query": "2 BHK BTM Layout",
  "total_results": 1,
  "page": 1,
  "limit": 20,
  "engine_source": "E3_Multiprocess_Search -> E4_Search_and_Ranking",
  "execution_time_ms": 14,
  "items": [
    {
      "property_id": 1,
      "property_type": "Rental House",
      "bhk_room_type": "2 BHK",
      "rent": 18000,
      "location": "Near Udupi Garden Signal, BTM Layout",
      "location_details": {
        "location_id": 1,
        "area": "BTM Layout",
        "city": "Bengaluru",
        "pincode": "560076"
      },
      "relevance_score": 0.95
    }
  ]
}
```

---

## 3. E3 ↔ E4 (Search and Ranking Engine)

- **E4 Owner:** Bhagyashri Bhagwat (`JavaScript`)
- **Status:** **PENDING E3/E4 IMPLEMENTATION**
- **Contract:** E3 dispatches parallel search partitions over indexed data from E1 and passes candidate property records + query criteria to E4, which applies search, sorting, and relevance ranking algorithms and returns scored items (`relevance_score`) to E3 for aggregation back to E2.
