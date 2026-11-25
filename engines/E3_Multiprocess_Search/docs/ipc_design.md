# E3 Inter-Process Communication (IPC) Design

- **Engine:** E3 – Multiprocess Search Engine (Owner: Kempanna)
- **Approved IPC Mechanism:** **Windows Named Pipes**
- **Approved Timeout:** **5000 ms**
- **Approved Retry Policy:** **No automatic retry (fail-fast and report to coordinator)**

---

## 1. Windows APIs Used

- **Coordinator (`NamedPipeServer` in [src/ipcManager.cpp](../src/ipcManager.cpp)):**
  - `CreateNamedPipeA` (`PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED`, `PIPE_TYPE_MESSAGE | PIPE_READMODE_MESSAGE`)
  - `ConnectNamedPipe` with `OVERLAPPED` + `CreateEventA` + `WaitForSingleObject(..., 5000)` + `CancelIoEx`
  - `WriteFile` / `ReadFile` / `GetOverlappedResult`
  - `DisconnectNamedPipe`, `CloseHandle`
- **Worker (`NamedPipeClient`):**
  - `CreateFileA` (`OPEN_EXISTING | FILE_FLAG_OVERLAPPED`), `WaitNamedPipeA`, `SetNamedPipeHandleState(..., PIPE_READMODE_MESSAGE)`
  - `WriteFile` / `ReadFile` / `CloseHandle`

---

## 2. Message Format

1. **Coordinator → Worker (`TaskMessage`):**
   ```text
   TASK|<taskId>|<workerId>|<payload>\n
   ```
   - Validated by `parseTaskMessage()`: must contain 4 `|`-delimited fields, `TASK` prefix, non-empty `taskId`/`payload`, and positive integer `workerId`.
2. **Worker → Coordinator (`ResultMessage`):**
   ```text
   RESULT|<taskId>|<workerId>|<processId>|<status>|<summary>\n
   ```
   - Validated by `parseResultMessage()`: must contain 6 `|`-delimited fields, `RESULT` prefix, matching `taskId` & `workerId`, positive `processId`, `status` in `{OK, FAIL}`, and non-empty `summary`.
