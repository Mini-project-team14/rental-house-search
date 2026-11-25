/**
 * Quick Sort implementation for E4 Search and Ranking Engine.
 *
 * Uses a non-mutating shallow copy and 3-way partitioning around a middle pivot,
 * handling empty arrays, single-element arrays, and duplicate values safely
 * without modifying the original input dataset.
 */

export const ALLOWED_SORT_FIELDS = ['rent', 'property_id', 'relevance_score'];
export const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

/**
 * Three-way partition (Dutch National Flag) splits arr[low..high] into:
 * - [low .. lt - 1]     elements < pivot
 * - [lt .. gt]          elements == pivot (duplicates grouped cleanly)
 * - [gt + 1 .. high]    elements > pivot
 */
function partitionThreeWay(arr, low, high, compareFn) {
  const mid = low + Math.floor((high - low) / 2);
  const pivot = arr[mid];

  let lt = low;
  let i = low;
  let gt = high;

  while (i <= gt) {
    const cmp = compareFn(arr[i], pivot);
    if (cmp < 0) {
      [arr[lt], arr[i]] = [arr[i], arr[lt]];
      lt += 1;
      i += 1;
    } else if (cmp > 0) {
      [arr[i], arr[gt]] = [arr[gt], arr[i]];
      gt -= 1;
    } else {
      i += 1;
    }
  }

  return { lt, gt };
}

function quickSortRecursive(arr, low, high, compareFn) {
  if (low >= high) {
    return;
  }

  const { lt, gt } = partitionThreeWay(arr, low, high, compareFn);
  quickSortRecursive(arr, low, lt - 1, compareFn);
  quickSortRecursive(arr, gt + 1, high, compareFn);
}

/**
 * Sorts a copy of `items` using Quick Sort and `compareFn`, leaving `items` unchanged.
 *
 * @param {Array} items - Input array to sort
 * @param {Function} [compareFn] - Comparator returning <0, 0, or >0
 * @returns {Array} New sorted array
 */
export function quickSort(items, compareFn = (a, b) => (a < b ? -1 : a > b ? 1 : 0)) {
  if (!Array.isArray(items)) {
    throw new TypeError('Input to quickSort must be an array.');
  }
  if (typeof compareFn !== 'function') {
    throw new TypeError('compareFn must be a function.');
  }

  const copy = [...items];
  if (copy.length <= 1) {
    return copy;
  }

  quickSortRecursive(copy, 0, copy.length - 1, compareFn);
  return copy;
}

/**
 * Sorts property records by an explicitly requested approved schema field.
 * Does NOT invent a custom ranking formula or default sort criterion.
 *
 * @param {Array} properties - Property records
 * @param {{ sortBy: string, order?: 'asc'|'desc' }} options
 * @returns {Array} New sorted array of property records
 */
export function sortProperties(properties, { sortBy, order = 'asc' } = {}) {
  if (!Array.isArray(properties)) {
    throw new TypeError('properties must be an array.');
  }
  if (!ALLOWED_SORT_FIELDS.includes(sortBy)) {
    throw new Error(
      `Unsupported sortBy '${sortBy}'. Allowed fields: ${ALLOWED_SORT_FIELDS.join(', ')}.`
    );
  }
  const normalizedOrder = String(order).toLowerCase();
  if (!ALLOWED_SORT_ORDERS.includes(normalizedOrder)) {
    throw new Error(
      `Unsupported sort order '${order}'. Allowed orders: ${ALLOWED_SORT_ORDERS.join(', ')}.`
    );
  }

  const direction = normalizedOrder === 'desc' ? -1 : 1;

  return quickSort(properties, (a, b) => {
    const valA = Number(a?.[sortBy] ?? 0);
    const valB = Number(b?.[sortBy] ?? 0);

    if (valA < valB) return -1 * direction;
    if (valA > valB) return 1 * direction;
    return 0;
  });
}
