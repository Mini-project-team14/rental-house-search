import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import app from '../../backend/src/server/app.js';
import INTEGRATION_CONFIG from '../../shared/constants/integrationConfig.js';
import * as searchService from '../../engines/E2_Web_Communication/src/services/searchService.js';

const TEST_PIPE_NAME = `\\\\.\\pipe\\e3_e2e_test_${process.pid}`;
const UNAVAILABLE_DB_PIPE = `\\\\.\\pipe\\e3_e2e_bad_db_${process.pid}`;

let httpServer;
let baseUrl;
let coordinatorProc;

function waitForCoordinatorReady(pipeName, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve, reject) => {
    const attempt = () => {
      const sock = net.connect(pipeName);
      let buf = '';

      sock.on('connect', () => {
        sock.write(`${JSON.stringify({ op: 'ping' })}\n`);
      });

      sock.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        if (buf.includes('\n')) {
          const parsed = JSON.parse(buf.trim());
          sock.end();
          if (parsed.ok) {
            resolve(parsed);
          } else {
            reject(new Error('Coordinator ping failed'));
          }
        }
      });

      sock.on('error', () => {
        sock.destroy();
        if (Date.now() >= deadline) {
          reject(new Error(`Timed out waiting for coordinator pipe ${pipeName}`));
        } else {
          setTimeout(attempt, 100);
        }
      });
    };

    attempt();
  });
}

function sendControlMessage(pipeName, payload) {
  return new Promise((resolve, reject) => {
    const sock = net.connect(pipeName);
    let buf = '';
    sock.setTimeout(3000);
    sock.on('connect', () => sock.write(`${JSON.stringify(payload)}\n`));
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (buf.includes('\n')) {
        sock.end();
        resolve(JSON.parse(buf.trim()));
      }
    });
    sock.on('error', reject);
    sock.on('timeout', () => {
      sock.destroy();
      reject(new Error('Control message timed out'));
    });
  });
}

function startCoordinatorProcess(pipeName, extraEnv = {}) {
  const envPathPrefix = fs.existsSync(INTEGRATION_CONFIG.mingwBinPath)
    ? `${INTEGRATION_CONFIG.mingwBinPath};${process.env.PATH}`
    : process.env.PATH;

  return spawn(
    INTEGRATION_CONFIG.e3ExecutablePath,
    [
      '--serve',
      '--workers',
      '2',
      '--pipe',
      pipeName,
      '--runner',
      INTEGRATION_CONFIG.e4WorkerRunnerPath,
      '--allow-test-faults'
    ],
    {
      env: {
        ...process.env,
        PATH: envPathPrefix,
        ...extraEnv
      },
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );
}

before(async () => {
  assert.ok(
    fs.existsSync(INTEGRATION_CONFIG.e3ExecutablePath),
    `Missing E3 binary at ${INTEGRATION_CONFIG.e3ExecutablePath}`
  );

  coordinatorProc = startCoordinatorProcess(TEST_PIPE_NAME);
  await waitForCoordinatorReady(TEST_PIPE_NAME, 12000);

  searchService.resetSearchAdapter();
  searchService.setCoordinatorPipeOverride(TEST_PIPE_NAME);

  await new Promise((resolve) => {
    httpServer = http.createServer(app).listen(0, '127.0.0.1', () => {
      const { port } = httpServer.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  searchService.setCoordinatorPipeOverride(null);
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  if (coordinatorProc && coordinatorProc.exitCode === null) {
    try {
      await sendControlMessage(TEST_PIPE_NAME, { op: 'shutdown' });
    } catch {
      coordinatorProc.kill();
    }
  }
});

test('E2E-N1: Normal GET /api/search flows E2 -> Named Pipe -> E3 (2 workers) -> E4 -> E1', async () => {
  const res = await fetch(`${baseUrl}/api/search?city=Bengaluru&property_type=Rental%20House`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.ipc_mechanism, 'WINDOWS_NAMED_PIPES');
  assert.equal(body.data.sync_mechanism, 'WIN32_NAMED_MUTEX');
  assert.equal(body.data.worker_count, 2);
  assert.equal(body.data.worker_pids.length, 2);
  assert.notEqual(body.data.worker_pids[0], body.data.worker_pids[1]);
  assert.equal(body.data.total_results, 1);
  assert.equal(body.data.items[0].location_details.city, 'Bengaluru');
});

test('E2E-N2: POST /api/search applies E4 PropertyHashTable deduplication and Quick Sort', async () => {
  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amenities: ['Wi-Fi'],
      sort: { by: 'rent', order: 'asc' }
    })
  });
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.dsa_metadata.sorting_algorithm, 'QUICK_SORT');
  assert.ok(body.data.dsa_metadata.hash_table_size >= 2);
  assert.ok(body.data.items.length >= 2);
  for (let i = 1; i < body.data.items.length; i += 1) {
    assert.ok(body.data.items[i - 1].rent <= body.data.items[i].rent);
  }
});

