# PostgreSQL Indexing Concepts (E1 – Persistent Index Management Engine)

- **Engine:** E1 – Persistent Index Management Engine (Owner: Vaishnavi S Achari)
- **Subject:** DBMS – Indexing, Query Optimization, and Persistence

---

## 1. What Is an Index?

An **index** in a relational database is an auxiliary data structure maintained by the DBMS alongside a table. It stores search key values (such as `rent` or `property_type`) mapped to the physical tuple locations (**TIDs / row pointers**) in the table heap, allowing PostgreSQL to locate matching rows without scanning every row in the table.

## 2. Why Is Indexing Required?

Without an index, a query such as:

```sql
SELECT * FROM property WHERE rent <= 10000;
```

must perform a **Sequential Scan** (reading every data page of `property` and checking the condition on each row). As the number of rental houses and PG listings grows, sequential scans increase disk I/O and query latency.

## 3. How Does B-Tree Indexing Work?

PostgreSQL's default index type is a **B-tree (Balanced Tree)** (specifically Lehman–Yao B-link tree):
- Keys are stored in **sorted order** across balanced internal and leaf pages.
- Every root-to-leaf path has the same depth $O(\log n)$.
- Leaf pages store pointers to table rows and link to neighboring leaf pages, making both **equality lookups** (`property_type = 'PG'`) and **range queries** (`rent BETWEEN 5000 AND 12000`) efficient.

## 4. How Indexing Reduces Database Search Work

- **Sequential Scan:** Reads $N$ rows in $O(N)$ page scans.
- **Index Scan / Bitmap Index Scan:** Traverses $O(\log N)$ B-tree levels to fetch only matching row pointers, avoiding unnecessary heap pages.

## 5. Indexed vs. Non-Indexed Queries

| Aspect | Non-Indexed Query | Indexed Query |
|---|---|---|
| Access method | `Seq Scan` | `Index Scan` or `Bitmap Index Scan` + `Bitmap Heap Scan` |
| Behavior on small tables | Often fast (1–2 pages fit in memory) | PostgreSQL planner may still choose `Seq Scan` if table has very few rows |
| Behavior on large tables | Linear growth in pages read | Logarithmic lookup; reads only matching pages |
| Write overhead | Minimal (`INSERT`/`UPDATE`/`DELETE` updates heap only) | Slightly higher (PostgreSQL updates B-tree pages alongside heap) |

## 6. How PostgreSQL Maintains Its Indexes

PostgreSQL **automatically** updates all B-tree indexes whenever `INSERT`, `UPDATE`, or `DELETE` runs on a table, protected by **Write-Ahead Logging (WAL)** so indexes remain consistent and crash-safe without manual index management code in Node.js.
