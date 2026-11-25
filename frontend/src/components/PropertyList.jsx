import Icon from './Icon.jsx';
import PropertyCard from './PropertyCard.jsx';

export default function PropertyList({
  items = [],
  savedIds = [],
  onToggleSave,
  onViewDetails,
  onContactOwner,
  onResetFilters,
  viewMode = 'grid',
  cols = 3
}) {
  if (!Array.isArray(items) || items.length === 0) {
    return (
      <div className="rf-status-card" role="status">
        <div className="rf-status-icon">
          <Icon name="travel_explore" size={30} />
        </div>
        <h3 style={{ margin: 0 }}>No properties found matching your search criteria.</h3>
        <p style={{ margin: 0, color: 'var(--rf-on-variant)', maxWidth: '46ch' }}>
          Try broadening your rent range or clearing selected location, property type, or amenity filters.
        </p>
        {onResetFilters ? (
          <button type="button" className="rf-btn rf-btn-secondary" onClick={onResetFilters}>
            Reset Filters
          </button>
        ) : null}
      </div>
    );
  }

  const gridClass =
    viewMode === 'list'
      ? 'rf-property-grid list-mode'
      : cols === 4
        ? 'rf-property-grid cols-4'
        : 'rf-property-grid';

  return (
    <div className={gridClass}>
      {items.map((property) => (
        <PropertyCard
          key={property.property_id}
          property={property}
          isSaved={savedIds.includes(property.property_id)}
          onToggleSave={onToggleSave}
          onViewDetails={onViewDetails}
          onContactOwner={onContactOwner}
          variant={viewMode === 'list' ? 'list' : 'grid'}
        />
      ))}
    </div>
  );
}
