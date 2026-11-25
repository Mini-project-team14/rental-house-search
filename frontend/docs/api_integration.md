# Frontend-Backend API Integration (Step 11)

## 1. Base Configuration
- Environment variable: `VITE_API_BASE_URL` (defined in `.env` and `.env.example`, default `http://localhost:5000`).
- Client module: `frontend/src/services/searchService.js` using browser-native `fetch` and `AbortSignal`.

## 2. Connected E2 Endpoints

### A. Search Properties
- **Method & URL:** `POST ${VITE_API_BASE_URL}/api/search`
- **Request Payload (`buildSearchPayload`):** Omits empty fields and sends only provided criteria:
  - `query` (string)
  - `location` (string)
  - `city` (string)
  - `area` (string)
  - `pincode` (string)
  - `property_type` (`"Rental House"` | `"PG"`)
  - `bhk_room_type` (string)
  - `min_rent` (number)
  - `max_rent` (number)
  - `amenities` (string[])
  - `sort_by` (`"rent"` | `"property_type"`), `sort_order` (`"asc"` | `"desc"`)
- **Success Response (`200 OK`):**
  Reads `response.data` (`query`, `total_results`, `page`, `limit`, `sort_applied`, `execution_time_ms`, `worker_count`, `items`).

### B. Property Details
- **Method & URL:** `GET ${VITE_API_BASE_URL}/api/properties/:id`
- **Success Response (`200 OK`):**
  Reads `response.data`:
  - Core fields: `property_id`, `property_type`, `bhk_room_type`, `rent`, `location`, `description`
  - Relations: `owner` (`owner_name`, `contact_information`, `phone`, `email`), `location_details` (`area`, `city`, `pincode`), `images` (`image_id`, `image_url`, `image_name`), `amenities` (`amenity_id`, `amenity_name`, `amenity_type`)

## 3. Error Mapping (`ApiClientError`)
- **HTTP `504` / `REQUEST_TIMEOUT`:** Mapped to `kind: 'timeout'` and rendered with a timeout warning banner and Retry button.
- **HTTP `503` / `ENGINE_UNAVAILABLE` / `DATABASE_UNAVAILABLE` / Network Error:** Mapped to `kind: 'unavailable'` with user-friendly service-unavailable guidance (no stack traces or internal details exposed).
- **HTTP `400` / `VALIDATION_ERROR`:** Mapped to `kind: 'validation'`.
- **HTTP `404` / `NOT_FOUND`:** Mapped to `kind: 'not_found'`.
- **Empty Matches (`items.length === 0`):** Displays `"No properties found matching your search criteria."`.
