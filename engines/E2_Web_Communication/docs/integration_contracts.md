# Inter-Engine Integration Contracts

- **Authoring Engine:** E2 – Web Communication Engine
- **Engine Owner:** Nivrutti Patil
- **Integration Role:** Interface gateway and coordinator between external HTTP clients and backend engines.

---

## 1. E2 to E1 Interface (Persistent Index Management Engine)

### 1.1 Status: **CONNECTED AND VERIFIED**
- **E1 Owner:** Vaishnavi S Achari
- **Interface Mechanism:** In-process ES Module service calls (`engines/E1_Persistent_Index_Management/src/services/propertyService.js` and `engines/E1_Persistent_Index_Management/src/config/db.js`).
- **Database Driver:** `pg` (parameterized SQL, transactions, PostgreSQL connection pool).

### 1.2 Methods Reused from E1
1. `propertyService.getAllProperties()`: Retrieves all property rows with attached media and amenities.
2. `propertyService.getPropertyById(propertyId)`: Retrieves single property row with joined owner and location.
3. `propertyService.getPropertiesByOwner(ownerId)`: Retrieves properties filtered by owner ID.
4. `propertyService.createProperty(input)`: Validates and inserts property inside a PostgreSQL transaction.
5. `propertyService.updateProperty(propertyId, updates)`: Updates only specified columns inside a transaction.
6. `propertyService.deleteProperty(propertyId)`: Checks conversation foreign-key constraints before deleting.
7. `propertyService.addPropertyImages(propertyId, images)`: Attaches images.
8. `propertyService.addPropertyAmenities(propertyId, amenityIds)`: Attaches amenities.
9. `db.query(sql, params)`: Parameterized query executor for tenant and owner profile operations.

### 1.3 Error Mapping Contract
| E1 Error / PG Code | E1 Error Class | E2 HTTP Status | E2 Response Code |
|---|---|---|---|
| Validation failure | `ValidationError` | 400 Bad Request | `VALIDATION_ERROR` |
| Record missing | `NotFoundError` | 404 Not Found | `NOT_FOUND` |
| PG `23503` (FK violation) | `DatabaseOperationError` | 409 Conflict | `FOREIGN_KEY_CONSTRAINT` |
| PG `23505` (Duplicate unique) | `DatabaseOperationError` | 409 Conflict | `DUPLICATE_RECORD` |
| PG `23514` (Check constraint) | `DatabaseOperationError` | 400 Bad Request | `CHECK_CONSTRAINT` |
| `ECONNREFUSED` / `08001` | `DatabaseOperationError` | 503 Service Unavailable | `DATABASE_UNAVAILABLE` |

---

## 2. E2 to E3 Interface (Multiprocess Search Engine)

### 2.1 Status: **PENDING APPROVAL & INTEGRATION (MOCK ADAPTER IN PLACE)**
- **E3 Owner:** Kempanna
- **E3 Technology:** C++
- **E3 IPC Mechanism:** **PENDING APPROVAL** (Options under review: Windows Named Pipes, Unix Domain Sockets, Loopback TCP Sockets, or Standard Input/Output streaming).
- **Current E2 Behavior:**
  - E2 defines the exact search request and response contracts required by E3.
  - In unit and integration test mode, E2 utilizes `mockSearchAdapter` for isolated verification.
  - In live mode when E3 is offline, E2 gracefully returns `503 Service Unavailable` with code `ENGINE_UNAVAILABLE`.

### 2.2 Expected E2 -> E3 Request Contract
```json
{
  "query": "string (keywords, e.g. '2 BHK Indiranagar')",
  "filters": {
    "property_type": "Rental House | PG Accommodation",
    "bhk_room_type": "1 BHK | 2 BHK | Single Room",
    "city": "Bengaluru",
    "area": "Indiranagar",
    "min_rent": 10000,
    "max_rent": 25000
  },
  "pagination": {
    "page": 1,
    "limit": 20
  }
}
```

### 2.3 Expected E3 -> E2 Response Contract
```json
{
  "query": "Indiranagar",
  "total_results": 1,
  "page": 1,
  "limit": 20,
  "engine_source": "E3_Multiprocess_Search -> E4_Search_and_Ranking",
  "execution_time_ms": 14,
  "items": [
    {
      "property_id": 1,
      "owner_id": 1,
      "location_id": 1,
      "property_type": "Rental House",
      "bhk_room_type": "2 BHK",
      "rent": 18000,
      "location": "12th Cross, Indiranagar",
      "description": "Spacious 2BHK flat",
      "location_details": {
        "location_id": 1,
        "area": "Indiranagar",
        "city": "Bengaluru",
        "pincode": "560038"
      },
      "relevance_score": 0.95
    }
  ]
}
```

---

## 3. E2 to E4 Interface (Search and Ranking Engine)

### 3.1 Status: **PLANNED VIA E3 PIPELINE**
- **E4 Owner:** Bhagyashri Bhagwat
- **E4 Technology:** JavaScript (algorithms for keyword tokenization, filtering, and relevance ranking).
- **Communication Flow:**
  - Per the approved architecture diagram:
    `Frontend -> E2 -> E3 (Multiprocess parallel worker dispatch) -> E4 (Relevance ranking algorithm) -> E1 (Persistent Index)`
  - E2 routes the incoming search to E3; E3 invokes E4's ranking algorithms over index shards.
  - Alternatively, if direct E2 <-> E4 modular ranking fallback is approved in later steps, E4 will export a ranking function `rankSearchResults(query, candidates, options)` returning scored and sorted property arrays.

---

## 4. Error Handling Between Engines

1. **Timeout Handling:** If downstream engine E3 does not respond within the configured timeout window (default: 5000ms), E2 cancels the wait and returns `504 Gateway Timeout` with `REQUEST_TIMEOUT`.
2. **Crash/Disconnect Handling:** If the E3 worker process terminates unexpectedly, E2 catches the socket/stream disconnection and returns `503 Service Unavailable` with `ENGINE_UNAVAILABLE`.
3. **Graceful Degradation:** E2 never exposes engine pipe descriptors, raw memory addresses, or compiler stack dumps to frontend users.
