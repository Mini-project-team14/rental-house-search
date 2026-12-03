import Icon from './Icon.jsx';
import { PROPERTY_TYPE_OPTIONS } from '../utils/searchValidation.js';

const MODE_TABS = [
  { label: 'All Stays', icon: 'apps', type: '' },
  { label: 'Rental House', icon: 'cottage', type: 'Rental House' },
  { label: 'Girls PG', icon: 'woman', type: 'Girls PG' },
  { label: 'Boys PG', icon: 'man', type: 'Boys PG' },
  { label: 'All PGs', icon: 'group', type: 'PG' }
];

const QUICK_CHIPS = [
  { label: '1 BHK', apply: (v) => ({ bhk_room_type: v.bhk_room_type === '1 BHK' ? '' : '1 BHK' }), active: (v) => v.bhk_room_type === '1 BHK' },
  { label: '2 BHK', apply: (v) => ({ bhk_room_type: v.bhk_room_type === '2 BHK' ? '' : '2 BHK' }), active: (v) => v.bhk_room_type === '2 BHK' },
  { label: 'Single Sharing', apply: (v) => ({ bhk_room_type: v.bhk_room_type === 'Single Sharing' ? '' : 'Single Sharing' }), active: (v) => v.bhk_room_type === 'Single Sharing' },
  { label: 'Double Sharing', apply: (v) => ({ bhk_room_type: v.bhk_room_type === 'Double Sharing' ? '' : 'Double Sharing' }), active: (v) => v.bhk_room_type === 'Double Sharing' },
  { label: 'Wi-Fi', apply: (v) => toggleAmenity(v.amenities, 'Wi-Fi'), active: (v) => hasAmenity(v.amenities, 'Wi-Fi') },
  { label: 'Parking', apply: (v) => toggleAmenity(v.amenities, 'Parking'), active: (v) => hasAmenity(v.amenities, 'Parking') },
  { label: 'Meals Included', apply: (v) => toggleAmenity(v.amenities, 'Meals Included'), active: (v) => hasAmenity(v.amenities, 'Meals Included') },
  { label: 'Power Backup', apply: (v) => toggleAmenity(v.amenities, 'Power Backup'), active: (v) => hasAmenity(v.amenities, 'Power Backup') }
];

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

export default function SearchBar({
  values,
  errors = {},
  onChange,
  onBatchChange,
  onSubmit,
  isLoading = false
}) {
  return (
    <div className="rf-hero-search-wrap">
      <div className="rf-hero-mode-tabs" role="tablist" aria-label="Stay category">
        {MODE_TABS.map((tab) => {
          const isActive = (values.property_type || '') === tab.type;
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`rf-hero-mode-btn${isActive ? ' active' : ''}`}
              onClick={() => onChange('property_type', tab.type)}
            >
              <Icon name={tab.icon} size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form className="rf-hero-search-card" onSubmit={onSubmit} noValidate>
        <div className="rf-hero-search-grid">
          <div className="rf-field">
            <label className="rf-label" htmlFor="hero-location">
              <Icon name="location_on" size={16} />
              <span>Location, City or Keyword</span>
            </label>
            <div className="rf-input-wrap">
              <input
                id="hero-location"
                className="rf-input"
                type="text"
                value={values.location || ''}
                onChange={(e) => onChange('location', e.target.value)}
                placeholder="e.g. Bengaluru, BTM Layout, Kothrud, Pune"
              />
            </div>
          </div>

          <div className="rf-field">
            <label className="rf-label" htmlFor="hero-prop-type">
              <Icon name="apartment" size={16} />
              <span>Property Type</span>
            </label>
            <div className="rf-input-wrap">
              <select
                id="hero-prop-type"
                className="rf-select"
                value={values.property_type || ''}
                onChange={(e) => onChange('property_type', e.target.value)}
              >
                <option value="">All Types</option>
                {PROPERTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rf-rent-pair">
            <div className="rf-field">
              <label className="rf-label" htmlFor="hero-min-rent">
                <Icon name="currency_rupee" size={16} />
                <span>Min Rent</span>
              </label>
              <div className="rf-input-wrap">
                <input
                  id="hero-min-rent"
                  className="rf-input"
                  type="number"
                  min="0"
                  value={values.min_rent ?? ''}
                  onChange={(e) => onChange('min_rent', e.target.value)}
                  placeholder="Any"
                />
              </div>
            </div>

            <div className="rf-field">
              <label className="rf-label" htmlFor="hero-max-rent">
                <Icon name="payments" size={16} />
                <span>Max Rent</span>
              </label>
              <div className="rf-input-wrap">
                <input
                  id="hero-max-rent"
                  className="rf-input"
                  type="number"
                  min="0"
                  value={values.max_rent ?? ''}
                  onChange={(e) => onChange('max_rent', e.target.value)}
                  placeholder="Any"
                />
              </div>
            </div>
          </div>
        </div>

        {errors.min_rent ? <p className="rf-field-error">{errors.min_rent}</p> : null}
        {errors.max_rent ? <p className="rf-field-error">{errors.max_rent}</p> : null}
        {errors.rent_range ? <p className="rf-field-error">{errors.rent_range}</p> : null}

        <div className="rf-hero-search-bottom">
          <div className="rf-quick-chips" role="group" aria-label="Quick Filters">
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--rf-on-variant)' }}>
              Quick Filters:
            </span>
            {QUICK_CHIPS.map((chip) => {
              const isActive = chip.active(values);
              return (
                <button
                  key={chip.label}
                  type="button"
                  className={`rf-chip${isActive ? ' active' : ''}`}
                  onClick={() => onBatchChange(chip.apply(values))}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <button type="submit" className="rf-btn rf-btn-secondary" disabled={isLoading}>
            <Icon name="search" size={19} />
            <span>{isLoading ? 'Searching...' : 'Search Properties'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
