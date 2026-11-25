# E4 Filtering Logic Reference

- **Module:** [src/search/filterService.js](../src/search/filterService.js)

---

## 1. Supported Filters (Mapped to Approved ER Schema)

| Filter | Schema Attribute(s) Used | Matching Rule |
|---|---|---|
| `property_type` | `property.property_type` | Case-insensitive trimmed exact match |
| `bhk_room_type` | `property.bhk_room_type` | Case-insensitive trimmed exact match |
| `city` | `location_details.city` | Case-insensitive trimmed exact match |
| `area` | `location_details.area`, `property.location` | Case-insensitive substring match |
| `pincode` | `location_details.pincode` | Exact trimmed string match |
| `location` | `property.location`, `location_details.{area,city,pincode}` | Case-insensitive substring match |
| `min_rent` / `max_rent` | `property.rent` | Inclusive bounds (`rent >= min_rent`, `rent <= max_rent`) |
| `amenities` | `amenities[].amenity_id`, `amenities[].amenity_name` | Property must match all requested amenity IDs or case-insensitive names |
| `query` (keyword) | `property_type`, `bhk_room_type`, `location`, `description`, `location_details.*`, `amenities` | Whitespace-tokenized; all terms must match case-insensitively |

---

## 2. Design Guarantees

1. **Immutability:** `applyPropertyFilters()` never modifies the original array or property objects.
2. **Optional Filters:** Omitted filters pass all records without assuming default values.
3. **Combined Filters:** All active filter predicates are combined with logical `AND`.
4. **Separation of Concerns:** Data fetching lives strictly in [propertyDataProvider.js](../src/interfaces/propertyDataProvider.js); filtering stays pure in `filterService.js`.
