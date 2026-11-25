import serverConfig from '../config/serverConfig.js';

/**
 * Mock adapter for isolated testing and development only.
 * Clearly identified per Task 8 requirements.
 */
export const mockSearchAdapter = {
  name: 'MOCK_SEARCH_ADAPTER',
  async executeSearch(searchRequest) {
    const startTime = Date.now();
    const query = searchRequest.query || '';
    const filters = searchRequest.filters || {};

    // Mock response following the exact E3/E4 contract
    const mockItems = [
      {
        property_id: 1,
        owner_id: 1,
        location_id: 1,
        property_type: filters.property_type || 'Rental House',
        bhk_room_type: filters.bhk_room_type || '1 BHK',
        rent: 12000,
        location: '5th Main, BTM Layout 2nd Stage',
        description: 'Mock listing for search interface testing',
        location_details: {
          location_id: 1,
          area: filters.area || 'BTM Layout',
          city: filters.city || 'Bengaluru',
          pincode: '560076'
        },
        relevance_score: 0.95
      }
    ];

    return {
      query,
      total_results: mockItems.length,
      page: searchRequest.pagination?.page || 1,
      limit: searchRequest.pagination?.limit || 20,
      engine_source: 'MOCK_ADAPTER_TEST_ONLY',
      execution_time_ms: Date.now() - startTime,
      items: mockItems
    };
  }
};

let activeSearchAdapter = null;

/**
 * Allows registering a custom or mock search adapter.
 */
export function setSearchAdapter(adapter) {
  activeSearchAdapter = adapter;
}

export function resetSearchAdapter() {
  activeSearchAdapter = null;
}

/**
 * Dispatches a validated search request to the downstream engine (E3 -> E4 -> E1).
 *
 * If E3/E4 are not yet connected and mock mode is not enabled,
 * throws an ENGINE_UNAVAILABLE error with code 503.
 *
 * @param {Object} searchRequest - Standard search request payload
 * @returns {Promise<Object>} Formatted search results
 */
export async function executeSearch(searchRequest) {
  // If a test adapter is explicitly registered, use it
  if (activeSearchAdapter) {
    return activeSearchAdapter.executeSearch(searchRequest);
  }

  // If mock mode is explicitly enabled via environment, use mock adapter
  if (serverConfig.enableSearchMock) {
    return mockSearchAdapter.executeSearch(searchRequest);
  }

  // In live mode without connected E3/E4, return engine unavailable
  const error = new Error(
    'Downstream search engine (E3 Multiprocess Search Engine) is not yet connected. E3 IPC approval and implementation are pending in Step 6.'
  );
  error.code = 'ENGINE_UNAVAILABLE';
  error.details = {
    pending_engine: 'E3_Multiprocess_Search',
    owner: 'Kempanna',
    ipc_status: 'PENDING_APPROVAL'
  };
  throw error;
}
