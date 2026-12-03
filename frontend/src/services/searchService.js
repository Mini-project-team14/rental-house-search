/**
 * Frontend Search Service
 * Connects to the backend REST API endpoints for property queries and CRUD operations.
 */

export class ApiClientError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', kind = 'general', details = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.kind = kind;
    this.details = details;
  }
}

export function getApiBaseUrl() {
  const fromVite =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL
      : undefined;
  const fromProcess =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_API_BASE_URL || process.env.VITE_API_URL
      : undefined;

  const raw = fromVite || fromProcess || 'http://localhost:5000';
  return String(raw).replace(/\/+$/, '');
}

export function normalizeApiError(status, body) {
  const code = body?.error?.code || 'UNKNOWN_ERROR';
  const details = body?.error?.details || null;

  if (status === 504 || code === 'REQUEST_TIMEOUT') {
    return new ApiClientError(
      body?.message || 'Search request timed out. Please try again with simpler filters.',
      { status: 504, code, kind: 'timeout', details }
    );
  }

  if (status === 503 && code === 'DATABASE_UNAVAILABLE') {
    return new ApiClientError(
      body?.message || 'Database service is currently unavailable. Please try again shortly.',
      { status: 503, code, kind: 'database', details }
    );
  }

  if (status === 503 || code === 'ENGINE_UNAVAILABLE') {
    return new ApiClientError(
      body?.message || 'The search service is temporarily offline. Please refresh or try again in a few moments.',
      { status: 503, code, kind: 'unavailable', details }
    );
  }

  if (status === 409 || code === 'FOREIGN_KEY_CONSTRAINT') {
    return new ApiClientError(
      body?.message || 'This record cannot be deleted because active references exist.',
      { status: 409, code, kind: 'conflict', details }
    );
  }

  if (status === 400 || code === 'VALIDATION_ERROR') {
    return new ApiClientError(
      body?.message || 'Please check your input and try again.',
      { status: 400, code, kind: 'validation', details }
    );
  }

  if (status === 404 || code === 'NOT_FOUND' || code === 'RESOURCE_NOT_FOUND') {
    return new ApiClientError(
      body?.message || 'The requested resource could not be found.',
      { status: 404, code, kind: 'not_found', details }
    );
  }

  return new ApiClientError(
    body?.message || 'Unable to complete your request right now. Please try again later.',
    { status, code, kind: 'backend', details }
  );
}

export async function requestJson(url, options = {}, fetchImpl = globalThis.fetch) {
  let response;
  try {
    response = await fetchImpl(url, options);
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    throw new ApiClientError(
      'Unable to connect to the server. Please verify the backend is running at ' + getApiBaseUrl() + '.',
      { status: 503, code: 'NETWORK_ERROR', kind: 'unavailable' }
    );
  }

  let parsed = null;
  try {
    parsed = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        `Server returned error status ${response.status} (${response.statusText || 'Error'}).`,
        { status: response.status, code: 'HTTP_ERROR', kind: 'backend' }
      );
    }
    return {};
  }

  if (!response.ok || parsed.success === false) {
    throw normalizeApiError(response.status, parsed);
  }

  return parsed.data !== undefined ? parsed.data : parsed;
}

export async function searchPropertiesApi(criteria = {}, { signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  const payload = {
    query: criteria.query?.trim() || undefined,
    location: criteria.location?.trim() || undefined,
    city: criteria.city?.trim() || undefined,
    area: criteria.area?.trim() || undefined,
    pincode: criteria.pincode?.trim() || undefined,
    property_type: criteria.property_type?.trim() || undefined,
    bhk_room_type: criteria.bhk_room_type?.trim() || undefined,
    furnishing: criteria.furnishing?.trim() || undefined,
    preferred_for: criteria.preferred_for?.trim() || undefined,
    min_rent: criteria.min_rent !== '' && criteria.min_rent !== undefined ? Number(criteria.min_rent) : undefined,
    max_rent: criteria.max_rent !== '' && criteria.max_rent !== undefined ? Number(criteria.max_rent) : undefined,
    amenities: Array.isArray(criteria.amenities) && criteria.amenities.length > 0 ? criteria.amenities : undefined,
    sort_by: criteria.sort_by || undefined,
    sort_order: criteria.sort_order || undefined,
    page: criteria.page !== undefined && criteria.page !== '' ? Number(criteria.page) : undefined,
    limit: criteria.limit !== undefined && criteria.limit !== '' ? Number(criteria.limit) : undefined
  };

  return requestJson(
    `${apiRoot}/api/search`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal
    },
    fetchImpl
  );
}

export async function fetchPropertyByIdApi(propertyId, { signal, baseUrl, fetchImpl } = {}) {
  const idNum = Number(propertyId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new ApiClientError('Property ID must be a positive integer.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }

  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(`${apiRoot}/api/properties/${idNum}`, { method: 'GET', signal }, fetchImpl);
}

export async function fetchAllPropertiesApi({ ownerId, signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  const url = new URL(`${apiRoot}/api/properties`);
  if (ownerId) {
    url.searchParams.set('owner_id', String(ownerId));
  }
  return requestJson(url.toString(), { method: 'GET', signal }, fetchImpl);
}

export async function createPropertyApi(propertyInput, { signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(
    `${apiRoot}/api/properties`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(propertyInput),
      signal
    },
    fetchImpl
  );
}

export async function updatePropertyApi(propertyId, updateInput, { signal, baseUrl, fetchImpl } = {}) {
  const idNum = Number(propertyId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new ApiClientError('Property ID must be a positive integer.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }

  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(
    `${apiRoot}/api/properties/${idNum}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateInput),
      signal
    },
    fetchImpl
  );
}

export async function deletePropertyApi(propertyId, { signal, baseUrl, fetchImpl } = {}) {
  const idNum = Number(propertyId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new ApiClientError('Property ID must be a positive integer.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }

  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(`${apiRoot}/api/properties/${idNum}`, { method: 'DELETE', signal }, fetchImpl);
}
