import net from 'node:net';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import serverConfig from '../config/serverConfig.js';
import INTEGRATION_CONFIG from '../../../../shared/constants/integrationConfig.js';
import { DatabaseOperationError } from '../../../E1_Persistent_Index_Management/src/services/propertyService.js';
import { ValidationError } from '../../../E1_Persistent_Index_Management/src/validation/propertyValidation.js';

let e3ServerProcess = null;

export function ensureE3CoordinatorRunning() {
  if (overrideCoordinatorPipe) return null;
  if (e3ServerProcess && !e3ServerProcess.killed && e3ServerProcess.exitCode === null) {
    return e3ServerProcess;
  }

  const exePath = INTEGRATION_CONFIG.e3ExecutablePath;
  if (!fs.existsSync(exePath)) {
    return null;
  }

  try {
    e3ServerProcess = spawn(
      exePath,
      [
        '--serve',
        '--workers',
        String(INTEGRATION_CONFIG.e3WorkerCount || 2),
        '--pipe',
        INTEGRATION_CONFIG.e3CoordinatorPipe
      ],
      {
        detached: true,
        stdio: 'ignore'
      }
    );
    e3ServerProcess.unref();
    console.log(`[E2] Started persistent E3 Coordinator process (PID=${e3ServerProcess.pid}) on pipe ${INTEGRATION_CONFIG.e3CoordinatorPipe}`);
    return e3ServerProcess;
  } catch (err) {
    console.warn('[E2] Unable to auto-start E3 coordinator:', err.message);
    return null;
  }
}

export function stopE3Coordinator() {
  if (e3ServerProcess && !e3ServerProcess.killed) {
    try {
      e3ServerProcess.kill();
    } catch {}
    e3ServerProcess = null;
  }
}

/**
 * Mock adapter for isolated unit testing only.
 */
export const mockSearchAdapter = {
  name: 'MOCK_SEARCH_ADAPTER',
  async executeSearch(searchRequest) {
    const startTime = Date.now();
    const query = searchRequest.query || '';
    const filters = searchRequest.filters || {};

    const mockItems = [
      {
        property_id: 1,
        owner_id: 1,
        location_id: 1,
        property_type: filters.property_type || 'Rental House',
        bhk_room_type: filters.bhk_room_type || '1 BHK',
        rent: 12000,
        location: '5th Main, BTM Layout 2nd Stage',
        description: 'Mock listing for search interface testing',
        location_details: {
          location_id: 1,
          area: filters.area || 'BTM Layout',
          city: filters.city || 'Bengaluru',
          pincode: '560076'
        }
      }
    ];

    return {
      query,
      total_results: mockItems.length,
      page: searchRequest.pagination?.page || 1,
      limit: searchRequest.pagination?.limit || 20,
      engine_source: 'MOCK_ADAPTER_TEST_ONLY',
      execution_time_ms: Date.now() - startTime,
      items: mockItems
    };
  }
};

let activeSearchAdapter = null;
let overrideCoordinatorPipe = null;

export function setSearchAdapter(adapter) {
  activeSearchAdapter = adapter;
}

export function resetSearchAdapter() {
  activeSearchAdapter = null;
}

export function setCoordinatorPipeOverride(pipePath) {
  overrideCoordinatorPipe = pipePath || null;
}

/**
 * Sends a single search request to the persistent E3 Coordinator Named Pipe server
 * (`\\.\pipe\e3_coordinator`) using Node.js `net.connect()` with a 5000 ms timeout
 * and zero automatic retries.
 */
