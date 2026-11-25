# E2 – Web Communication Engine

- **Owner:** Nivrutti Patil
- **Responsibility:** Handles user requests, routing and responses.
- **Technology Stack:** Node.js (ES Modules), Express.js, PostgreSQL (via E1 interface).

---

## Documentation Index

- [E2 Architecture](e2_architecture.md) — Comprehensive architectural overview, component layout, and request lifecycle.
- [API Documentation](api_documentation.md) — Complete endpoint reference for health, property CRUD, user profile, and search routing.
- [Integration Contracts](integration_contracts.md) — Inter-engine contracts with E1 (Index Management), E3 (Multiprocess Search), and E4 (Search and Ranking).

---

## Quick Start

### Run Standalone Tests
```powershell
cd engines/E2_Web_Communication
npm test
```

### Start E2 Server Standalone
```powershell
cd engines/E2_Web_Communication
npm start
```

### Start via Main Backend Server
```powershell
cd backend
npm start
```
