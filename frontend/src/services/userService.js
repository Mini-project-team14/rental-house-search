import { ApiClientError, getApiBaseUrl, requestJson } from './searchService.js';

/**
 * Calls E2 POST /api/users/login (email + role lookup in TENANT or OWNER).
 */
export async function loginUserApi({ email, role }, { signal, baseUrl, fetchImpl } = {}) {
  if (!email || typeof email !== 'string' || !email.trim()) {
    throw new ApiClientError('Please enter your registered email address.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  const payload = { email: email.trim() };
  if (role) {
    payload.role = String(role).toUpperCase();
  }

  return requestJson(
    `${apiRoot}/api/users/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal
    },
    fetchImpl
  );
}

/**
 * Calls E2 POST /api/users/logout.
 */
export async function logoutUserApi({ signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(
    `${apiRoot}/api/users/logout`,
    {
      method: 'POST',
      signal
    },
    fetchImpl
  );
}

/**
 * Calls E2 POST /api/users/tenants.
 */
export async function registerTenantApi({ tenant_name, email, phone }, { signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(
    `${apiRoot}/api/users/tenants`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenant_name, email, phone }),
      signal
    },
    fetchImpl
  );
}

/**
 * Calls E2 GET /api/users/tenants/:id.
 */
export async function getTenantByIdApi(tenantId, { signal, baseUrl, fetchImpl } = {}) {
  const id = Number(tenantId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiClientError('Invalid tenant ID.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(`${apiRoot}/api/users/tenants/${id}`, { method: 'GET', signal }, fetchImpl);
}

/**
 * Calls E2 POST /api/users/owners.
 */
export async function registerOwnerApi(
  { owner_name, email, phone, contact_information },
  { signal, baseUrl, fetchImpl } = {}
) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  const payload = { owner_name, email, phone };
  if (contact_information) {
    payload.contact_information = contact_information;
  }
  return requestJson(
    `${apiRoot}/api/users/owners`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal
    },
    fetchImpl
  );
}

/**
 * Calls E2 GET /api/users/owners/:id.
 */
export async function getOwnerByIdApi(ownerId, { signal, baseUrl, fetchImpl } = {}) {
  const id = Number(ownerId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiClientError('Invalid owner ID.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(`${apiRoot}/api/users/owners/${id}`, { method: 'GET', signal }, fetchImpl);
}
