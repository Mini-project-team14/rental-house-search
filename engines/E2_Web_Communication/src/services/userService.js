/**
 * E2 User Service Adapter
 *
 * Delegates all tenant and property_owner persistence operations to E1
 * (Persistent Index Management Engine) without executing raw SQL inside E2.
 *
 * IMPORTANT ARCHITECTURAL NOTE:
 * The approved Step 2 ER schema does not contain password_hash or session columns
 * in tenant or property_owner. Email/role lookup is used pending schema approval.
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
