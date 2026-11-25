import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import http from 'node:http';
import app from '../src/app.js';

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
  await new Promise((resolve) => server.close(resolve));
});

test('A1. Server Health: Root /health endpoint responds with 200 and healthy status', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'healthy');
  assert.equal(body.data.engine, 'E2_Web_Communication');
  assert.equal(body.data.owner, 'Nivrutti Patil');
  assert.ok(body.data.timestamp);
});

test('A2. Server Health: API /api/health endpoint responds with 200', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'healthy');
});

test('A3. Server Routing: Undefined route returns 404 with RESOURCE_NOT_FOUND', async () => {
  const res = await fetch(`${baseUrl}/api/non-existent-endpoint`);
  assert.equal(res.status, 404);

  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'RESOURCE_NOT_FOUND');
});
