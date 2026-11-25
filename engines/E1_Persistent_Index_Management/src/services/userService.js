import * as userRepository from '../repositories/userRepository.js';
import { DatabaseOperationError, NotFoundError } from './propertyService.js';
import { validatePositiveId } from '../validation/propertyValidation.js';

function mapUserDbError(error, fallbackMessage) {
  if (error instanceof NotFoundError || error instanceof DatabaseOperationError) {
    return error;
  }

  const pgCode = error?.code;
  if (pgCode === '23505') {
    return new DatabaseOperationError(
      fallbackMessage || `Duplicate unique record: ${error.detail || error.message}`,
      'DUPLICATE_VALUE',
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

export async function registerTenant(tenantData) {
  try {
    return await userRepository.insertTenant(tenantData);
  } catch (error) {
    throw mapUserDbError(
      error,
      `A tenant with email '${tenantData.email}' already exists.`
    );
  }
}

export async function getTenantById(tenantId) {
  const id = validatePositiveId(tenantId, 'tenant_id');
  try {
    const tenant = await userRepository.findTenantById(id);
    if (!tenant) {
      throw new NotFoundError(`Tenant with tenant_id=${id} not found.`);
    }
    return tenant;
  } catch (error) {
    throw mapUserDbError(error);
  }
}

export async function registerOwner(ownerData) {
  try {
    return await userRepository.insertOwner(ownerData);
  } catch (error) {
    throw mapUserDbError(
      error,
      `A property owner with email '${ownerData.email}' already exists.`
    );
  }
}

export async function getOwnerById(ownerId) {
  const id = validatePositiveId(ownerId, 'owner_id');
  try {
    const owner = await userRepository.findOwnerById(id);
    if (!owner) {
      throw new NotFoundError(`Property owner with owner_id=${id} not found.`);
    }
    return owner;
  } catch (error) {
    throw mapUserDbError(error);
  }
}

export async function authenticateUser({ email, role }) {
  try {
    const normalizedRole = role ? role.toUpperCase() : null;

    if (!normalizedRole || normalizedRole === 'TENANT') {
      const tenant = await userRepository.findTenantByEmail(email);
      if (tenant) {
        return tenant;
      }
    }

    if (!normalizedRole || normalizedRole === 'OWNER') {
      const owner = await userRepository.findOwnerByEmail(email);
      if (owner) {
        return owner;
      }
    }

    throw new NotFoundError(`No registered user found with email '${email}'.`);
  } catch (error) {
    throw mapUserDbError(error);
  }
}
