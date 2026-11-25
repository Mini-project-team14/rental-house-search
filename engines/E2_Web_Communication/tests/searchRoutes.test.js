import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';
import * as searchService from '../src/services/searchService.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  searchService.resetSearchAdapter();
  searchService.setCoordinatorPipeOverride(null);
  await new Promise((resolve) => server.close(resolve));
});

test('D1. Search Routes: GET /api/search with valid params using mock adapter', async () => {
  // Explicitly activate mock search adapter for testing
  searchService.setSearchAdapter(searchService.mockSearchAdapter);

  const res = await fetch(`${baseUrl}/api/search?query=bhk&min_rent=5000&max_rent=25000`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.query, 'bhk');
  assert.equal(body.data.engine_source, 'MOCK_ADAPTER_TEST_ONLY');
  assert.ok(Array.isArray(body.data.items));
  assert.equal(body.data.items.length, 1);
});

test('D2. Search Routes: POST /api/search with JSON body using mock adapter', async () => {
  searchService.setSearchAdapter(searchService.mockSearchAdapter);

  const payload = {
    query: 'Single Room',
    property_type: 'PG Accommodation',
    min_rent: 3000,
    max_rent: 10000
  };

  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.query, 'Single Room');
  assert.equal(body.data.engine_source, 'MOCK_ADAPTER_TEST_ONLY');
});

test('D3. Search Routes: GET /api/search rejects min_rent > max_rent', async () => {
  const res = await fetch(`${baseUrl}/api/search?min_rent=30000&max_rent=10000`);
  assert.equal(res.status, 400);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.details.some((d) => d.field === 'rent_range'));
});

test('D4. Search Routes: GET /api/search rejects negative min_rent', async () => {
  const res = await fetch(`${baseUrl}/api/search?min_rent=-500`);
  assert.equal(res.status, 400);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.ok(body.error.details.some((d) => d.field === 'min_rent'));
});

test('D5. Search Routes: Returns 503 ENGINE_UNAVAILABLE when downstream engine is not connected', async () => {
  searchService.resetSearchAdapter();
  searchService.setCoordinatorPipeOverride('\\\\.\\pipe\\e3_test_unavailable_pipe');

  const res = await fetch(`${baseUrl}/api/search?query=apartment`);
  assert.equal(res.status, 503);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
  assert.ok(body.message.includes('E3'));
});

test('D6. Search Routes: Rejects invalid page, limit, and non-string filter types with 400', async () => {
  const badPageRes = await fetch(`${baseUrl}/api/search?page=-1&limit=500`);
  assert.equal(badPageRes.status, 400);
  const badPageBody = await badPageRes.json();
  assert.equal(badPageBody.error.code, 'VALIDATION_ERROR');

  const badTypeRes = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ city: 123 })
  });
  assert.equal(badTypeRes.status, 400);
  const badTypeBody = await badTypeRes.json();
  assert.equal(badTypeBody.error.code, 'VALIDATION_ERROR');
});
