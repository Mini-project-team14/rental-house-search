import * as userService from '../services/userService.js';
import { successResponse } from '../utils/responseFormatter.js';

/**
 * Controller for tenant and property owner operations.
 * Communicates with approved E1 database user entities.
 */

/**
 * POST /api/users/tenants
 * Register a new tenant.
 */
export async function registerTenant(req, res, next) {
  try {
    const tenant = await userService.registerTenant(req.body);
    return successResponse(res, tenant, 'Tenant registered successfully.', 201);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users/tenants/:id
 * Retrieve tenant profile by tenant_id.
 */
export async function getTenantById(req, res, next) {
  try {
    const tenant = await userService.getTenantById(req.params.id);
    return successResponse(res, tenant, 'Tenant profile retrieved successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users/owners
 * Register a new property owner.
 */
export async function registerOwner(req, res, next) {
  try {
    const owner = await userService.registerOwner(req.body);
    return successResponse(res, owner, 'Property owner registered successfully.', 201);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users/owners/:id
 * Retrieve property owner profile by owner_id.
 */
export async function getOwnerById(req, res, next) {
  try {
    const owner = await userService.getOwnerById(req.params.id);
    return successResponse(res, owner, 'Owner profile retrieved successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users/login
 * Identify/authenticate user by registered email and optional role.
 * Does not expose passwords or invent fake credential columns.
 */
export async function login(req, res, next) {
  try {
    const { email, role } = req.body;
    const user = await userService.authenticateUser({ email, role });
    return successResponse(res, user, 'User authenticated successfully.');
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users/logout
 * Stateless logout acknowledgement (stateful token/session storage is pending approval).
 */
export function logout(_req, res) {
  return successResponse(
    res,
    { logged_out: true, session_mode: 'STATELESS_PENDING_APPROVAL' },
    'Logout acknowledged.'
  );
}
