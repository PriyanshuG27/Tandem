import { teachingProfiles } from './lesson-profiles.js'
import { followupAnswers } from './followups.js'

const profilesByKey = new Map(
  teachingProfiles.map((profile) => [profile.key, profile]),
)
const profilesById = new Map()
for (const profile of teachingProfiles) {
  for (const id of profile.ids) {
    if (profilesById.has(id)) throw Error('Repeated teaching profile for ' + id)
    profilesById.set(id, profile)
  }
}
export const teachingProfile = (id) => profilesById.get(Number(id))

// These contrasts are common confusions, not incorrect algorithms in general.
const contrastKeys = {
  prefix: ['window', 'hash'],
  hash: ['twoPointers', 'prefix'],
  twoPointers: ['window', 'binary'],
  array: ['twoPointers', 'hash'],
  window: ['prefix', 'deque'],
  binary: ['answerSearch', 'twoPointers'],
  answerSearch: ['greedy', 'binary'],
  stack: ['deque', 'heap'],
  deque: ['stack', 'heap'],
  linked: ['array', 'twoPointers'],
  treeDFS: ['treeBFS', 'bst'],
  treeBFS: ['treeDFS', 'graphTraversal'],
  bst: ['treeDFS', 'hash'],
  graphTraversal: ['shortest', 'dsu'],
  shortest: ['graphTraversal', 'topological'],
  topological: ['graphTraversal', 'dsu'],
  dsu: ['graphTraversal', 'shortest'],
  heap: ['range', 'greedy'],
  interval: ['greedy', 'twoPointers'],
  greedy: ['dp', 'interval'],
  dp: ['greedy', 'backtrack'],
  knapsack: ['greedy', 'sequenceDP'],
  sequenceDP: ['window', 'dp'],
  backtrack: ['greedy', 'dp'],
  trie: ['hash', 'string'],
  bits: ['hash', 'math'],
  math: ['bits', 'binary'],
  string: ['window', 'trie'],
  range: ['prefix', 'binary'],
  design: ['hash', 'heap'],
}
// Extra, concrete derivations for high-leverage interview patterns. All other
// problems still use their own solution, hint, code, example and reference answer.
const deeper = {
  1: {
    why: 'If a[i]+a[j]=target, once you know a[j], only target-a[j] can be its partner. The map eliminates the repeated scan for that exact value; checking before insertion ensures two separate indices.',
    example: '[3,3], target 6 returns [0,1]. A single 3 cannot match itself.',
    pseudo: [
      'Create a map from number to earlier index.',
      'For each value x at index j, ask whether target-x is already present.',
      'If so, return the saved index and j; otherwise store x.',
    ],
  },
  15: {
    why: 'After sorting, fixing one anchor leaves a pair-sum problem. If the total is too small, even the largest available right value cannot rescue the current left value, so moving left is safe. The symmetric argument removes a too-large right candidate.',
    example:
      '[-1,-1,0,1,2] returns [-1,-1,2] and [-1,0,1]; repeated anchors would duplicate results.',
    pseudo: [
      'Sort the array.',
      'For each distinct anchor, move two pointers in the remaining suffix.',
      'Record zero-sum triples and skip equal endpoint runs.',
    ],
  },
  20: {
    why: 'The most recently opened unmatched delimiter is the only one that may close next. A stack models this nesting exactly. A mismatched close cannot be repaired by future tokens.',
    example:
      '([)] is false: the first ) encounters [ at the stack top. An empty stack at the end is required.',
    pseudo: [
      'Start with an empty stack.',
      'Push every opening bracket; on a closing bracket require and pop its matching opener.',
      'Reject mismatches or remaining openers.',
    ],
  },
  42: {
    why: 'The water level at i is min(maxLeft,maxRight). If the smaller known maximum is on the left, a known right wall is already high enough and no future right discovery can lower that level. Settle the left position and continue; the symmetric case settles right.',
    example: '[3,0,2,0,4] holds 3+1+3=7 units.',
    pseudo: [
      'Keep two endpoints and left/right maxima.',
      'Settle the side whose limiting maximum is smaller.',
      'Add max(0,limiting maximum-height) and move that side inward.',
    ],
  },
  53: {
    why: 'The best subarray ending at i either starts with a[i] or extends the best ending at i-1. A weaker preceding suffix can never improve the same extension. The overall maximum is the greatest ending value seen.',
    example:
      '[-5,-2,-9] returns -2, not 0. Initialize with a real element for nonempty subarrays.',
    pseudo: [
      'Initialize current and best from the initial value.',
      'For each next x choose max(x,current+x).',
      'Keep the maximum current value over all endpoints.',
    ],
  },
  70: {
    why: 'Every valid way to reach stair i ends with either a one-step move from i-1 or a two-step move from i-2. These sets are disjoint and exhaustive, so add their counts.',
    example: 'There are 3 ways to climb three steps: 1+1+1, 1+2, and 2+1.',
    pseudo: [
      'Define ways[0]=1 and ways[1]=1.',
      'For each i from 2 compute ways[i-1]+ways[i-2].',
      'Return the final count; only two previous values are needed.',
    ],
  },
  76: {
    why: 'The missing count represents required copies still absent, not just distinct characters. Once it is zero, repeatedly moving the left boundary finds the smallest valid suffix ending here. If removing a required copy breaks coverage, a later right expansion is necessary.',
    example:
      's=BAACB, t=AAB gives BAA. A window containing only one A does not satisfy coverage.',
    pseudo: [
      'Count required copies and initialize missing=t.length.',
      'Extend right, decrementing missing only when the entering character fills a deficit.',
      'While missing is zero, update the answer and remove left characters until coverage fails.',
    ],
  },
  94: {
    why: 'Inorder traversal has a recursive contract: produce every key in the left subtree, then the current node, then every key in the right subtree. The output for a null node is empty.',
    example: 'The level-order tree [1,null,2,3] has inorder sequence [1,3,2].',
    pseudo: [
      'Return immediately for a null node.',
      'Visit left, append the current node, visit right.',
      'Return the accumulated sequence.',
    ],
  },
  121: {
    why: 'For a fixed sell day, the best buy is the minimum price on an earlier day. A more expensive earlier price cannot produce greater profit for the same sale. Track this minimum while scanning.',
    example:
      '[7,6,4,3,1] returns 0 because selling without profit is unnecessary.',
    pseudo: [
      'Keep the lowest earlier price and best profit=0.',
      'For each price, compare sale profit with the best and update the minimum.',
      'Return the best nonnegative profit.',
    ],
  },
  141: {
    why: 'In an acyclic list, fast eventually reaches the end. In a cycle, fast gains one node per iteration over slow modulo the cycle length, so they eventually meet regardless of their starting offset inside the cycle.',
    example:
      'A one-node list pointing to itself is cyclic; identical values in separate nodes are not a meeting.',
    pseudo: [
      'Start slow and fast at the head.',
      'While fast can move twice, advance slow once and fast twice.',
      'Return true when their node identities coincide; false if fast reaches null.',
    ],
  },
  198: {
    why: 'An optimal solution over the first i houses either skips the current house or takes it and excludes its immediate neighbor. Those two cases exhaust valid choices, so the transition is max(skip,take).',
    example: '[2,7,9,3,1] produces 12 from 2+9+1.',
    pseudo: [
      'Initialize the best profits for an empty and one-house prefix.',
      'For each house choose between previous best and value plus the best two indices back.',
      'Keep only the last two values if reconstruction is unnecessary.',
    ],
  },
  200: {
    why: 'An undiscovered land cell starts one connected component. Flood filling all four-connected land from it marks precisely that component; each later undiscovered land seed must belong to another component.',
    example:
      'Grid rows 10 and 01 form two islands, because diagonal contact does not count.',
    pseudo: [
      'Scan every cell.',
      'On land not yet visited, increment count and flood fill all four-connected land.',
      'Return the number of seeds used.',
    ],
  },
  206: {
    why: 'Before rewiring current.next, save its old successor. The reversed prefix ends in null (initially), and current still leads to the untouched suffix via the saved pointer. This contract prevents losing any nodes.',
    example:
      'For 1→2→3, after reversing node 2 the prefix is 2→1→null and the unprocessed node is 3.',
    pseudo: [
      'Set previous=null and current=head.',
      'Save next, set current.next=previous, then advance both pointers.',
      'Return previous when current becomes null.',
    ],
  },
  207: {
    why: 'A vertex with indegree zero has no unfinished prerequisites. Removing it and its outgoing edges preserves valid scheduling. If vertices remain but no indegree-zero choice exists, a directed cycle blocks completion.',
    example: 'Two courses with edges 0→1 and 1→0 cannot both be completed.',
    pseudo: [
      'Build outgoing edges and indegrees.',
      'Queue all zero-indegree vertices; remove one and decrement each successor indegree.',
      'Return whether the number removed equals the course count.',
    ],
  },
  239: {
    why: 'An older candidate whose value is no greater than a newly arriving value can never become a useful maximum while the new candidate remains, because it expires sooner. The deque stores only useful candidates and its front is maximum.',
    example:
      'For [1,3,2,5], k=3 the maxima are [3,5]. The index carrying 3 expires or becomes dominated by 5.',
    pseudo: [
      'Before processing a right index, remove expired front indices.',
      'Remove back indices with value <= the new value; then append the new index.',
      'For each full window, read the value at the deque front.',
    ],
  },
  322: {
    why: 'Consider the last coin in an optimal construction of amount a. Removing it leaves a smaller optimal subproblem a-c; if that prefix were not optimal, replacing it would improve the original answer. Taking the minimum over all possible last coins covers every legal construction.',
    example:
      '[1,3,4], amount 6 returns 2 (3+3). Greedy largest-first returns three coins. If coins=[2] and amount=3, return -1.',
    pseudo: [
      'Let dp[0]=0 and other states be unreachable.',
      'For amount from 1 to target, test each coin c<=amount and minimize dp[amount-c]+1.',
      'Return -1 if the final state remains unreachable.',
    ],
  },
  416: {
    why: 'Equal positive-partition requires an even total and a subset summing to half of it. A Boolean capacity state asks whether the sum can be achieved from the items considered. Descending updates ensure a number cannot contribute twice in the current iteration.',
    example:
      '[1,5,11,5] is possible because a subset {11} equals the other sum. [1,2,3,5] is impossible (odd total).',
    pseudo: [
      'Reject odd total.',
      'Set dp[0]=true; for each number loop capacities downward and OR dp[t-number] into dp[t].',
      'Return dp[total/2].',
    ],
  },
  515: {
    why: 'Every node has a unique depth. Process nodes level by level, updating a maximum initialized from a real node at that level, so negative values are preserved.',
    example: 'A tree with root -5 and children -9,-3 returns [-5,-3].',
    pseudo: [
      'Initialize a queue with the root.',
      'For one level, capture queue length, consume exactly that many nodes, maximize their values and enqueue children.',
      'Append the level maximum and repeat.',
    ],
  },
  560: {
    why: 'Write P[i] for the sum before boundary i. The sum of a slice [j,i) is P[i]-P[j]. It equals k exactly when P[j]=P[i]-k. Every previous matching boundary is a distinct starting point, so frequencies (not just membership) are required.',
    example:
      'For [1,-1,1] and k=1, prefixes [0,1,0,1] give one match at the first 1 and two at the final 1, totaling 3. Querying before inserting avoids counting an empty range for k=0.',
    pseudo: [
      'Seed frequency[0]=1 for the empty prefix.',
      'For each value update the running sum, add frequency[sum-k] to the answer, then increment frequency[sum].',
      'Return the count of nonempty contiguous slices.',
    ],
  },
  704: {
    why: 'Sorted order proves that if nums[mid]<target, every value at or before mid is also too small. The opposite comparison eliminates the right side. Each move shrinks the remaining region until the candidate is found or exhausted.',
    example:
      '[-3,0,2,4,7,9], target 7 returns index 4. A target 8 is absent and returns -1.',
    pseudo: [
      'Set low and high to the first and last indices.',
      'Check the midpoint, return on equality, otherwise retain the only possible half.',
      'Return -1 when the search bounds cross.',
    ],
  },
  739: {
    why: 'An unresolved day needs the first strictly warmer later day. An increasing-temperature arrival resolves every cooler index on top of the decreasing stack. Each index leaves once, which explains the linear total work.',
    example:
      '[73,74,75,71,69,72,76,73] returns [1,1,4,2,1,1,0,0]. Equal temperatures do not resolve each other.',
    pseudo: [
      'Maintain unresolved indices in nonincreasing temperature order.',
      'For each new index pop colder tops, storing their index distances.',
      'Push this index; leave unresolved positions at zero.',
    ],
  },
}

