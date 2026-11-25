# E2 Request and Response Flow

- **Engine:** E2 – Web Communication Engine
- **Owner:** Nivrutti Patil

---

## 1. Standard Request Processing Pipeline

1. **Client Request:** React frontend sends an HTTP request (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, or `OPTIONS`) to Express.
2. **Application Middleware (`app.js`):**
   - `express.json({ limit: '1mb' })` parses JSON bodies (malformed JSON forwards `SyntaxError` to `errorHandler`).
   - CORS & security headers middleware sets `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS` and `X-Content-Type-Options: nosniff`.
3. **Router (`src/routes/`):** Matches `/health`, `/api/health`, `/api/properties/*`, `/api/users/*`, or `/api/search`. Unmatched paths pass to `notFoundHandler` (`404 RESOURCE_NOT_FOUND`).
4. **Validation Middleware (`src/middleware/requestValidator.js`):**
   - Validates path parameters (`validateIdParam`), optional query parameters (`validateOptionalOwnerIdQuery`), JSON request bodies, and search pagination/filter types.
   - Invalid requests immediately return `400 Bad Request` (`VALIDATION_ERROR`) without mutating invalid input.
5. **Controller (`src/controllers/`):** Extracts validated inputs and invokes the corresponding E2 service adapter (`propertyService`, `userService`, `searchService`).
6. **Service / Engine Boundary (`src/services/`):**
   - Property & user requests delegate to **E1 (`E1_Persistent_Index_Management`)**.
   - Search requests validate and forward to **E3 (`E3_Multiprocess_Search`)** when integrated (`503 ENGINE_UNAVAILABLE` otherwise; mock adapter reserved strictly for isolated tests).
7. **Response Formatting (`src/utils/responseFormatter.js`):**
   - Success returns `{ success: true, message, data }` with `200` or `201`.
   - Errors pass via `next(error)` to `errorHandler` and return `{ success: false, message, error: { code, details? } }`.
