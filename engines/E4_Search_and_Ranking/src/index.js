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
