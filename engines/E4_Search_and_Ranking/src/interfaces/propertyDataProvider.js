/**
 * Property Data Provider Interface for E4.
 * Decouples search/filtering logic from PostgreSQL persistence (E1).
 */
import { getAllProperties as e1GetAllProperties } from '../../../E1_Persistent_Index_Management/src/services/propertyService.js';

export class DataProviderError extends Error {
  constructor(message, cause = null) {
    super(message);
    this.name = 'DataProviderError';
    this.code = 'DATA_PROVIDER_ERROR';
    this.cause = cause;
  }
}

/**
 * Creates a data provider backed by E1 or a custom async property-fetching function.
 */
export function createE1PropertyDataProvider(fetchAllFn = e1GetAllProperties) {
  if (typeof fetchAllFn !== 'function') {
    throw new TypeError('fetchAllFn must be a function.');
  }

  return {
    name: 'E1_PROPERTY_DATA_PROVIDER',
    async getProperties() {
      try {
        const records = await fetchAllFn();
        if (!Array.isArray(records)) {
          throw new DataProviderError('Property data provider returned a non-array dataset.');
        }
        return records;
      } catch (error) {
        if (error instanceof DataProviderError) {
          throw error;
        }
        throw new DataProviderError(
          `Failed to retrieve property records from data provider: ${error.message}`,
          error
        );
      }
    }
  };
}

/**
 * Creates an in-memory data provider for unit tests (returns shallow copies).
 */
export function createFixturePropertyDataProvider(fixtureRecords = []) {
  if (!Array.isArray(fixtureRecords)) {
    throw new TypeError('fixtureRecords must be an array.');
  }

  return {
    name: 'TEST_FIXTURE_DATA_PROVIDER',
    async getProperties() {
      return fixtureRecords.map((item) => ({ ...item }));
    }
  };
}

export const defaultPropertyDataProvider = createE1PropertyDataProvider();
