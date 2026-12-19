// Reference responses keyed by problem ID. Each answers that lesson's interview prompt.
const responses = `
1|Map each number to all earlier indices. Emit every index for target minus the current value, then append the current index. Expected time is O(n + output).
2|For base b, emit sum % b and carry sum / b; each digit must lie in [0,b-1]. Continue while either input or the carry remains.
3|When a window strictly improves the best length, save its left endpoint. On ties keep the earlier start, then return that substring.
4|Partition the sorted arrays so exactly k elements lie on the left (1-based rank). Once both cross-boundary comparisons are valid, return the larger left endpoint.
5|Manacher's algorithm mirrors the radius already calculated on the opposite side of the rightmost palindrome center, caps it at the frontier and expands outside known territory.
6|For r > 1, the cycle is 2r-2. Iterate the vertical and interior diagonal indices for each row; r=1 returns the original text.
7|Before appending digit d, compare the magnitude with (limit-d)/b using wide arithmetic and the correct signed limit; replace decimal multiplication/division with base b.
8|Keep scanning consecutive digits after detecting overflow, without updating the clamped result; return the cursor where digit consumption stopped.
10|For x+, a matching character either starts the repeated token or extends an existing x+ match. Unlike star, the token cannot be omitted.
11|Width becomes x[right]-x[left]. Moving inward reduces width; retaining the shorter wall still cannot improve the height limit under sorted coordinates.
15|Keep duplicate anchors as separate indices. On a matching pair count the product of endpoint multiplicities, or choose two from the same remaining run when values equal.
16|Compare absolute errors first and sums second: replace when error is smaller or equal with a smaller sum. An exact target is optimal.
17|Walk the dictionary trie as each keypad digit is processed. Explore only existing children for its letters; emit terminal words when all digits are used.
18|After sorting, recursively fix k-2 values and solve two-sum with two pointers. Skip duplicate sibling anchors and use wide limits to prune impossible branches.
19|Check each advance of the lead pointer. If the list ends before n steps, reject the request or leave it unchanged according to the chosen invalid-input contract.
20|Store opening indices on the stack. Report the current index for an invalid closing symbol and an unmatched opening index (or end position) for an incomplete prefix.
21|Keep each nonempty list head in a min-heap. Pop, attach that node, and push its successor. N nodes and k lists take O(N log k) time, O(k) extra space.
22|Add an opening only when depth < cap and openings remain. Add a closing only when depth>0. Depth is opens minus closes; emit when all pairs are complete.
23|Merge lists in balanced pairwise rounds; each round visits at most N nodes and there are O(log k) rounds. An iterative implementation uses no priority queue.
24|Recursive swapping requires O(n) call stack space in ordinary C++; use a dummy predecessor and an iterative pointer loop for constant auxiliary space.
25|Reverse a complete k-node block, walk the next k nodes unchanged, then repeat. Check whether the final incomplete block must remain unchanged.
26|For sorted values, copy x when write<2 or x differs from nums[write-2]. This preserves two occurrences of each run.
27|If stability matters, write only when read and write differ. If ordering is irrelevant, replace removed items with the last unprocessed value and shrink the active region.
28|Precompute KMP's prefix table once and retain the current matched-prefix length and total character position across chunks. No old text needs to be kept.
29|Use wide unsigned magnitudes; apply the dividend's sign to the remainder under truncation toward zero. Maintain a=b*q+r, with absolute r smaller than absolute b.
31|Find the rightmost descent, swap its left value with the rightmost smaller suffix value, then reverse the suffix to descending order. If no descent exists, reverse all.
33|On equal endpoint and midpoint values, no comparison reveals the sorted half. Safely shrink tied boundaries; the worst case is linear.
34|Subtract lower_bound(target) from upper_bound(target). The difference is the count, including zero when absent.
35|Use upper_bound: move the low boundary right whenever the midpoint value is <= target.
36|For row, column and box, remember the first coordinate where each digit occurs. A repeated digit reports that coordinate and the current cell.
37|Choose the unfilled cell with the fewest legal candidates. A zero-candidate cell fails immediately; maintain and undo the same occupancy constraints.
39|After picking candidate i, recurse starting at i+1. When input repeats values, sort and skip equal siblings to produce unique combinations.
40|For unlimited reuse recurse from the chosen index again. Positive values decrease the remaining sum, ensuring termination; continue to skip equal sibling candidates.
41|Use a hash set for O(n) extra space or copy and sort the values. Cyclic placement's space advantage depends on permission to modify the array.
42|Compute each bar's depth by the same boundary maximum rule, then multiply by that bar's width before summing volumes.
44|Yes. In a one-row DP preserve the old diagonal before overwriting; for a star combine the current-row left entry and previous-row same-column entry.
45|Track the farthest point reached by the current BFS layer. If its boundary is reached before the end and the next frontier has not increased, the end is unreachable.
46|After sorting, use a used array with sibling deduplication; or keep a per-depth set of swapped values. Undo each swap before exploring another branch.
47|Find the rightmost ascent, swap that pivot with the rightmost greater suffix value and reverse the suffix. A fully descending array has no successor.
48|Transpose the square matrix, then reverse each column for a counterclockwise rotation. Alternatively reverse rows vertically first, then transpose.
49|Use a sorted word or sorted (character,count) pairs as a canonical signature; do not assume a fixed lowercase alphabet.
50|Reduce base and products modulo m at every step. Squaring still takes O(log n) multiplications; use safe modular multiplication if products exceed the integer type.
51|For first-row placements in the left half, double the solutions by reflection. With odd n, explore the center-column branch separately without doubling that entire branch.
53|Track the candidate start each time a new subarray begins. On an improved sum, record both boundaries; seed from the first item for all-negative arrays.
54|Start at the bottom-right and choose a direction order, shrinking the associated edge after each pass. Check bounds before each side to avoid duplicate cells.
55|With exact jumps, furthest reach no longer implies all smaller positions are reachable. Mark reachable individual positions, or follow the unique forward successor when there is only one legal jump.
56|Half-open intervals [a,b) and [b,c) do not overlap. Merge only when next.start < current.end unless adjacent ranges are intentionally coalesced.
57|Keep an ordered map keyed by start. Find overlapping predecessor and successor intervals, erase those merged and insert the combined interval.
58|Track the length of the current word and last completed nonempty word while scanning forward. At the end return the current length if nonzero, otherwise the last one.
59|Maintain rectangular top/bottom/left/right bounds and stop after m*n visits. Recheck the remaining boundaries before each side to avoid revisiting a thin row or column.
61|A left rotation by k is a right rotation by (n-k%n)%n. Form the circular chain and split at the corresponding new tail.
62|Initialize the start only if unblocked. Set a blocked cell's count to zero; otherwise add paths from top and left, including first-row/column effects.
63|Add a state showing whether the one removal was used. Entering an obstacle consumes it, ordinary cells preserve it; sum both allowed destination states.
64|Use a separate rolling array. At column j, dp[j] is the old top and dp[j-1] the new left value, so the source grid remains intact.
67|For base b, each digit is sum%b and the propagated carry sum/b. Continue through residual carry and reverse least-significant-first output.
69|Find the floor root using x<=n/x for positive x. Return it if its square is exact, otherwise floor+1; treat zero separately.
70|The 2-by-2 transition matrix [[1,1],[1,0]] generates consecutive Fibonacci-type values. Binary exponentiation applies n transitions in O(log n) operations.
71|For relative paths retain unresolved leading .. components instead of dropping them. Pop an ordinary component when possible; absolute paths cannot move above root.
72|Swapping the input strings swaps insertion and deletion costs. Initialize and transition with the correct directional costs instead of assuming symmetry.
73|Use the top-left cell to encode one of the first-row/column conditions and one external flag for the other. Capture both meanings before marking interior cells.
74|Flattening requires globally ordered row ranges. If ranges overlap, binary-search each sorted row; if columns are sorted too, staircase search is another option.
75|Make stable output groups for 0,1,2 preserving encounter order within each, using extra storage. The Dutch-flag swaps do not generally preserve stability.
76|Track the minimum length and all starts at that length. Reset on a shorter cover, append on a tie, and continue shrinking and extending the window.
77|Keep increasing k indices. Increment the rightmost index that has room, then reset following indices to consecutive successors; yield each combination on demand.
78|Sort and treat a run of d equal values as the choice to append zero through d copies to each prior subset. This prevents duplicate subsets.
79|Build a trie of all words and follow trie edges during board DFS. Missing edges prune; terminals emit words, and path-specific visited markers prevent cell reuse.
80|For k=0 return zero. Otherwise copy when write<k or x!=nums[write-k], preserving at most k occurrences per sorted run.
81|No: an array of equal values with potentially one different target can force looking at every element. Duplicate-safe search can degrade to O(n).
82|Count each equal-value run and append its nodes only if the run length is exactly two; reconnect the retained tail to the next qualifying run.
83|Walk to the last node of each run and attach that node to the retained tail, then move to the next run. A dummy head handles replacement of the first node.
84|Use prefix sums of the widths; when popping a bar, multiply its height by the total width inside its previous-smaller and next-smaller boundaries.
85|When a histogram rectangle improves the maximum, record its height, left and right boundaries. Bottom is current row and top is bottom-height+1.
86|Build and maintain three stable chains for lower, equal and greater values, detaching visited links. Concatenate the nonempty chains.
88|Because merging fills from the back, choose the second array on an equality if records from the first array should precede equal records from the second.
90|Group values by frequency. Distinct subset count is the product of (frequency+1), since each distinct value independently contributes zero through its count.
91|Multiply each one-character or two-character predecessor count by the number of concrete decodings allowed by those symbols, using the required modulus.
92|Locate or validate the right endpoint before rewiring. If it exceeds the list, either reject or explicitly clamp according to the defined contract.
93|Branch each wildcard over digits 0–9 while forming parts; prune on leading zeros, values above 255, and insufficient or excessive remaining characters.
94|Temporarily connect an inorder predecessor's empty right link back to its ancestor. On returning through that thread, erase it before visiting the ancestor and moving right.
96|Define dp[n][h] as BST shapes on n keys with height at most h. For each root combine counts of left and right subtree sizes at height h-1, consistently defining empty height.
97|Use a counting DP rather than Boolean. Add every matching predecessor from either input; distinct valid choices of source indices count separately.
98|Carry an exclusive upper bound into left children and inclusive lower bound into right children. Track inclusivity explicitly rather than subtracting one near integer limits.
100|For matching root values, try direct child pairing or cross pairing. Memoizing node pairs avoids repeatedly testing the same subtree pairs.
101|Enqueue mirrored pairs (left,right). After null/value checks, enqueue outer and inner mirrored children in pairs.
102|Run ordinary BFS and reverse the vector of completed levels, or prepend completed levels to a deque.
103|Pop a current-level stack and push its children into the next stack in the opposite order. Swap stacks and reverse the child-push direction at every level.
104|Count queue levels by snapshotting layer size before adding its children. Depth is number of completed nonempty levels; an empty tree has depth zero.
105|With equal values, the same root value can occur at multiple inorder split positions, so traversals may no longer determine a unique tree without identities or restrictions.
106|Traverse postorder from the end with an unfinished-ancestor stack and reverse inorder cursor. Attach right children until the cursor matches; pop matched ancestors before attaching a left child.
108|Count the nodes, recursively construct the left half, consume the current list node as root, then construct the right half. This uses inorder consumption instead of repeated midpoint scans.
109|Choose left subtree size (n-1)/2 rather than n/2, consume the next node as root, and construct the remaining right subtree. Both central choices can preserve height balance.
110|Return child heights and the deepest violating node with its depth. Compute the current balance and choose the deepest violation among current and child candidates.
111|A missing child is not a route to a leaf. If one child exists, follow it; otherwise choose the smaller of the two child depths.
112|Carry both remaining sum and current path. At leaves that satisfy the remaining target, copy the path into the output; undo the append on return.
113|Yield a copy of each valid path immediately via callback or generator, keeping only the active recursive path in memory.
114|Visit right then left recursively and use a saved next pointer. Set current.right to next, clear current.left, then record current as next.
115|Use the same matching-position recurrence, applying modulo M after each addition. Additive counting does not require M to be prime.
116|Walk each existing next-chain and append nonnull children to a fresh next-chain using a dummy head and tail. Terminate the tail before moving down.
118|Yield each row from the previous row using adjacent sums and edge ones, then discard the previous row.
119|Use the exact binomial ratio C(n,k+1)=C(n,k)*(n-k)/(k+1); start at 1 and use wide intermediates.
120|Store which child minimizes future cost or retain the full DP table, then follow the chosen child from top to bottom to reconstruct indices.
121|Keep the index of the minimum earlier price. When selling improves profit, record that index as buy and current index as sell.
122|A per-sale fee may make several small profitable individual trades worse than one combined trade. Track holding and cash states and charge the fee once per completed trade.
123|Use hold and cash states for each trade count from 1 through k. Transition from the legal previous state; if k>=n/2 use the unlimited-trades shortcut.
124|Store the endpoint for each downward gain and record both endpoints when a through-node path improves the answer. Recover their connecting path via parent links or retained decisions.
125|Define Unicode normalization and case folding, then compare normalized code points or grapheme units according to the intended palindrome definition, rather than UTF-8 bytes.
127|Run BFS and retain all predecessors that attain a word's minimum distance. Backtrack through that predecessor DAG to enumerate every shortest sequence.
128|Iterate unique values so repeated input copies do not start the same consecutive run repeatedly. Only start when the predecessor is absent from the set.
129|Update prefix = prefix*b+digit, require 0<=digit<b, and add complete values at leaves.
130|Use eight-neighbor flood fill from boundary cells; preserve all cells reachable under diagonal escape and convert the others.
131|Precompute palindrome intervals and use DP on prefixes: minimize prior segment count plus one for each palindromic ending segment. For nonempty input subtract one from the minimum segment count to obtain cuts.
132|Expand centers and update the minimum cuts at each right endpoint from the left prefix cuts, processing centers in increasing order. Only a cut array is necessary.
133|Key the clone map by original node identity. Distinct objects with equal labels must yield distinct cloned nodes.
134|A bounded tank can discard surplus fuel, invalidating the simple total-surplus proof. Check capacity-aware transitions or derive a feasibility method reflecting fuel saturation.
135|Track increasing and decreasing slope lengths and the prior peak. Sum their triangular candy totals, accounting for the shared peak at one more than the longer slope.
136|XOR all values to get a xor b; split by one set bit in that XOR, and XOR each bucket to recover one singleton.
137|Count set bits at each position modulo five under the five-repeat assumption. Reconstruct each bit of the singleton, including its sign bit if applicable.
138|Interleave each clone immediately after its original. Assign clone.random from original.random.next, then separate and restore the original list links.
139|Use prefix DP with trie walks; store minimum word count and a predecessor boundary for every reachable prefix. Backtrack from the final boundary.
141|Once Floyd pointers meet, hold one at the meeting and move the other around the loop until it returns. Count the edges traversed.
142|Find the loop entry, then walk the cycle until a node's next points to that entry. Set that one link to null.
143|Extract alternating positions into their two half-lists, reverse the second half, and append it to the first. Preserve the original middle for odd length.
144|When using a LIFO stack, push the right child before left so the left child is visited first after the root.
145|Track a last-completed pointer. Descend left, then right if not already completed, otherwise pop and record the node.
146|Store expiry timestamps and remove expired entries from both map and recency list. For proactive expiry, use a min-heap of versioned expiration entries to ignore stale updates.
148|Merge runs of lengths 1,2,4,... until covering the list. Split and reconnect linked runs with pointers, removing recursive stack usage.
150|Distinguish unary minus from binary subtraction during parsing and apply unary negation to one operand, or absorb the sign into a numeric token when valid.
151|Find word boundaries while scanning backward, emit a word in original order and one separator. If only a reverse stream is available, buffer the current word.
152|Store the starting index alongside both maximum and minimum ending products. Propagate each candidate's origin and save endpoints whenever the global maximum improves.
153|If the midpoint equals the right endpoint, safely decrement right by one. Duplicate-heavy input may require O(n) work.
155|Store current minimum and maximum with every stack entry or use two auxiliary extrema stacks. Popping restores the preceding extrema in constant time.
160|Find both cycle entries. One cyclic and one acyclic list cannot intersect. For two cyclic lists determine whether their cycles coincide; if entries match, check common prefix before the entry.
162|Define whether a plateau qualifies as a peak. Tied neighbors can make direction ambiguous, so scan or handle an equal region explicitly instead of assuming a strict slope.
167|For a matching pair of distinct endpoint values multiply the two run lengths; for identical endpoint values choose two among the remaining equal run. Skip processed runs.
169|Merge weighted summaries by adding counts for the same candidate or cancelling the smaller residual for different candidates. Verify the final candidate if a majority is not guaranteed.
172|Base 12 is 2²*3. Count both prime exponents in n!, then take min(floor(v2/2),v3), using repeated division by each prime.
173|Support predecessor search via left subtree and descending rightmost nodes. Direction changes can use parent links or a retained inorder cache if the iterator contract permits extra memory.
174|Survival is a prefix constraint. A later gain cannot undo a lethal initial loss, so maximizing final health may miss paths requiring less initial health. Work backward with minimum-needed states.
189|Move values along cycles of the mapping i -> (i+k)%n, storing the displaced value on each move. There are gcd(n,k) disjoint cycles.
190|Precompute reversal for all 256 byte values. Look up four bytes, then combine the reversed bytes in reversed byte order with unsigned shifts.
191|Precompute popcount for every byte. A 32-bit integer then uses four table lookups and additions.
198|With two forbidden following houses, use dp[i]=max(dp[i-1],value[i]+dp[i-3]), taking zero outside the range for the usual nonnegative input.
199|DFS right before left and record the first node visited at each new depth; that node is the rightmost at its level.
200|Mark a separate visited matrix or coordinate set on discovery. The original grid stays intact at an O(mn) memory cost.
202|After a Floyd meeting, walk a fresh pointer from that value around the cycle to the same value, counting transformations.
203|Use separate dummy heads for retained and removed nodes, detach each input node and append to the matching chain.
204|Sieve primes up to sqrt(R), then mark multiples within [L,R] beginning at max(p*p,ceil(L/p)*p). Exclude zero and one explicitly.
205|Both a and b would map to a; the reverse map cannot assign a uniquely back to both distinct source letters. Reject it.
206|Locate the segment predecessor using a dummy node, reverse just the segment, then connect the predecessor to its new head and the old head to the untouched suffix.
207|Run DFS coloring on the vertices not removed by Kahn's algorithm. A back edge to an active ancestor identifies a directed cycle; recover it using parent pointers.
208|Maintain pass counts and terminal occurrence counts. On a valid deletion decrement along the path, and remove a child only when its pass count reaches zero.
209|Negative numbers break the ordinary monotone sum-window rule. For shortest subarray with sum at least k, use prefix sums and an increasing deque of candidate prefix indices.
210|Use a min-heap of currently zero-indegree vertices instead of a FIFO queue. Choosing the smallest available vertex each time yields the lexicographically smallest legal ordering.
211|Memoize (trie node, pattern index). A variable-length wildcard either consumes no letters and advances the pattern, or follows a child without advancing the wildcard position.
212|Track the number of unreported words in each subtree. On first report of a word decrement along its trie path; prune when a child count becomes zero.
213|Evaluate the two linear exclusion cases and retain decisions for the better one. Backtrack through the take/skip states to reconstruct chosen houses.
214|For appending to the end, find the longest palindromic suffix with the mirrored KMP construction. Append the reverse of the preceding unmatched prefix.
215|A bounded heap is O(n log k) and works on a stream. Randomized quickselect is expected O(n) on a mutable array with quadratic worst case.
216|Compute the minimum and maximum possible sums of the required remaining digits using arithmetic-series bounds. If the remaining target is outside that interval, stop the branch.
217|Sorting and adjacent comparisons takes O(n log n) and may mutate input; a hash set costs O(n) expected time and space. Pairwise comparison trades O(n²) time for constant extra space.
219|Maintain a set of the preceding at most k elements. Query before insertion and evict indices outside the window; k=0 permits no distinct pair.
221|When a DP side length s improves the best at (i,j), record its bottom-right corner. Its top-left is (i-s+1,j-s+1).
225|Enqueue in constant time. For pop, rotate every other element to the back, leaving the last-pushed element at the front; cost shifts to pop.
226|The second inversion swaps each node's children back to their original positions, so the entire original structure and values are restored.
229|Maintain at most k-1 candidate counters. On a new value when all slots are occupied, decrement them all and remove zero counters; verify actual counts in a second pass.
230|Store subtree sizes. Compare k with left-size+1; recurse left, return the current key, or recurse right with the reduced k.
232|A worst-case peek transfers all n elements when the output stack is empty. Since each element is transferred at most once per queue lifetime, amortized cost is constant.
234|Recurse to the tail, and advance a separate front pointer when returning. Compare matching values without mutating links, using O(n) stack frames.
235|Verify both target keys exist with BST search before split-point descent. Return the defined failure result when one is missing.
236|Propagate both found flags together with the candidate ancestor. Accept a candidate only when both targets exist; handle identical targets according to identity.
237|Deleting a tail needs the predecessor's next link. With only this tail address and no successor, that link is inaccessible under the given contract.
238|Count zeros and multiply nonzero values. With zero zeros divide by each value; with exactly one zero only its index receives that product; with two or more every answer is zero.
239|Maintain two deques of indices, one decreasing and one increasing. Expire both fronts outside the window, then read max and min at their respective fronts.
240|Binary-search each sorted row in O(m log n), which is often better for very few rows. Endpoint checks can eliminate entire rows.
242|Use a hash map keyed by characters or sort both sequences after intended normalization. Use Unicode code points if bytes are not the intended characters.
257|To stream paths in reverse traversal order, visit children in the opposite order. To reverse the contents of each path, emit a reversed copy at its leaf.
260|Yes. XOR cancels an even number of equal values; the residual XOR of the two odd-multiplicity singletons still has a distinguishing set bit.
263|Use a min-heap seeded with 1 and a seen set; pop the next qualifying value and insert each permitted prime product, checking overflow and deduplicating products.
264|Keep one index per prime in the generated array. Append the smallest candidate product once and advance every pointer that produced it.
268|XOR the expected and actual sets to get the XOR of missing values. Separate both sets by a distinguishing set bit and XOR each group.
274|On ascending citations, find the first index i such that citations[i]>=n-i. Then n-i is the H-index; if none exists, return zero.
279|Treat sums as BFS states, with edges adding one perfect square. First arrival at n from zero has the smallest number of additions.
283|Skip writes when read and write indices already match, and zero trailing entries only when nonzero. This preserves the original stable compaction.
287|The speed relation implies that head-to-entry distance plus entry-to-meeting distance is a multiple of the cycle length modulo that length. Equal-speed pointers from head and meeting therefore meet at entry.
289|Store live coordinates in a set and count neighbor contributions in a map only around live cells. Build the next live set according to the survival/birth rules.
290|Check word count against pattern length. An extra word has no pattern position, so return false even if all earlier mappings agree.
295|Use two heaps with delayed deletion counts and live-size tracking, prune expired tops and rebalance. Ordered multisets offer simpler direct removal.
297|Serialize with an explicit preorder stack including null markers. Deserialize using frames for unfinished left/right child slots; consume each token into the next slot.
300|Retain actual source indices of tails plus predecessor indices for each value. Link each new position to the previous length's tail, and follow predecessors from the final longest tail.
303|For online point updates, maintain a Fenwick tree or segment tree with O(log n) update and range-sum query; rebuilding all prefixes per update costs O(n).
304|Use a two-dimensional Fenwick tree: add a point delta along both index dimensions, and compute rectangle sums by inclusion-exclusion of four prefix queries.
307|Initialize the tree with each array value, then add each bucket to its parent index i+(i&-i) when in range. Processing increasing indices builds it in O(n).
309|For a cooldown of d days, a buy on day i can depend on cash from day i-d-1. Keep holding and eligible cash states (or a lagged cash history) and charge the sale transition normally.
310|Find one diameter endpoint by BFS from an arbitrary node, then its farthest node by a second BFS. Recover the diameter path and take its one or two middle vertices.
312|Store the last burst index that attained the interval DP maximum. Recursively reconstruct its left and right subinterval orders, then append that last index.
315|Coordinate-compress distinct values into sorted ranks and update/query a Fenwick tree over those ranks. Equal values share one rank; query strictly below it.
316|Sorting changes the relative order of the source characters. The requested sequence must be a subsequence; use a stack and pop larger characters only if they occur again later.
322|For coins [1,3,4] and amount 6, largest-first yields 4+1+1 (three coins), while 3+3 uses two. DP tests all legal final-coin choices rather than assuming greedy optimality.
328|Maintain a head/tail chain for each residue class of the node's position modulo three. Detach and append each node to its chain; concatenate in the required order.
332|Check directed Euler path degree conditions and connectivity of the nonzero-degree vertices, with the required start. After construction verify that all ticket edges were consumed exactly once, also respecting multiplicity.
337|Store take and skip values at each node. Choose the better root state and recurse through the decisions; taking a node forces both children to be skipped.
338|For positive i, clearing its lowest set bit gives i&(i-1), which has one fewer set bit. Thus dp[i]=1+dp[i&(i-1)], with dp[0]=0.
343|The optimum uses as many threes as possible, except remainder one is represented by 2+2. Compute the power of three with modular exponentiation and multiply the leftover factor modulo M.
344|With distinct letters, reversing length n requires exactly floor(n/2) mirrored swaps. Each fixes two positions; an odd middle position needs none.
345|Define a vowel predicate that recognizes the intended accented/normalized characters, then run the same outward-to-inward swap over eligible code points.
347|Process buckets in descending frequency. Within equal-frequency buckets sort by the value ascending, or use a comparator sorting frequency descending and key ascending.
349|With sorted arrays, move the pointer at the smaller key; when keys match, emit once and skip duplicates of that value on both sides.
350|Build frequency counts for the smaller array to reduce map storage. Scan the larger array, emitting a match while the count is positive and decrementing it.
354|Sort by width ascending and height descending for equal widths, then run LIS with tail indices and predecessors. Backtrack the final chain to recover actual envelopes.
355|Use a stable timestamp cursor for the last emitted message. Each followed timeline seeks to its newest post strictly older than that cursor, then resume the bounded multiway merge.
367|For positive midpoint m compare m to x/m; for exact equality also check x%m==0. This avoids computing a potentially overflowing m*m.
368|For each endpoint store both best chain length and count of ways. Replace the count on a longer predecessor and add on equal length; sum counts across globally longest endpoints.
373|The heap needs at most min(k, number of seeded rows) entries. Orient the shorter array as the row dimension and convert emitted indices back to the required pair order.
374|One false reply invalidates ordinary binary-search elimination. With at most one lie, maintain candidate intervals with 0 and 1 lies used, or repeat each comparison three times and take the majority to recover exact replies.
377|Negative values permit cycles with unchanged sum and can create infinitely many ordered sequences if zero-sum combinations exist. Bound sequence length or impose another finite-state restriction before counting.
378|Globally sorted columns are needed for the staircase count. With only individually sorted rows, count values <= threshold using upper_bound in each row and binary-search the value range.
380|Store a dense vector and a map from value to a set of occurrence indices. On removal swap the target occurrence with the last entry and update both index sets; sample a random vector index.
381|Maintain an additional dense vector of distinct values and reverse index, adding on first occurrence and removing on last. Sample that vector rather than the occurrence vector.
383|Build needed counts from the note and decrement them while streaming magazine characters. Stop successfully once every needed occurrence is consumed.
387|Maintain counts plus a queue of first-seen candidates. On each character update its count and remove queue fronts whose count exceeds one; the remaining front is first unique.
392|Index each character's occurrence positions in t. For each query character, binary-search the first occurrence strictly beyond the previously selected position.
394|Track decoded lengths before repeating groups, including multiplication overflow. Reject or truncate according to a documented cap before allocating or expanding oversized output.
396|For the left-rotation recurrence, the old first value becomes last: F_left = F + n*a[first] - total. Update first over rotations; signs are the inverse of right rotation.
399|A weighted union-find stores each node's ratio to its parent. Root compression multiplies those ratios; for connected variables divide their ratios to the common root.
402|Reverse the comparison so the stack removes smaller preceding digits when a later larger digit improves the number. Preserve the exact remaining digit count.
404|Carry a flag or inspect the parent's right child instead of left child. Sum only when that child is a leaf; still traverse the whole tree.
406|Sort height ascending with k descending for equal heights. Use a Fenwick tree of empty slots to place each person in the (k+1)-st available position in O(log n) time.
409|Place half of each character count on each side; choose at most one odd-count character for the center. Reverse the constructed half for the other side.
410|With negatives, a partial sum exceeding the threshold can later fall under it and removing segments need not preserve feasibility. The nonnegative greedy checker is no longer sound; use a signed partition DP or another proved checker.
413|Maintain per-index maps from difference to count of arithmetic subsequences of length at least two ending there. For every pair, extend prior subsequences of that difference; only extensions count as length at least three.
416|Use a DP table or record the predecessor capacity and item for newly reachable sums. Backtrack from half the total, selecting each item at most once.
417|Reverse traversal from oceans may move only to a strictly higher adjacent cell under strict forward descent; equal-height transitions must be excluded.
421|Store one original index at each leaf of the bit trie (and multiplicity if distinct indices are required). During maximum-XOR querying, follow the chosen bit path and return both source and matched indices.
424|A historical maximum frequency can be kept without decreasing it for the length-only optimum: it supports a valid window of that recorded length when achieved. It may describe an invalid current window, so revalidate before returning actual boundaries.
432|Within each frequency bucket maintain keys in the required age order, for example using a linked list and stored iterators. Define whether age means first insertion or last access; update ordering accordingly.
433|Represent a gene as a compact code, generate its 24 single-position substitutions and check membership in a hash set. Bidirectional BFS reduces explored states when both endpoints can be searched.
435|Sort by end time; maximize total weight of intervals retained using weighted interval scheduling DP. Minimized removal cost is total weight minus maximum retained weight.
437|Store the list of earlier ancestor positions for each prefix sum along the current path. A matching prefix identifies each valid start; emit endpoints and undo positions when backtracking.
438|Maintain a difference map and number of nonzero buckets, updating only the outgoing and incoming symbols. A full-length window matches exactly when the nonzero count is zero.
441|After finding complete row count r, compute n-r*(r+1)/2 using wide arithmetic.
442|After recording duplicates, replace every negative sign-marked element with its absolute value to restore the original input under its positive-value constraints.
443|Disambiguate symbols from counts using an escape convention or length-prefixed runs, e.g. a delimited count plus escaped symbol. An ordinary digit-count format is ambiguous for digit symbols.
445|Reverse input lists, perform ordinary least-significant-digit-first addition, reverse the result, and reverse the inputs back if they must be restored.
450|Detach the inorder successor from its original location, reconnect its right subtree there, then attach the deleted node's left and remaining right subtrees to the successor. Handle a direct-right-child successor separately.
451|Record each character's first index and sort characters by frequency descending, first index ascending on ties. Repeat each character according to its count.
452|At each new nonoverlapping balloon group choose an arrow at the current minimum end; record those positions while performing the same sorted greedy sweep.
454|Generate the n² sums of two arrays, sort them and binary-search matching negative sums from the other pair. This still needs O(n²) sums; block processing trades extra scans/time for a smaller working set.
455|With unequal rewards, maximizing number satisfied is insufficient. Process feasible matches using weighted optimization, e.g. maximum-weight matching or a reward DP after ordering thresholds.
456|Store indices with stack values and the saved 132 '2' candidate, including the paired '3' index. When an earlier smaller value appears, return the three saved indices.
459|Compute all divisors of the string length. A candidate block length d<n works when every character equals s[index%d]; prefix-function periodicity can determine the minimum period and its valid multiples.
460|Use a specified decay policy, e.g. periodically halve all frequencies and rebuild buckets while preserving recency for ties. This changes the LFU policy; eager aging adds occasional linear work.
463|Counting every land-water edge includes boundaries of enclosed lakes. To count only exterior shoreline, flood-fill exterior water (with a padded border) and count edges adjacent to it.
464|A move exceeding target becomes illegal; check exact equality as a win and skip overshooting numbers. Memoize remaining allowed numbers/current total with the changed terminal rule.
473|For m sides, require total divisible by m and assign sticks into m equal-sum buckets with symmetry pruning or subset DP. Reject any stick larger than a side.
474|Record whether an item was selected for each (item,zeros,ones) DP state and backtrack. A full item dimension or carefully recorded versioned predecessors avoids overwritten decisions.
486|Extend interval minimax to consider taking one or two items from each allowed end, subtracting the opponent's optimal score difference for the remaining interval.
491|Require the new value to be strictly greater than the last chosen value rather than greater-or-equal. Continue deduplicating sibling choices by value.
493|Use wide arithmetic for 2*a[j]; sorting still makes the qualifying cross-pair scan monotone for signed values. Keep a pointer that advances only as the inequality holds.
494|Signs on an originally negative entry can be swapped bijectively; convert magnitudes before using the nonnegative subset relation. Still check parity and reachable target magnitude.
496|Compute next-greater answers by original index with a monotone stack. A value alone is ambiguous with duplicates, so queries must specify an occurrence or position.
501|First inorder pass finds the maximum frequency, second collects only values attaining it. Group consecutive equal values; avoid retaining intermediate candidates that will be superseded.
503|Store unresolved original indices during a virtual two-pass scan. On resolution, use (foundIndex-originalIndex+n)%n or the virtual index difference to return forward distance.
509|Compute (F(k),F(k+1)) together using F(2k)=F(k)*(2F(k+1)-F(k)) and F(2k+1)=F(k)^2+F(k+1)^2, recursively halving n.
513|Traverse left before right and update only when depth strictly exceeds the greatest seen depth. Equal-depth later nodes must not replace the earlier leftmost value.
515|Visit with a depth argument. At a newly encountered depth append the node value; otherwise maximize that entry, handling all-negative levels correctly.
516|Minimum deletions to leave a palindrome are n minus the longest palindromic subsequence length. Keep an optimal subsequence and delete all other indices.
518|For each denomination, sum over taking 0 through its available count from the prior-denomination layer. Rolling bounded-knapsack optimization can use residue-class sliding sums.
523|Track frequency of eligible earlier prefix remainders. At right prefix r, add prefixes at most r-2 before lookup so every counted interval has length at least two.
525|Treat zero as -1 and one as +1; seed prefix balance zero with frequency one. For each balance add its earlier frequency to the count, then increment that frequency.
526|Memoize counts of valid completions from every mask. Choose each legal next value with probability proportional to its completion count, then continue recursively; this yields uniform complete arrangements.
529|For a blank reveal, enqueue neighboring unrevealed cells and mark them discovered. For each popped cell count adjacent mines; numbers stop expansion and blanks enqueue neighbors.
530|Use Morris inorder traversal to thread and restore links temporarily, tracking the previous visited value and minimum difference. It uses constant auxiliary space.
540|With sorted triples except one singleton, aligned groups of three hold the same value before the singleton, and alignment shifts after it. Binary-search using group boundary indices and verify the candidate.
541|Buffer up to k characters to reverse them, emit the next k unchanged, and repeat. At end reverse the shorter buffered first part if it has fewer than k characters.
542|Ordinary multi-source BFS is valid for equal move costs. For nonnegative varying traversal costs run multi-source Dijkstra, or 0-1 BFS if costs are only zero/one.
543|Return the deepest descendant and its depth from every subtree. When leftDepth+rightDepth exceeds global diameter, capture the two endpoint nodes (current node if a side is empty).
547|Use DSU over cities. For each newly added road, union its endpoints; count decreases only when they previously belonged to different components.
560|With [4,-1], k=3, a sum of 4 appears too large but becomes exactly 3 when -1 is added. Shrinking would discard a valid start. Prefix lookup handles signed differences without monotonicity.
563|Return a pair (subtree sum,height) from each child. Parent computes its sum and 1+max(child heights) while adding the absolute child-sum difference.
567|Use the same fixed-frequency window and append the left index whenever its difference counts all reach zero instead of returning at the first match.
572|Serialize both trees by preorder with explicit null markers and unambiguous value tokens. Use KMP on tokens, so a matching contiguous serialization represents exactly a rooted subtree.
583|Define DP[i][j] as minimum weighted deletions from prefixes. Equal terminal characters may be kept; otherwise minimize DP[i-1][j]+cost(a[i-1]) and DP[i][j-1]+cost(b[j-1]). Empty-prefix base cases sum deletion costs.
589|Use frames containing a node and the next child index. Emit the node on entering the frame and descend one child at a time, using O(height) frames instead of pushing all siblings at once.
590|Use a frame with the next child index for each active node. Descend in child order; emit a node only when its children are complete. This streams postorder without reversing output.
594|For exact spread two, count a candidate subset using values in [x,x+2], requiring occurrences of both endpoints. Sum frequencies of x, x+1 and x+2 only where both endpoints exist.
617|Allocate every output node independently, including branches where one input is null. Returning a surviving original subtree would share nodes with an input.
621|Choose the most frequent available task with a max-heap and keep cooling tasks in a queue with their next eligible times. Insert idle slots or advance time only when no task can execute.
622|Allocate capacity k+1, treat head==tail as empty and (tail+1)%size==head as full. Keep tail at the next insertion position; modulo preserves wraparound.
623|BFS can insert new nodes when the current level reaches the parents. It uses memory proportional to the widest visited frontier, unlike DFS's call depth.
633|For each smaller nonnegative a with a<=b, test whether c-a² is a perfect square b². This counts unordered solutions including a=b once; a two-pointer scan can also count each hit.
637|During level BFS accumulate count, mean and squared deviations using Welford's algorithm. Divide by count for population variance or count-1 for sample variance when defined.
639|Recompute one- and two-character multiplicities including zero among wildcard expansions. Single zero contributes no decoding; pairs must still represent 10 through 26.
641|Copy the live elements in logical order starting from head into a new array, then set head=0 and tail=size using the new capacity and full/empty convention.
643|Use prefix sums. At each right endpoint r>=k, keep the minimum earlier prefix among indices <=r-k to optimize a total for length at least k; for maximum average, binary-search the average and test adjusted sums.
646|Sort by right endpoint and use weighted interval scheduling: for each pair choose skip or reward plus the best compatible predecessor found by binary search.
647|Use a set of palindrome strings (possibly hashes with collision handling) or a palindromic tree that stores distinct palindromes in O(n) nodes.
648|Tokenize words and separators separately and preserve the original separators. Apply trie replacement only to word tokens under the specified character rules.
649|Whenever the two earliest active senators are compared, record the later one as banned, and enqueue the earlier one at its next-round index. The recorded sequence is the simulated ban order.
650|The cost of a grouped factor f becomes 2+(f-1) when copy costs twice paste. Prime factor splitting is no longer automatically optimal; minimize over divisor transitions using DP.
653|Run one increasing and one decreasing inorder iterator. Compare the two current values' sum and advance the appropriate iterator; stop when the iterators meet at the same node identity.
654|With equal maxima, choose a consistent split tie rule (for example leftmost maximum). The stack comparator must preserve that choice; the distinct-values contract normally avoids this ambiguity.
658|For unsorted input, sort by (absolute distance to x,value) or use a bounded heap with that key, take k and sort the selected values for ordered output.
662|During DFS record the first position at each depth and compute width from normalized position minus that first position plus one. Normalize before expanding children to control index growth.
669|First find a root inside [low,high]. Then repeatedly bypass too-small left descendants toward their right child and too-large right descendants toward their left child, preserving allowed subtrees.
673|Compress values and use a Fenwick tree storing (best length,count). Merge unequal lengths by keeping the longer and equal positive lengths by summing counts. Query strictly smaller ranks before updating.
677|Find the prefix subtree, subtract its aggregate contribution from ancestors, remove the subtree link and any matching full-key entries. Track removals so later replacement updates remain consistent.
680|Use memoized interval state with remaining deletions. Equal endpoints can advance together; on mismatch explore deleting either endpoint as long as budget remains.
682|Maintain the total alongside the score stack. Each push adds its contribution and each cancellation subtracts the popped score; report total after each instruction.
684|Run union-find across all edges, collecting each edge whose endpoints already share a component at the time it is considered. These are redundant for the chosen spanning forest.
686|Run KMP over a virtual repeating string, accessing a[position%a.length] rather than constructing all copies. Stop after enough characters to cover a complete possible match.
687|Return the longest equal-value downward chain with its endpoint from each node. When the two matching child chains improve the global length, record their endpoints.
690|If reports can be shared, use a visited ID set when counting each employee once. If instead counting paths, define that multiplicity and handle directed cycles explicitly.
692|A trie can store frequency at terminals and enumerate words lexically. Use frequency as primary ordering and lexical traversal/order on ties; a bounded heap usually remains simpler for top k.
695|Keep a separate visited matrix and perform traversal only on unvisited land. The grid is not modified; component area accumulates on discovery.
698|Retain predecessor mask and the item selected for each reachable state, with current group remainder. Backtrack and split the recovered item sequence whenever the running group sum reaches the target.
700|Define a consistent duplicate placement policy, or store a count per key. Search must then follow that policy and decide whether to return any or all matching nodes.
701|Walk the search path iteratively until the desired child pointer is null, then attach the new node at that link. If root is null return the new node.
703|A heap alone cannot invoke arbitrary deletion of expired entries efficiently. Keep two ordered multisets (top k and the rest) with direct deletions, or two heaps with lazy expiration and size tracking.
704|Use a lower-bound search that returns the first index with value >= target, then verify equality; ordinary exact-match binary search may find any duplicate.
705|Use hashing for sparse 64-bit keys or an ordered tree if ordering is required. Direct addressing across the entire range is impractical.
706|Replace the direct-address array with a hash table that stores only inserted keys, or a tree for worst-case logarithmic ordered operations.
707|Maintain a tail pointer alongside the dummy head and size. Appending is constant time; update tail when removing the last node or when the list becomes empty.
713|For the usual positive factor contract use sliding product. If zeros are allowed, split into zero-free runs and count zero-containing subarrays separately when 0<k; for k<=0 or signed factors the original formula does not apply directly.
714|Charge the sale-day fee in the sell transition, cashToday=max(cashPrev,holdPrev+price-feeToday), and update hold from the prior cash state.
718|Scan pairs of aligned diagonals across the two arrays. Maintain the length of the current consecutive match and reset it at differences; each diagonal needs constant auxiliary state.
720|DFS through trie nodes with a flag/count of missing required terminal prefixes. Permit at most one missing terminal along a path, and accept a candidate only if its own terminal rule holds.
721|Add a union-find node for new emails and union emails belonging to each account incrementally. Maintain component metadata; group by representative when querying the merged accounts.
724|Compute the full sum and scan with a running left total. At index i, emit it whenever left equals total-left-a[i]; continue instead of returning the first.
729|For at most double bookings, track single-booked intervals and intersections already double-booked. Reject a new interval if it overlaps any double-booked interval, then record new intersections.
733|Use the seed's original color to define tolerance eligibility, not a progressively recolored neighbor. Maintain visited cells and expand through the allowed tolerance-connected region.
735|The stack proof assumes equal magnitudes of speed in opposite directions. With different speeds, collision order depends on position and arrival times, requiring an event-based simulation or additional model.
739|For next warmer-or-equal, resolve pending indices when current temperature is >= their temperature rather than strictly greater; store distances as before.
740|Aggregate points in a sorted map of value to earnings. For adjacent distinct keys use house-robber transitions; across a gap the prior best can be independently combined with the new key.
743|For a sparse graph, adjacency lists plus a min-heap usually reduce dense O(V²) selection to roughly O((V+E) log V). Discard stale entries and relax only edges of the extracted vertex.
744|Find lower_bound(target), then select the previous element; if it points to the beginning, wrap to the last element. Use upper_bound instead if ties are acceptable.
746|Retain the cheaper predecessor at each step (one or two before). Backtrack from the top state through those choices to list the paid step indices.
752|Run BFS from both ends and expand the smaller frontier. Stop when the search frontiers meet, combining their distances; each side must respect forbidden states and valid moves.
763|A last-occurrence decision needs knowledge of whether each current symbol appears later. Stream impossible to finalize online without future information; precompute frequencies, buffer, or use a second pass.
767|For minimum separation d, use a max-heap of remaining counts and a cooldown queue releasing each character after d positions. Check whether a valid next choice exists.
778|Sort cells by elevation, activate them in increasing order and union active neighbors. The first threshold connecting start and end is the minimum feasible maximum elevation.
783|During inorder traversal retain the prior node and record the pair whenever the adjacent difference improves the minimum.
784|Enumerate masks of length equal to the number of letter positions and choose lower/upper case from each mask bit. Non-letter characters remain fixed.
785|When BFS finds a same-color edge, retain parent paths from its endpoints. Walk to their common ancestor and combine both branches with the conflict edge to obtain an odd cycle.
787|Keep distances and predecessor choices by edge-count layer, respecting at most k+1 edges. Backtrack from the best destination layer to recover a valid itinerary.
790|Use full states F(n) and a partial state G(n) with one cell missing at an edge. Full tilings end with a vertical domino or horizontal pair, or a tromino completing a gap; derive F(n)=F(n-1)+F(n-2)+2G(n-1), G(n)=G(n-1)+F(n-2).
797|Memoize count(u)=sum of counts for outgoing neighbors, with count(target)=1. In a DAG it can also be computed in reverse topological order, without listing paths.
802|Compute strongly connected components; vertices in components of size >1 (or self-loop vertices) are on directed cycles. Nodes that merely reach a cycle are unsafe but are not necessarily cycle members.
817|When traversing list nodes selected by the input set, count each contiguous run. Emit its current length whenever membership ends, and flush the final run.
820|After building the encoding from words that are not strict suffixes, record starting offsets of each surviving word. A removed suffix's offset is its containing word's start plus the length difference.
827|One flip can sum neighboring component sizes; for two flips, consider pairs of zero positions and distinct touched components, including when adjacent flips connect them. Deduplicate component IDs to avoid double counting.
831|Parse the license characters and separators under a chosen grammar, validating allowed symbols and required length/group rules before reformatting. Report malformed input rather than ignoring arbitrary symbols.
841|Consumable keys make available resources part of the search state. Position alone no longer suffices; explore (room, remaining key multiset, visited set if required) under the new consumption rule.
844|Scan backward with a skip counter: on # add two, on an ordinary letter consume one pending skip if any, otherwise compare the next surviving letter.
847|Use Dijkstra on (node,visitedMask) when edges have nonnegative varying weights, rather than FIFO BFS. Initialize all allowed starting nodes and return the best full-mask distance.
851|Topologically order the DAG and propagate the best quieter ancestor from each richer node to its outgoing poorer neighbors; update only when the candidate quiet value improves.
852|A flat summit makes equality ambiguous. Define whether returning any plateau point or an edge of it is required, then handle equal adjacent values and, if necessary, find its boundary.
853|Sort by position toward the target and process closest cars first. Keep arrival time and count for the current fleet; cars that catch it add to its size instead of creating a new fleet.
856|Use modular arithmetic for score contributions and modular exponentiation for depth-dependent powers. Retain depth information needed for validity independently of the modular score.
860|No. Giving largest bills first is justified by the particular denominations and change amounts. For arbitrary denominations, exact change may require DP or a different proven policy.
863|A DFS can return distance from the target when found. While unwinding ancestors, search the opposite subtree at the remaining distance, avoiding an explicit parent map.
865|Return depth, candidate LCA and number of deepest nodes from each subtree. If depths tie combine counts and use the current root; otherwise propagate the deeper child's data.
867|For a square matrix swap a[i][j] with a[j][i] for i<j. Rectangular transpose generally needs a different representation or specialized permutation of flat storage.
875|If each worked-on pile incurs a fixed setup duration, add that duration to its ceil(pile/speed) eating time in the checker. Feasibility still improves as speed increases.
876|Initialize fast one node ahead of slow, then move fast by two and slow by one while both fast steps exist; this chooses the first of two middle nodes.
881|With up to three passengers the pairwise elimination proof no longer holds. Combining two light items can block another packing; the task becomes a more complex packing optimization.
884|Count all words, then scan the concatenated original sequences and emit each word whose combined count is one, preserving its first encounter.
886|Use a DSU with parity metadata. Each new dislike requires opposite parity; if endpoints already share a component, check their stored relative parity for consistency.
887|For m remaining moves with e eggs, the floor below can cover dp[m-1][e-1] floors and the upper interval dp[m-1][e]. Drop just above the lower coverage, capped by actual remaining floors.
895|The newest element in the highest nonempty frequency bucket is the next pop candidate. Read its back/top without modifying frequency or removing the element.
897|Traverse in reverse inorder (right-root-left) and append each node to a new right-only chain, clearing left pointers and preserving unvisited children before rewiring.
901|A single next call may pop the entire stack, O(n) worst case; every price's compressed entry is pushed once and popped at most once, yielding amortized O(1).
904|Use a frequency map and shrink while the number of distinct types exceeds k. The map contains at most k+1 active types, O(k) space.
905|Stable partition needs a separate output array or a more involved in-place rotation method. Write items from the first group in original order, then the second group.
907|Compute both sum-of-maxima and sum-of-minima contributions with monotone stacks, using consistent opposite strictness on the two ties. Subtract minima from maxima.
909|Resolve each landing square by following its jump chain, tracking visited squares within that chain to detect cycles. BFS then visits the resulting valid landing state.
912|Standard in-place heap sort is not stable because swapping root with the end can reorder equal keys. Store original positions as secondary keys if stable output is required.
917|Replace the eligibility predicate with the desired character rule. Move left/right past noneligible characters and swap only two eligible values.
921|Track how many closing delimiters are still required. If each opening needs two consecutive closings, handle an odd deficit before opening and add an opening if a closing arrives without sufficient demand.
922|For stable parity alternation, keep the even and odd subsequences in original order, then interleave them; this generally requires extra storage or costly in-place rotations.
925|Compare each run's intended and typed lengths. Accept only if typed length is within [intended, cap per key], with runs in the same order.
930|For nonnegative binary input, exact count with sum goal equals atMost(goal)-atMost(goal-1); shrink each window until its sum <= limit and count valid endings. This avoids prefix-frequency storage.
931|If the next row cannot stay in the same column, find the minimum and second minimum prior-row DP entries with their indices. Use the second minimum only when the first's column equals the destination.
934|If moving through a water cell has varying nonnegative cost, use multi-source Dijkstra initialized from the first island, then stop on reaching the second.
946|Equal top values can represent different occurrences. Greedily popping the first matching value can eliminate a valid schedule: push [1,2,1,3], pop [1,3,2,1] works only if the first pop uses the later 1. Track identities when specified, or explore alternative stack states for value-only duplicates.
947|Build a spanning forest of stones connected by shared row or column. In each tree remove leaves toward a chosen root, ensuring every removed stone has a remaining neighbor along its parent edge.
956|For each DP difference and processing index record the predecessor state and whether its rod was skipped, put on the shorter side or put on the taller side. Backtrack the final zero-difference state, tracking orientation when sides swap.
958|Assign complete-tree indices root=1, children=2i and 2i+1. Count nodes and require max index == count; avoid overflow by rejecting an index that exceeds the known count or normalizing safely.
959|Split each cell into top/right/bottom/left triangles. Union triangles not separated by a slash, then union neighboring shared sides. The number of remaining components equals enclosed regions including boundary regions as defined.
973|Use a sufficiently wide squared-distance type, or compare exact widened products to avoid overflow. The bounded heap logic and comparator remain the same.
974|The empty prefix has sum zero and remainder zero. For [5], k=5, the next prefix has remainder zero too; that earlier boundary contributes the valid subarray beginning at index zero.
976|Sort values ascending. For each largest side, use two pointers on smaller sides; when a[left]+a[right]>largest, every index from left to right-1 pairs with right, so add right-left.
977|Find the sorted sequence's split around zero; merge the squared magnitudes by incrementing outward from that split to emit smallest first, instead of writing from the end.
978|When a new alternating difference extends the current run, retain its starting index. Reset the start at the last pair (or current item) as appropriate and record the best interval when length increases.
981|Maintain timestamp-sorted records per key using a balanced search tree or insert into a sorted vector. Query the largest timestamp <= requested time; define replacement at duplicate times.
983|DP over sorted travel-day indices rather than every calendar date. For each pass, binary-search the first uncovered travel date and transition to that index.
986|For half-open intervals emit intersection only when max(starts)<min(ends), not on equality. The pointer-advance rule remains based on end order.
988|Equal prefixes read leaf-to-root can differ in later ancestors, so equal leaf letters alone do not justify pruning. Compare complete candidates or use a rigorously justified suffix bound.
990|For two possible labels, equality means same color and inequality means opposite color. Use DSU with parity or graph bipartite checking; ordinary inequality between components alone is insufficient.
992|Yes. Maintain one window with at most k distinct and one with at most k-1, both ending at the same right endpoint. Their left-boundary difference is the contribution at that endpoint.
993|Precompute each node's depth and parent in one traversal; then answer cousin queries by checking equal depth and distinct parents in constant time, using identity if values repeat.
994|Different nonnegative infection delays yield a weighted propagation problem. Run multi-source Dijkstra, using each transmission delay as edge cost and taking the greatest finalized time over all reachable fresh cells.
997|If duplicate reports represent the same trust edge, deduplicate pairs before computing degrees. Counting duplicated edges could incorrectly inflate net scores.
1004|Maintain the sum of nonnegative flip costs for zeros inside the window instead of zero count. Shrink until total cost fits budget; nonnegative costs preserve monotonicity.
1005|If values lie in a small integer range, use a histogram, process negative values from smallest upward and reduce leftover moves to parity on the smallest absolute value. Avoid general sorting.
1007|For each feasible candidate value, scan dominoes, rejecting any tile with neither side equal to it. For a fixed target row add its orientation-specific flip costs; minimize over all feasible choices.
1010|Normalize each value modulo positive d. Pair it with earlier remainder (d-r)%d using a hash map or array sized d; zeros pair with themselves.
1011|With the optimal capacity, run the same greedy sequential packing and emit a new day's load when adding a package exceeds capacity. If exactly D nonempty groups are needed, split larger groups without increasing maximum load if possible.
1014|Along with the maximum earlier a[i]+i keep its index. When evaluating a[j]-j, record the two indices whenever the score improves.
1020|After marking exterior-reachable land, scan unvisited land components individually with BFS/DFS and increment a component count; the original question counts their cells instead.
1021|Maintain actual nesting depth and omit the first two pairs of outer layers: append an opening only if prior depth >=2 and a closing only if resulting depth >=2, guarding primitives shorter than two layers.
1024|With unequal weights, maximum extension for fewest intervals is insufficient. Use weighted shortest-path/DP on reachable endpoints where adding a clip incurs its cost and advances coverage continuously.
1025|Changing the permitted subtraction operations changes the game graph. Recompute winning states using win[n]=any legal move to a losing state rather than relying on the even/odd proof.
1026|Carry the ancestor identities achieving the current path minimum and maximum. When a node improves the global absolute difference, record it and the corresponding ancestor.
1027|Replace fixed difference-index arrays with hash maps per endpoint keyed by arbitrary differences, using a wide key type to represent subtraction safely.
1029|Compute each person's A-B cost difference. Use selection (nth_element) to partition the smallest n differences into the A group; the rest go to B. A full sorted order is unnecessary.
1034|Use the new neighbor rule including diagonals for connectivity and boundary detection, checking bounds. A component may become connected to more cells before recoloring its boundary.
1035|Store DP lengths over the two prefixes. If the final values match, take that pair and step diagonally; otherwise step toward a predecessor preserving the optimum. Reverse the collected index pairs.
1039|Store the minimizing split k for every interval [i,j]. Recursively output the diagonals (i,k) and (k,j) when they are not polygon boundary edges, visiting the two subpolygons.
1042|No, a graph containing a four-clique requires four colors. The given maximum-degree-three guarantee ensures one of four colors is available in a greedy ordering, but not necessarily one of three.
1046|For small bounded weights maintain a frequency bucket array. Repeatedly extract the two greatest nonempty weights, update their difference bucket, and track the current maximum.
1047|Keep a stack of (character,run count). Increment matching top, otherwise push a new run. Pop when count reaches k; exposed runs can merge with later incoming letters.
1048|At each word store the predecessor obtained by deleting one character that gives the best chain. Start from the best endpoint and follow predecessor words, reversing the recovered chain.
1049|Retain item-by-item subset DP or record valid predecessors; choose the best sum <= total/2 then recover chosen stones. The other stones form the complementary group.
1052|Precompute the gain of every length-k window, then maintain the best gain ending before each next window starts. Combine two disjoint windows and maximize the sum; handle the one/no-window contract separately.
1054|Frequency counting determines group sizes without sorting every group's positions. Use a max-heap or buckets to emit high-frequency labels in the desired alternating placement, preserving separation.
1079|The remaining character-count vector completely defines future choices. Memoize the number of strings obtainable from that vector; each transition chooses one distinct available character and decreases its count.
1089|Count how many existing zeros can add two virtual positions within the fixed output length. Fill from the back using virtual destination indices, writing three zeros where they fit and skipping beyond the boundary.
1090|The quota and label bounds are upper limits. With negative values present, select the best legal positives first and stop at nonpositive values unless an exact number of selections is required.
1091|If diagonals have different nonnegative costs, use Dijkstra over grid cells with the appropriate cost for each direction rather than ordinary BFS.
1092|When two shortest-supersequence transitions tie, choose the lexicographically smaller continuation, using a suffix DP and comparing candidate next characters; if prefixes coincide, compare remaining tied continuations.
1094|Use a sparse ordered difference map instead of a dense array. Add passengers at pickup and subtract at drop-off, then sweep sorted event positions to check capacity.
1109|Build a Fenwick tree or segment tree that supports range additions and point queries for each flight. With a difference Fenwick, update both boundaries and query prefix sums for the current seat count.
1123|Have each child return its deepest depth and candidate. If more than one child ties for maximum depth, the current node is the LCA; if exactly one, propagate that child's candidate.
1124|Use arbitrary weighted prefix sums. Maintain indices of strictly decreasing prefixes, then scan right endpoints from right to left and pop earlier prefixes strictly smaller than the current one, maximizing length. The current-minus-one lookup depends on unit steps and no longer applies.
1129|Extend state to (node,lastColor) for three colors. Allow only an edge of the next cyclic color, initialize all legal starting colors, and BFS the expanded state graph.
1130|When maintaining the decreasing-stack construction, retain nodes rather than values. Each popped subtree becomes a child of the appropriate lower new or remaining stack node; compute costs from their subtree maxima. Alternatively record DP interval splits for explicit reconstruction.
1137|Raise the 3-by-3 companion matrix for T(n)=T(n-1)+T(n-2)+T(n-3) to the desired power modulo M. Multiply by the initial state vector.
1143|With the full prefix DP, walk backward: matching characters become part of the answer, otherwise move to a predecessor with the same length. Reverse collected characters. Hirschberg's divide-and-conquer can reduce memory.
1155|With different die sizes, each roll has its own previous-row recurrence over 1..faces[roll]. Maintain a sliding sum across that roll-specific width or sum the valid previous totals directly.
1161|During DFS carry depth, creating a new sum entry when a depth is first reached, or adding to the existing entry. Select the maximum sum after traversal.
1162|Change the neighbor rule to all eight legal moves and run the same multi-source BFS with diagonal edges counted at one step. Distance meaning changes accordingly.
1190|Use a stack to pair parentheses and reject a close with no pending opening, or any unmatched opening at end. Also validate the allowed character alphabet before traversal.
1192|Identify edges by unique IDs rather than only their endpoints. Skip exactly the edge used to enter a node; a different parallel edge is a legitimate back edge and prevents a false bridge.
1202|Within each connected component, collect its sorted indices and count characters in an alphabet array. Fill positions in ascending order using the smallest remaining character, avoiding comparison sort for the characters.
1206|If each level is promoted with probability p, expected tower height is 1/(1-p). Increasing p raises pointer storage and reduces horizontal gaps but also creates more levels; expected search remains logarithmic for fixed 0<p<1.
1208|Negative costs break the shrinking assumption because extending may restore feasibility. With arbitrary signs, use prefix-based optimization with a suitable ordered structure or a proven alternative instead of the simple window.
1209|Keep the run stack across chunks and increment/pop as new characters arrive. Only emit the remaining stack once the stream is complete, since a future chunk can cancel earlier runs.
1234|Keep separate required quotas per character. Start with all counts outside the chosen middle interval; shrink the middle whenever any outside count falls below its own quota, and minimize the complement taken.
1239|Retain the chosen mask/set of source word indices in each improvement of the maximum length (or a recursion path). Recover its words from the final best candidate mask.
1248|Represent an odd number as one and even as zero. Exact k odd elements equals atMost(k)-atMost(k-1) on the nonnegative transformed array, using sliding windows.
1254|Change the exterior flood-fill neighbor rule to include diagonals. Any land connected to a boundary under that new rule is excluded from the enclave count.
1267|Compute communicating visibility in segments between obstacles, not whole rows/columns. Split lines at blockers and count only servers sharing a visible segment.
1268|Store ordered suggestion candidates with counts at each prefix node or use subtree queries. On deletion remove the product from each affected prefix and promote the next smallest live entries; top-three-only metadata cannot recover deleted successors.
1275|Keep counts for each of n rows, n columns and the two main diagonals, using distinct totals per player or signed counts. A line is won when its count reaches n in one player's direction.
1277|For each cell with largest all-one square side s, it contributes one square for every size 1..s. Use a size difference array to add +1 to that size range, then prefix-sum to get counts by size.
1278|Precompute each interval's minimum weighted cost to make it a palindrome, combining costs for mirrored character pairs under the chosen substitution rule. Partition DP then minimizes sum of those interval costs.
1283|Compute weightedSum(d)=sum weight[i]*ceil(nums[i]/d). For nonnegative weights this remains nonincreasing as d grows, so use the same first-feasible search with wide arithmetic.
1284|Flipping a cell twice XORs the same mask twice, returning every affected bit to its prior value. Removing such a pair does not hurt reachability and cannot increase the shortest operation count.
1290|Accumulate remainder as r=(2*r+digit)%m, using a type wide enough for the intermediate. This never constructs the potentially huge binary integer.
1293|If remaining obstacle eliminations cover the largest possible number of intermediate obstacles on a Manhattan-shortest path, that distance is immediately achievable. Use it only with a proved bound and valid endpoint assumptions.
1302|DFS with depth and a current maximum depth. When reaching a deeper node reset the sum to its value; add on equal depth and disregard earlier levels.
1306|Run BFS from the start, recording a distance per reachable index and generating i±a[i] where legal. The first zero-valued index gives minimum jumps.
1312|While walking the interval DP, retain matching endpoints when they attain the optimum; otherwise follow the child interval with the smaller insertion cost and insert the opposite endpoint. Assemble the resulting palindrome from both ends.
1319|Retain the redundant edges detected by DSU and representatives of all final components. If enough spare edges exist, remove one per additional component and reconnect representatives, listing those cable moves.
1334|Run all-pairs shortest paths once. Sort each city's distances to other cities; for each threshold use upper_bound to count reachable cities, then apply the required tie-break across cities.
1338|With unequal cost per removed value/frequency group, descending frequency alone may fail. If the target is reducing size under minimum cost, use a covering/knapsack-style DP over achievable removals and costs.
1339|With total sum T, cut at a nonroot subtree whose sum s minimizes |T-2s|. This is equivalent to maximizing s*(T-s) for a fixed total; keep that node for reconstruction.
1345|Use 0-1 BFS: equal-value jumps push to the front with cost zero, adjacent-index jumps push to the back with cost one. Process equal-value lists safely when their minimal distance is established.
1347|To make anagrams of two equal-length strings by changing either, count frequency deficits; each replacement fixes one unit of surplus and one deficit. Minimum is half the sum of absolute count differences for unit-cost replacements.
1358|Instead of the last position of each character, track the second most recent positions. Each start at or before the minimum such position includes at least two of each needed character.
1368|0-1 BFS requires all edge costs be zero or one. With arbitrary nonnegative costs use Dijkstra and a min-heap of best distances.
1376|The DFS maximum assumes a manager informs reports in parallel. If they call reports sequentially, the manager must schedule children; when per-call duration is fixed, prioritize larger downstream tails first to minimize the latest completion.
1390|For repeated integer queries, cache divisor lists or preprocess divisors up to the maximum input via a multiples sieve, trading memory and preprocessing for faster individual queries.
1392|Use the final prefix-function value as the longest proper border. Repeatedly replace length l with prefix[l-1] until zero to enumerate the shorter borders.
1396|Maintain per-route completed trips with timestamps/durations in a queue, together with running sum and count. Expire trips outside the desired time or count window before querying.
1423|If changing the chosen end costs points, the count split alone is insufficient. Use a DP over how many picks came from each end and which end was last used, subtracting cost on transitions that switch.
1438|Store current window elements in an ordered multiset. Maximum and minimum are its endpoints; insert and erase one occurrence in O(log n), giving O(n log n) instead of amortized linear deques.
1443|If finishing anywhere, traverse the minimal tree containing the root and required apples. The return-to-root cost is two traversals per necessary edge; subtract the greatest distance from root to a node in that tree.
1456|For a fixed length k, k is an upper bound on the number of vowels. Once a window contains k vowels you can return immediately.
1462|Cached DFS is preferable when the graph is sparse and queries involve only a few distinct source nodes. Memoize the reachable set per queried source instead of computing every pair.
1466|A tree has a unique path from each node to the root. With cycles, several routes compete and counting orientations along one chosen traversal need not minimize changes; solve the appropriate directed connectivity/arborescence objective.
1472|On navigating back and visiting a new page, retain that old forward child in a history tree instead of erasing it. Store parent links and a chosen forward branch; define how the user selects branches.
1482|For a circular bed, a bouquet may wrap around the endpoint. For each threshold, cut the circle at an unavailable flower before counting contiguous groups; if every flower is available then floor(n/k) groups are possible.
1489|Process edges by equal-weight groups using the contracted DSU graph formed by lighter weights. Bridges in this group multigraph are critical, non-bridge edges between distinct components are pseudo-critical, and already-connected edges cannot be used in an MST.
1493|If exactly k elements must be deleted, track a window with at most k zeros and compute its retained length after accounting for mandatory deletions. Ensure n>=k; extra deletions can reduce the maximum by removing ones.
1508|For a fixed start, extending the subarray adds the next value. Positive values make each run of sums nondecreasing, so heap merging is valid. A negative value can decrease a later sum below its previous head, invalidating that merge. Generate and sort all sums or use a method proved for signed inputs.
1514|Transform positive edge probabilities p into nonnegative weights -log(p), then minimize their sum with Dijkstra. Convert back using exp(-distance); zero-probability edges represent infinite cost, and floating precision still matters.
1539|The index-based missing-count formula assumes distinct increasing values. Deduplicate first (or maintain the number of distinct values at each boundary), then binary-search missing counts.
1544|For k=2, adjacent opposite-case pairs of one letter act as inverse cancellations. If two possible deletions overlap, deleting either gives the same remaining character; disjoint deletions commute. Repeated reductions reach the same normalized word.
1547|Store the split cut minimizing each interval cost, then output that cut before recursively processing its left and right intervals, reproducing a valid minimum-cost sequence.
1552|After finding optimal minimum spacing d, repeat the greedy feasibility scan and record the first position then each next position at least d away, stopping after m placements.
1557|In a directed graph with cycles, contract strongly connected components into a DAG. Choose one representative from each zero-indegree component; all components are reachable from those sources.
1559|Add diagonal edges if allowed. If cycles of length at least four are still required, a three-cell triangle is now possible, so the original parent-edge check alone no longer suffices. Analyze cycle lengths under the changed adjacency rule.
1579|During type-3-first union-find processing, record every unused edge. For type 1/2 edges mark it removable if the respective DSU already connects its endpoints. Return the recorded indices only if both graphs end connected.
1584|Keep a parent vertex for every best known connection. When Prim chooses a new vertex, append its parent edge to the tree output; update parent whenever a smaller edge cost is found.
1593|Maintain the current list of unique pieces while branching. When its count exceeds the best complete partition, copy the list into best; prune only when the maximum possible remaining pieces cannot improve it.
1631|For a threshold d, BFS using only neighbor edges whose height difference <=d. Reachability is monotone with d, so binary-search the first feasible threshold.
1642|When a positive climb is tentatively assigned a ladder, store (height,index) in a min-heap. Whenever exceeding ladder count, pay bricks for the smallest climb; after the last reachable building, the remaining indices are ladder positions.
1654|Two arrivals at the same position may differ in whether the next move is permitted (e.g. was the previous jump backward). Include that flag in visited state so a valid route is not discarded.
1658|The positive-input sliding complement window relies on monotone sums. With signed values, find the longest subarray of totalSum-x using earliest-prefix indices, then return n-bestLength when it exists.
1710|Different box volumes change the problem to a bounded knapsack-style optimization; sorting by units per box no longer ensures optimum. Fractional items would allow a value-to-volume ratio rule, but integral boxes require other reasoning.
1765|For fixed nonzero sources, preserve their prescribed heights, propagate upper-bound constraints via multi-source shortest-path style relaxation from their starting values, and first check that the fixed heights are mutually feasible under the neighbor Lipschitz bound.
1870|Round each nonfinal leg to the next half-hour instead of next integer hour: ceil(2*dist/speed)/2. Check total against deadline and binary-search the minimum feasible speed as before.
1905|During traversal of each island in grid2, count its cells while testing all corresponding cells in grid1. Add its area only if the entire component qualifies.
1926|Precompute distance to boundary exits with multi-source BFS. For queries whose entrance is itself a boundary, exclude that cell as an exit; store multiple nearest distinct exit sources or handle those queries separately.
1971|Use BFS and store a predecessor upon first discovery. When the destination is reached, follow parent links back to the source and reverse the path.
1975|The sign-parity argument applies per connected component of adjacent editable cells. Compute absolute-value sum, negative parity and minimum absolute value separately inside each component, then add their best achievable totals.
1976|Zero-time edges can make equal-distance dependencies propagate counts cyclically; standard Dijkstra counting assumes positive weights for unique processing order. Define whether walks or simple paths count; zero-weight cycles require additional handling and can make walk counts infinite.
2101|Contract strongly connected components into a DAG. Every vertex in a component reaches the same downstream components, so compute reachable components with memoized sets/bitsets and sum their sizes.
2115|Finite quantities mean several recipes compete for resources. A simple topological availability check no longer decides feasible production; represent stock consumption and solve the allocation or scheduling problem under its exact constraints.
2226|If leftovers can be merged freely, feasibility depends on the total number of candies, not independent pile quotients. Equal-size portions up to floor(total/k) are possible when splitting and merging have no extra restrictions.
2258|Compute fire-arrival deadlines, then propagate latest safe person-arrival times backward from the safehouse. For every reverse step limit the prior cell by its fire deadline and successor time minus one, permitting equality at the safehouse only; a maximum-priority propagation can replace binary search.
2405|Partition greedily into the longest prefix with each character count at most two. Start a new segment when adding a third occurrence; maintain counts reset at each boundary.
2492|The component-wide minimum works because repeated vertices/edges are allowed on routes between endpoints. For simple paths, an off-route minimum edge may be unusable; the task needs reasoning about which edges can lie on a simple endpoint-to-endpoint path.
2812|Compute each cell's distance to the nearest thief. Activate cells in decreasing distance order and union active neighbors; the first threshold where start and end become connected is the maximum feasible safeness.
`
export const followupAnswers = Object.fromEntries(responses.trim().split(/\r?\n/).map(line=>{
  const divider=line.indexOf('|')
  if(divider<1)throw Error('Invalid follow-up response: '+line)
  return [line.slice(0,divider).trim(),line.slice(divider+1).trim()]
}))
