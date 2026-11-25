# E2 Web Communication Engine Architecture

- **Engine:** E2 – Web Communication Engine
- **Owner:** Nivrutti Patil
- **Technology Stack:** JavaScript, Node.js (ES Modules), Express.js, PostgreSQL (via approved E1 interface)
- **Role:** Central HTTP communication and API gateway between the React frontend and backend engines.

---

## 1. Engine Boundaries & Responsibilities

The Rental House and PG Search Engine divides responsibilities across four independent engines:

| Engine | Owner | Core Responsibility | Boundary Rule |
|---|---|---|---|
| **E1** – Persistent Index Management | Vaishnavi S Achari | Creates, stores, updates and maintains index and data | Direct database access & raw SQL |
| **E2** – Web Communication Engine | Nivrutti Patil | Request routing, validation, error handling, response formatting | **No SQL indexing, no C++ multiprocessing, no DSA ranking** |
| **E3** – Multiprocess Search Engine | Kempanna | Executes parallel search workers and gathers index matches | Multiprocessing & parallel execution |
| **E4** – Search and Ranking Engine | Bhagyashri Bhagwat | Tokenization, filtering, and relevance ranking algorithms | Relevance scoring & ranking algorithms |

E2 acts strictly as the communication and validation layer:
- Receives HTTP/REST requests from the React frontend.
- Validates request payloads and query parameters.
- Routes requests to the appropriate engine interface.
- Translates and sanitizes internal errors into standard HTTP status codes.
- Formats responses using consistent JSON response envelopes.
- Returns clean JSON responses to the client without exposing internal secrets or stack traces.

---

## 2. Component Structure

```text
engines/E2_Web_Communication/
├── src/
│   ├── config/
│   │   └── serverConfig.js         # Port, host, environment, and engine configuration
│   ├── controllers/
│   │   ├── healthController.js     # Health probe controller
│   │   ├── propertyController.js   # Property CRUD controller delegating to E1
│   │   ├── searchController.js     # Search controller routing to E3/E4
│   │   └── userController.js       # Tenant & Owner registration/profile controller
│   ├── middleware/
│   │   ├── errorHandler.js         # Centralized error handler & 404 handler
│   │   └── requestValidator.js     # Input validation without bulky external frameworks
│   ├── routes/
│   │   ├── healthRoutes.js         # /health and /api/health
│   │   ├── propertyRoutes.js       # /api/properties endpoints
│   │   ├── searchRoutes.js         # /api/search endpoints
│   │   ├── userRoutes.js           # /api/users endpoints
│   │   └── index.js                # Combined modular API router
│   ├── services/
│   │   ├── propertyService.js      # E1 property service adapter
│   │   ├── searchService.js        # E3/E4 search dispatcher with mock test adapter
│   │   └── userService.js          # E1 tenant/owner user profile service
│   ├── utils/
│   │   └── responseFormatter.js    # Consistent successResponse and errorResponse
│   ├── app.js                      # Express application initialization & middleware setup
│   └── server.js                   # Standalone server startup with graceful shutdown
├── tests/
│   ├── errorHandling.test.js       # Centralized error handling & security leak tests
│   ├── health.test.js              # Server health & route not found tests
│   ├── propertyRoutes.test.js      # Property CRUD endpoint tests
│   ├── searchRoutes.test.js        # Search validation & engine unavailable tests
│   └── userRoutes.test.js          # Tenant/Owner registration & profile tests
├── docs/
│   ├── api_documentation.md        # Complete endpoint documentation
│   ├── e2_architecture.md          # Architectural design and engine boundaries
│   └── integration_contracts.md    # Inter-engine contracts (E2<->E1, E2<->E3, E2<->E4)
└── package.json                    # Engine dependencies and test scripts
```

---

## 3. Request Lifecycle

```text
React Frontend
      │
      ▼
HTTP Request (GET / POST / PUT / DELETE)
      │
      ▼
Express Application Middleware (JSON parser, CORS, Security headers)
      │
      ▼
Request Validator (requestValidator.js)
      │
   ───┼─── Invalid? ──► Returns 400 Bad Request with VALIDATION_ERROR
      │
      ▼ Valid
Route Controller (propertyController / userController / searchController)
      │
      ▼
Service Layer (propertyService / userService / searchService)
      │
      ├── Property Operation ──► E1 Service Interface (propertyService.js)
      ├── User Operation     ──► E1 Database Interface (tenant & property_owner)
      └── Search Query       ──► E3 Interface / Mock Adapter (pending approval)
      │
      ▼
Response Formatter (responseFormatter.js)
      │
      ▼
HTTP Response (200 / 201 / 400 / 404 / 409 / 500 / 503)
```

---

## 4. Controlled Server Lifecycle

`server.js` manages controlled server startup and graceful termination:
- Listens on `HOST` and `PORT` defined in `.env` (defaults: `localhost:5000`).
- Intercepts `SIGINT` (Ctrl+C) and `SIGTERM` signals.
- Halts accepting new connections, drains existing HTTP requests, and closes PostgreSQL pool connections cleanly via `closePool()`.
