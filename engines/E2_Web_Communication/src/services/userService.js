/**
 * E2 User Service Adapter
 * Delegates tenant and property_owner persistence operations to E1.
 * Uses email and role lookup because tenant/owner tables do not store password columns.
 */
import * as e1UserService from '../../../E1_Persistent_Index_Management/src/services/userService.js';

let customImpl = null;

export function setUserServiceImpl(impl) {
  customImpl = impl;
}

export function resetUserServiceImpl() {
  customImpl = null;
}

export async function registerTenant(tenantData) {
  const impl = customImpl?.registerTenant ? customImpl : e1UserService;
  return impl.registerTenant(tenantData);
}

export async function getTenantById(tenantId) {
  const impl = customImpl?.getTenantById ? customImpl : e1UserService;
  return impl.getTenantById(tenantId);
}

export async function registerOwner(ownerData) {
  const impl = customImpl?.registerOwner ? customImpl : e1UserService;
  return impl.registerOwner(ownerData);
}

export async function getOwnerById(ownerId) {
  const impl = customImpl?.getOwnerById ? customImpl : e1UserService;
  return impl.getOwnerById(ownerId);
}

export async function authenticateUser({ email, role }) {
  const impl = customImpl?.authenticateUser ? customImpl : e1UserService;
  return impl.authenticateUser({ email, role });
}
