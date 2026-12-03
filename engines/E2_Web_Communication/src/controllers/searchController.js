import * as searchService from '../services/searchService.js';
import { successResponse } from '../utils/responseFormatter.js';

/**
 * Controller for search requests.
 * Routes requests to downstream engine (E3 Multiprocess Search Engine -> E4 Search and Ranking).
 */

/**
 * GET or POST /api/search
 * Executes search query based on validated parameters.
 */
export async function search(req, res, next) {
  try {
    const searchParams = req.searchParams || {};

    const searchRequest = {
      query: searchParams.query || '',
      filters: {
        property_type: searchParams.property_type || undefined,
        bhk_room_type: searchParams.bhk_room_type || undefined,
        furnishing: searchParams.furnishing || undefined,
        preferred_for: searchParams.preferred_for || undefined,
        city: searchParams.city || undefined,
        area: searchParams.area || undefined,
        pincode: searchParams.pincode || undefined,
        location: searchParams.location || undefined,
        amenities: searchParams.amenities,
        min_rent: searchParams.min_rent,
        max_rent: searchParams.max_rent
      },
      sort: searchParams.sort || (
        searchParams.sort_by
          ? { by: searchParams.sort_by, order: searchParams.sort_order || 'asc' }
          : undefined
      ),
      pagination: {
        page: searchParams.page ?? 1,
        limit: searchParams.limit ?? 20
      }
    };

    if (searchParams.__test_fault) {
      searchRequest.__test_fault = searchParams.__test_fault;
    }

    const searchResult = await searchService.executeSearch(searchRequest);
    return successResponse(res, searchResult, 'Search executed successfully.');
  } catch (error) {
    next(error);
  }
}
