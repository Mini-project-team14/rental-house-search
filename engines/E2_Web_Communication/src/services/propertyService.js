/**
 * E2 Property Service Adapter
 *
 * Responsibilities:
 * - Delegates all property data retrieval and modification to the approved E1
 *   (Persistent Index Management Engine) service interface.
 * - Does NOT execute raw SQL queries or maintain a database connection directly.
 * - Adheres strictly to the architectural boundary: E2 routes & communicates, E1 persists.
 */
import * as e1PropertyService from '../../../E1_Persistent_Index_Management/src/services/propertyService.js';

let serviceImpl = e1PropertyService;

/**
 * Allows swapping the implementation (e.g. for isolated unit testing with mocks).
 */
export function setPropertyServiceImpl(impl) {
  serviceImpl = impl || e1PropertyService;
}

export function resetPropertyServiceImpl() {
  serviceImpl = e1PropertyService;
}

/**
 * Retrieve all properties with joined owner, location, images, and amenities.
 */
export async function getAllProperties() {
  return serviceImpl.getAllProperties();
}

/**
 * Retrieve a single property by its ID.
 */
export async function getPropertyById(propertyId) {
  return serviceImpl.getPropertyById(propertyId);
}

/**
 * Retrieve all properties owned by a specific property owner.
 */
export async function getPropertiesByOwner(ownerId) {
  return serviceImpl.getPropertiesByOwner(ownerId);
}

/**
 * Create a new property listing with optional images and amenities.
 */
export async function createProperty(propertyData) {
  return serviceImpl.createProperty(propertyData);
}

/**
 * Update an existing property listing.
 */
export async function updateProperty(propertyId, updateData) {
  return serviceImpl.updateProperty(propertyId, updateData);
}

/**
 * Delete a property listing (respecting foreign-key constraints).
 */
export async function deleteProperty(propertyId) {
  return serviceImpl.deleteProperty(propertyId);
}

/**
 * Attach one or more images to an existing property.
 */
export async function addPropertyImages(propertyId, images) {
  return serviceImpl.addPropertyImages(propertyId, images);
}

/**
 * Attach one or more amenities to an existing property.
 */
export async function addPropertyAmenities(propertyId, amenityIds) {
  return serviceImpl.addPropertyAmenities(propertyId, amenityIds);
}
