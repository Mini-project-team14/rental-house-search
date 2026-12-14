import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ApiClientError,
  createPropertyApi,
  deletePropertyApi,
  fetchAllPropertiesApi,
  fetchPropertyByIdApi,
  searchPropertiesApi,
  updatePropertyApi
} from '../src/services/searchService.js';
import {
  getOwnerByIdApi,
  getTenantByIdApi,
  loginUserApi,
  logoutUserApi,
  registerOwnerApi,
  registerTenantApi
} from '../src/services/userService.js';
import {
  buildSearchPayload,
  hasActiveSearchCriteria,
  validateSearchForm
} from '../src/utils/searchValidation.js';

function createMockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    }
  };
}

test('validateSearchForm rejects negative rent and invalid min > max rent range', () => {
  const negativeResult = validateSearchForm({ min_rent: -500 });
  assert.equal(negativeResult.isValid, false);
  assert.ok(negativeResult.errors.min_rent);

  const reversedResult = validateSearchForm({ min_rent: 20000, max_rent: 10000 });
  assert.equal(reversedResult.isValid, false);
  assert.ok(reversedResult.errors.rent_range);

  const validResult = validateSearchForm({ min_rent: '5000', max_rent: '20000' });
  assert.equal(validResult.isValid, true);
  assert.deepEqual(validResult.errors, {});

  assert.equal(hasActiveSearchCriteria({}), false);
  assert.equal(hasActiveSearchCriteria({ query: '   ', min_rent: '' }), false);
  assert.equal(hasActiveSearchCriteria({ location: 'Bengaluru' }), true);
  assert.equal(hasActiveSearchCriteria({ sort_by: 'rent', sort_order: 'asc' }), true);
});

test('buildSearchPayload omits empty fields and parses numeric rents and comma-separated amenities', () => {
  const payload = buildSearchPayload({
    query: '  2 BHK ',
    location: '',
    property_type: 'Girls PG',
    furnishing: 'Semi-Furnished',
    preferred_for: 'Students',
    city: 'Bengaluru',
    min_rent: '8000',
    max_rent: '',
    amenities: 'Wi-Fi, Parking , ',
    sort_by: 'rent',
    sort_order: 'desc'
  });

  assert.deepEqual(payload, {
    query: '2 BHK',
    property_type: 'Girls PG',
    furnishing: 'Semi-Furnished',
    preferred_for: 'Students',
    city: 'Bengaluru',
    min_rent: 8000,
    amenities: ['Wi-Fi', 'Parking'],
    sort_by: 'rent',
    sort_order: 'desc'
  });
});

test('searchPropertiesApi sends POST /api/search and returns response data', async () => {
  let capturedUrl = null;
  let capturedInit = null;

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedInit = init;
    return createMockResponse(200, {
      success: true,
      message: 'Search completed',
      data: {
        total_results: 1,
        items: [{ property_id: 1, property_type: 'Rental House', rent: 18000 }]
      }
    });
  };

  const data = await searchPropertiesApi(
    {
      location: 'Vidyanagar',
      property_type: 'Boys PG',
      furnishing: 'Fully Furnished',
      preferred_for: 'Students',
      city: 'Bengaluru',
      max_rent: 20000
    },
    { baseUrl: 'http://localhost:5000', fetchImpl: mockFetch }
  );

  assert.equal(capturedUrl, 'http://localhost:5000/api/search');
  assert.equal(capturedInit.method, 'POST');
  assert.deepEqual(JSON.parse(capturedInit.body), {
    location: 'Vidyanagar',
    property_type: 'Boys PG',
    furnishing: 'Fully Furnished',
    preferred_for: 'Students',
    city: 'Bengaluru',
    max_rent: 20000
  });
  assert.equal(data.total_results, 1);
  assert.equal(data.items[0].property_id, 1);
});

test('searchPropertiesApi maps 503 unavailable, 504 timeout, and 400 validation errors', async () => {
  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () =>
            createMockResponse(503, {
              success: false,
              error: { code: 'ENGINE_UNAVAILABLE' }
            })
        }
      ),
    (err) => err instanceof ApiClientError && err.status === 503 && err.kind === 'unavailable'
  );

  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () =>
            createMockResponse(503, {
              success: false,
              error: { code: 'DATABASE_UNAVAILABLE' }
            })
        }
      ),
    (err) => err instanceof ApiClientError && err.status === 503 && err.kind === 'database'
  );

  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () =>
            createMockResponse(504, {
              success: false,
              error: { code: 'REQUEST_TIMEOUT' }
            })
        }
      ),
    (err) => err instanceof ApiClientError && err.status === 504 && err.kind === 'timeout'
  );

  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () =>
            createMockResponse(400, {
              success: false,
              message: 'Invalid rent range.',
              error: { code: 'VALIDATION_ERROR' }
            })
        }
      ),
    (err) => err instanceof ApiClientError && err.status === 400 && err.kind === 'validation'
  );
});

test('searchPropertiesApi propagates AbortError on request cancellation and maps network failures', async () => {
  const abortError = new Error('The operation was aborted.');
  abortError.name = 'AbortError';

  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () => {
            throw abortError;
          }
        }
      ),
    (err) => err.name === 'AbortError'
  );

  await assert.rejects(
    () =>
      searchPropertiesApi(
        { query: 'PG' },
        {
          baseUrl: 'http://localhost:5000',
          fetchImpl: async () => {
            throw new TypeError('fetch failed');
          }
        }
      ),
    (err) => err instanceof ApiClientError && err.status === 503 && err.kind === 'unavailable'
  );
});