export function queryE3Coordinator(searchRequest, options = {}) {
  const pipePath =
    options.pipePath || overrideCoordinatorPipe || serverConfig.e3CoordinatorPipe;
  const timeoutMs = options.timeoutMs || serverConfig.e3TimeoutMs || 5000;

  return new Promise((resolve, reject) => {
    let settled = false;
    let buffer = '';

    const socket = net.connect(pipePath);

    const finishError = (err) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      reject(err);
    };

    const finishSuccess = (data) => {
      if (settled) return;
      settled = true;
      socket.end();
      resolve(data);
    };

    // E3 enforces the strict 5000 ms worker timeout; allow E2 socket slightly more headroom
    // for E1 get_ids + worker timeout error reporting so E3's failed_worker_id arrives cleanly.
    socket.setTimeout(timeoutMs + 2500);

    socket.on('timeout', () => {
      const err = new Error(
        `E3 Coordinator timed out after ${timeoutMs} ms waiting for search response.`
      );
      err.code = 'REQUEST_TIMEOUT';
      err.details = { pipe: pipePath, timeout_ms: timeoutMs };
      finishError(err);
    });

    socket.on('error', (sockErr) => {
      if (sockErr.code === 'ENOENT' && !overrideCoordinatorPipe && !options.hasRetried) {
        ensureE3CoordinatorRunning();
        setTimeout(() => {
          queryE3Coordinator(searchRequest, { ...options, hasRetried: true })
            .then(resolve)
            .catch(reject);
        }, 1200);
        return;
      }

      const err = new Error(
        `Unable to contact E3 Multiprocess Search Coordinator at '${pipePath}': ${sockErr.message}`
      );
      err.code = 'ENGINE_UNAVAILABLE';
      err.details = { pipe: pipePath, reason: sockErr.code || sockErr.message };
      finishError(err);
    });

    socket.on('connect', () => {
      const cleanRequest = {
        query: searchRequest.query || '',
        filters: searchRequest.filters || {},
        pagination: searchRequest.pagination,
        sort: searchRequest.sort
      };

      const envelope = {
        op: 'search',
        search_request: cleanRequest
      };
      if (searchRequest.__test_fault) {
        envelope.__test_fault = searchRequest.__test_fault;
      }

      socket.write(`${JSON.stringify(envelope)}\n`);
    });

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const nlIdx = buffer.indexOf('\n');
      if (nlIdx === -1) {
        return;
      }

      const line = buffer.slice(0, nlIdx).trim();
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        const err = new Error('Received malformed JSON response from E3 Coordinator.');
        err.code = 'ENGINE_UNAVAILABLE';
        return finishError(err);
      }

      if (parsed.ok) {
        return finishSuccess(parsed.data);
      }

      const code = parsed.code || 'ENGINE_UNAVAILABLE';
      const details = parsed.failed_worker_id
        ? { failed_worker_id: parsed.failed_worker_id, reason: parsed.message }
        : { reason: parsed.message };

      if (code === 'REQUEST_TIMEOUT') {
        const err = new Error(parsed.message || 'Search worker timed out after 5000 ms.');
        err.code = 'REQUEST_TIMEOUT';
        err.details = details;
        return finishError(err);
      }
      if (code === 'DATABASE_UNAVAILABLE') {
        return finishError(new DatabaseOperationError(parsed.message, 'DATABASE_UNAVAILABLE'));
      }
      if (code === 'VALIDATION_ERROR') {
        return finishError(new ValidationError(parsed.message, details));
      }

      const err = new Error(parsed.message || 'E3 Multiprocess Search Coordinator failed.');
      err.code = 'ENGINE_UNAVAILABLE';
      err.details = details;
      return finishError(err);
    });

    socket.on('end', () => {
      if (!settled) {
        const err = new Error('E3 Coordinator closed connection before returning a search result.');
        err.code = 'ENGINE_UNAVAILABLE';
        finishError(err);
      }
    });
  });
}

/**
 * Dispatches a validated search request to the persistent E3 Coordinator over Named Pipes.
 */
export async function executeSearch(searchRequest) {
  if (activeSearchAdapter) {
    return activeSearchAdapter.executeSearch(searchRequest);
  }

  if (serverConfig.enableSearchMock) {
    return mockSearchAdapter.executeSearch(searchRequest);
  }

  return queryE3Coordinator(searchRequest);
}
