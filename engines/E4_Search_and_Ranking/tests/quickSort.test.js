import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  quickSort,
  sortProperties
} from '../src/algorithms/quickSort.js';

// Sample property fixtures for sorting unit tests
const FIXTURE_PROPERTIES = [
  { property_id: 3, property_type: 'Rental House', rent: 22000, relevance_score: 0.7 },
  { property_id: 1, property_type: 'PG', rent: 7500, relevance_score: 0.95 },
  { property_id: 4, property_type: 'PG', rent: 12000, relevance_score: 0.85 },
  { property_id: 2, property_type: 'Rental House', rent: 12000, relevance_score: 0.9 }
];

test('Q1. Quick Sort sorts an unsorted numeric array without mutating original', () => {
  const original = [42, 7, 19, 3, 25, 11];
  const snapshot = [...original];

  const sorted = quickSort(original, (a, b) => a - b);
  assert.deepEqual(sorted, [3, 7, 11, 19, 25, 42]);
  assert.deepEqual(original, snapshot);
});

test('Q2. Quick Sort handles empty array and single-element array', () => {
  assert.deepEqual(quickSort([]), []);
  assert.deepEqual(quickSort([99]), [99]);
});

test('Q3. Quick Sort handles duplicate values cleanly', () => {
  const arr = [15, 5, 15, 5, 10, 15, 5];
  assert.deepEqual(quickSort(arr, (a, b) => a - b), [5, 5, 5, 10, 15, 15, 15]);
});

test('Q4. sortProperties sorts by rent ascending and descending without mutating input', () => {
  const snapshot = JSON.stringify(FIXTURE_PROPERTIES);

  const asc = sortProperties(FIXTURE_PROPERTIES, { sortBy: 'rent', order: 'asc' });
  assert.deepEqual(
    asc.map((p) => p.rent),
    [7500, 12000, 12000, 22000]
  );

  const desc = sortProperties(FIXTURE_PROPERTIES, { sortBy: 'rent', order: 'desc' });
  assert.deepEqual(
    desc.map((p) => p.rent),
    [22000, 12000, 12000, 7500]
  );

  assert.equal(JSON.stringify(FIXTURE_PROPERTIES), snapshot);
});

test('Q5. sortProperties supports property_id and relevance_score and rejects unsupported fields', () => {
  const byId = sortProperties(FIXTURE_PROPERTIES, { sortBy: 'property_id', order: 'asc' });
  assert.deepEqual(byId.map((p) => p.property_id), [1, 2, 3, 4]);

  const byScoreDesc = sortProperties(FIXTURE_PROPERTIES, { sortBy: 'relevance_score', order: 'desc' });
  assert.deepEqual(byScoreDesc.map((p) => p.property_id), [1, 2, 4, 3]);

  assert.throws(() => sortProperties(FIXTURE_PROPERTIES, { sortBy: 'unknown_col' }));
  assert.throws(() => sortProperties(FIXTURE_PROPERTIES, { sortBy: 'rent', order: 'random' }));
});
