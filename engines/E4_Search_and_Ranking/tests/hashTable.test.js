import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PropertyHashTable,
  indexPropertiesById
} from '../src/algorithms/hashTable.js';

test('H1. Insert property records and search for existing keys', () => {
  const table = new PropertyHashTable(16);
  const prop1 = { property_id: 1, property_type: 'Rental House', rent: 18000 };
  const prop2 = { property_id: 2, property_type: 'PG', rent: 7500 };

  const res1 = table.insert(prop1.property_id, prop1);
  const res2 = table.insert(prop2.property_id, prop2);

  assert.equal(res1.inserted, true);
  assert.equal(res2.inserted, true);
  assert.equal(table.size(), 2);
  assert.deepEqual(table.search(1), prop1);
  assert.deepEqual(table.search('2'), prop2);
  assert.equal(table.has(1), true);
});

test('H2. Search for missing key returns null and has() returns false', () => {
  const table = new PropertyHashTable(8);
  table.insert(10, { property_id: 10, rent: 10000 });

  assert.equal(table.search(999), null);
  assert.equal(table.has(999), false);
});

test('H3. Handles hash collisions cleanly using separate chaining', () => {
  // Capacity of 2 forces collisions across multiple keys
  const table = new PropertyHashTable(2);

  table.insert('1', { property_id: 1, rent: 5000 });
  table.insert('2', { property_id: 2, rent: 6000 });
  table.insert('3', { property_id: 3, rent: 7000 });
  table.insert('4', { property_id: 4, rent: 8000 });

  const stats = table.getStats();
  assert.equal(stats.size, 4);
  assert.ok(stats.collisions >= 2);
  assert.equal(table.search('1').rent, 5000);
  assert.equal(table.search('2').rent, 6000);
  assert.equal(table.search('3').rent, 7000);
  assert.equal(table.search('4').rent, 8000);
});

test('H4. Handles duplicate keys by updating existing entry without increasing size', () => {
  const table = new PropertyHashTable(8);
  table.insert(5, { property_id: 5, rent: 12000 });
  const updateRes = table.insert(5, { property_id: 5, rent: 13500 });

  assert.equal(updateRes.inserted, false);
  assert.equal(updateRes.updated, true);
  assert.equal(table.size(), 1);
  assert.equal(table.search(5).rent, 13500);
});

test('H5. Deletes existing entries and returns false for missing keys', () => {
  const table = new PropertyHashTable(8);
  table.insert(1, { property_id: 1 });
  table.insert(2, { property_id: 2 });

  assert.equal(table.delete(1), true);
  assert.equal(table.size(), 1);
  assert.equal(table.search(1), null);
  assert.equal(table.delete(1), false);
  assert.equal(table.delete(999), false);
});

test('H6. indexPropertiesById deduplicates records cleanly', () => {
  const duplicateList = [
    { property_id: 1, rent: 10000 },
    { property_id: 2, rent: 15000 },
    { property_id: 1, rent: 11000 }
  ];

  const { hashTable, uniqueProperties } = indexPropertiesById(duplicateList);
  assert.equal(hashTable.size(), 2);
  assert.equal(uniqueProperties.length, 2);
  assert.equal(hashTable.search(1).rent, 11000);
});
