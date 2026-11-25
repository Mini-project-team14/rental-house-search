import * as propertyService from '../services/propertyService.js';
import { successResponse } from '../utils/responseFormatter.js';

/**
 * Controller for property listing operations.
 * Delegates all persistence logic to E1 service layer.
 */

/**
 * GET /api/properties
 * Retrieve all properties or filter by owner_id if query parameter is provided.
 */
export async function getProperties(req, res, next) {
  try {
    const ownerId = req.query.owner_id ? Number(req.query.owner_id) : null;
    let properties;

    if (ownerId) {
      properties = await propertyService.getPropertiesByOwner(ownerId);
    } else {
      properties = await propertyService.getAllProperties();
    }

    return successResponse(
      res,
      properties,
      `Retrieved ${properties.length} property record(s) successfully.`
    );
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/properties/:id
 * Retrieve a single property by its ID.
 */
export async function getPropertyById(req, res, next) {
  try {
    const property = await propertyService.getPropertyById(req.params.id);
    return successResponse(res, property, 'Property retrieved successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/properties
 * Create a new property listing with optional images and amenities.
 */
export async function createProperty(req, res, next) {
  try {
    const newProperty = await propertyService.createProperty(req.body);
    return successResponse(res, newProperty, 'Property created successfully.', 201);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/properties/:id
 * Partially or fully update an existing property listing.
 */
export async function updateProperty(req, res, next) {
  try {
    const updated = await propertyService.updateProperty(req.params.id, req.body);
    return successResponse(res, updated, 'Property updated successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/properties/:id
 * Delete a property listing (rejects if dependent conversations exist).
 */
export async function deleteProperty(req, res, next) {
  try {
    const result = await propertyService.deleteProperty(req.params.id);
    return successResponse(res, result, 'Property deleted successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/properties/:id/images
 * Attach images to an existing property.
 */
export async function addPropertyImages(req, res, next) {
  try {
    const addedImages = await propertyService.addPropertyImages(req.params.id, req.body.images);
    return successResponse(res, addedImages, 'Property images added successfully.', 201);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/properties/:id/amenities
 * Attach amenities to an existing property.
 */
export async function addPropertyAmenities(req, res, next) {
  try {
    const linkedAmenities = await propertyService.addPropertyAmenities(req.params.id, req.body.amenity_ids);
    return successResponse(res, linkedAmenities, 'Property amenities linked successfully.', 201);
  } catch (error) {
    next(error);
  }
}
