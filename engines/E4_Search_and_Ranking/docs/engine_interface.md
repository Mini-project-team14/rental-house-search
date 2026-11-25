# E4 Engine Interface & Integration Status

- **Engine:** E4 – Search and Ranking Engine (Owner: Bhagyashri Bhagwat)

---

## 1. Callable Interface for E3 (`src/index.js`)

E3 (Multiprocess Search Engine) can invoke E4 using:

- `executeSearchTask(searchRequest, { dataProvider })`
- `searchProperties(rawCriteria, { dataProvider })`
- `createSearchEngine({ dataProvider })`

### Expected Input (`searchRequest`)
- `{ query?, filters?: { property_type?, bhk_room_type?, city?, area?, pincode?, location?, min_rent?, max_rent?, amenities? }, pagination?: { page?, limit? } }`

### Expected Output
- `{ query, filters_applied, total_results, page, limit, engine_source, data_source, execution_time_ms, items }`

---

## 2. Integration Status

| Interface | Status | Notes |
|---|---|---|
| **E4 ↔ E1 (Data Retrieval)** | **CONNECTED** | `defaultPropertyDataProvider` calls `E1_Persistent_Index_Management/src/services/propertyService.js#getAllProperties()`. |
| **E4 Isolated Testing** | **FIXTURE ADAPTER** | `createFixturePropertyDataProvider(records)` is used exclusively in unit tests. |
| **E3 ↔ E4 (Multiprocess Pipeline)** | **PENDING E3 IMPLEMENTATION** | E3 C++ worker coordination and IPC mechanism remain `PENDING APPROVAL`. |
| **E2 ↔ E3 ↔ E4 End-to-End** | **PENDING E3** | E2 `/api/search` currently returns `503 ENGINE_UNAVAILABLE` in live mode until E3 is implemented and connected. |

---

## 3. Test Execution Summary

- Framework: Built-in Node.js test runner (`node --test tests/*.test.js`, zero external dependencies).
- Test suites: `searchValidator.test.js`, `filterService.test.js`, and `searchService.test.js` (including live read-only E1 PostgreSQL integration).
