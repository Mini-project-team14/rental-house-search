# E4 DSA Implementation (Hash Table & Quick Sort)

- **Engine:** E4 – Search and Ranking Engine
- **Owner:** Bhagyashri Bhagwat
- **Modules:**
  - [src/algorithms/hashTable.js](../src/algorithms/hashTable.js)
  - [src/algorithms/quickSort.js](../src/algorithms/quickSort.js)
  - [src/search/searchService.js](../src/search/searchService.js)

---

## 1. Integrated Search + DSA Pipeline

```text
Search Criteria
      |
      v
Input Validation (searchValidator.js)
      |
      v
Obtain Property Data (propertyDataProvider.js -> E1)
      |
      v
Apply Search Filters (filterService.js)
      |
      v
Apply Approved DSA Operations
  ├── PropertyHashTable: O(1) average lookup & deduplication by property_id
  └── Quick Sort: Sort by explicitly requested schema field (rent / property_id / relevance_score)
      |
      v
Return Search Results
```

---

## 2. How the Hash Table Works (`PropertyHashTable`)

- **Hash Function (`hash(key)`):** Converts the key (e.g., `property_id`) to a string and computes a polynomial rolling hash `(hash * 31 + charCode) % capacity` to map it into a bucket index `[0, capacity - 1]`.
- **Collision Resolution (Separate Chaining):** Each bucket stores an array of `{ key, value }` entries. When two different keys map to the same bucket index, both are stored in that bucket's chain and searched sequentially within the short bucket list.
- **Duplicate Keys:** Inserting an existing key updates its stored record in-place without increasing `size()`.
- **Role in E4:** Supports fast $O(1)$ average-case property record lookup and deduplication of candidate results in memory; it does **not** replace PostgreSQL or E1's persistent B-tree indexes.

---

## 3. How Quick Sort Works (`quickSort` / `sortProperties`)

- **Non-Mutating Copy:** Creates `[...items]` before sorting so the original property array remains unchanged.
- **3-Way Partitioning (`partitionThreeWay`):** Picks the middle element as `pivot` and partitions elements into three regions: `< pivot`, `== pivot`, and `> pivot`. Grouping equal elements prevents degenerate quadratic recursion on arrays with duplicate rent values.
- **Recursive Sorting:** Recursively sorts the `< pivot` and `> pivot` subarrays while base-casing on `low >= high` (handles empty `[]` and single-element `[x]` arrays cleanly).
- **Approved Criteria Only:** `sortProperties()` sorts only when `sortBy` (`rent`, `property_id`, or `relevance_score`) is explicitly specified (`asc` or `desc`). No unapproved default ranking formula is invented.