function splitReasoning(text) {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z])/u)
    .map((s) => s.trim())
    .filter(Boolean)
}

function annotationFor(line, profile) {
  const text = line.trim()
  if (/^return\b/.test(text))
    return [
      'Return / base case',
      'This exits the current function or recursive call. Inspect the return expression and connect it to the exact output contract or stopping condition.',
    ]
  if (/^(if|else if|else)\b/.test(text))
    return [
      'Decision',
      'Check this condition against the current example. It selects the legal branch before the update; trace what changes on both outcomes.',
    ]
  if (/^(for|while)\b/.test(text))
    return [
      'Repeat a subgoal',
      'Trace the first iteration and final iteration. Identify the progress variable and what must still be true after the body. ' +
        profile.invariant,
    ]
  if (/\b(sort|stable_sort|reverse|nth_element)\s*\(/.test(text))
    return [
      'Establish order',
      'This explicitly changes the arrangement used by later decisions. Check what ordering is required and whether original indices or ordering must be preserved.',
    ]
  if (
    /\b(unordered_map|unordered_set|map|set|multiset|priority_queue|deque|queue|stack|vector|array)\s*</.test(
      text,
    )
  )
    return [
      'Represent state',
      'Locate this container in the algorithm and identify the information each entry represents. ' +
        profile.state,
    ]
  if (
    /\b(push_back|emplace_back|push|emplace|pop_front|pop_back|pop|erase|insert|splice)\s*\(/.test(
      text,
    )
  )
    return [
      'Maintain the structure',
      'This statement changes a container. Trace which entry is inserted, removed or moved and verify the remaining entries still obey the required state contract.',
    ]
  if (/\b(min|max)\s*\(/.test(text))
    return [
      'Compare candidates',
      'Evaluate both expressions on the example and explain why the selected extreme is the one needed by the objective or state definition.',
    ]
  if (/\b(swap|exchange)\s*\(/.test(text))
    return [
      'Swap / restore',
      'Track the two locations before and after the operation. In search algorithms distinguish a forward choice from its restoring swap.',
    ]
  if (/(?:->next|->left|->right|->random)\s*=/.test(text))
    return [
      'Pointer update',
      'Name the nodes on both sides of the assignment and check that a still-needed link has been saved before overwriting it.',
    ]
  if (/(?:\+=|-=|\*=|\^=|\+\+|--|=(?!=))/.test(text))
    return [
      'Update the state',
      'Read this assignment from right to left. Evaluate its expression on the current example before replacing the old value. ' +
        profile.state,
    ]
  if (/\b\w+\s*\(/.test(text) && /;\s*\}?$/.test(text))
    return [
      'Invoke a subgoal',
      'Follow this call to its definition: what are its parameters, what result or mutation is promised, and what makes the caller safe to continue?',
    ]
  return null
}
export function annotateSolution(code, profile) {
  const lines = code.split(/\r?\n/),
    candidates = []
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index],
      note = annotationFor(line, profile)
    if (note)
      candidates.push({
        line: index + 1,
        end: index + 1,
        code: line.trim(),
        title: note[0],
        note: note[1],
      })
  }
  // Keep representative anchors across the entire implementation, including
  // short solutions. Every anchor refers to the real, unmodified source.
  if (candidates.length <= 12) return candidates
  const chosen = new Set([0, candidates.length - 1])
  for (let i = 1; i < 11; i++)
    chosen.add(Math.round((i * (candidates.length - 1)) / 11))
  return [...chosen].sort((a, b) => a - b).map((index) => candidates[index])
}

export function lessonGuide(id, lesson) {
  const profile = teachingProfile(id),
    answer = followupAnswers[id]
  if (!profile || !answer || !lesson)
    throw Error('Teaching content missing for ' + id)
  const extra = deeper[id],
    reasoning = splitReasoning(lesson[3]),
    annotations = annotateSolution(lesson[4], profile)
  const otherKeys = (contrastKeys[profile.key] || ['hash', 'dp']).filter(
    (key) => key !== profile.key && profilesByKey.has(key),
  )
  const alternatives = otherKeys.map((key) => ({
    label: profilesByKey.get(key).name,
    key,
  }))
  const alternativesFiltered = alternatives.filter(
    (choice) => choice.label.toLowerCase() !== lesson[9].toLowerCase(),
  )
  const choices = [...alternativesFiltered]
  choices.splice(Number(id) % (choices.length + 1), 0, {
    label: lesson[9],
    key: 'correct',
  })
  return {
    profile,
    answer,
    reasoning,
    annotations,
    choices,
    example: extra?.example,
    why: extra?.why || lesson[3],
    pseudo: extra?.pseudo || [
      'Initialize the state: ' + profile.state,
      ...reasoning,
      'Check the final value against the problem’s output contract and the worked example.',
    ],
    hints: [
      {
        title: 'A small nudge',
        text:
          id === 541
            ? 'Think in blocks of 2k characters. Only the first k positions in each block need to change.'
            : lesson[2],
      },
      {
        title: 'Think about the state',
        text:
          profile.questions[0] +
          ' ' +
          profile.questions[1] +
          ' ' +
          profile.state,
      },
      { title: 'Derive the approach', text: extra?.why || lesson[3] },
      {
        title: 'Turn it into steps',
        text: (extra?.pseudo || reasoning).join(' '),
      },
    ],
  }
}
