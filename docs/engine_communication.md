# Inter-Engine Communication Specification

---

## 1. E2 (Node.js) ↔ E3 (C++ Coordinator)

- **Transport:** Windows Named Pipe (`\\.\pipe\e3_coordinator`, configurable via `E3_COORDINATOR_PIPE`)
- **Framing:** Newline-delimited UTF-8 JSON (`{ ... }\n`)
- **Node.js Client:** `net.connect(pipePath)` in [searchService.js](../engines/E2_Web_Communication/src/services/searchService.js)
- **C++ Server:** `CoordinatorPipeListener` (`CreateNamedPipeA` in byte-stream overlapped mode) in [ipcManager.cpp](../engines/E3_Multiprocess_Search/src/ipcManager.cpp)

---

## 2. E3 Coordinator ↔ E3 Worker Processes

- **Transport:** Per-worker duplex message-mode Windows Named Pipes (`\\.\pipe\e3_search_<pid>_<seq>_w<id>`)
- **Protocol:** `TASK|<taskId>|<workerId>|<encodedJson>` and `RESULT|<taskId>|<workerId>|<pid>|<status>|<encodedJson>` (`encodePipeField` escapes `%`, `|`, `\n`, `\r`)
- **Synchronization:** Win32 Named Mutex (`Local\E3_Search_Mutex_<pid>_<seq>`) protects shared result aggregation only (never held during worker search execution)
- **Timeout & Retry:** `5000 ms` per step (`E3_TIMEOUT_MS`), **0 automatic retries**

---

## 3. E3 C++ Worker ↔ E4 JavaScript Runner

- **Transport:** Win32 `CreateProcessW` launching **one persistent `node.exe`** running [workerRunner.js](../engines/E4_Search_and_Ranking/src/workerRunner.js) per C++ worker, connected via redirected anonymous stdin/stdout pipes (`CreatePipe`)
- **Operations:** `ping`, `get_ids`, `search_shard`, `combine`, `shutdown`
- **Lifetime:** Kept alive across multiple search requests during the C++ worker's lifetime to avoid spawning Node.js per query

---

## 4. Failure Policy & Status Mapping

- Any worker timeout (`> 5000 ms`) → Coordinator cancels I/O, terminates timed-out worker, returns `REQUEST_TIMEOUT` → **HTTP 504** with `failed_worker_id`.
- Any worker crash / invalid message / E3 offline → **HTTP 503** `ENGINE_UNAVAILABLE` with `failed_worker_id` (if applicable).
- PostgreSQL down (`E1` `DATABASE_UNAVAILABLE`) → **HTTP 503** `DATABASE_UNAVAILABLE`.
- No partial/incomplete results are ever returned as a complete search response.
