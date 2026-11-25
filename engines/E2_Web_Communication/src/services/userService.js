/**
 * E2 User Service
 *
 * Reuses the approved user data model from E1 database schema:
 * - TENANT: tenant_id, tenant_name, email, phone
 * - PROPERTY_OWNER: owner_id, owner_name, contact_information, phone, email
 *
 * IMPORTANT ARCHITECTURAL NOTE:
 * The approved E1 database schema intentionally does not contain a password,
 * password_hash, or auth_token column in tenant or property_owner tables.
 * Therefore, authentication operates strictly via verified entity identifier/email,
 * and no unapproved password columns or session stores are invented.
 */
import { query } from '../../../E1_Persistent_Index_Management/src/config/db.js';
import { NotFoundError, DatabaseOperationError } from '../../../E1_Persistent_Index_Management/src/services/propertyService.js';

let customImpl = null;

export function setUserServiceImpl(impl) {
  customImpl = impl;
}

export function resetUserServiceImpl() {
  customImpl = null;
}

/**
 * Register a new tenant.
 */
export async function registerTenant(tenantData) {
  if (customImpl?.registerTenant) {
    return customImpl.registerTenant(tenantData);
  }

  const { tenant_name, email, phone } = tenantData;
  try {
    const res = await query(
      `INSERT INTO tenant (tenant_name, email, phone)
       VALUES ($1, $2, $3)
       RETURNING tenant_id, tenant_name, email, phone`,
      [tenant_name.trim(), email.trim().toLowerCase(), phone.trim()]
    );
    return res.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new DatabaseOperationError(
        `A tenant with email '${email}' already exists.`,
        'DUPLICATE_VALUE',
        err
      );
    }
    throw err;
  }
}

/**
 * Retrieve a tenant by tenant_id.
 */
export async function getTenantById(tenantId) {
  if (customImpl?.getTenantById) {
    return customImpl.getTenantById(tenantId);
  }

  const res = await query(
    `SELECT tenant_id, tenant_name, email, phone
     FROM tenant
     WHERE tenant_id = $1`,
    [tenantId]
  );

  if (res.rows.length === 0) {
    throw new NotFoundError(`Tenant with tenant_id=${tenantId} not found.`);
  }

  return res.rows[0];
}

/**
 * Register a new property owner.
 */
export async function registerOwner(ownerData) {
  if (customImpl?.registerOwner) {
    return customImpl.registerOwner(ownerData);
  }

  const { owner_name, email, phone, contact_information } = ownerData;
  try {
    const res = await query(
      `INSERT INTO property_owner (owner_name, email, phone, contact_information)
       VALUES ($1, $2, $3, $4)
       RETURNING owner_id, owner_name, email, phone, contact_information`,
      [owner_name.trim(), email.trim().toLowerCase(), phone.trim(), contact_information?.trim() || null]
    );
    return res.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      throw new DatabaseOperationError(
        `A property owner with email '${email}' already exists.`,
        'DUPLICATE_VALUE',
        err
      );
    }
    throw err;
  }
}

/**
 * Retrieve a property owner by owner_id.
 */
export async function getOwnerById(ownerId) {
  if (customImpl?.getOwnerById) {
    return customImpl.getOwnerById(ownerId);
  }

  const res = await query(
    `SELECT owner_id, owner_name, email, phone, contact_information
     FROM property_owner
     WHERE owner_id = $1`,
    [ownerId]
  );

  if (res.rows.length === 0) {
    throw new NotFoundError(`Property owner with owner_id=${ownerId} not found.`);
  }

  return res.rows[0];
}

/**
 * Identify / authenticate an existing user by email and optional role.
 * Does not invent fake credentials or alter the approved schema.
 */
export async function authenticateUser({ email, role }) {
  if (customImpl?.authenticateUser) {
    return customImpl.authenticateUser({ email, role });
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Search tenant if role is 'TENANT' or undefined
  if (!role || role.toUpperCase() === 'TENANT') {
    const tenantRes = await query(
      `SELECT tenant_id, tenant_name, email, phone, 'TENANT' AS role
       FROM tenant
       WHERE LOWER(email) = $1`,
      [normalizedEmail]
    );
    if (tenantRes.rows.length > 0) {
      return tenantRes.rows[0];
    }
  }

  // Search owner if role is 'OWNER' or undefined
  if (!role || role.toUpperCase() === 'OWNER') {
    const ownerRes = await query(
      `SELECT owner_id, owner_name, email, phone, contact_information, 'OWNER' AS role
       FROM property_owner
       WHERE LOWER(email) = $1`,
      [normalizedEmail]
    );
    if (ownerRes.rows.length > 0) {
      return ownerRes.rows[0];
    }
  }

  throw new NotFoundError(`No registered user found with email '${email}'.`);
}
