# Frontend Build and Execution Guide (Step 11)

## 1. Prerequisites
- Node.js (with `npm`)
- Running PostgreSQL / Neon instance configured in root `.env` (`DATABASE_URL`)
- Built E3 C++ executables (`engines/E3_Multiprocess_Search/build/e3_coordinator.exe` and `e3_worker.exe`)
- `VITE_API_BASE_URL=http://localhost:5000` in `.env`

## 2. Frontend Unit Tests & Production Build
Run inside `frontend/`:
```powershell
npm.cmd test
npm.cmd run build
```

## 3. Full-Stack Local Execution Order (3 Terminals)

### Terminal 1 – E3 Persistent Named Pipe Server
```powershell
$env:PATH = "C:\mingw64\bin;" + $env:PATH
d:\mini proejct\find_pg\engines\E3_Multiprocess_Search\build\e3_coordinator.exe --serve --workers 2
```

### Terminal 2 – E2 Web Communication Backend (`http://localhost:5000`)
```powershell
Set-Location "d:\mini proejct\find_pg\backend"
npm.cmd start
```

### Terminal 3 – React Frontend (`http://localhost:5173`)
```powershell
Set-Location "d:\mini proejct\find_pg\frontend"
npm.cmd run dev
```

Open `http://localhost:5173/` in Chrome or Edge.
