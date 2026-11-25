import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';
import * as propertyService from '../src/services/propertyService.js';
import { DatabaseOperationError } from '../../E1_Persistent_Index_Management/src/services/propertyService.js';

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
  propertyService.resetPropertyServiceImpl();
  await new Promise((resolve) => server.close(resolve));
});

test('E1. Error Handling: Malformed JSON body returns 400 with MALFORMED_JSON', async () => {
  const res = await fetch(`${baseUrl}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"invalidJson": unquotedValue'
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'MALFORMED_JSON');
  assert.equal(body.message, 'Malformed JSON payload in request body.');
});

test('E2. Error Handling: Database connection failure returns 503 DATABASE_UNAVAILABLE', async () => {
  propertyService.setPropertyServiceImpl({
    async getAllProperties() {
      throw new DatabaseOperationError('Connection refused', 'DATABASE_UNAVAILABLE');
    }
  });

  const res = await fetch(`${baseUrl}/api/properties`);
  assert.equal(res.status, 503);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'DATABASE_UNAVAILABLE');
  assert.ok(body.message.includes('Database service is currently unavailable'));
});

test('E3. Error Handling: Foreign key constraint error returns 409 FOREIGN_KEY_CONSTRAINT', async () => {
  propertyService.setPropertyServiceImpl({
    async deleteProperty() {
      throw new DatabaseOperationError(
        'Cannot delete property: dependent conversations exist (ON DELETE RESTRICT).',
        'FOREIGN_KEY_CONSTRAINT'
      );
    }
  });

  const res = await fetch(`${baseUrl}/api/properties/1`, {
    method: 'DELETE'
  });

  assert.equal(res.status, 409);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'FOREIGN_KEY_CONSTRAINT');
});

test('E4. Error Handling: Unexpected internal error returns 500 without leaking stack trace', async () => {
  propertyService.setPropertyServiceImpl({
    async getAllProperties() {
      throw new Error('Simulated internal server crash with secret db_password=123');
    }
  });

  const res = await fetch(`${baseUrl}/api/properties`);
  assert.equal(res.status, 500);

  const body = await res.json();
  assert.equal(body.success, false);
  // Ensure no stack trace or internal secrets are exposed in response
  assert.equal(body.stack, undefined);
  assert.equal(body.error.stack, undefined);
  assert.ok(!JSON.stringify(body).includes('db_password'));
});
