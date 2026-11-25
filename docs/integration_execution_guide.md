# Integrated System Execution Guide

## 1. Prerequisites

- Node.js `v18+` (verified `v24.18.0`)
- PostgreSQL / Neon configured in root `.env`
- MinGW-w64 GCC (`C:\mingw64\bin`) for rebuilding E3 C++ binaries

---

## 2. Build E3 Coordinator & Tests

```powershell
$env:PATH = "C:\mingw64\bin;$env:PATH"
cd "d:\mini proejct\find_pg\engines\E3_Multiprocess_Search"
New-Item -ItemType Directory -Force build | Out-Null
$core = @("src/processManager.cpp","src/searchCoordinator.cpp","src/workerProcess.cpp","src/ipcManager.cpp","src/synchronizationManager.cpp","src/nodeBridge.cpp")
g++ -std=c++17 -Wall -Wextra -Iinclude src/main.cpp @core -o build/e3_coordinator.exe
```

---

## 3. Startup Order (Normal Application Run)

### Terminal 1 — Start E3 Persistent Search Coordinator (`\\.\pipe\e3_coordinator`)
```powershell
$env:PATH = "C:\mingw64\bin;$env:PATH"
cd "d:\mini proejct\find_pg"
.\engines\E3_Multiprocess_Search\build\e3_coordinator.exe --serve --workers 2
```

### Terminal 2 — Start Backend Server (E2 + E1)
```powershell
cd "d:\mini proejct\find_pg\backend"
npm.cmd start
```

### Terminal 3 — Start Frontend (Optional UI Overview)
```powershell
cd "d:\mini proejct\find_pg\frontend"
npm.cmd run dev
```

---

## 4. Run All Test Suites

```powershell
# E1 (CRUD & Persistent Indexes)
cd "d:\mini proejct\find_pg\engines\E1_Persistent_Index_Management"
npm.cmd test
npm.cmd run test:index

# E2 (Web Communication Unit & Live E1 Tests)
cd "d:\mini proejct\find_pg\engines\E2_Web_Communication"
npm.cmd test

# E4 (Search, Filtering, Hash Table & Quick Sort)
cd "d:\mini proejct\find_pg\engines\E4_Search_and_Ranking"
npm.cmd test

# End-to-End Integration Suite (E2 -> Named Pipe -> E3 -> E4 -> E1)
cd "d:\mini proejct\find_pg"
node --test tests/integration/e2eSearch.integration.test.js
```

---

## 5. Graceful Shutdown Order

1. Stop Frontend (`Ctrl+C`)
2. Stop Backend (`Ctrl+C`)
3. Stop E3 Coordinator (`Ctrl+C` or send `{"op":"shutdown"}\n` over `\\.\pipe\e3_coordinator` — terminates persistent workers and Node.js E4 runners cleanly).