test('E2E-N3: Multiple search requests reuse persistent workers and persistent Node E4 runners', async () => {
  const first = await (await fetch(`${baseUrl}/api/search?query=PG`)).json();
  const second = await (await fetch(`${baseUrl}/api/search?query=BHK`)).json();
  assert.equal(first.success, true);
  assert.equal(second.success, true);
  assert.deepEqual(first.data.worker_pids, second.data.worker_pids);
});

test('E2E-N4: No matching properties returns empty result set cleanly', async () => {
  const res = await fetch(`${baseUrl}/api/search?city=NonExistentCityXYZ`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.total_results, 0);
  assert.deepEqual(body.data.items, []);
});

test('E2E-F1: Invalid search request returns 400 VALIDATION_ERROR', async () => {
  const res = await fetch(`${baseUrl}/api/search?min_rent=50000&max_rent=1000`);
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('E2E-F2: E2 unable to contact E3 returns 503 ENGINE_UNAVAILABLE', async () => {
  searchService.setCoordinatorPipeOverride('\\\\.\\pipe\\e3_nonexistent_pipe');
  try {
    const res = await fetch(`${baseUrl}/api/search?query=PG`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
  } finally {
    searchService.setCoordinatorPipeOverride(TEST_PIPE_NAME);
  }
});

test('E2E-F3: Worker task failure fails entire search with 503 (no retry, no partial results)', async () => {
  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'PG',
      __test_fault: { worker_id: 2, mode: 'fail' }
    })
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
  assert.equal(body.error.details.failed_worker_id, 2);
});

test('E2E-F4: Worker abnormal termination fails search with 503 and reports failed_worker_id', async () => {
  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'PG',
      __test_fault: { worker_id: 2, mode: 'crash' }
    })
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
  assert.equal(body.error.details.failed_worker_id, 2);
});

test('E2E-F5: Invalid IPC message from worker fails search with 503', async () => {
  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'PG',
      __test_fault: { worker_id: 2, mode: 'invalid_msg' }
    })
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.error.code, 'ENGINE_UNAVAILABLE');
  assert.equal(body.error.details.failed_worker_id, 2);
});

test('E2E-F6: Worker timeout after 5000 ms fails complete search with 504 REQUEST_TIMEOUT', async () => {
  const started = Date.now();
  const res = await fetch(`${baseUrl}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'PG',
      __test_fault: { worker_id: 2, mode: 'hang' }
    })
  });
  const elapsed = Date.now() - started;
  assert.equal(res.status, 504);
  assert.ok(elapsed >= 4800, `Expected >= 4800 ms timeout, got ${elapsed} ms`);
  const body = await res.json();
  assert.equal(body.error.code, 'REQUEST_TIMEOUT');
  assert.equal(body.error.details.failed_worker_id, 2);
});

test('E2E-F7: Coordinator stays healthy for subsequent valid searches after worker failure/timeout', async () => {
  const res = await fetch(`${baseUrl}/api/search?city=Pune`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.total_results, 1);
  assert.equal(body.data.items[0].location_details.city, 'Pune');
});

test('E2E-F8: PostgreSQL unavailable causes E1 failure -> 503 DATABASE_UNAVAILABLE', async () => {
  const badDbProc = startCoordinatorProcess(UNAVAILABLE_DB_PIPE, {
    DATABASE_URL: '',
    DB_HOST: '127.0.0.1',
    DB_PORT: '59999',
    DB_NAME: 'unavailable_db',
    DB_USER: 'postgres',
    DB_PASSWORD: 'invalid',
    DB_SSLMODE: 'disable'
  });

  try {
    await waitForCoordinatorReady(UNAVAILABLE_DB_PIPE, 12000);
    searchService.setCoordinatorPipeOverride(UNAVAILABLE_DB_PIPE);

    const res = await fetch(`${baseUrl}/api/search?query=PG`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.error.code, 'DATABASE_UNAVAILABLE');
  } finally {
    searchService.setCoordinatorPipeOverride(TEST_PIPE_NAME);
    try {
      await sendControlMessage(UNAVAILABLE_DB_PIPE, { op: 'shutdown' });
    } catch {
      badDbProc.kill();
    }
  }
});