test('fetchPropertyByIdApi validates ID, fetches details, and handles 404 not found', async () => {
  await assert.rejects(
    () => fetchPropertyByIdApi('invalid', { baseUrl: 'http://localhost:5000' }),
    (err) => err instanceof ApiClientError && err.status === 400 && err.kind === 'validation'
  );

  const detail = await fetchPropertyByIdApi(2, {
    baseUrl: 'http://localhost:5000',
    fetchImpl: async (url, init) => {
      assert.equal(url, 'http://localhost:5000/api/properties/2');
      assert.equal(init.method, 'GET');
      return createMockResponse(200, {
        success: true,
        data: { property_id: 2, property_type: 'PG', rent: 7500 }
      });
    }
  });
  assert.equal(detail.property_id, 2);

  await assert.rejects(
    () =>
      fetchPropertyByIdApi(999, {
        baseUrl: 'http://localhost:5000',
        fetchImpl: async () =>
          createMockResponse(404, {
            success: false,
            message: 'Property not found.',
            error: { code: 'NOT_FOUND' }
          })
      }),
    (err) => err instanceof ApiClientError && err.status === 404 && err.kind === 'not_found'
  );
});

test('property CRUD helpers (fetchAll, create, update, delete) and conflict mapping work against E2 contract', async () => {
  const all = await fetchAllPropertiesApi({
    ownerId: 1,
    baseUrl: 'http://localhost:5000',
    fetchImpl: async (url) => {
      assert.equal(url, 'http://localhost:5000/api/properties?owner_id=1');
      return createMockResponse(200, { success: true, data: [{ property_id: 1 }] });
    }
  });
  assert.equal(all.length, 1);

  const created = await createPropertyApi(
    { owner_id: 1, location_id: 1, property_type: 'PG', rent: 9000 },
    {
      baseUrl: 'http://localhost:5000',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'http://localhost:5000/api/properties');
        assert.equal(init.method, 'POST');
        return createMockResponse(201, { success: true, data: { property_id: 3, rent: 9000 } });
      }
    }
  );
  assert.equal(created.property_id, 3);

  const updated = await updatePropertyApi(
    3,
    { rent: 9500 },
    {
      baseUrl: 'http://localhost:5000',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'http://localhost:5000/api/properties/3');
        assert.equal(init.method, 'PATCH');
        return createMockResponse(200, { success: true, data: { property_id: 3, rent: 9500 } });
      }
    }
  );
  assert.equal(updated.rent, 9500);

  await assert.rejects(
    () =>
      deletePropertyApi(1, {
        baseUrl: 'http://localhost:5000',
        fetchImpl: async () =>
          createMockResponse(409, {
            success: false,
            message: 'Dependent conversation records exist.',
            error: { code: 'FOREIGN_KEY_CONSTRAINT' }
          })
      }),
    (err) => err instanceof ApiClientError && err.status === 409 && err.kind === 'conflict'
  );
});

test('userService API calls map login, registration, profile lookups, and logout cleanly', async () => {
  const loggedIn = await loginUserApi(
    { email: 'aarav.demo@example.com', role: 'tenant' },
    {
      baseUrl: 'http://localhost:5000',
      fetchImpl: async (url, init) => {
        assert.equal(url, 'http://localhost:5000/api/users/login');
        assert.deepEqual(JSON.parse(init.body), {
          email: 'aarav.demo@example.com',
          role: 'TENANT'
        });
        return createMockResponse(200, {
          success: true,
          data: { tenant_id: 1, role: 'TENANT', email: 'aarav.demo@example.com' }
        });
      }
    }
  );
  assert.equal(loggedIn.role, 'TENANT');

  const tenant = await registerTenantApi(
    { tenant_name: 'Neha', email: 'neha@example.com', phone: '9876500000' },
    {
      baseUrl: 'http://localhost:5000',
      fetchImpl: async (url) => {
        assert.equal(url, 'http://localhost:5000/api/users/tenants');
        return createMockResponse(201, { success: true, data: { tenant_id: 3 } });
      }
    }
  );
  assert.equal(tenant.tenant_id, 3);

  const fetchedTenant = await getTenantByIdApi(3, {
    baseUrl: 'http://localhost:5000',
    fetchImpl: async (url) => {
      assert.equal(url, 'http://localhost:5000/api/users/tenants/3');
      return createMockResponse(200, { success: true, data: { tenant_id: 3 } });
    }
  });
  assert.equal(fetchedTenant.tenant_id, 3);

  const owner = await registerOwnerApi(
    { owner_name: 'Kiran', email: 'kiran@example.com', phone: '9811122233' },
    {
      baseUrl: 'http://localhost:5000',
      fetchImpl: async (url) => {
        assert.equal(url, 'http://localhost:5000/api/users/owners');
        return createMockResponse(201, { success: true, data: { owner_id: 3 } });
      }
    }
  );
  assert.equal(owner.owner_id, 3);

  const fetchedOwner = await getOwnerByIdApi(3, {
    baseUrl: 'http://localhost:5000',
    fetchImpl: async (url) => {
      assert.equal(url, 'http://localhost:5000/api/users/owners/3');
      return createMockResponse(200, { success: true, data: { owner_id: 3 } });
    }
  });
  assert.equal(fetchedOwner.owner_id, 3);

  const out = await logoutUserApi({
    baseUrl: 'http://localhost:5000',
    fetchImpl: async (url) => {
      assert.equal(url, 'http://localhost:5000/api/users/logout');
      return createMockResponse(200, { success: true, data: { logged_out: true } });
    }
  });
  assert.equal(out.logged_out, true);
});
