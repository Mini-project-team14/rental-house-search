import { indexPropertiesById } from '../algorithms/hashTable.js';
import { sortProperties } from '../algorithms/quickSort.js';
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
 * Runs validation, filtering, hash-table deduplication, and optional Quick Sort.
 */
export async function searchProperties(rawCriteria = {}, options = {}) {
  const startTime = Date.now();
  const validated = validateSearchCriteria(rawCriteria);
  const provider = options.dataProvider ?? defaultPropertyDataProvider;

  if (!provider || typeof provider.getProperties !== 'function') {
    throw new TypeError('A valid dataProvider with getProperties() is required.');
  }

  const properties = await provider.getProperties();
  const filteredProperties = applyPropertyFilters(properties, validated);

  const { hashTable, uniqueProperties } = indexPropertiesById(filteredProperties);

  const orderedProperties = validated.sort
    ? sortProperties(uniqueProperties, {
        sortBy: validated.sort.by,
        order: validated.sort.order
      })
    : uniqueProperties;

  let items = orderedProperties;
  let page = 1;
  let limit = orderedProperties.length;

  if (validated.pagination) {
    page = validated.pagination.page;
    limit = validated.pagination.limit;
    const offset = (page - 1) * limit;
    items = orderedProperties.slice(offset, offset + limit);
  }

  return {
    query: validated.query,
    filters_applied: summarizeAppliedFilters(validated.filters),
    sort_applied: validated.sort ?? null,
    total_results: orderedProperties.length,
    page,
    limit,
    engine_source: 'E4_Search_and_Ranking',
    data_source: provider.name || 'UNKNOWN_DATA_PROVIDER',
    dsa_metadata: {
      hash_table_size: hashTable.size(),
      hash_collisions: hashTable.getStats().collisions,
      sorting_algorithm: validated.sort ? 'QUICK_SORT' : null
    },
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
