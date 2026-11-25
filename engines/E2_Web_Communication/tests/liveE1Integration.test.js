import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';
import * as propertyService from '../src/services/propertyService.js';
import * as userService from '../src/services/userService.js';
import { closePool, query } from '../../E1_Persistent_Index_Management/src/config/db.js';

let server;
let baseUrl;
let tempPropertyId = null;
let tempTenantId = null;

before(async () => {
  propertyService.resetPropertyServiceImpl();
  userService.resetUserServiceImpl();

  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (tempPropertyId !== null) {
    try {
      await query('DELETE FROM property WHERE property_id = $1', [tempPropertyId]);
    } catch {
      // Ignore cleanup errors
    }
  }
  if (tempTenantId !== null) {
    try {
      await query('DELETE FROM tenant WHERE tenant_id = $1', [tempTenantId]);
    } catch {
      // Ignore cleanup errors
    }
  }
  await new Promise((resolve) => server.close(resolve));
  await closePool();
});

test('LIVE E2<->E1: GET /api/properties retrieves seeded records from PostgreSQL', async () => {
  const res = await fetch(`${baseUrl}/api/properties`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.ok(body.data.length >= 2);
});

test('LIVE E2<->E1: POST -> PATCH -> DELETE property round-trip through E1 and PostgreSQL', async () => {
  const createRes = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      owner_id: 1,
      location_id: 1,
      property_type: 'PG',
      bhk_room_type: 'Single Sharing',
      rent: 8500,
      location: 'E2 Live Integration Street',
      description: 'Temporary E2-E1 integration test property'
    })
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  tempPropertyId = created.data.property_id;

  const patchRes = await fetch(`${baseUrl}/api/properties/${tempPropertyId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rent: 9000 })
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.data.rent, 9000);
  assert.equal(patched.data.property_type, 'PG');

  const delRes = await fetch(`${baseUrl}/api/properties/${tempPropertyId}`, {
    method: 'DELETE'
  });
  assert.equal(delRes.status, 200);
  tempPropertyId = null;
});

test('LIVE E2<->E1: DELETE /api/properties/1 returns 409 FOREIGN_KEY_CONSTRAINT', async () => {
  const res = await fetch(`${baseUrl}/api/properties/1`, { method: 'DELETE' });
  assert.equal(res.status, 409);
  const body = await res.json();
  assert.equal(body.error.code, 'FOREIGN_KEY_CONSTRAINT');
});

test('LIVE E2<->E1: POST /api/users/tenants and POST /api/users/login work via E1', async () => {
  const uniqueEmail = `e2.live.${Date.now()}@example.com`;
  const regRes = await fetch(`${baseUrl}/api/users/tenants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tenant_name: 'Live Test Tenant',
      email: uniqueEmail,
      phone: '9988770011'
    })
  });
  assert.equal(regRes.status, 201);
  const regBody = await regRes.json();
  tempTenantId = regBody.data.tenant_id;

  const loginRes = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: uniqueEmail, role: 'TENANT' })
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  assert.equal(loginBody.data.email, uniqueEmail);
  assert.equal(loginBody.data.role, 'TENANT');
});
