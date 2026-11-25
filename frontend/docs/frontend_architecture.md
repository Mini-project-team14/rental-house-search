# Frontend Architecture – Rental House and PG Search Engine (Step 11)

## 1. Purpose and Boundaries
The React frontend (`frontend/`) provides the user-facing presentation layer for searching Rental House and PG listings.

Strictly following the approved architecture:
- All search execution, index lookups, multiprocess coordination (`E3`), filtering, deduplication (`E4`), and database queries (`E1`/PostgreSQL) happen on the backend behind the **E2 Web Communication Engine** (`http://localhost:5000` by default).
- The React frontend never directly connects to PostgreSQL, Named Pipes, or worker processes.
- No search algorithms, ranking formulas, or unapproved features (booking, payments, messaging, or owner authentication) are implemented in the frontend.

## 2. Folder Structure
```text
frontend/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── assets/
├── docs/
│   ├── frontend_architecture.md
│   ├── api_integration.md
│   └── frontend_execution_guide.md
├── tests/
│   └── searchService.test.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── components/
    │   ├── Navbar.jsx
    │   ├── SearchBar.jsx
    │   ├── SearchFilters.jsx
    │   ├── PropertyCard.jsx
    │   ├── PropertyList.jsx
    │   ├── Loading.jsx
    │   └── ErrorMessage.jsx
    ├── pages/
    │   ├── Home.jsx
    │   ├── SearchResults.jsx
    │   └── PropertyDetails.jsx
    ├── services/
    │   └── searchService.js
    ├── utils/
    │   └── searchValidation.js
    └── styles/
        ├── global.css
        ├── navbar.css
        ├── home.css
        └── property.css
```

## 3. State & Navigation Design
- `App.jsx` coordinates hash-synchronized views (`#home`, `#results`, `#property/<id>`) without introducing extra routing dependencies (`react-router-dom` was omitted intentionally).
- Browser Back/Forward navigation updates the active view automatically via `hashchange`.
- In-flight `fetch` requests (`POST /api/search` and `GET /api/properties/:id`) are tracked via `AbortController` references so superseding searches or navigation cleanly abort older requests.
- `SearchFilters` validates `min_rent`, `max_rent`, and `min_rent <= max_rent` via `validateSearchForm()` before sending requests to E2.

## 4. Responsive Design
- Breakpoints at `768px` (collapsing search bar layout into stacked fields) and `640px` (mobile card grid and compact padding) ensure clean usability on both desktop and mobile viewports.
- Missing or broken property image URLs gracefully render a styled `.property-thumb-fallback` placeholder without broken image icons.
