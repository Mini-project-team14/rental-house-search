# Index Persistence & Recovery Documentation (E1 – Persistent Index Management Engine)

## 1. PostgreSQL Native Index Persistence

PostgreSQL stores index definitions in system catalogs (`pg_class`, `pg_index`, `pg_indexes`) and persists index data pages to storage backed by **Write-Ahead Logging (WAL)**. Indexes do **not** need to be recreated after application or database restarts.

### Verification Method (`neondb` Cloud PostgreSQL & Local Windows PostgreSQL)

- **Catalog & Fresh Connection Verification (Executed on Neon `neondb`):**
  1. Verified all `9` `idx_*` indexes exist in `pg_indexes` with `USING btree`.
  2. Verified `indisvalid = true` and `indisready = true` in `pg_index` / `pg_class`.
  3. Closed the Node.js `pg` Pool (`closePool()`), opened a brand-new `Pool` connection, re-queried `pg_indexes`, and executed indexed `SELECT` queries.
- **Note on OS Service Stop/Restart:**
  - The active `.env` connects to **Neon managed cloud PostgreSQL (`neondb`)**, where the remote OS service cannot be stopped/restarted from a client machine.
  - On local Windows PostgreSQL (`postgresql-x64-18`), service restart requires an elevated Administrator PowerShell:
    ```powershell
    Restart-Service -Name "postgresql-x64-18"
    ```

## 2. Task 9 – Index Metadata and Recovery Status

- **S1 Specification Check:** No S1 custom index metadata manifest format, checksum algorithm, or generation-ID recovery protocol was present in the repository. Per Step 4 Section 9 (*"Do not introduce a custom index file, manifest format or recovery architecture unless it is explicitly part of the approved project design"*), no custom metadata file format was invented; PostgreSQL's native WAL and B-tree durability remain authoritative.
- **Windows File Sync Verification (`Node.js v24.18.0`):**
  - `fs.fsyncSync(fd)` on files: **Supported**
  - `fs.renameSync(tmp, final)` (atomic rename): **Supported**
  - `fs.fsyncSync(dirFd)` on directories: **Not supported** on Windows NTFS (`EPERM: operation not permitted, fsync`)
