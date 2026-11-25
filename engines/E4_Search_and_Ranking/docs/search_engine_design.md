# E4 Search Engine Design

- **Engine:** E4 – Search and Ranking Engine
- **Owner:** Bhagyashri Bhagwat
- **Language / Runtime:** JavaScript (ES Modules, Node.js)
- **Step 6 Scope:** Basic search and filtering only (DSA Quick Sort, Hash Table, weighted ranking, and E3 multiprocessing/IPC are deferred to Step 7+).

---

## 1. Purpose of E4

E4 processes property search conditions, validates input criteria, retrieves property records via the approved E1 data-provider boundary, applies modular non-mutating filters, and returns matching records cleanly.

## 2. Search Workflow

```text
Search Criteria
      |
      v
Input Validation
      |
      v
Obtain Property Data
      |
      v
Apply Search Filters
      |
      v
Matching Properties
      |
      v
Return Results
```

## 3. Search Input Format

Accepts either the nested E2/E3 contract or flat criteria objects:

```json
{
  "query": "2 BHK BTM Layout",
  "filters": {
    "property_type": "Rental House",
    "bhk_room_type": "2 BHK",
    "city": "Bengaluru",
    "area": "BTM Layout",
    "pincode": "560076",
    "location": "Udupi Garden",
    "min_rent": 10000,
    "max_rent": 20000,
    "amenities": ["Wi-Fi", "Parking"]
  },
  "pagination": {
    "page": 1,
    "limit": 20
  }
}
```

## 4. Search Output Format

```json
{
  "query": "2 BHK BTM Layout",
  "filters_applied": {
    "property_type": "Rental House",
    "city": "Bengaluru"
  },
  "total_results": 1,
  "page": 1,
  "limit": 20,
  "engine_source": "E4_Search_and_Ranking",
  "data_source": "E1_PROPERTY_DATA_PROVIDER",
  "execution_time_ms": 2,
  "items": []
}
```

## 5. Validation & Error-Handling Approach

- **Validation (`searchValidator.js`):** Throws `SearchValidationError` (`VALIDATION_ERROR`) when criteria is not an object, string filters are non-strings, rent values are negative/non-numeric, `min_rent > max_rent`, `amenities` contains empty/invalid entries, or `pagination.page` / `pagination.limit` (`1..100`) are invalid. Never invents default filters or mutates invalid inputs.
- **Data-Provider Errors (`propertyDataProvider.js`):** Wraps E1/database retrieval failures in `DataProviderError` (`DATA_PROVIDER_ERROR`) without leaking DB credentials.
