import Icon from './Icon.jsx';

const CATEGORY_OPTIONS = [
  { value: 'All', label: 'All Properties' },
  { value: 'Rental House', label: 'Rental House' },
  { value: 'Apartment', label: 'Apartment' },
  { value: 'PG', label: 'PG' }
];

function parseTokens(raw) {
  if (!raw) return [];
  return String(raw)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function hasQueryToken(raw, token) {
  const target = token.toLowerCase();
  return parseTokens(raw).some((t) => t.toLowerCase() === target);
}

function addQueryToken(raw, token) {
  const tokens = parseTokens(raw);
  if (tokens.some((t) => t.toLowerCase() === token.toLowerCase())) {
    return tokens.join(' ');
  }
  return [...tokens, token].join(' ');
}

function removeQueryToken(raw, token) {
  const target = token.toLowerCase();
  return parseTokens(raw)
    .filter((t) => t.toLowerCase() !== target)
    .join(' ');
}

function toggleQueryToken(raw, token) {
  return {
    query: hasQueryToken(raw, token)
      ? removeQueryToken(raw, token)
      : addQueryToken(raw, token)
  };
}

function parseAmenities(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function hasAmenity(raw, target) {
  return parseAmenities(raw).some((a) => a.toLowerCase() === target.toLowerCase());
}

function toggleAmenity(raw, target) {
  const list = parseAmenities(raw);
  const exists = list.some((a) => a.toLowerCase() === target.toLowerCase());
  const next = exists
    ? list.filter((a) => a.toLowerCase() !== target.toLowerCase())
    : [...list, target];
  return { amenities: next.join(', ') };
}

const QUICK_CHIPS = [
  {
    label: '2 BHK',
    apply: (v) => ({ bhk_room_type: v.bhk_room_type === '2 BHK' ? '' : '2 BHK' }),
    active: (v) => v.bhk_room_type === '2 BHK'
  },
  {
    label: '1 BHK',
    apply: (v) => ({ bhk_room_type: v.bhk_room_type === '1 BHK' ? '' : '1 BHK' }),
    active: (v) => v.bhk_room_type === '1 BHK'
  },
  {
    label: 'Family',
    apply: (v) => toggleQueryToken(v.query, 'Family'),
    active: (v) => hasQueryToken(v.query, 'Family')
  },
  {
    label: 'Bachelor',
    apply: (v) => toggleQueryToken(v.query, 'Bachelor'),
    active: (v) => hasQueryToken(v.query, 'Bachelor')
  },
  {
    label: 'Double Sharing',
    apply: (v) => ({
      bhk_room_type: v.bhk_room_type === 'Double Sharing' ? '' : 'Double Sharing'
    }),
    active: (v) => v.bhk_room_type === 'Double Sharing'
  },
  {
    label: 'Wi-Fi',
    apply: (v) => toggleAmenity(v.amenities, 'Wi-Fi'),
    active: (v) => hasAmenity(v.amenities, 'Wi-Fi')
  },
  {
    label: 'Parking',
    apply: (v) => toggleAmenity(v.amenities, 'Parking'),
    active: (v) => hasAmenity(v.amenities, 'Parking')
  }
];

function getSelectedCategory(values) {
  if (values.property_type === 'PG') return 'PG';
  if (values.property_type === 'Rental House') return 'Rental House';
  if (!values.property_type && hasQueryToken(values.query, 'Apartment')) return 'Apartment';
  return 'All';
}

export default function SearchBar({
  values,
  errors = {},
  onChange,
  onBatchChange,
  onSubmit,
  isLoading = false
}) {
  const selectedCategory = getSelectedCategory(values);

  const handleCategoryChange = (nextCategory) => {
    const cleanQuery = removeQueryToken(values.query, 'Apartment');
    if (nextCategory === 'All') {
      onBatchChange({ property_type: '', query: cleanQuery });
    } else if (nextCategory === 'Apartment') {
      onBatchChange({ property_type: '', query: addQueryToken(cleanQuery, 'Apartment') });
    } else {
      onBatchChange({ property_type: nextCategory, query: cleanQuery });
    }
  };

  return (
    <div className="rf-floating-search-wrap">
      <form className="rf-floating-search" onSubmit={onSubmit} noValidate>
        <div className="rf-floating-search-row">
          <div className="rf-fs-cell rf-fs-location">
            <label className="rf-fs-label" htmlFor="hero-location">
              Location / City
            </label>
            <div className="rf-fs-input-group">
              <Icon name="location_on" size={18} className="rf-fs-icon" />
              <input
                id="hero-location"
                className="rf-fs-input"
                type="text"
                value={values.location || ''}
                onChange={(e) => onChange('location', e.target.value)}
                placeholder="City, locality, or area..."
              />
            </div>
          </div>

          <div className="rf-fs-divider" aria-hidden="true" />

          <div className="rf-fs-cell rf-fs-category">
            <label className="rf-fs-label" htmlFor="hero-prop-type">
              Category
            </label>
            <div className="rf-fs-input-group">
              <Icon name="home_work" size={18} className="rf-fs-icon" />
              <select
                id="hero-prop-type"
                className="rf-fs-select"
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rf-fs-divider" aria-hidden="true" />

          <div className="rf-fs-cell rf-fs-budget">
            <label className="rf-fs-label" htmlFor="hero-min-rent">
              Min Rent (₹)
            </label>
            <div className="rf-fs-input-group">
              <Icon name="currency_rupee" size={16} className="rf-fs-icon" />
              <input
                id="hero-min-rent"
                className="rf-fs-input tabular-nums"
                type="number"
                min="0"
                value={values.min_rent ?? ''}
                onChange={(e) => onChange('min_rent', e.target.value)}
                placeholder="Min"
              />
            </div>
          </div>

          <div className="rf-fs-divider" aria-hidden="true" />

          <div className="rf-fs-cell rf-fs-budget">
            <label className="rf-fs-label" htmlFor="hero-max-rent">
              Max Rent (₹)
            </label>
            <div className="rf-fs-input-group">
              <Icon name="payments" size={16} className="rf-fs-icon" />
              <input
                id="hero-max-rent"
                className="rf-fs-input tabular-nums"
                type="number"
                min="0"
                value={values.max_rent ?? ''}
                onChange={(e) => onChange('max_rent', e.target.value)}
                placeholder="Max"
              />
            </div>
          </div>

          <div className="rf-fs-action">
            <button
              type="submit"
              className="rf-fs-submit-btn"
              disabled={isLoading}
            >
              <Icon name="search" size={19} />
              <span>{isLoading ? 'Searching...' : 'Search Properties'}</span>
            </button>
          </div>
        </div>

        {errors.min_rent || errors.max_rent || errors.rent_range ? (
          <div className="rf-fs-errors">
            {errors.min_rent ? <p className="rf-field-error">{errors.min_rent}</p> : null}
            {errors.max_rent ? <p className="rf-field-error">{errors.max_rent}</p> : null}
            {errors.rent_range ? <p className="rf-field-error">{errors.rent_range}</p> : null}
          </div>
        ) : null}

        <div className="rf-fs-chips-bar">
          <span className="rf-fs-chips-title">Quick Filters</span>
          <div className="rf-quick-chips" role="group" aria-label="Quick Filters">
            {QUICK_CHIPS.map((chip) => {
              const isActive = chip.active(values);
              return (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={isActive}
                  className={`rf-chip${isActive ? ' active' : ''}`}
                  onClick={() => onBatchChange(chip.apply(values))}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </div>
  );
}
