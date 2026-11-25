# Integrated System Test Report (Step 10)

All tests below were executed after the final code edit (`exit code 0`, `ALL_SYSTEM_SUITES_PASSED`).

---

## 1. End-to-End Integration Suite (`tests/integration/e2eSearch.integration.test.js`)

**Result: `12/12` passed (`0` failed, `34222.69 ms`)**

| Test ID | Scenario | Verified Result |
|---|---|---|
| **E2E-N1** | Normal `GET /api/search` (`E2 -> \\.\pipe\e3_coordinator -> 2 Workers -> 2 Node E4 Runners -> E1 Neon`) | `200 OK`, `ipc_mechanism=WINDOWS_NAMED_PIPES`, `sync_mechanism=WIN32_NAMED_MUTEX`, `worker_count=2`, 2 distinct worker OS PIDs, Bengaluru listing returned |
| **E2E-N2** | `POST /api/search` with `amenities: ['Wi-Fi']` + `sort: { by: 'rent', order: 'asc' }` | `200 OK`, `PropertyHashTable` (`hash_table_size >= 2`), `Quick Sort` ascending (`[7500, 18000]`) |
| **E2E-N3** | Repeated searches reuse persistent C++ workers and persistent Node E4 runners | `200 OK`, identical `worker_pids` across requests |
| **E2E-N4** | No matching properties (`city=NonExistentCityXYZ`) | `200 OK`, `total_results=0`, `items=[]` |
| **E2E-F1** | Invalid search request (`min_rent > max_rent`) | `400 Bad Request` (`VALIDATION_ERROR`) |
| **E2E-F2** | E2 unable to contact E3 (`\\.\pipe\e3_nonexistent_pipe`) | `503 Service Unavailable` (`ENGINE_UNAVAILABLE`) |
| **E2E-F3** | Worker task execution failure (`worker_id=2`) | `503 Service Unavailable` (`ENGINE_UNAVAILABLE`), `failed_worker_id=2`, no retry, no partial results |
| **E2E-F4** | Worker abnormal crash (`TerminateProcess` on `worker_id=2`) | `503 Service Unavailable` (`ENGINE_UNAVAILABLE`), `failed_worker_id=2` |
| **E2E-F5** | Invalid IPC message from worker | `503 Service Unavailable` (`ENGINE_UNAVAILABLE`), `failed_worker_id=2` |
| **E2E-F6** | Worker timeout after `5000 ms` (`worker_id=2` hung) | `504 Gateway Timeout` (`REQUEST_TIMEOUT`), `failed_worker_id=2`, elapsed `6151 ms` |
| **E2E-F7** | Persistent coordinator recovers pool cleanly for subsequent valid searches | `200 OK` |
| **E2E-F8** | PostgreSQL unavailable (`E1` `DATABASE_UNAVAILABLE`) | `503 Service Unavailable` (`DATABASE_UNAVAILABLE`) |

---

## 2. Engine Regression Suites

| Engine | Command | Result |
|---|---|---|
| **E1 (CRUD)** | `npm.cmd test` | `18/18` passed |
| **E1 (Persistent Indexes)** | `npm.cmd run test:index` | `7/7` passed |
| **E2 (Web Communication)** | `npm.cmd test` | `38/38` passed |
| **E4 (Search, Filtering & DSA)** | `npm.cmd test` | `36/36` passed |
| **E3 (C++ Worker / Process / IPC / Sync / Comm / Failure)** | All `6` `.exe` binaries | All `6` passed (`WAIT_ABANDONED`, `5000 ms` timeout, startup failure, `120` concurrent mutex writes) |
