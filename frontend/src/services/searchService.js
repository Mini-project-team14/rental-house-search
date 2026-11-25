import { buildSearchPayload } from '../utils/searchValidation.js';

/**
 * Resolves the E2 Backend API base URL from Vite environment variables.
 * Never hardcodes database credentials or secrets.
 */
export function getApiBaseUrl() {
  const fromVite =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_BASE_URL
      : undefined;
  const fromProcess =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_API_BASE_URL
      : undefined;

  const raw = fromVite || fromProcess || 'http://localhost:5000';
  return String(raw).replace(/\/+$/, '');
}

export class ApiClientError extends Error {
  constructor(message, { status = 500, code = 'BACKEND_ERROR', kind = 'backend', details = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.kind = kind; // 'timeout' | 'unavailable' | 'validation' | 'not_found' | 'backend'
    this.details = details;
  }
}

function mapHttpError(status, body) {
  const code = body?.error?.code || 'BACKEND_ERROR';
  const details = body?.error?.details || null;

  if (status === 504 || code === 'REQUEST_TIMEOUT') {
    return new ApiClientError(
      'The search service did not respond in time. Please try again in a moment.',
      { status: 504, code, kind: 'timeout', details }
    );
  }

  if (status === 503 || code === 'ENGINE_UNAVAILABLE' || code === 'DATABASE_UNAVAILABLE') {
    return new ApiClientError(
      'The search service is temporarily unavailable. Please verify that the backend and search coordinator are running.',
      { status: 503, code, kind: 'unavailable', details }
    );
  }

  if (status === 400 || code === 'VALIDATION_ERROR') {
    return new ApiClientError(
      body?.message || 'Please check your search filters and try again.',
      { status: 400, code, kind: 'validation', details }
    );
  }

  if (status === 404 || code === 'NOT_FOUND' || code === 'RESOURCE_NOT_FOUND') {
    return new ApiClientError(
      body?.message || 'The requested property could not be found.',
      { status: 404, code, kind: 'not_found', details }
    );
  }

  return new ApiClientError(
    'Unable to complete your request right now. Please try again later.',
    { status, code, kind: 'backend', details }
  );
}

async function requestJson(url, options = {}, fetchImpl = globalThis.fetch) {
  let response;
  try {
    response = await fetchImpl(url, options);
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    throw new ApiClientError(
      'Unable to connect to the backend server. Please make sure the E2 server is running.',
      { status: 503, code: 'NETWORK_ERROR', kind: 'unavailable' }
    );
  }

  let parsed = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  if (!response.ok || !parsed?.success) {
    throw mapHttpError(response.status, parsed);
  }

  return parsed.data;
}

/**
 * Calls E2 POST /api/search with validated search criteria.
 * Supports request cancellation via AbortSignal.
 */
export async function searchPropertiesApi(criteria = {}, { signal, baseUrl, fetchImpl } = {}) {
  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  const payload = buildSearchPayload(criteria);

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

/**
 * Calls E2 GET /api/properties/:id to fetch approved property details.
 * Supports request cancellation via AbortSignal.
 */
export async function fetchPropertyByIdApi(propertyId, { signal, baseUrl, fetchImpl } = {}) {
  const id = Number(propertyId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiClientError('Invalid property ID.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      kind: 'validation'
    });
  }

  const apiRoot = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  return requestJson(
    `${apiRoot}/api/properties/${id}`,
    {
      method: 'GET',
      signal
    },
    fetchImpl
  );
}
