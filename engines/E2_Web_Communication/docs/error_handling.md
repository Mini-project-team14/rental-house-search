# E2 Centralized Error Handling

- **Engine:** E2 – Web Communication Engine
- **Module:** [src/middleware/errorHandler.js](../src/middleware/errorHandler.js)

---

## 1. Error Mapping Matrix

| Condition | Source | HTTP Status | Error Code | Client Behavior |
|---|---|---|---|---|
| Malformed JSON payload | `express.json()` `SyntaxError` | `400` | `MALFORMED_JSON` | Safe syntax message |
| Invalid params, body, query, or range | `requestValidator.js` / E1 `ValidationError` | `400` | `VALIDATION_ERROR` | Field-level details array |
| Check constraint failure (`rent < 0`) | E1 `DatabaseOperationError` (`23514`) | `400` | `CHECK_CONSTRAINT` | Validation error message |
| Unknown route | `notFoundHandler` | `404` | `RESOURCE_NOT_FOUND` | Method + path message |
| Missing property / owner / tenant | E1 `NotFoundError` | `404` | `NOT_FOUND` | Missing ID/email message |
| Foreign-key restriction (`ON DELETE RESTRICT`) | E1 `DatabaseOperationError` (`23503`/`23001`) | `409` | `FOREIGN_KEY_CONSTRAINT` | Explains dependent records |
| Duplicate unique email / key | E1 `DatabaseOperationError` (`23505`) | `409` | `DUPLICATE_RECORD` | Duplicate constraint message |
| Database unavailable | E1 `DatabaseOperationError` (`DATABASE_UNAVAILABLE`) | `503` | `DATABASE_UNAVAILABLE` | No credentials or host leaked |
| E3 search engine not connected | `searchService.js` | `503` | `ENGINE_UNAVAILABLE` | Pending E3/IPC notice |
| Downstream engine timeout | `searchService.js` | `504` | `REQUEST_TIMEOUT` | Timeout notice |
| Unexpected internal error | Any unhandled error | `500` | `INTERNAL_SERVER_ERROR` | Generic sanitized message (no stack trace) |

---

## 2. Security Safeguards

- Never exposes `process.env`, `DATABASE_URL`, `DB_PASSWORD`, SQL statements, or stack traces in HTTP JSON responses.
- Technical error names and messages are logged server-side when `NODE_ENV !== 'test'`.
