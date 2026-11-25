import { withTransaction } from '../config/db.js';
import * as propertyRepository from '../repositories/propertyRepository.js';
import {
  ValidationError,
  validateAmenityIdsInput,
  validateCreateProperty,
  validateImagesInput,
  validatePositiveId,
  validateUpdateProperty
} from '../validation/propertyValidation.js';

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
    this.code = 'NOT_FOUND';
  }
}

export class DatabaseOperationError extends Error {
  constructor(message, code = 'DATABASE_ERROR', cause = null) {
    super(message);
    this.name = 'DatabaseOperationError';
    this.code = code;
    this.cause = cause;
  }
}

/**
 * Translates PostgreSQL driver errors into clear application-level errors.
 */
function mapDatabaseError(error) {
  if (error instanceof ValidationError || error instanceof NotFoundError) {
    return error;
  }

  const pgCode = error?.code;
  if (pgCode === '23503' || pgCode === '23001') {
    return new DatabaseOperationError(
      `Foreign key constraint prevented the operation: ${error.detail || error.message}`,
      'FOREIGN_KEY_CONSTRAINT',
      error
    );
  }
  if (pgCode === '23505') {
    return new DatabaseOperationError(
      `Duplicate key or unique constraint violation: ${error.detail || error.message}`,
      'DUPLICATE_VALUE',
      error
    );
  }
  if (pgCode === '23514') {
    return new DatabaseOperationError(
      `Check constraint violation: ${error.message}`,
      'CHECK_CONSTRAINT',
      error
    );
  }
  if (
    pgCode === 'ECONNREFUSED' ||
    pgCode === 'ENOTFOUND' ||
    pgCode === '57P01' ||
    pgCode === '08001' ||
    pgCode === '08006'
  ) {
    return new DatabaseOperationError(
      'Database is currently unavailable. Please verify PostgreSQL connection.',
      'DATABASE_UNAVAILABLE',
      error
    );
  }

  return new DatabaseOperationError(
    error?.message || 'Unexpected database error occurred.',
    pgCode || 'DATABASE_ERROR',
    error
  );
}

/**
 * CREATE: Inserts a new property (and optional images/amenities) inside a transaction.
 */
