# E3 – Multiprocess Search Engine

- **Owner:** Kempanna
- **Responsibility:** Performs parallel searches and combines results.
- **Implementation Language:** C++ (C++17, Windows `CreateProcessA`, Named Pipes, Win32 Named Mutex)

## Documentation

- [Multiprocess Design](multiprocess_design.md) — Step 8 OS-process creation & lifecycle.
- [Process Workflow](process_workflow.md) — Step 8 coordinator-to-worker OS process diagram.
- [IPC Design](ipc_design.md) — Approved Windows Named Pipes design and message formats.
- [Synchronization Design](synchronization_design.md) — Approved Win32 Named Mutex design and `WAIT_ABANDONED` recovery.
- [Communication Workflow](communication_workflow.md) — End-to-end Step 9 IPC & synchronization pipeline.
- [Failure Handling](failure_handling.md) — `5000 ms` timeout, fail-fast (no retry), and crash cleanup matrix.

## Approved Step 9 Decisions

- **IPC Mechanism:** Windows Named Pipes (`PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED`, `PIPE_TYPE_MESSAGE`)
- **Synchronization:** Win32 Named Mutex (`CreateMutexA`, `WaitForSingleObject`, `ReleaseMutex`)
- **Timeout / Retry:** `5000 ms` timeout, **no automatic retry**
- **Pending Next Step:** E2 ↔ E3 ↔ E4 live production search integration
