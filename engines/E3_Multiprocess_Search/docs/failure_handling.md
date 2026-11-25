# E3 Error Handling, Timeout & Resource Cleanup

- **Approved Timeout:** `5000 ms` (on Named Pipe connect/read/write and Named Mutex waits)
- **Approved Retry Policy:** **No automatic retry** (fail-fast and report to coordinator)

---

## Failure Scenarios Handled

| Scenario | Detection Mechanism | Coordinator Action |
|---|---|---|
| **Worker exits unexpectedly** | `ERROR_BROKEN_PIPE` / `GetExitCodeProcess` != 0 | Marks task failed (`communicationError`), cleans handles, reports error |
| **Worker fails during task** | `RESULT\|...\|FAIL\|...` or exit code `2` | Fail-fast (`failedTasks += 1`), no retry |
| **Communication failure** | `CreateProcessA` or `ConnectNamedPipe` failure | Marks task failed, closes pipe/process handles |
| **Invalid message received** | `parseResultMessage()` / ID mismatch check | Marks `invalidMessage = true` (`invalidMessageTasks += 1`) |
| **Worker exceeds 5000 ms timeout** | Overlapped `WaitForSingleObject` returns `WAIT_TIMEOUT` | Cancels I/O (`CancelIoEx`), calls `TerminateProcess`, marks `timedOut = true` |
| **Mutex held / unavailable** | `WaitForSingleObject` returns `WAIT_TIMEOUT` | Reports `Mutex acquisition failed` cleanly |
| **Worker crashes holding mutex** | `WaitForSingleObject` returns `WAIT_ABANDONED` | Recovers ownership safely, increments `abandonedMutexRecoveries`, avoids deadlock |
| **Coordinator shutdown** | `~ProcessManager()`, `~NamedPipeServer()`, `~NamedMutex()` | Terminates running workers if needed and closes all OS handles |
