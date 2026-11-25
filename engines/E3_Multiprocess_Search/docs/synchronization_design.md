# E3 Process Synchronization Design

- **Engine:** E3 – Multiprocess Search Engine (Owner: Kempanna)
- **Approved Synchronization Mechanism:** **Win32 Named Mutex**
- **Module:** [src/synchronizationManager.cpp](../src/synchronizationManager.cpp)

---

## 1. Windows APIs Used

- `CreateMutexA(nullptr, FALSE, "Local\\E3_Search_Mutex_<pid>_<runId>")`
- `WaitForSingleObject(mutexHandle, timeoutMs)` (default `5000 ms`)
- `ReleaseMutex(mutexHandle)`
- `CloseHandle(mutexHandle)`

---

## 2. Synchronization Behavior & Crash Safety

1. **Mutual Exclusion Across OS Processes:** Workers writing to a shared resource (`--shared-log`) and the coordinator aggregating collected results acquire the Win32 Named Mutex before accessing shared state and release it immediately after.
2. **Abandoned Mutex Recovery (`WAIT_ABANDONED`):** If a worker process crashes (`TerminateProcess`) while holding the Named Mutex, Windows returns `WAIT_ABANDONED` to the next waiting process and transfers ownership instead of deadlocking permanently.
3. **Timeout Protection:** `acquire(timeoutMs)` enforces the `5000 ms` limit so contention or stalls return `WAIT_TIMEOUT` cleanly.
4. **RAII Cleanup:** `ScopedNamedMutexLock` and `~NamedMutex()` release ownership and close handles deterministically.
