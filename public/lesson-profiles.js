// These profiles describe the actual published solution technique. They are
// assigned by problem ID because curriculum placement can be misleading.
export const teachingProfiles = [
  {
    key: 'prefix',
    name: 'Prefix sums & differences',
    ids: [
      560, 525, 974, 930, 1124, 523, 1094, 724, 1248, 1010, 303, 304, 1109, 437,
    ],
    recognition:
      'A contiguous range is the difference between two cumulative boundaries. A matching earlier prefix or remainder can identify valid ranges without scanning every start.',
    questions: [
      'What cumulative quantity is useful?',
      'What relation must two prefix states satisfy?',
      'Do you need a frequency, earliest index, or direct prefix value?',
    ],
    state:
      'Track the current prefix and exactly which earlier prefixes are stored. For a range update, track signed changes at the beginning and just after the end instead.',
    invariant:
      'A prefix at a boundary represents exactly the elements preceding that boundary. Subtraction removes the shared portion; a lookup must represent the intended earlier boundaries.',
    pitfalls: [
      'Include the empty prefix when ranges can start at index zero.',
      'For nonempty range counts, look up before recording the current prefix.',
      'Negative values break monotonicity; normalize negative remainders when modular equality is required.',
    ],
    edge: 'Try a smallest permitted range, a range starting at index zero, and zero or negative contributions if allowed.',
    columns: ['Boundary', 'Prefix / difference', 'Lookup / contribution'],
    transfer:
      'How would the stored information change if the task asked for the longest valid range instead of the count?',
  },
  {
    key: 'hash',
    name: 'Hashing, frequencies & membership',
    ids: [
      128, 49, 205, 290, 1338, 1054, 1347, 1, 217, 242, 349, 350, 219, 409, 383,
      387, 454, 594, 884, 653, 347, 451, 1267, 1275, 1358,
    ],
    recognition:
      'Repeated searches for a value, complement, signature or frequency suggest indexing previously seen information. The key must encode precisely what makes two items equivalent.',
    questions: [
      'What would you look up if scanning every pair were free?',
      'What belongs in the key and what in its stored value?',
      'Does the answer depend on presence, multiplicity, or position?',
    ],
    state:
      'Track the item, its key or required complement, and the set, counter or map before and after the update.',
    invariant:
      'The lookup accurately represents the intended processed input. A query answers exactly the relation represented by the key; insertion or deletion preserves that meaning.',
    pitfalls: [
      'A set loses counts and positions.',
      'Decide whether an item may match itself before inserting it.',
      'For a bijection, checking only one mapping direction may be insufficient.',
    ],
    edge: 'Try repeated keys, an absent key, and different values that may share a candidate signature.',
    columns: ['Item / key', 'Map or set before', 'Lookup / update'],
    transfer:
      'How would you change the stored value to return indices, keep stable ordering, or process a stream?',
  },
  {
    key: 'twoPointers',
    name: 'Two pointers & in-place movement',
    ids: [
      15, 11, 75, 80, 42, 16, 18, 27, 26, 88, 905, 977, 345, 392, 680, 844, 633,
      917, 922, 925, 1089, 283, 125, 167, 344, 881, 1007,
    ],
    recognition:
      'Sorted order or a boundary between scanned and written elements lets a small number of pointers eliminate candidates or place values.',
    questions: [
      'What does each pointer represent?',
      'Which movement is safe after this comparison?',
      'Which region is already finalized?',
    ],
    state:
      'Mark pointer positions, the finalized region, and the current sum, best value or write position.',
    invariant:
      'The finalized region satisfies the task. Each discarded candidate is proved irrelevant by the movement rule; unread values remain available.',
    pitfalls: [
      'Do not move both pointers without justifying both movements.',
      'Handle crossing, equality and duplicates.',
      'An in-place write must not destroy data still required later.',
    ],
    edge: 'Try the smallest allowed input, equal endpoints, duplicates, and an example that forces movement on both sides.',
    columns: ['Pointer positions', 'Candidate / region', 'Safe move / answer'],
    transfer:
      'Would the same pointer movement be valid on an unsorted input or if stable ordering had to be preserved?',
  },
  {
    key: 'array',
    name: 'Array transformation & index invariants',
    ids: [
      54, 48, 73, 59, 289, 31, 238, 41, 442, 53, 169, 229, 189, 867, 541, 1975,
      151, 443, 6, 58, 67, 1014, 121, 122, 152, 396,
    ],
    recognition:
      'An ordering, transformation or running summary can often reuse information from the processed region rather than repeatedly scanning the input.',
    questions: [
      'What has been finalized?',
      'Which old value must be saved before a write?',
      'What happens at the final index or boundary?',
    ],
    state:
      'Track indices, the running summary or values, and the positions finalized or still dependent on old input.',
    invariant:
      'The finalized region and accumulated summary mean exactly what the task requires for processed elements. The pending region retains the information needed to complete the transformation.',
    pitfalls: [
      'Preserve values until their last use.',
      'Check the update/read order and both ends.',
      'A provisional candidate is not necessarily a verified answer.',
    ],
    edge: 'Try one element if legal, repeated values, already-transformed input, and signs or dimensions permitted by the statement.',
    columns: ['Index / region', 'State before', 'Write / next state'],
    transfer:
      'Can the same ordering or result be maintained with less memory, or would an output copy simplify the invariant?',
  },
  {
    key: 'window',
    name: 'Sliding windows',
    ids: [
      3, 438, 1004, 424, 209, 567, 904, 713, 992, 76, 1234, 1658, 643, 1052,
      1208, 1456, 1493, 978, 1423,
    ],
    recognition:
      'A contiguous segment is examined and its state can be updated as an item enters or leaves. Fixed windows expire an old item; variable windows require a safe shrinking condition.',
    questions: [
      'What summarizes the active segment?',
      'When may you record an answer?',
      'When does moving the left boundary remain safe?',
    ],
    state:
      'Keep both endpoints, the maintained count, sum or frequency, and the answer collected from valid windows.',
    invariant:
      'The maintained state describes the active window. A reported candidate satisfies the task, and discarded windows cannot change the objective under the shrinking rule.',
    pitfalls: [
      'Update both entry and exit; stale counts give false matches.',
      'Use the correct strict or inclusive validity condition.',
      'Arbitrary negative values can invalidate a sum-based shrinking rule.',
    ],
    edge: 'Try repeated characters, a match at either end, an impossible match, and a value exactly at the permitted limit.',
    columns: ['L / R', 'Window state', 'Valid? / answer'],
    transfer:
      'If asked to count valid windows instead of finding the longest or shortest, what contribution can each right endpoint make?',
  },
  {
    key: 'binary',
    name: 'Binary search & boundary decisions',
    ids: [
      34, 33, 153, 540, 81, 74, 240, 162, 981, 704, 35, 374, 367, 744, 852,
      1539, 658, 4,
    ],
    recognition:
      'Ordered structure or a boundary property makes part of the remaining search region irrelevant after a comparison. A staircase-search variant eliminates a row or column.',
    questions: [
      'Which region can still contain the answer?',
      'What property makes discarding one side safe?',
      'Is the task exact match, first/last match, or insertion boundary?',
    ],
    state:
      'Track bounds, the probe and compared values, and the remaining candidate region.',
    invariant:
      'A valid answer, if it exists, remains in the candidate region or in a saved feasible candidate. Every update eliminates only proven irrelevant positions.',
    pitfalls: [
      'Keep inclusive or half-open conventions consistent.',
      'Ensure each iteration reduces the region.',
      'Duplicates or rotation can weaken what a comparison establishes.',
    ],
    edge: 'Try first and last legal targets, one item, a missing target, and duplicates where permitted.',
    columns: ['Bounds', 'Probe / comparison', 'Remaining region'],
    transfer:
      'How would the boundary condition change when returning the first or last qualifying position?',
  },
  {
    key: 'answerSearch',
    name: 'Binary search on the answer',
    ids: [875, 1011, 1482, 1283, 1552, 410, 1870, 2226, 441, 69, 378, 2258],
    recognition:
      'A numeric optimization can become a decision problem: test a proposed threshold and use monotonic feasibility to find the boundary.',
    questions: [
      'What number are you optimizing, and what are guaranteed bounds?',
      'How can a candidate be checked?',
      'Does feasibility increase or decrease as the threshold increases?',
    ],
    state:
      'Record low/high thresholds, the trial value, checker state and whether the value is feasible.',
    invariant:
      'The candidate region includes the optimal threshold. Its checker is correct and monotone in the chosen direction.',
    pitfalls: [
      'A plausible numerical range alone is not enough; prove monotonicity.',
      'Distinguish first from last feasible and round integer arithmetic correctly.',
      'Guard against overflow in accumulated costs or products.',
    ],
    edge: 'Try the smallest and largest possible thresholds and a case where feasibility changes between consecutive integers.',
    columns: ['Low / high', 'Trial / checker state', 'Feasible? / bounds'],
    transfer:
      'Can you reconstruct a witness for the optimal threshold and verify the checker independently?',
  },
  {
    key: 'stack',
    name: 'Stacks, parsing & unresolved candidates',
    ids: [
      155, 496, 739, 503, 150, 735, 901, 394, 71, 402, 456, 946, 856, 84, 907,
      85, 1047, 316, 1130, 682, 1021, 1544, 921, 1190, 1209, 20, 445, 654, 895,
    ],
    recognition:
      'Nested structures, cancellation and nearest qualifying items can be managed by keeping unresolved elements in a stack. A monotonic variant removes candidates that can no longer matter.',
    questions: [
      'What has to wait for a later token or value?',
      'Does the top mean most recent work, a survivor, or an unresolved index?',
      'What triggers a pop, and what does the popped item contribute?',
    ],
    state:
      'Track the current token, stack bottom-to-top, and the result of each push, pop or combined operation.',
    invariant:
      'The stack contains exactly the remaining pending or surviving elements in the specified order. Every monotonic removal settles a boundary or safely removes a dominated candidate.',
    pitfalls: [
      'Guard top/pop against an empty stack.',
      'Match strictness to the equality and duplicate rules.',
      'Check whether unresolved elements need final processing.',
    ],
    edge: 'Try only pushes, several consecutive pops, equal values or nested delimiters, and pending elements at the end.',
    columns: ['Token / index', 'Stack bottom → top', 'Push / pop / output'],
    transfer:
      'What state would you add to return a nearest qualifying index or reconstruct the survivors?',
  },
  {
    key: 'deque',
    name: 'Queues & monotonic deques',
    ids: [239, 1438, 232, 225, 649, 621, 622, 641],
    recognition:
      'Pending work must preserve an operation order, or candidates expire at one end while new items arrive at the other. A monotonic deque keeps a useful extreme at the front.',
    questions: [
      'Which end receives a new entry?',
      'When is an entry expired or dominated?',
      'What does the front need to represent?',
    ],
    state:
      'Track the queue or deque, usable positions, and the output or returned value after each operation.',
    invariant:
      'Stored entries remain relevant. Pruning preserves the required ordering or extreme, and the front/back match the defined operations.',
    pitfalls: [
      'Expire positions rather than equal values if positions matter.',
      'Handle empty, full and wrapping indices when relevant.',
      'Keep front and back actions distinct.',
    ],
    edge: 'Try repeated values, the smallest legal window, consecutive expiration or wraparound in an operation sequence.',
    columns: ['Operation / index', 'Front → back', 'Expired / result'],
    transfer:
      'Explain the amortized cost of removals or the FIFO invariant when implementing a queue with other structures.',
  },
  {
    key: 'linked',
    name: 'Linked-list structure & pointer updates',
    ids: [
      206, 876, 141, 142, 19, 234, 160, 92, 143, 24, 328, 86, 2, 138, 148, 25,
      83, 203, 82, 237, 1290, 817, 21, 61, 287, 707,
    ],
    recognition:
      'Order and identity are encoded in links. Rewiring or comparing paths requires preserving reachability to unprocessed nodes.',
    questions: [
      'Which node does each pointer name?',
      'What next link must be saved before a write?',
      'Where does the head, meeting point, or split come from?',
    ],
    state:
      'Draw named nodes and arrows; track pointer identities, processed and unprocessed chains, and each link assignment.',
    invariant:
      'The processed chain obeys its promised structure and unprocessed nodes remain reachable. Distance or speed differences used by multiple pointers must be stated explicitly.',
    pitfalls: [
      'Check null before dereferencing.',
      'Save the next pointer before changing a link.',
      'Intersection and cycle detection compare identity, not merely equal node values.',
    ],
    edge: 'Try empty and one-node lists if allowed, a change at head or tail, and repeated values or a cycle where relevant.',
    columns: ['Pointer identities', 'Links / chain state', 'Rewire / advance'],
    transfer:
      'How would the approach change if the original list had to remain intact?',
  },
  {
    key: 'treeDFS',
    name: 'Tree recursion & postorder contracts',
    ids: [
      104, 226, 100, 110, 543, 101, 572, 112, 236, 124, 94, 105, 106, 114, 108,
      113, 129, 257, 687, 1026, 1123, 404, 563, 617, 623, 297, 1339, 865, 109,
      988, 337, 144, 145, 589, 590,
    ],
    recognition:
      'A subtree has the same structure as the original tree. Recursive calls can return a local property or carry information down a path; a separate answer may aggregate across the whole tree.',
    questions: [
      'What should the subtree function return?',
      'What does a missing child or leaf contribute?',
      'Is the returned local state the same as the global answer?',
    ],
    state:
      'Record the current node, incoming parameters, child results, and the final return or global update.',
    invariant:
      'Each call fulfills its stated subtree contract. Assuming child contracts hold, the merge or visit order must compute the parent contract correctly.',
    pitfalls: [
      'Define the null and leaf cases.',
      'Differentiate a downward path from an unrestricted path through the tree.',
      'Restore path-specific mutable state when returning if siblings must be independent.',
    ],
    edge: 'Try an empty tree if legal, one node, a skewed branch, and a case where the best result crosses separate branches.',
    columns: ['Node / call', 'Child results / path', 'Return / global update'],
    transfer:
      'How would you implement the same contract using an explicit stack instead of the call stack?',
  },
  {
    key: 'treeBFS',
    name: 'Level-order tree traversal',
    ids: [102, 199, 103, 637, 513, 662, 993, 958, 111, 116, 515, 1302, 1161],
    recognition:
      'Distance from the root, level aggregation or links between peers suggest a queue preserving increasing depth.',
    questions: [
      'How do you identify the nodes of the current level?',
      'What metadata must each node carry?',
      'When should its level result be finalized?',
    ],
    state:
      'Track current level size, queue contents, node identities, and the aggregate or chosen value for the level.',
    invariant:
      'The set of current-level nodes is known before enqueuing their children. Processing them in the required order produces the next level.',
    pitfalls: [
      'Capture the level size before adding children.',
      'Carry parent identity or null gaps only when the question requires them.',
      'Normalize positional indices when implicit positions may overflow.',
    ],
    edge: 'Try one node, an uneven tree, a level with gaps and a selected node that is not leftmost.',
    columns: ['Level / node', 'Queue / metadata', 'Level result'],
    transfer:
      'Can a depth-labelled DFS generate the same output, and how does its auxiliary space compare?',
  },
  {
    key: 'bst',
    name: 'Binary search tree ordering',
    ids: [98, 700, 701, 450, 669, 230, 235, 173, 530, 501, 897, 783],
    recognition:
      'Tree ordering constrains which subtree can hold a value, and inorder traversal produces the sorted sequence when BST ordering holds.',
    questions: [
      'Which value range is allowed in this subtree?',
      'Which branch can contain the desired value?',
      'What must remain true after insertion, pruning or deletion?',
    ],
    state:
      'Track the current node, allowed bounds or target, and the subtree or ordered predecessor/successor.',
    invariant:
      'All values in each subtree obey the constraints from every ancestor. Descent, traversal and structural changes preserve the applicable ordering.',
    pitfalls: [
      'Checking only the immediate parent is insufficient for global validation.',
      'Follow the problem’s duplicate policy.',
      'A skewed BST may have height n.',
    ],
    edge: 'Try a root match, missing target, one node, skewed tree, and deletion cases with different child counts if relevant.',
    columns: ['Node / target', 'Bounds / branch', 'Action / return'],
    transfer:
      'How would balancing or subtree-size metadata change the worst-case operation cost or support rank queries?',
  },
  {
    key: 'graphTraversal',
    name: 'Graph exploration & connected components',
    ids: [
      695, 542, 1091, 130, 1020, 417, 841, 785, 886, 1319, 2492, 399, 1376,
      1466, 997, 827, 1129, 1926, 1293, 1559, 1443, 310, 1254, 1905, 1306, 133,
      1042, 332, 847, 1654, 2101, 690, 1034, 529, 1284, 994, 200, 547, 733,
      1971, 797, 752, 433, 127, 909, 934, 863, 1345, 1765, 1162, 463,
    ],
    recognition:
      'Model relationships as nodes and permitted transitions as edges, including implicit states or grid cells. Explored components, traversal ordering and equal-cost distances need different maintained information.',
    questions: [
      'What is one state, and when is an edge legal?',
      'What must be in the visited key?',
      'Do you need connectivity, an ordered traversal, a shortest equal-cost route or an aggregate?',
    ],
    state:
      'Track frontier, visited states and the relevant distance, color, parent, component or path metadata.',
    invariant:
      'Discovered states are reachable through allowed transitions. Search expands each necessary neighbor. Ordinary equal-cost BFS first reaches a state in the fewest steps when the visited identity is sufficient.',
    pitfalls: [
      'Mark discovered states before enqueueing in ordinary BFS.',
      'A position alone may not describe a state if resources or other constraints change.',
      'Respect directed edges, diagonal rules, bounds and traversal-specific requirements.',
    ],
    edge: 'Try an isolated node, cycle, disconnected area and two arrivals at the same position with different relevant resources.',
    columns: ['Expanded state', 'Frontier / visited', 'Discovered / result'],
    transfer:
      'What would change for weighted edges, multiple sources or reconstructing the actual path?',
  },
  {
    key: 'shortest',
    name: 'Weighted paths & relaxation',
    ids: [743, 1631, 1514, 1334, 1976, 787, 1368, 778, 2812],
    recognition:
      'A path objective with weights uses a relaxation rule. The correct worklist or iteration order depends on the objective, edge assumptions and any hop/state restrictions.',
    questions: [
      'Is the objective sum, maximum edge, product or bottleneck?',
      'What initial value represents an unreachable state?',
      'When does a transition improve a known value?',
    ],
    state:
      'Track the chosen state or iteration, recorded path values, worklist contents, and attempted relaxation.',
    invariant:
      'A finite known value is backed by a legal path. Relaxation preserves that property; any finalization claim must follow from the particular objective and algorithm assumptions.',
    pitfalls: [
      'Additive Dijkstra needs nonnegative edges.',
      'Avoid processing stale priority entries as current answers.',
      'A hop limit or resource constraint may require distinct state layers.',
    ],
    edge: 'Try unreachable nodes, equal best routes, duplicate edges and a shorter path in edge count with a worse weighted objective.',
    columns: [
      'State / iteration',
      'Recorded path values',
      'Relaxation / result',
    ],
    transfer:
      'How would negative edge weights, reconstructing a path or counting optimal paths affect the method?',
  },
  {
    key: 'topological',
    name: 'Dependencies & graph ordering',
    ids: [802, 1462, 851, 1557, 2115, 207, 210, 1192],
    recognition:
      'Dependencies can establish an order, while cycles may prevent a valid ordering. DFS ancestry and low-link data can also identify graph connections whose removal changes reachability.',
    questions: [
      'Which direction represents the dependency?',
      'How does the algorithm recognize ready work or an active DFS ancestor?',
      'What event establishes a completed dependency or critical edge?',
    ],
    state:
      'Track dependency counts or DFS metadata, available nodes, and the ordered output or classified edges.',
    invariant:
      'Emitted dependency states satisfy the required prerequisite condition. DFS metadata reflects the currently processed search structure and the reachable ancestor information required by the task.',
    pitfalls: [
      'Directed-cycle logic differs from an undirected parent edge.',
      'For an ordering, processing too few nodes can reveal a cycle.',
      'Do not confuse visiting a node with completing it.',
    ],
    edge: 'Try isolated nodes, disconnected groups, a cycle and multiple valid choices. For bridges include both a cycle and a single connecting edge.',
    columns: ['Node / edge', 'Indegree / DFS metadata', 'Queue or result'],
    transfer:
      'How would you return a witness cycle or update the answer when a new dependency is added?',
  },
  {
    key: 'dsu',
    name: 'Component merging & spanning forests',
    ids: [684, 721, 990, 1202, 947, 959, 1584, 1489, 1579],
    recognition:
      'When relationships merge equivalence classes, disjoint-set union efficiently tracks components. Spanning tree methods use a justified edge-cost selection rule to connect vertices.',
    questions: [
      'What does one component represent?',
      'When are two representatives different?',
      'Does an accepted edge change component count or total cost?',
    ],
    state:
      'Track representatives or chosen vertices, the edge under examination, and whether it joins different components or is skipped.',
    invariant:
      'Components represent the accepted connectivity relationships. For a spanning forest, chosen edges must satisfy the required safe-edge argument and avoid cycles.',
    pitfalls: [
      'Find representatives before union; direct parents need not be the roots.',
      'A redundant merge must not decrement component count.',
      'When choosing edges, check that every required vertex ends connected.',
    ],
    edge: 'Try a redundant edge, disconnected input, equal weights, and an edge within an already connected group.',
    columns: ['Edge / relation', 'Components before', 'Merge / contribution'],
    transfer:
      'How would edge deletions or a request to find essential spanning-tree edges change the solution?',
  },
  {
    key: 'heap',
    name: 'Heaps, ranking & k-way merging',
    ids: [215, 703, 973, 1046, 692, 373, 23, 295, 355, 1642, 1508, 912],
    recognition:
      'When repeatedly needing an extreme, top-k candidates, a next item from sorted lists or a balanced partition, a heap keeps the relevant priority at its top.',
    questions: [
      'Should the top be a minimum or maximum?',
      'What candidates belong in the heap after one update?',
      'When is an entry inserted, removed, replaced or invalidated?',
    ],
    state:
      'Record incoming candidate, heap size and top, and the selected or evicted item; for two heaps track both boundaries.',
    invariant:
      'The heap contains the candidates promised by the algorithm. Its comparator exposes the required extreme, and each eviction preserves the required candidate set.',
    pitfalls: [
      'Verify which extreme is exposed by the comparator.',
      'For top-k, check which item to discard when size exceeds k.',
      'Handle tied priorities if output ordering matters.',
    ],
    edge: 'Try k at both legal extremes, repeated priorities and a case requiring rebalancing or several replacements.',
    columns: ['Candidate', 'Heap size / top', 'Eviction / output'],
    transfer:
      'What if the values arrive continuously, k changes, or the full sorted ordering is needed?',
  },
  {
    key: 'interval',
    name: 'Intervals, sweeps & boundary events',
    ids: [56, 57, 435, 452, 763, 986, 2405, 646, 1024, 853, 729],
    recognition:
      'Ranges or overlapping events become easier when ordered by an endpoint or timestamp and scanned in that order.',
    questions: [
      'Which ordering makes the next decision meaningful?',
      'Are touching endpoints compatible or overlapping?',
      'What active boundary summarizes the intervals processed so far?',
    ],
    state:
      'Track the interval or event, the retained boundary/active state, and whether it is merged, rejected, counted or emitted.',
    invariant:
      'The processed intervals obey the required overlap convention. The selected order makes the retained boundary sufficient for later intervals.',
    pitfalls: [
      'Closed and half-open intervals require different overlap tests.',
      'Sort by the endpoint used in the proof.',
      'Process equal-time events using the task’s boundary convention.',
    ],
    edge: 'Try disjoint, touching, nested and overlapping ranges, including equal endpoints when allowed.',
    columns: ['Interval / event', 'Active boundary', 'Decision / output'],
    transfer:
      'Would weights on intervals or insertion/removal at arbitrary times require a different representation?',
  },
  {
    key: 'greedy',
    name: 'Greedy choice & exchange arguments',
    ids: [
      55, 45, 135, 455, 1710, 860, 1005, 976, 343, 767, 134, 406, 1029, 1090,
    ],
    recognition:
      'A local choice is useful only when a proof shows it can belong to an optimal completion, or a frontier dominates irrelevant alternatives. Sorting can expose that choice.',
    questions: [
      'What local choice is proposed?',
      'Can an optimal completion be modified to include it without becoming worse?',
      'Which quantity guarantees that later work is still possible?',
    ],
    state:
      'Track the current candidate or frontier, the decision, and how the set of remaining options or objective changes.',
    invariant:
      'Some optimal completion remains compatible with the selected choices, or the maintained frontier covers every reachable alternative relevant to the next decision.',
    pitfalls: [
      'A reasonable-looking choice is not by itself a proof.',
      'Find a counterexample to an alternative order before trusting it.',
      'Preserve tie and ordering requirements.',
    ],
    edge: 'Try equal priorities, an early local choice that influences later options, and a case where another tempting rule fails.',
    columns: [
      'Candidate / frontier',
      'Local decision',
      'Remaining options / score',
    ],
    transfer:
      'What changed constraint would invalidate the greedy argument and require search or dynamic programming?',
  },
  {
    key: 'dp',
    name: 'Dynamic programming state & recurrence',
    ids: [
      70, 746, 198, 213, 62, 64, 509, 1137, 91, 740, 790, 63, 120, 931, 221,
      1277, 983, 673, 309, 714, 123, 174, 887, 96, 956, 1027, 1155, 639, 118,
      119, 413, 264, 97, 1025,
    ],
    recognition:
      'Repeated decisions lead to equivalent smaller subproblems. A well-defined state and recurrence let you reuse their results instead of recomputing them.',
    questions: [
      'What exact question does one DP entry answer?',
      'Which smaller states are sufficient to compute it?',
      'How should empty, impossible or terminal states be initialized?',
    ],
    state:
      'Record the state definition, base values, predecessor choices and the computed cell or rolling variable.',
    invariant:
      'Each completed entry equals its defined subproblem’s answer. The recurrence covers all valid ways to form that state from valid predecessors, starting from the correct base cases.',
    pitfalls: [
      'A recurrence without a state definition is difficult to debug.',
      'Choose dependency-compatible iteration order.',
      'Only compress memory after checking which earlier values are still needed.',
    ],
    edge: 'Try the smallest state, a case with an impossible state when applicable and several choices yielding equal results.',
    columns: ['State / index', 'Predecessor values', 'Transition / result'],
    transfer:
      'Can you reconstruct the decisions, or derive the same recurrence through recursive memoization and then reduce space?',
  },
  {
    key: 'knapsack',
    name: 'Knapsack, coin choices & subset states',
    ids: [322, 416, 494, 1049, 474, 518, 377, 279, 698, 526],
    recognition:
      'A capacity, amount, subset mask or target summarizes decisions. Whether items are reusable and whether ordering matters determine the transition and iteration order.',
    questions: [
      'Can a choice be reused or used only once?',
      'Is the objective feasibility, minimum/maximum, or count?',
      'Do different orders of the same choices count separately?',
    ],
    state:
      'Write target or subset state, predecessor after taking a candidate, and the contribution to the new value.',
    invariant:
      'Each state counts or optimizes exactly the allowed selections it represents. Iteration order must avoid unintended reuse or duplicate counting.',
    pitfalls: [
      'Ascending and descending updates differ in reuse semantics for compressed item-based knapsack.',
      'Ordered sequences and unordered combinations require distinct counting rules.',
      'Use the right impossible-state sentinel and avoid overflow when extending it.',
    ],
    edge: 'Try target zero if allowed, an unreachable target, a repeatable choice, and an item larger than the target.',
    columns: ['Item / target state', 'Predecessor / choice', 'DP value'],
    transfer:
      'How would you recover one chosen set or switch from minimizing count to counting legal selections?',
  },
  {
    key: 'sequenceDP',
    name: 'Sequence, interval & string reasoning',
    ids: [
      300, 354, 1143, 583, 516, 72, 115, 5, 647, 1312, 132, 1278, 1039, 486,
      312, 1547, 718, 1092, 44, 10, 1048, 368, 464, 1035, 139,
    ],
    recognition:
      'Many sequence problems depend on prefixes, suffixes, intervals, endpoints or subsequence states. Define enough boundaries to express reuse; some cases have a stronger ordering property that reduces the state further.',
    questions: [
      'Which parts of the sequence does the state represent?',
      'Which boundary action, match or split forms a complete candidate?',
      'Which smaller prefixes or intervals are available?',
    ],
    state:
      'Track prefix lengths, interval bounds or subsequence state, candidate matches/splits, and the chosen result.',
    invariant:
      'Each completed state represents exactly the defined sequence subproblem. Its transition covers the permitted boundary choices without combining incompatible results.',
    pitfalls: [
      'Check empty prefixes, length-one intervals and index offsets.',
      'Iterate in the order required by dependencies.',
      'During reconstruction, choose a valid predecessor attaining the recorded value.',
    ],
    edge: 'Try a single element, repeated symbols, empty inputs when legal, and a case where a locally matching pair misses the global optimum.',
    columns: [
      'Prefix / interval',
      'Match / split choices',
      'Result / predecessor',
    ],
    transfer:
      'Can you reconstruct a sequence, or reduce memory by retaining only the prior row or necessary interval lengths?',
  },
  {
    key: 'backtrack',
    name: 'Backtracking & combinatorial search',
    ids: [
      78, 46, 39, 77, 90, 40, 216, 491, 47, 17, 22, 784, 79, 36, 51, 37, 93,
      473, 1593, 1239, 1079, 131,
    ],
    recognition:
      'A partial configuration can be extended by legal next choices. The search partitions solutions into branches, and shared mutable state must be restored on return.',
    questions: [
      'What does the partial solution contain?',
      'Which next choices are legal, and when is it complete?',
      'What must be undone between sibling branches?',
    ],
    state:
      'Record recursion depth, partial configuration, available options and the choice, rejection or undo performed.',
    invariant:
      'Each call represents a valid partial choice under its contract. Legal extensions cover possible completions, and siblings begin with the correct restored state.',
    pitfalls: [
      'Undo mutable state before exploring a sibling.',
      'Distinguish duplicate choices at the same depth from permitted reuse at different depths.',
      'Prune only when no acceptable completion is possible.',
    ],
    edge: 'Try no valid completion, exactly one completion, repeated choices if allowed, and a branch that fails after several legal decisions.',
    columns: [
      'Depth / partial choice',
      'Available options',
      'Branch / prune / undo',
    ],
    transfer:
      'How would you count solutions only, stop after the first, or memoize equivalent remaining subproblems?',
  },
  {
    key: 'trie',
    name: 'Trie & shared prefix navigation',
    ids: [208, 211, 648, 677, 1268, 720, 421, 212, 820],
    recognition:
      'Many strings or bit patterns share a prefix. A trie stores that path once so a query can follow compatible branches symbol by symbol.',
    questions: [
      'What does an edge or terminal marker mean?',
      'Must a valid prefix also be a complete word?',
      'Which branches must be followed or explored?',
    ],
    state:
      'Track the current prefix/node, next symbol or bit, child links, and the terminal marker or metadata used by the task.',
    invariant:
      'A root-to-node path represents exactly its prefix; terminal flags, aggregates and stored candidates agree with that represented prefix.',
    pitfalls: [
      'A prefix is not necessarily a stored word.',
      'Check alphabet/index bounds.',
      'Replacing a value may require removing its previous contribution to prefix totals.',
    ],
    edge: 'Try shared prefixes, a missing child, a word that is also another word’s prefix, and repeated/wildcard operations if supported.',
    columns: [
      'Symbol / prefix',
      'Node / child links',
      'Branch / terminal result',
    ],
    transfer:
      'How would deletion, weighted suggestions, or suffix queries change the metadata or traversal direction?',
  },
  {
    key: 'bits',
    name: 'Bit manipulation & binary representations',
    ids: [136, 191, 338, 190, 260, 268, 137, 29],
    recognition:
      'Bits, shifts and masks can represent independent choices or cancel repeated values. The identity must match the multiplicity and width guarantees of the task.',
    questions: [
      'What does one bit or mask represent?',
      'Which operation preserves or cancels the needed information?',
      'Which signedness, width, or overflow constraints apply?',
    ],
    state:
      'Track the current value or bit position, mask and accumulator, and the output of the operation.',
    invariant:
      'The processed inputs or bits have been combined according to the selected identity; the resulting information suffices to recover the requested value.',
    pitfalls: [
      'Guard shift width and signed behavior.',
      'Use adequate intermediate width.',
      'Cancellation depends on the exact repeat-count assumptions.',
    ],
    edge: 'Try zero where allowed, a single set bit, repeated values, and boundary integer values.',
    columns: ['Bit / value', 'Mask before', 'Operation / output'],
    transfer: 'What changes if integer width or repeat multiplicity changes?',
  },
  {
    key: 'math',
    name: 'Arithmetic & number theory',
    ids: [204, 7, 172, 263, 50, 1390, 650, 202],
    recognition:
      'A numerical identity, digit representation or recurrence reduces repeated work. The exact integer bounds, sign rules and operation semantics matter.',
    questions: [
      'Which mathematical relationship reduces the search?',
      'What is the base case or valid reduced state?',
      'Which intermediate calculation could exceed its permitted range?',
    ],
    state:
      'Track the current value, divisor/digit/exponent or repeated transformation, and the accumulated answer or reduced state.',
    invariant:
      'The transformation preserves the intended partial mathematical result or the equivalent remaining task. Each reduction and its base case respect the original domain.',
    pitfalls: [
      'Check zero, sign and integer division behavior.',
      'Use sufficiently wide intermediates when required.',
      'Check inclusive bounds and special values such as one.',
    ],
    edge: 'Try the smallest legal value, a boundary value and repeated factors or digits when relevant.',
    columns: [
      'Current value',
      'Arithmetic step',
      'Reduced / accumulated value',
    ],
    transfer:
      'What changes for much larger inputs or if a witness rather than just the numerical answer is needed?',
  },
  {
    key: 'string',
    name: 'String matching, encoding & parsing',
    ids: [28, 459, 686, 1392, 214, 831, 8],
    recognition:
      'Character sequences may share overlapping prefixes or formatting constraints. A compact state records enough about the processed text so unnecessary comparisons or parsing are avoided.',
    questions: [
      'Which match, prefix or token is known?',
      'What can be retained after a mismatch?',
      'Does output depend on characters, indices or the parsed value?',
    ],
    state:
      'Record the current character/index, matching or parser state, and the output or overlap accumulated so far.',
    invariant:
      'The maintained string state accurately describes the processed prefix and possible continuations under the problem’s matching or formatting rules.',
    pitfalls: [
      'Check bounds before reading another character.',
      'Preserve overlapping prefixes when needed.',
      'Respect case, spaces, signs and formatting rules from the task.',
    ],
    edge: 'Try a partial match followed by mismatch, repeated symbols, a final-position match and the smallest legal input.',
    columns: [
      'Character / index',
      'Match / parser state',
      'Advance / fallback / output',
    ],
    transfer:
      'Can this method process a stream or return overlapping matches instead of the first match?',
  },
  {
    key: 'range',
    name: 'Indexed queries & range aggregation',
    ids: [307, 315, 274, 493],
    recognition:
      'Repeated range, rank or prefix information can be maintained through a tree, compressed coordinates, histogram or divide-and-conquer aggregation instead of rescanning everything.',
    questions: [
      'Which operation must be fast: update, query, rank or cross-range counting?',
      'What does one stored aggregate represent?',
      'How do compressed indices or merged partitions relate to original values?',
    ],
    state:
      'Track the original update/query, the stored structure or sorted partitions, and the combined contribution.',
    invariant:
      'Every aggregate represents its intended subset or range. Combining the selected aggregates or ordered partitions counts exactly the required contributions.',
    pitfalls: [
      'Check zero-based versus one-based indexing and inclusive endpoints.',
      'Repeated values may share a rank.',
      'Distinguish strict and non-strict comparisons; counts may need wide types.',
    ],
    edge: 'Try repeated values, boundary updates, a singleton range and a query over the whole input.',
    columns: ['Query / update', 'Aggregate / partition', 'Combine / result'],
    transfer:
      'What structure is suitable if the aggregation changes or updates affect an entire interval instead of one item?',
  },
  {
    key: 'design',
    name: 'Stateful data structure design',
    ids: [146, 460, 705, 706, 380, 381, 432, 1206, 1396, 1472],
    recognition:
      'A sequence of public operations must preserve state. Pick representations that support the required operations while keeping related indexes synchronized.',
    questions: [
      'Which state survives between operations?',
      'What index makes each required operation efficient?',
      'If a mutation touches two structures, what must be updated together?',
    ],
    state:
      'Record operation arguments, the relevant structures before mutation, and the returned value or new state.',
    invariant:
      'Every auxiliary index identifies the correct logical item. Related structures agree after each public operation, and each query obeys the specified policy.',
    pitfalls: [
      'Check missing keys, repeated updates and empty structures.',
      'When moving or deleting an item, update its reverse index.',
      'Respect exact tie-breaking, capacity or eviction requirements.',
    ],
    edge: 'Try interleaved insertions, repeated updates, lookups and removals, including capacity or ordering changes where supported.',
    columns: [
      'Operation / arguments',
      'Internal state before',
      'Return & state after',
    ],
    transfer:
      'Can you justify the cost of each public operation and adapt to a different capacity or ordering policy?',
  },
]
