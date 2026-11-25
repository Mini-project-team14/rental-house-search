# E3 Multiprocess Search Design

- **Engine:** E3 – Multiprocess Search Engine
- **Owner:** Kempanna
- **OS / Language:** Windows, C++17 (Win32 Process APIs, zero third-party dependencies)
- **Step 8 Scope:** OS-level process creation, worker lifecycle tracking, failure detection, and handle cleanup.

---

## 1. Architecture & Process Creation Approach

- **Parent Coordinator Process (`main.cpp` / `SearchCoordinator` / `ProcessManager`):**
  - Resolves the executable path using `GetModuleFileNameA`.
  - Spawns independent child OS processes via Win32 **`CreateProcessA`** with `--worker --worker-id <id> --task-mode <mode>`.
  - Each worker runs as a genuine separate Windows process with its own OS Process ID (`dwProcessId`) and isolated virtual address space (not threads or in-process functions).
- **Worker Process (`workerProcess.cpp`):**
  - Parses its assigned `--worker-id` and `--task-mode`.
  - Prints its OS PID (`GetCurrentProcessId()`) and worker ID.
  - Executes a bounded test workload and exits with status code `0` (success), `2` (task failure), or `99` (simulated abnormal termination).
- **Lifecycle Tracking & Cleanup:**
  - `ProcessManager::waitForAllWorkers()` uses `WaitForSingleObject` and `GetExitCodeProcess` to classify each worker as `COMPLETED`, `FAILED`, `STARTUP_FAILED`, or `ABNORMAL_EXIT`.
  - `ProcessManager::cleanup()` (and `~ProcessManager()`) closes every Win32 `HANDLE` via `CloseHandle`.

---

## 2. IPC, Synchronization & Integration Status

- **IPC Mechanism:** **PENDING APPROVAL** (no pipes, named pipes, sockets, shared memory, or message queues have been selected or implemented in Step 8).
- **Synchronization:** Reserved for **Step 9** (no mutexes or semaphores implemented in Step 8).
- **E3 ↔ E4 Integration:** Deferred to Step 9/integration once IPC is approved; `SearchTaskPlaceholder` and `WorkerResultPlaceholder` mark the future boundary.

---

## 3. Build & Execution Commands (Windows)

### Option A: MinGW-w64 (`g++`)

```powershell
cd engines/E3_Multiprocess_Search
New-Item -ItemType Directory -Force build | Out-Null
g++ -std=c++17 -Wall -Wextra -Iinclude src/main.cpp src/processManager.cpp src/searchCoordinator.cpp src/workerProcess.cpp -o build/e3_coordinator.exe
g++ -std=c++17 -Wall -Wextra -Iinclude tests/workerProcessTest.cpp src/workerProcess.cpp -o build/e3_worker_test.exe
g++ -std=c++17 -Wall -Wextra -Iinclude tests/processManagerTest.cpp src/processManager.cpp src/searchCoordinator.cpp src/workerProcess.cpp -o build/e3_process_manager_test.exe

.\build\e3_coordinator.exe 3
.\build\e3_worker_test.exe
.\build\e3_process_manager_test.exe
```

### Option B: CMake + MSVC / MinGW

```powershell
cd engines/E3_Multiprocess_Search
cmake -S . -B build
cmake --build build
```
