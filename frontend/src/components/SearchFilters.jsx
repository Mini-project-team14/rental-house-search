export default function SearchFilters({
  values,
  errors = {},
  onChange,
  onReset,
  onApply,
  isLoading = false
}) {
  return (
    <div className="search-filters-wrapper" aria-label="Search filters">
      <div className="filters-grid">
        <div className="form-field">
          <label htmlFor="filter-property-type">Property Type</label>
          <select
            id="filter-property-type"
            name="property_type"
            value={values.property_type || ''}
            onChange={(event) => onChange('property_type', event.target.value)}
          >
            <option value="">All Types</option>
            <option value="Rental House">Rental House</option>
            <option value="PG">PG</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="filter-bhk-room-type">BHK / Room Type</label>
          <input
            id="filter-bhk-room-type"
            name="bhk_room_type"
            type="text"
            value={values.bhk_room_type || ''}
            onChange={(event) => onChange('bhk_room_type', event.target.value)}
            placeholder="e.g. 2 BHK, Double Sharing"
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-city">City</label>
          <input
            id="filter-city"
            name="city"
            type="text"
            value={values.city || ''}
            onChange={(event) => onChange('city', event.target.value)}
            placeholder="e.g. Bengaluru, Pune"
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-area">Area</label>
          <input
            id="filter-area"
            name="area"
            type="text"
            value={values.area || ''}
            onChange={(event) => onChange('area', event.target.value)}
            placeholder="e.g. BTM Layout, Kothrud"
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-pincode">Pincode</label>
          <input
            id="filter-pincode"
            name="pincode"
            type="text"
            value={values.pincode || ''}
            onChange={(event) => onChange('pincode', event.target.value)}
            placeholder="e.g. 560076"
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-min-rent">Min Rent (INR)</label>
          <input
            id="filter-min-rent"
            name="min_rent"
            type="number"
            min="0"
            value={values.min_rent ?? ''}
            onChange={(event) => onChange('min_rent', event.target.value)}
            placeholder="e.g. 5000"
          />
          {errors.min_rent ? <p className="field-error">{errors.min_rent}</p> : null}
        </div>

        <div className="form-field">
          <label htmlFor="filter-max-rent">Max Rent (INR)</label>
          <input
            id="filter-max-rent"
            name="max_rent"
            type="number"
            min="0"
            value={values.max_rent ?? ''}
            onChange={(event) => onChange('max_rent', event.target.value)}
            placeholder="e.g. 20000"
          />
          {errors.max_rent ? <p className="field-error">{errors.max_rent}</p> : null}
        </div>

        <div className="form-field">
          <label htmlFor="filter-amenities">Amenities (comma-separated)</label>
          <input
            id="filter-amenities"
            name="amenities"
            type="text"
            value={values.amenities || ''}
            onChange={(event) => onChange('amenities', event.target.value)}
            placeholder="e.g. Wi-Fi, Parking"
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-sort-by">Sort By</label>
          <select
            id="filter-sort-by"
            name="sort_by"
            value={values.sort_by || ''}
            onChange={(event) => onChange('sort_by', event.target.value)}
          >
            <option value="">Default Order</option>
            <option value="rent">Rent</option>
            <option value="property_type">Property Type</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="filter-sort-order">Sort Order</label>
          <select
            id="filter-sort-order"
            name="sort_order"
            value={values.sort_order || 'asc'}
            onChange={(event) => onChange('sort_order', event.target.value)}
            disabled={!values.sort_by}
          >
            <option value="asc">Low to High / A-Z</option>
            <option value="desc">High to Low / Z-A</option>
          </select>
        </div>
      </div>

      {errors.rent_range ? <p className="field-error">{errors.rent_range}</p> : null}

      <div className="filters-actions">
        <button type="button" className="btn btn-secondary" onClick={onReset} disabled={isLoading}>
          Reset Filters
        </button>
        {onApply ? (
          <button type="button" className="btn btn-primary" onClick={onApply} disabled={isLoading}>
            Apply Filters
          </button>
        ) : null}
      </div>
    </div>
  );
}
