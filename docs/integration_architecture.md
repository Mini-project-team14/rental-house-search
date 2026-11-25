# End-to-End Integration Architecture (Step 10)

- **Project:** Rental House and PG Search Engine
- **Theme:** Multiprocess Search Engine with Persistent Index

---

## 1. Engine Responsibilities (Strictly Preserved)

1. **E1 – Persistent Index Management Engine (`Vaishnavi S Achari`):** PostgreSQL schema, B-tree indexes, property/user CRUD, `getAllPropertyIds()`, `getPropertiesByIds()`.
2. **E2 – Web Communication Engine (`Nivrutti Patil`):** Express REST routing, input validation, connecting to E3 via `net.connect("\\\\.\\pipe\\e3_coordinator")`, error mapping (`504`/`503`/`400`), JSON formatting.
3. **E3 – Multiprocess Search Engine (`Kempanna`):** Persistent C++ Coordinator on `\\.\pipe\e3_coordinator`, `E3_WORKER_COUNT` (default `2`) persistent Win32 OS worker processes, Windows Named Pipes, Win32 Named Mutex (`WAIT_ABANDONED` safe), `5000 ms` timeout, no retry, fail-fast on any worker failure.
4. **E4 – Search and Ranking Engine (`Bhagyashri Bhagwat`):** Persistent Node.js runner (`workerRunner.js`) launched once per C++ worker via Win32 `CreateProcessW` + redirected anonymous pipes; executes validation, filtering, `PropertyHashTable` deduplication, and `Quick Sort` (when requested).

---

## 2. End-to-End Search Sequence Diagram

```mermaid
sequenceDiagram
    participant FE as Frontend / Client
    participant E2 as E2 (Express + net.connect)
    participant E3C as E3 Coordinator (\\.\pipe\e3_coordinator)
    participant W1 as E3 Worker 1 + Node E4 Runner
    participant W2 as E3 Worker 2 + Node E4 Runner
    participant E1 as E1 + PostgreSQL (neondb)

    FE->>E2: GET / POST /api/search
    E2->>E2: Validate search parameters (requestValidator.js)
    E2->>E3C: JSON {"op":"search","search_request":...} over Named Pipe
    E3C->>W1: TASK (get_ids) over Worker 1 Named Pipe
    W1->>E1: getAllPropertyIds()
    E1-->>W1: [1, 2, ...]
    W1-->>E3C: RESULT ([1, 2, ...])
    E3C->>E3C: Partition property IDs across 2 shards
    par Parallel Shard Search (5000 ms timeout, no retry)
        E3C->>W1: TASK (search_shard, shard 1)
        W1->>E1: getPropertiesByIds(shard 1)
        W1->>W1: E4 filterService + PropertyHashTable
        W1-->>E3C: RESULT (shard 1 items)
    and
        E3C->>W2: TASK (search_shard, shard 2)
        W2->>E1: getPropertiesByIds(shard 2)
        W2->>W2: E4 filterService + PropertyHashTable
        W2-->>E3C: RESULT (shard 2 items)
    end
    E3C->>E3C: Acquire Win32 Named Mutex -> aggregate items -> ReleaseMutex
    E3C->>W1: TASK (combine: E4 PropertyHashTable dedup + Quick Sort)
    W1-->>E3C: RESULT (final combined items + dsa_metadata)
    E3C-->>E2: JSON response over \\.\pipe\e3_coordinator
    E2-->>FE: HTTP 200 (or 504 Timeout / 503 Worker/DB Unavailable)
```
