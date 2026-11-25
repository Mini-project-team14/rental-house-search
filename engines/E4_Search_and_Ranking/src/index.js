export {
  createSearchEngine,
  executeSearchTask,
  searchProperties
} from './search/searchService.js';

export {
  applyPropertyFilters,
  matchesAmenities,
  matchesBhkRoomType,
  matchesKeyword,
  matchesLocation,
  matchesPropertyType,
  matchesRentRange
} from './search/filterService.js';

export {
  SearchValidationError,
  validateSearchCriteria
} from './search/searchValidator.js';

export {
  DataProviderError,
  createE1PropertyDataProvider,
  createFixturePropertyDataProvider,
  defaultPropertyDataProvider
} from './interfaces/propertyDataProvider.js';

export {
  PropertyHashTable,
  indexPropertiesById
} from './algorithms/hashTable.js';

export {
  ALLOWED_SORT_FIELDS,
  ALLOWED_SORT_ORDERS,
  quickSort,
  sortProperties
} from './algorithms/quickSort.js';
