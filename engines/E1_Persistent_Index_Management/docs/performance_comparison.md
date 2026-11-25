# Indexed vs. Non-Indexed Performance Comparison (E1)

All measurements below were captured directly on **Neon PostgreSQL 18.7 (`neondb`)** using `EXPLAIN (ANALYZE, BUFFERS)` over `5,002` `property` rows, `102` `location` rows, and `5,004` `property_amenity` rows (5,000 temporary synthetic rows added strictly for benchmarking, `ANALYZE` executed before and after creating [05_create_indexes.sql](../../../database/schema/05_create_indexes.sql), and all synthetic rows deleted afterward).

---

## 1. Summary Table (Measured Evidence)

| Query | Filter / Join | Before Index Plan | Before Time | After Index Plan | After Time | Buffers (Before → After) |
|---|---|---|---:|---|---:|---|
| **Q1** | `rent BETWEEN 4100 AND 4150` (14 rows) | `Seq Scan on property` | `0.466 ms` | `Bitmap Heap Scan` + `Bitmap Index Scan (idx_property_rent)` | `0.035 ms` | `hit=82` → `hit=4` |
| **Q2** | `property_type = 'Studio Test'` (50 rows) | `Seq Scan on property` | `0.302 ms` | `Bitmap Heap Scan` + `Bitmap Index Scan (idx_property_property_type)` | `0.140 ms` | `hit=82` → `hit=50 read=2` |
| **Q3** | `bhk_room_type = '4 BHK Demo'` (50 rows) | `Seq Scan on property` | `0.345 ms` | `Bitmap Heap Scan` + `Bitmap Index Scan (idx_property_bhk_room_type)` | `3.733 ms` *(cold read)* | `hit=82` → `hit=50 read=2` |
| **Q4** | `JOIN location` where `l.pincode = '560199'` (50 rows) | `Hash Join` (`Seq Scan` on `property` & `location`) | `0.852 ms` | `Nested Loop` (`Seq Scan` on `location` + `Bitmap Index Scan` via `idx_property_location_id`) | `0.095 ms` | `hit=83` → `hit=53` |
| **Q5** | `JOIN property_amenity` where `amenity_id = 3` (51 rows) | `Hash Join` (`Seq Scan` on both) | `0.984 ms` | `Hash Join` (`Index Scan` using `idx_property_amenity_amenity_id` + `Seq Scan` on `property`) | `0.752 ms` | `hit=105` → `hit=105 read=2` |
| **Q6** | `owner_id = 1005` (250 rows) | `Seq Scan on property` | `0.320 ms` | `Bitmap Heap Scan` + `Bitmap Index Scan (idx_property_owner_id)` | `0.202 ms` | `hit=82` → `hit=82 read=3` |

---

## 2. Key Observations for DBMS Review

1. **Buffer & I/O Reduction:** On selective range queries (`Q1`), shared buffer accesses dropped from `82` pages to `4` pages (`0.466 ms` → `0.035 ms`), and `Q4` switched from `Hash Join` + full table scan to `Nested Loop` + `Bitmap Index Scan` (`0.852 ms` → `0.095 ms`).
2. **Cold Index Page Read (`Q3`):** Immediately after `CREATE INDEX`, the first read of `idx_property_bhk_room_type` incurred `shared read=2` from remote storage (`3.733 ms`), demonstrating why an index is not always faster on a single cold execution when the entire small table (`82` pages) is already cached in `shared_buffers`.
3. **Small Table Planner Choice (`Q4` `location`):** With only `102` rows (`1` heap page), PostgreSQL intentionally chose `Seq Scan on location` instead of `idx_location_pincode`, confirming that the cost-based optimizer avoids index overhead when a single heap page suffices.
