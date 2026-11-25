import PropertyCard from './PropertyCard.jsx';

export default function PropertyList({ items = [], onViewDetails, onResetFilters }) {
  if (!Array.isArray(items) || items.length === 0) {
    return (
      <div className="status-box" role="status">
        <p>No properties found matching your search criteria.</p>
        {onResetFilters ? (
          <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
            Clear Search Filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="property-grid">
      {items.map((property) => (
        <PropertyCard
          key={property.property_id}
          property={property}
          onViewDetails={onViewDetails}
        />
      ))}
    </div>
  );
}
