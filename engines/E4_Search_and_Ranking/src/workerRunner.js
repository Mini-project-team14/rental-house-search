/**
 * Persistent E4 Worker Runner for C++ E3 Workers.
 *
 * Launched once per C++ worker via Win32 CreateProcessW with redirected anonymous
 * stdin/stdout pipes. Processes multiple newline-delimited JSON commands during
 * the worker's lifetime without restarting Node.js on each search task.
 */
import readline from 'node:readline';
import {
  getAllPropertyIds,
  getPropertiesByIds
} from '../../E1_Persistent_Index_Management/src/services/propertyService.js';
import { closePool } from '../../E1_Persistent_Index_Management/src/config/db.js';
import { indexPropertiesById } from './algorithms/hashTable.js';
import { sortProperties } from './algorithms/quickSort.js';
import { createE1PropertyDataProvider } from './interfaces/propertyDataProvider.js';
import { searchProperties } from './search/searchService.js';
import { validateSearchCriteria } from './search/searchValidator.js';

function writeJsonLine(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function handleCommand(cmd) {
  const op = cmd?.op;

  if (op === 'ping') {
    return { ok: true, op: 'ping', pid: process.pid };
  }

  if (op === 'get_ids') {
    const ids = await getAllPropertyIds();
    return { ok: true, op: 'get_ids', property_ids: ids };
  }

  if (op === 'search_shard') {
    const searchRequest = cmd.search_request || {};
    const propertyIds = Array.isArray(cmd.property_ids) ? cmd.property_ids : [];

    // Validate criteria even on empty shard so invalid requests always fail fast
    validateSearchCriteria(searchRequest);

    if (propertyIds.length === 0) {
      return {
        ok: true,
        op: 'search_shard',
        total_results: 0,
        items: []
      };
    }

    const shardProvider = createE1PropertyDataProvider(() => getPropertiesByIds(propertyIds));
    // Perform filtering and local Hash Table deduplication on this shard without pagination
    const shardCriteria = {
      query: searchRequest.query,
      filters: searchRequest.filters
    };
    const result = await searchProperties(shardCriteria, { dataProvider: shardProvider });
    return {
      ok: true,
      op: 'search_shard',
      total_results: result.total_results,
      items: result.items
    };
  }

  if (op === 'combine') {
    const searchRequest = cmd.search_request || {};
    const rawItems = Array.isArray(cmd.items) ? cmd.items : [];
    const validated = validateSearchCriteria(searchRequest);

    // 1. Deduplicate combined worker results using E4 PropertyHashTable
    const { hashTable, uniqueProperties } = indexPropertiesById(rawItems);

    // 2. Apply E4 Quick Sort when sorting is explicitly requested (no unapproved ranking)
    const orderedItems = validated.sort
      ? sortProperties(uniqueProperties, {
          sortBy: validated.sort.by,
          order: validated.sort.order
        })
      : uniqueProperties;

    // 3. Apply pagination if requested
    let pagedItems = orderedItems;
    let page = 1;
    let limit = orderedItems.length;
    if (validated.pagination) {
      page = validated.pagination.page;
      limit = validated.pagination.limit;
      const offset = (page - 1) * limit;
      pagedItems = orderedItems.slice(offset, offset + limit);
    }

    return {
      ok: true,
      op: 'combine',
      total_results: orderedItems.length,
      page,
      limit,
      sort_applied: validated.sort ?? null,
      dsa_metadata: {
        hash_table_size: hashTable.size(),
        hash_collisions: hashTable.getStats().collisions,
        sorting_algorithm: validated.sort ? 'QUICK_SORT' : null
      },
      items: pagedItems
    };
  }

  if (op === 'shutdown') {
    return { ok: true, op: 'shutdown', shutdown: true };
  }

  return {
    ok: false,
    code: 'VALIDATION_ERROR',
    message: `Unsupported E4 worker operation: '${String(op)}'.`
  };
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity
});

async function run() {
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    let req;
    try {
      req = JSON.parse(trimmed);
    } catch {
      writeJsonLine({
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON command sent to E4 workerRunner.'
      });
      continue;
    }

    try {
      const response = await handleCommand(req);
      writeJsonLine(response);
      if (response.shutdown) {
        break;
      }
    } catch (error) {
      writeJsonLine({
        ok: false,
        code: error?.code || 'DATA_PROVIDER_ERROR',
        message: error?.message || 'E4 workerRunner error.'
      });
    }
  }

  await closePool();
}

run().catch(async (err) => {
  writeJsonLine({
    ok: false,
    code: 'DATA_PROVIDER_ERROR',
    message: err?.message || 'Fatal E4 workerRunner failure.'
  });
  await closePool();
  process.exitCode = 1;
});
