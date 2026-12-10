/**
 * Separate-Chaining Hash Table implementation for E4 Search and Ranking Engine.
 *
 * Purpose in E4:
 * - Supports O(1) average-case in-memory lookup and deduplication of filtered
 *   property records by property_id (or other approved keys) during search/ranking.
 * - Does NOT replace PostgreSQL or E1's persistent B-tree indexes.
 */
//Hash look up is used for fast retrieval
export class PropertyHashTable {
  /**
   * @param {number} [capacity=32] - Number of hash buckets (must be a positive integer).
   */
  constructor(capacity = 32) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError('HashTable capacity must be a positive integer.');
    }
    this.capacity = capacity;
    this.buckets = Array.from({ length: capacity }, () => []);
    this.count = 0;
    this.collisions = 0;
  }

  /**
   * Generates a deterministic bucket index for a key using a polynomial rolling hash.
   *
   * @param {string|number} key
   * @returns {number} Bucket index in [0, capacity - 1]
   */
  hash(key) {
    if (key === null || key === undefined) {
      throw new TypeError('Hash key cannot be null or undefined.');
    }
    const str = String(key).trim();
    if (str.length === 0) {
      throw new TypeError('Hash key cannot be an empty string.');
    }

    let hashValue = 0;
    for (let i = 0; i < str.length; i += 1) {
      hashValue = (hashValue * 31 + str.charCodeAt(i)) % this.capacity;
    }
    return hashValue;
  }

  /**
   * Inserts a new key-value pair or updates the value if the key already exists.
   * Collisions (different keys mapping to the same bucket) are handled via separate chaining.
   *
   * @param {string|number} key
   * @param {*} value
   * @returns {{ inserted: boolean, updated: boolean, bucketIndex: number, collision: boolean }}
   */
  insert(key, value) {
    const bucketIndex = this.hash(key);
    const normalizedKey = String(key).trim();
    const bucket = this.buckets[bucketIndex];

    for (let i = 0; i < bucket.length; i += 1) {
      if (bucket[i].key === normalizedKey) {
        bucket[i].value = value;
        return { inserted: false, updated: true, bucketIndex, collision: false };
      }
    }

    const collision = bucket.length > 0;
    if (collision) {
      this.collisions += 1;
    }

    bucket.push({ key: normalizedKey, value });
    this.count += 1;

    return { inserted: true, updated: false, bucketIndex, collision };
  }

  /**
   * Searches for a stored record by key.
   *
   * @param {string|number} key
   * @returns {*|null} Stored value if found, otherwise null
   */
  search(key) {
    const bucketIndex = this.hash(key);
    const normalizedKey = String(key).trim();
    const bucket = this.buckets[bucketIndex];

    for (let i = 0; i < bucket.length; i += 1) {
      if (bucket[i].key === normalizedKey) {
        return bucket[i].value;
      }
    }
    return null;
  }

  /**
   * Checks whether a key exists in the hash table.
   */
  has(key) {
    return this.search(key) !== null;
  }

  /**
   * Deletes an entry by key if it exists.
   *
   * @param {string|number} key
   * @returns {boolean} True if removed, false if key was not found
   */
  delete(key) {
    const bucketIndex = this.hash(key);
    const normalizedKey = String(key).trim();
    const bucket = this.buckets[bucketIndex];

    for (let i = 0; i < bucket.length; i += 1) {
      if (bucket[i].key === normalizedKey) {
        bucket.splice(i, 1);
        this.count -= 1;
        return true;
      }
    }
    return false;
  }

  /**
   * Returns all stored keys in bucket order.
   */
  keys() {
    const result = [];
    for (const bucket of this.buckets) {
      for (const entry of bucket) {
        result.push(entry.key);
      }
    }
    return result;
  }

  /**
   * Returns all stored values in bucket order.
   */
  values() {
    const result = [];
    for (const bucket of this.buckets) {
      for (const entry of bucket) {
        result.push(entry.value);
      }
    }
    return result;
  }

  /**
   * Returns current number of stored entries.
   */
  size() {
    return this.count;
  }

  /**
   * Returns inspection metrics for testing and complexity demonstration.
   */
  getStats() {
    const nonEmptyBuckets = this.buckets.filter((b) => b.length > 0).length;
    return {
      size: this.count,
      capacity: this.capacity,
      loadFactor: Number((this.count / this.capacity).toFixed(4)),
      nonEmptyBuckets,
      collisions: this.collisions
    };
  }
}

/**
 * Indexes an array of property records in a PropertyHashTable keyed by property_id.
 * Preserves insertion order in `uniqueProperties` while avoiding duplicates.
 */
export function indexPropertiesById(properties = [], capacity = 32) {
  if (!Array.isArray(properties)) {
    throw new TypeError('properties must be an array.');
  }

  const tableCapacity = Math.max(capacity, properties.length * 2 || 32);
  const hashTable = new PropertyHashTable(tableCapacity);
  const uniqueProperties = [];

  for (const property of properties) {
    if (property && property.property_id !== undefined && property.property_id !== null) {
      const res = hashTable.insert(property.property_id, property);
      if (res.inserted) {
        uniqueProperties.push(property);
      }
    }
  }

  return { hashTable, uniqueProperties };
}
