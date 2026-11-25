# E3 – Multiprocess Search Engine

- **Owner:** Kempanna
- **Responsibility:** Performs parallel searches and combines results.
- **Implementation Language:** C++ (C++17, Windows `CreateProcessA`)

## Documentation

- [Multiprocess Design](multiprocess_design.md) — Architecture, process lifecycle, error handling, build commands, and pending IPC/sync status.
- [Process Workflow](process_workflow.md) — Step 8 coordinator-to-worker OS process diagram.

## Environment & Build Status

- **C++ Compiler Verified:** `g++.exe (MinGW-W64 x86_64-ucrt-posix-seh, built by Brecht Sanders, r3) 16.2.0` (installed at `C:\mingw64\bin`, with `cmake.exe` also available).
- **IPC Mechanism:** **PENDING APPROVAL** (reserved for Step 9).
