import Icon from './Icon.jsx';

const ROOM_OPTIONS = ['', '1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Single Sharing', 'Double Sharing', '2 Sharing / Room'];
const AMENITY_OPTIONS = ['Wi-Fi', 'Parking', 'Meals Included', 'Power Backup', 'CCTV Security', 'Modular Kitchen', 'Balcony'];

function parseAmenities(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function SearchFilters({
  values,
  errors = {},
  onChange,
  onReset,
  onSubmit,
  isLoading = false
}) {
  const selectedAmenities = parseAmenities(values.amenities);

  const toggleAmenity = (amenity) => {
    const exists = selectedAmenities.some((a) => a.toLowerCase() === amenity.toLowerCase());
    const next = exists
      ? selectedAmenities.filter((a) => a.toLowerCase() !== amenity.toLowerCase())
      : [...selectedAmenities, amenity];
    onChange('amenities', next.join(', '));
  };

  return (
    <form className="rf-search-deck" onSubmit={onSubmit} noValidate>
      <div className="rf-search-main-row">
        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-location">
            City, Area or Locality
          </label>
          <div className="rf-input-wrap">
            <span style={{ paddingLeft: '0.75rem', color: 'var(--rf-secondary)', display: 'flex' }}>
              <Icon name="location_on" size={18} />
            </span>
            <input
              id="filter-location"
              className="rf-input"
              type="text"
              value={values.location || ''}
              onChange={(e) => onChange('location', e.target.value)}
              placeholder="e.g. Bengaluru, BTM Layout, Pune"
            />
          </div>
        </div>

        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-property-type">
            Property Type
          </label>
          <div className="rf-input-wrap">
            <span style={{ paddingLeft: '0.75rem', color: 'var(--rf-on-variant)', display: 'flex' }}>
              <Icon name="home_work" size={18} />
            </span>
            <select
              id="filter-property-type"
              className="rf-select"
              value={values.property_type || ''}
              onChange={(e) => onChange('property_type', e.target.value)}
            >
              <option value="">All Types</option>
              <option value="Rental House">Rental House</option>
              <option value="PG">PG / Co-Living</option>
            </select>
          </div>
        </div>

        <div className="rf-field">
          <label className="rf-label">Monthly Rent Budget (₹)</label>
          <div className="rf-rent-pair">
            <input
              id="filter-min-rent"
              aria-label="Minimum Rent"
              className="rf-input-box"
              type="number"
              min="0"
              value={values.min_rent ?? ''}
              onChange={(e) => onChange('min_rent', e.target.value)}
              placeholder="Min ₹"
            />
            <input
              id="filter-max-rent"
              aria-label="Maximum Rent"
              className="rf-input-box"
              type="number"
              min="0"
              value={values.max_rent ?? ''}
              onChange={(e) => onChange('max_rent', e.target.value)}
              placeholder="Max ₹"
            />
          </div>
        </div>

        <div className="rf-field">
          <button
            type="submit"
            className="rf-btn rf-btn-secondary"
            style={{ height: '46px', width: '100%' }}
            disabled={isLoading}
          >
            <Icon name="search" size={19} />
            <span>{isLoading ? 'Searching...' : 'Search'}</span>
          </button>
        </div>
      </div>

      {errors.min_rent ? <p className="rf-field-error">{errors.min_rent}</p> : null}
      {errors.max_rent ? <p className="rf-field-error">{errors.max_rent}</p> : null}
      {errors.rent_range ? <p className="rf-field-error">{errors.rent_range}</p> : null}

      <div className="rf-search-secondary-row">
        <div className="rf-filter-group">
          <span className="rf-label">BHK / Room:</span>
          {ROOM_OPTIONS.map((opt) => (
            <button
              key={opt || 'Any'}
              type="button"
              className={`rf-pill-btn${(values.bhk_room_type || '') === opt ? ' active' : ''}`}
              onClick={() => onChange('bhk_room_type', opt)}
            >
              {opt || 'Any'}
            </button>
          ))}
        </div>

        <div className="rf-filter-group">
          <span className="rf-label">Amenities:</span>
          {AMENITY_OPTIONS.map((amenity) => {
            const active = selectedAmenities.some(
              (a) => a.toLowerCase() === amenity.toLowerCase()
            );
            return (
              <button
                key={amenity}
                type="button"
                className={`rf-pill-btn rounded-pill${active ? ' active' : ''}`}
                onClick={() => toggleAmenity(amenity)}
              >
                {amenity}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="rf-btn rf-btn-soft"
          onClick={onReset}
          disabled={isLoading}
        >
          <Icon name="restart_alt" size={16} />
          <span>Clear Filters</span>
        </button>
      </div>

      <div className="rf-search-main-row" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-keyword">
            Keyword
          </label>
          <input
            id="filter-keyword"
            className="rf-input-box"
            type="text"
            value={values.query || ''}
            onChange={(e) => onChange('query', e.target.value)}
            placeholder="e.g. semi-furnished, balcony"
          />
        </div>
        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-city">
            City
          </label>
          <input
            id="filter-city"
            className="rf-input-box"
            type="text"
            value={values.city || ''}
            onChange={(e) => onChange('city', e.target.value)}
            placeholder="e.g. Bengaluru, Pune"
          />
        </div>
        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-area">
            Area
          </label>
          <input
            id="filter-area"
            className="rf-input-box"
            type="text"
            value={values.area || ''}
            onChange={(e) => onChange('area', e.target.value)}
            placeholder="e.g. BTM Layout, Kothrud"
          />
        </div>
        <div className="rf-field">
          <label className="rf-label" htmlFor="filter-pincode">
            Pincode
          </label>
          <input
            id="filter-pincode"
            className="rf-input-box"
            type="text"
            value={values.pincode || ''}
            onChange={(e) => onChange('pincode', e.target.value)}
            placeholder="e.g. 560076"
          />
        </div>
      </div>
    </form>
  );
}