export async function createProperty(propertyInput) {
  const validData = validateCreateProperty(propertyInput);

  try {
    return await withTransaction(async (client) => {
      const hasOwner = await propertyRepository.ownerExists(validData.owner_id, client);
      if (!hasOwner) {
        throw new NotFoundError(`Property owner with owner_id=${validData.owner_id} does not exist.`);
      }

      const hasLocation = await propertyRepository.locationExists(validData.location_id, client);
      if (!hasLocation) {
        throw new NotFoundError(`Location with location_id=${validData.location_id} does not exist.`);
      }

      const inserted = await propertyRepository.insertProperty(validData, client);

      for (const image of validData.images) {
        await propertyRepository.insertPropertyImage(inserted.property_id, image, client);
      }

      for (const amenityId of validData.amenity_ids) {
        await propertyRepository.linkPropertyAmenity(inserted.property_id, amenityId, client);
      }

      return propertyRepository.findPropertyById(inserted.property_id, client);
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * READ A: Retrieves a single property by ID with owner, location, images, and amenities.
 */
export async function getPropertyById(propertyId) {
  const id = validatePositiveId(propertyId, 'property_id');

  try {
    const property = await propertyRepository.findPropertyById(id);
    if (!property) {
      throw new NotFoundError(`Property with property_id=${id} was not found.`);
    }
    return property;
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * READ B: Retrieves all properties with joined owner, location, images, and amenities.
 */
export async function getAllProperties() {
  try {
    return await propertyRepository.findAllProperties();
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * READ B2: Retrieves ordered property IDs for multiprocess shard partitioning.
 */
export async function getAllPropertyIds() {
  try {
    return await propertyRepository.findAllPropertyIds();
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * READ B3: Retrieves properties matching an explicit list of property IDs.
 */
export async function getPropertiesByIds(propertyIds = []) {
  if (!Array.isArray(propertyIds)) {
    throw new ValidationError('propertyIds must be an array.');
  }
  const validIds = propertyIds.map((id) => validatePositiveId(id, 'property_id'));
  if (validIds.length === 0) {
    return [];
  }
  try {
    return await propertyRepository.findPropertiesByIds(validIds);
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * READ C: Retrieves all properties listed by a specific property owner.
 */
export async function getPropertiesByOwner(ownerId) {
  const id = validatePositiveId(ownerId, 'owner_id');

  try {
    const hasOwner = await propertyRepository.ownerExists(id);
    if (!hasOwner) {
      throw new NotFoundError(`Property owner with owner_id=${id} was not found.`);
    }
    return await propertyRepository.findPropertiesByOwner(id);
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * UPDATE: Updates only the requested fields of an existing property.
 */
export async function updateProperty(propertyId, updateInput) {
  const id = validatePositiveId(propertyId, 'property_id');
  const validUpdates = validateUpdateProperty(updateInput);

  try {
    return await withTransaction(async (client) => {
      const exists = await propertyRepository.propertyExists(id, client);
      if (!exists) {
        throw new NotFoundError(`Property with property_id=${id} was not found.`);
      }

      if (validUpdates.owner_id !== undefined) {
        const hasOwner = await propertyRepository.ownerExists(validUpdates.owner_id, client);
        if (!hasOwner) {
          throw new NotFoundError(
            `Property owner with owner_id=${validUpdates.owner_id} does not exist.`
          );
        }
      }

      if (validUpdates.location_id !== undefined) {
        const hasLocation = await propertyRepository.locationExists(validUpdates.location_id, client);
        if (!hasLocation) {
          throw new NotFoundError(
            `Location with location_id=${validUpdates.location_id} does not exist.`
          );
        }
      }

      await propertyRepository.updatePropertyById(id, validUpdates, client);
      return propertyRepository.findPropertyById(id, client);
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * DELETE: Deletes a property if permitted by PostgreSQL foreign-key constraints.
 * Never deletes owner, tenant, or conversation records automatically.
 */
export async function deleteProperty(propertyId) {
  const id = validatePositiveId(propertyId, 'property_id');

  try {
    const exists = await propertyRepository.propertyExists(id);
    if (!exists) {
      throw new NotFoundError(`Property with property_id=${id} was not found.`);
    }

    const conversationCount = await propertyRepository.countDependentConversations(id);
    if (conversationCount > 0) {
      throw new DatabaseOperationError(
        `Cannot delete property_id=${id}: ${conversationCount} dependent conversation record(s) reference this property (ON DELETE RESTRICT).`,
        'FOREIGN_KEY_CONSTRAINT'
      );
    }

    const deleted = await propertyRepository.deletePropertyById(id);
    return {
      deleted: true,
      property: deleted
    };
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * Associates one or more images with an existing property inside a transaction.
 */
export async function addPropertyImages(propertyId, images) {
  const id = validatePositiveId(propertyId, 'property_id');
  const validImages = validateImagesInput(images);
  if (validImages.length === 0) {
    throw new ValidationError('At least one image entry is required.');
  }

  try {
    return await withTransaction(async (client) => {
      const exists = await propertyRepository.propertyExists(id, client);
      if (!exists) {
        throw new NotFoundError(`Property with property_id=${id} was not found.`);
      }

      const created = [];
      for (const img of validImages) {
        created.push(await propertyRepository.insertPropertyImage(id, img, client));
      }
      return created;
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}

/**
 * Associates one or more amenities with an existing property inside a transaction.
 */
export async function addPropertyAmenities(propertyId, amenityIds) {
  const id = validatePositiveId(propertyId, 'property_id');
  const validAmenityIds = validateAmenityIdsInput(amenityIds);
  if (validAmenityIds.length === 0) {
    throw new ValidationError('At least one amenity_id is required.');
  }

  try {
    return await withTransaction(async (client) => {
      const exists = await propertyRepository.propertyExists(id, client);
      if (!exists) {
        throw new NotFoundError(`Property with property_id=${id} was not found.`);
      }

      const linked = [];
      for (const amenityId of validAmenityIds) {
        linked.push(await propertyRepository.linkPropertyAmenity(id, amenityId, client));
      }
      return linked;
    });
  } catch (error) {
    throw mapDatabaseError(error);
  }
}
