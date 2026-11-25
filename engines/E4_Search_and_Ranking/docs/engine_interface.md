# E4 Engine Interface & Integration Status

- **Engine:** E4 – Search and Ranking Engine (Owner: Bhagyashri Bhagwat)

---

## 1. Callable Interface for E3 (`src/index.js`)

E3 (Multiprocess Search Engine) can invoke E4 using:

- `executeSearchTask(searchRequest, { dataProvider })`
- `searchProperties(rawCriteria, { dataProvider })`
- `createSearchEngine({ dataProvider })`

Direct DSA module exports:
- `PropertyHashTable`, `indexPropertiesById` (`src/algorithms/hashTable.js`)
- `quickSort`, `sortProperties` (`src/algorithms/quickSort.js`)

### Expected Input (`searchRequest`)
- `{ query?, filters?: { property_type?, bhk_room_type?, city?, area?, pincode?, location?, min_rent?, max_rent?, amenities? }, pagination?: { page?, limit? }, sort?: { by: 'rent' | 'property_id' | 'relevance_score', order?: 'asc' | 'desc' } }`

### Expected Output
- `{ query, filters_applied, sort_applied, total_results, page, limit, engine_source, data_source, dsa_metadata: { hash_table_size, hash_collisions, sorting_algorithm }, execution_time_ms, items }`

---

## 2. Integration Status & Pending Approvals

| Interface / Feature | Status | Notes |
|---|---|---|
| **E4 ↔ E1 (Data Retrieval)** | **CONNECTED** | `defaultPropertyDataProvider` calls `E1_Persistent_Index_Management/src/services/propertyService.js#getAllProperties()`. |
| **E4 DSA (Hash Table & Quick Sort)** | **IMPLEMENTED** | Separate chaining Hash Table + non-mutating 3-way Quick Sort integrated in `searchService.js`. |
| **Weighted Relevance Scoring Formula** | **PENDING APPROVAL** | Approved docs reference `relevance_score` in response contracts, but no weighting formula or default sort order has been approved yet. |
| **E3 ↔ E4 (Multiprocess Pipeline)** | **PENDING E3 IMPLEMENTATION** | E3 C++ worker coordination and IPC mechanism remain `PENDING APPROVAL`. |
