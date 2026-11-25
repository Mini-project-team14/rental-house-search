# E2 – Web Communication Engine

- **Owner:** Nivrutti Patil
- **Responsibility:** Handles user requests, routing and responses.
- **Technology Stack:** Node.js (ES Modules), Express.js, PostgreSQL (via E1 interface).

---

## Documentation Index

- [API Documentation](api_documentation.md) — Complete endpoint reference for health, property CRUD, user profile, and search routing.
- [E2 Architecture](e2_architecture.md) — Comprehensive architectural overview, component layout, and request lifecycle.
- [Request & Response Flow](request_response_flow.md) — Step-by-step HTTP request lifecycle through middleware, controllers, and engines.
- [Error Handling](error_handling.md) — Centralized HTTP error mapping and security sanitization rules.
- [Engine Interfaces](engine_interfaces.md) — Inter-engine contracts (`E2 <-> E1`, `E2 <-> E3`, `E3 <-> E4`) and pending approvals.
- [Integration Contracts](integration_contracts.md) — Detailed payload and error mapping reference.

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
