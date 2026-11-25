import { defaultPropertyDataProvider } from '../interfaces/propertyDataProvider.js';
import { applyPropertyFilters } from './filterService.js';
import { validateSearchCriteria } from './searchValidator.js';

function summarizeAppliedFilters(filters) {
  const summary = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) {
      summary[key] = value;
    }
  }
  return summary;
}

/**
 * Executes validated search and filtering over property records from the configured data provider.
 *
 * Step 6 scope: Basic search & filtering only (no Quick Sort, Hash Table, or weighted ranking).
 */
export async function searchProperties(rawCriteria = {}, options = {}) {
  const startTime = Date.now();
  const validated = validateSearchCriteria(rawCriteria);
  const provider = options.dataProvider ?? defaultPropertyDataProvider;

  if (!provider || typeof provider.getProperties !== 'function') {
    throw new TypeError('A valid dataProvider with getProperties() is required.');
  }

  const properties = await provider.getProperties();
  const matchedProperties = applyPropertyFilters(properties, validated);

  let items = matchedProperties;
  let page = 1;
  let limit = matchedProperties.length;

  if (validated.pagination) {
    page = validated.pagination.page;
    limit = validated.pagination.limit;
    const offset = (page - 1) * limit;
    items = matchedProperties.slice(offset, offset + limit);
  }

  return {
    query: validated.query,
    filters_applied: summarizeAppliedFilters(validated.filters),
    total_results: matchedProperties.length,
    page,
    limit,
    engine_source: 'E4_Search_and_Ranking',
    data_source: provider.name || 'UNKNOWN_DATA_PROVIDER',
    execution_time_ms: Date.now() - startTime,
    items
  };
}

/**
 * Callable interface entry point intended for E3 Multiprocess Search Engine coordination.
 */
export async function executeSearchTask(searchRequest = {}, options = {}) {
  return searchProperties(searchRequest, options);
}

/**
 * Creates a pre-configured E4 search engine instance bound to a specific data provider.
 */
export function createSearchEngine({ dataProvider = defaultPropertyDataProvider } = {}) {
  return {
    searchProperties: (criteria) => searchProperties(criteria, { dataProvider }),
    executeSearchTask: (request) => executeSearchTask(request, { dataProvider })
  };
}
