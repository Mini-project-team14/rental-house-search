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
    const page = Number(req.query.page || req.body?.page || 1);
    const limit = Number(req.query.limit || req.body?.limit || 20);

    const searchRequest = {
      query: searchParams.query || '',
      filters: {
        property_type: searchParams.property_type || undefined,
        bhk_room_type: searchParams.bhk_room_type || undefined,
        city: searchParams.city || undefined,
        area: searchParams.area || undefined,
        min_rent: searchParams.min_rent,
        max_rent: searchParams.max_rent
      },
      pagination: {
        page: page > 0 ? page : 1,
        limit: limit > 0 && limit <= 100 ? limit : 20
      }
    };

    const searchResult = await searchService.executeSearch(searchRequest);
    return successResponse(res, searchResult, 'Search executed successfully.');
  } catch (error) {
    next(error);
  }
}
