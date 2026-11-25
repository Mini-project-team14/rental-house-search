import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';
import * as userService from '../src/services/userService.js';
import { NotFoundError } from '../../E1_Persistent_Index_Management/src/services/propertyService.js';

let server;
let baseUrl;

const mockTenants = [
  { tenant_id: 1, tenant_name: 'Pooja Sharma', email: 'pooja@example.com', phone: '9876543210' }
];

const mockOwners = [
  { owner_id: 1, owner_name: 'Ramesh Patel', email: 'ramesh@example.com', phone: '9123456789', contact_information: 'Call 9am-6pm' }
];

const mockUserService = {
  async registerTenant(input) {
    const newTenant = { tenant_id: mockTenants.length + 1, ...input };
    mockTenants.push(newTenant);
    return newTenant;
  },
  async getTenantById(id) {
    const found = mockTenants.find((t) => t.tenant_id === Number(id));
    if (!found) throw new NotFoundError(`Tenant with tenant_id=${id} not found.`);
    return found;
  },
  async registerOwner(input) {
    const newOwner = { owner_id: mockOwners.length + 1, ...input };
    mockOwners.push(newOwner);
    return newOwner;
  },
  async getOwnerById(id) {
    const found = mockOwners.find((o) => o.owner_id === Number(id));
    if (!found) throw new NotFoundError(`Property owner with owner_id=${id} not found.`);
    return found;
  },
  async authenticateUser({ email }) {
    const tenant = mockTenants.find((t) => t.email.toLowerCase() === email.toLowerCase());
    if (tenant) return { ...tenant, role: 'TENANT' };

    const owner = mockOwners.find((o) => o.email.toLowerCase() === email.toLowerCase());
    if (owner) return { ...owner, role: 'OWNER' };

    throw new NotFoundError(`No registered user found with email '${email}'.`);
  }
};

before(async () => {
  userService.setUserServiceImpl(mockUserService);
  await new Promise((resolve) => {
    server = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  userService.resetUserServiceImpl();
  await new Promise((resolve) => server.close(resolve));
});

test('C1. User Routes: POST /api/users/tenants registers a valid tenant', async () => {
  const payload = {
    tenant_name: 'Aarav Patel',
    email: 'aarav@example.com',
    phone: '9988776655'
  };

  const res = await fetch(`${baseUrl}/api/users/tenants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.tenant_name, 'Aarav Patel');
  assert.equal(body.data.email, 'aarav@example.com');
});

test('C2. User Routes: POST /api/users/tenants rejects invalid email', async () => {
  const payload = {
    tenant_name: 'Bad Email User',
    email: 'not-an-email',
    phone: '9988776655'
  };

  const res = await fetch(`${baseUrl}/api/users/tenants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('C3. User Routes: GET /api/users/tenants/:id returns tenant profile', async () => {
  const res = await fetch(`${baseUrl}/api/users/tenants/1`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.tenant_id, 1);
  assert.equal(body.data.tenant_name, 'Pooja Sharma');
});

test('C4. User Routes: POST /api/users/owners registers a valid owner', async () => {
  const payload = {
    owner_name: 'Suresh Rao',
    email: 'suresh@example.com',
    phone: '9845012345',
    contact_information: 'Available on WhatsApp'
  };

  const res = await fetch(`${baseUrl}/api/users/owners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.owner_name, 'Suresh Rao');
});

test('C5. User Routes: GET /api/users/owners/:id returns owner profile', async () => {
  const res = await fetch(`${baseUrl}/api/users/owners/1`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.owner_id, 1);
  assert.equal(body.data.owner_name, 'Ramesh Patel');
});

test('C6. User Routes: POST /api/users/login authenticates registered user without passwords', async () => {
  const res = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pooja@example.com' })
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.email, 'pooja@example.com');
  assert.equal(body.data.role, 'TENANT');
});

test('C7. User Routes: POST /api/users/login returns 404 for unknown user', async () => {
  const res = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'unknown@example.com' })
  });

  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('C8. User Routes: POST /api/users/login rejects non-string email and invalid role with 400', async () => {
  const badEmailRes = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 12345 })
  });
  assert.equal(badEmailRes.status, 400);
  const badEmailBody = await badEmailRes.json();
  assert.equal(badEmailBody.error.code, 'VALIDATION_ERROR');

  const badRoleRes = await fetch(`${baseUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pooja@example.com', role: 'ADMIN' })
  });
  assert.equal(badRoleRes.status, 400);
  const badRoleBody = await badRoleRes.json();
  assert.equal(badRoleBody.error.code, 'VALIDATION_ERROR');
});

test('C9. User Routes: POST /api/users/logout acknowledges logout', async () => {
  const res = await fetch(`${baseUrl}/api/users/logout`, {
    method: 'POST'
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.logged_out, true);
});
