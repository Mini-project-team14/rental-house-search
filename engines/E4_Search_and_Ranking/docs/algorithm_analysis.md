# E4 Algorithm Complexity Analysis

- **Engine:** E4 – Search and Ranking Engine

---

## 1. Hash Table (`PropertyHashTable` with Separate Chaining)

Let $n$ be the number of stored property entries and $m$ be the bucket capacity (load factor $\alpha = n / m$).

| Operation | Average Case | Worst Case | Space Complexity | Explanation |
|---|---|---|---|---|
| **Insertion (`insert`)** | $O(1)$ | $O(n)$ | $O(n + m)$ | Hashing takes $O(k)$ for key length $k$ (constant for IDs); checks the short bucket chain of average length $\alpha$. Worst case occurs only if all keys collide into one bucket. |
| **Search (`search` / `has`)** | $O(1)$ | $O(n)$ | $O(1)$ auxiliary | Computes bucket index directly and scans only that bucket's chain. |
| **Deletion (`delete`)** | $O(1)$ | $O(n)$ | $O(1)$ auxiliary | Locates entry in its bucket chain and removes it in-place. |

---

## 2. Quick Sort (`quickSort` with 3-Way Partitioning)

Let $n$ be the number of matching property records being sorted.

| Case | Time Complexity | Explanation |
|---|---|---|
| **Best Case** | $O(n \log n)$ *(or $O(n)$ when all elements are equal)* | Middle pivot divides array evenly into $\approx n/2$ subproblems at each of $\log_2 n$ recursion levels; 3-way partition finishes in $O(n)$ when all keys are duplicates. |
| **Average Case** | $O(n \log n)$ | Expected balanced partitions across random/typical rent distributions yield $\approx \log_2 n$ depth with $O(n)$ partition work per level. |
| **Worst Case** | $O(n^2)$ | Occurs only on pathological inputs where the chosen middle pivot repeatedly lands near the minimum or maximum value at every level. |

### Space Complexity

- **Auxiliary Recursion Stack:** $O(\log n)$ average, $O(n)$ worst case.
- **Output Copy:** $O(n)$ because `quickSort()` copies the input array (`[...items]`) to guarantee the original dataset is never mutated.

> **Note:** Performance claims are restricted to asymptotic complexity and verified functional tests; no synthetic speedup claims are asserted without benchmark measurements.
