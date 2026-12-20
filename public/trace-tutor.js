// Explain each captured C++ checkpoint using the observed state, a conservative
// evaluator for simple expressions, and the actual solution's teaching profile.
// Unrecognised C++ expressions remain descriptive; no JavaScript eval is used.
const UNKNOWN = Symbol('unknown')
const brief = (value, limit = 100) => {
  if (value === UNKNOWN || value === undefined) return 'unknown'
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'nodeId' in value
  )
    return `node ${value.value}`
  const s = typeof value === 'string' ? `“${value}”` : JSON.stringify(value)
  return (s ?? 'null').length > limit
    ? (s ?? 'null').slice(0, limit - 1) + '…'
    : (s ?? 'null')
}
const frameVars = (frame) => new Map(frame?.[1] || [])
const nodesOf = (frame) =>
  new Map(
    (frame?.[2]?.[0] || []).map(([id, kind, value, edges]) => [
      id,
      { nodeId: id, kind, value, edges },
    ]),
  )
const call = (frame) => frame?.[4]?.at(-1)?.[2]
const sameCall = (a, b) =>
  a &&
  b &&
  (call(a) === undefined || call(b) === undefined || call(a) === call(b))
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function resolvePointer(value, nodes) {
  if (
    Array.isArray(value) &&
    typeof value[0] === 'string' &&
    value[1] === 'value' &&
    /^node#\d+$/.test(value[0])
  )
    return nodes.get(Number(value[0].slice(5))) || UNKNOWN
  return value
}
function truth(value) {
  if (value === UNKNOWN) return UNKNOWN
  if (value === null) return false
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'nodeId' in value
  )
    return true
  return UNKNOWN
}
const precedence = {
  '||': 1,
  '&&': 2,
  '==': 3,
  '!=': 3,
  '<': 4,
  '<=': 4,
  '>': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '%': 6,
}
function binary(a, op, b) {
  if (op === '&&' || op === '||') {
    const l = truth(a),
      r = truth(b)
    if (op === '&&')
      return l === false || r === false
        ? false
        : l === true && r === true
          ? true
          : UNKNOWN
    return l === true || r === true
      ? true
      : l === false && r === false
        ? false
        : UNKNOWN
  }
  if (a === UNKNOWN || b === UNKNOWN) return UNKNOWN
  const pointer = (x) =>
    x && typeof x === 'object' && !Array.isArray(x) && 'nodeId' in x
  if (pointer(a) || pointer(b)) {
    if (op !== '==' && op !== '!=') return UNKNOWN
    const match = pointer(a) && pointer(b) && a.nodeId === b.nodeId
    return op === '==' ? match : !match
  }
  if (Array.isArray(a) || Array.isArray(b)) return UNKNOWN
  if (op === '==' || op === '!=') {
    const match =
      a === b ||
      (typeof a === 'boolean' && Number(a) === b) ||
      (typeof b === 'boolean' && Number(b) === a)
    return op === '==' ? match : !match
  }
  if (['<', '<=', '>', '>='].includes(op)) {
    if (typeof a !== typeof b || !['number', 'string'].includes(typeof a))
      return UNKNOWN
    if (op === '<') return a < b
    if (op === '<=') return a <= b
    if (op === '>') return a > b
    return a >= b
  }
  if (typeof a !== 'number' || typeof b !== 'number') return UNKNOWN
  if (op === '+') return a + b
  if (op === '-') return a - b
  if (op === '*') return a * b
  if (op === '%') return b === 0 ? UNKNOWN : a % b
  return UNKNOWN
}
function tokensFor(text) {
  const tokens = [],
    re =
      /\s+|(?:\d+(?:\.\d+)?)|(?:[A-Za-z_]\w*)|(?:'[^'\\]'|"[^"\\]*")|(?:->|==|!=|<=|>=|&&|\|\||[+\-!*%<>()\[\].,])/gy
  let i = 0
  while (i < text.length) {
    re.lastIndex = i
    const m = re.exec(text)
    if (!m) return null
    i = re.lastIndex
    if (m[0].trim()) tokens.push(m[0])
  }
  return tokens
}
export function evaluateTraceExpression(text, frame, source = '') {
  const tokens = tokensFor(text.trim())
  if (!tokens?.length) return UNKNOWN
  const vars = frameVars(frame),
    nodes = nodesOf(frame),
    mapNames = new Set(
      [
        ...source.matchAll(
          /\b(?:unordered_map|map)\s*<[^;\n]+?>\s+([A-Za-z_]\w*)/g,
        ),
      ].map((m) => m[1]),
    )
  let p = 0
  const read = (name) =>
    vars.has(name) ? resolvePointer(vars.get(name), nodes) : UNKNOWN
  const access = (value, index, name) => {
    if (value === UNKNOWN || index === UNKNOWN) return UNKNOWN
    if (mapNames.has(name) && Array.isArray(value)) {
      const pair = value.find(
        (x) => Array.isArray(x) && x.length === 2 && eq(x[0], index),
      )
      return pair ? resolvePointer(pair[1], nodes) : UNKNOWN
    }
    if (
      (Array.isArray(value) || typeof value === 'string') &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < value.length
    ) {
      const v = value[index]
      return v === '...' ? UNKNOWN : resolvePointer(v, nodes)
    }
    return UNKNOWN
  }
  function atom() {
    const token = tokens[p++]
    if (token === undefined) return UNKNOWN
    if (['!', '+', '-'].includes(token)) {
      const v = atom()
      if (token === '!') {
        const t = truth(v)
        return t === UNKNOWN ? UNKNOWN : !t
      }
      return typeof v === 'number' ? (token === '-' ? -v : v) : UNKNOWN
    }
    let value,
      name = ''
    if (token === '(') {
      value = expression(1)
      if (tokens[p++] !== ')') return UNKNOWN
    } else if (/^\d/.test(token)) value = Number(token)
    else if (token === 'true' || token === 'false') value = token === 'true'
    else if (token === 'nullptr' || token === 'NULL') value = null
    else if (token[0] === '"' || token[0] === "'") value = token.slice(1, -1)
    else if (['min', 'max', 'abs'].includes(token) && tokens[p] === '(') {
      p++
      const args = [expression(1)]
      while (tokens[p] === ',') {
        p++
        args.push(expression(1))
      }
      if (tokens[p++] !== ')' || !args.every((x) => typeof x === 'number'))
        return UNKNOWN
      value =
        token === 'min'
          ? Math.min(...args)
          : token === 'max'
            ? Math.max(...args)
            : Math.abs(args[0])
    } else {
      name = token
      value = read(name)
    }
    while (tokens[p] === '[' || tokens[p] === '.' || tokens[p] === '->') {
      const op = tokens[p++]
      if (op === '[') {
        const index = expression(1)
        if (tokens[p++] !== ']') return UNKNOWN
        value = access(value, index, name)
        name = ''
        continue
      }
      const member = tokens[p++]
      if (op === '->') {
        if (
          value === UNKNOWN ||
          !value ||
          typeof value !== 'object' ||
          !('nodeId' in value)
        ) {
          value = UNKNOWN
          continue
        }
        if (member === 'val') value = value.value
        else {
          const edge = value.edges.find((e) => e[0] === member)
          value = edge ? nodes.get(edge[1]) || UNKNOWN : null
        }
        continue
      }
      if (tokens[p++] !== '(') return UNKNOWN
      let arg
      if (tokens[p] !== ')') arg = expression(1)
      if (tokens[p++] !== ')') return UNKNOWN
      if (
        member === 'size' &&
        (Array.isArray(value) || typeof value === 'string')
      )
        value = value.length
      else if (
        member === 'empty' &&
        (Array.isArray(value) || typeof value === 'string')
      )
        value = value.length === 0
      else if (member === 'count' && Array.isArray(value) && arg !== UNKNOWN) {
        value = mapNames.has(name)
          ? value.some((x) => Array.isArray(x) && eq(x[0], arg))
            ? 1
            : 0
          : value.some((x) => eq(x, arg))
            ? 1
            : 0
      } else value = UNKNOWN
    }
    return value
  }
  function expression(min) {
    let left = atom()
    while (precedence[tokens[p]] >= min) {
      const op = tokens[p++],
        right = expression(precedence[op] + 1)
      left = binary(left, op, right)
    }
    return left
  }
  try {
    const value = expression(1)
    return p === tokens.length ? value : UNKNOWN
  } catch {
    return UNKNOWN
  }
}
function parenthesized(line, keyword) {
  const i = line.indexOf(keyword)
  if (i < 0) return null
  const start = line.indexOf('(', i + keyword.length)
  if (start < 0) return null
  let depth = 0
  for (let j = start; j < line.length; j++) {
    if (line[j] === '(') depth++
    if (line[j] === ')' && --depth === 0) return line.slice(start + 1, j)
  }
  return null
}
// The parser above treats each only-matching token as a small expression; a
// missing value, truncated array or complex statement produces no deduction.
const firstSentence = (s) => String(s || '').split(/(?<=[.!?])\s+/)[0] || ''
const purpose = {
  prefix:
    'The running total lets us reason about ranges without starting a fresh sum for every possible left endpoint.',
  hash: 'Keeping values in a lookup table lets us answer membership or frequency questions without repeatedly scanning the whole input.',
  twoPointers:
    'Moving a boundary rules out a set of candidates, so both positions should move only when that decision is safe.',
  array:
    'Keep the relevant position and the values that have already been placed or processed in sync.',
  window:
    'The current interval represents the candidate we are considering. Expanding and shrinking it avoids rebuilding the same interval repeatedly.',
  binary:
    'Every comparison should discard only positions that cannot contain the answer. The remaining interval preserves the search invariant.',
  answerSearch:
    'This test answers whether a candidate bound is feasible. Its direction tells us which half of the search remains useful.',
  stack:
    'The top of the stack is the most recently retained candidate. Removing it is justified only when its role is finished.',
  deque:
    'The deque keeps useful candidates in order so the front can answer the current query.',
  linked:
    'A link determines which node comes next. Preserving temporary references prevents losing the unprocessed part of the list.',
  treeDFS:
    'Focus on one subtree at a time. A child result or a saved path is used when the current recursive call continues.',
  treeBFS:
    'Process the current level or frontier before moving on, so the distance or depth grows in the correct order.',
  bst: 'The ordering of a binary search tree allows us to rule out one side or combine its ordered values safely.',
  graphTraversal:
    'Follow only valid edges and keep track of discovered vertices to avoid repeating work or following a cycle forever.',
  shortest:
    'A candidate path improves our current answer only when it offers a better known distance or effort.',
  topological:
    'A vertex becomes ready when its required predecessors have been handled. The changing dependencies determine the next valid choice.',
  dsu: 'The representatives identify which vertices already belong to the same component. A link between components changes that grouping.',
  heap: 'The priority queue keeps the most useful candidate easy to retrieve, even as other candidates are added or removed.',
  interval:
    'Process the relevant boundaries in order and preserve the part of the interval that can still affect the answer.',
  greedy:
    'The local choice must preserve a globally valid solution. Keep the running state that makes this choice safe.',
  dp: 'Each stored state summarizes a smaller subproblem, allowing the next state to reuse earlier work.',
  knapsack:
    'Each decision either uses an item or skips it. The capacity or target state records what is still possible.',
  sequenceDP:
    'Compare the relevant prefixes or subsequences and reuse their already-computed states.',
  backtrack:
    'Choose one candidate, explore its consequences, then restore the state so other choices are considered fairly.',
  trie: 'Following a character edge narrows the search to words with the matching prefix.',
  bits: 'The bit positions encode properties independently; combine or test only the bits needed for the current decision.',
  math: 'Maintain the numerical relationship that lets us simplify the calculation or eliminate unnecessary work.',
  string:
    'Track the relevant character or substring so the algorithm can reuse information from earlier matches.',
  range:
    'The stored boundary or aggregate represents a portion of the input, which lets later operations combine smaller answers.',
  design:
    'Each operation must update the data structure while preserving the rules that subsequent operations depend on.',
}

function observedChange(before, after) {
  if (!before || !after) return ''
  const oldNodes = nodesOf(before),
    newNodes = nodesOf(after)
  for (const [id, node] of newNodes) {
    const old = oldNodes.get(id)
    if (!old) return `A node with value ${node.value} appears in the diagram.`
    if (old.value !== node.value)
      return `Node ${old.value} now holds ${node.value}.`
    if (!eq(old.edges, node.edges)) {
      const added = node.edges.find((e) => !old.edges.some((x) => eq(x, e))),
        removed = old.edges.find((e) => !node.edges.some((x) => eq(x, e)))
      if (added) {
        const target = newNodes.get(added[1])
        return `The ${added[0]} link from node ${node.value} now points to ${target?.value ?? 'another registered node'}.`
      }
      if (removed) {
        const target = oldNodes.get(removed[1])
        return `The ${removed[0]} link from node ${node.value} to ${target?.value ?? 'another node'} is removed.`
      }
    }
  }
  if (!sameCall(before, after)) return ''
  const a = frameVars(before),
    b = frameVars(after)
  for (const [name, value] of b) {
    const old = a.get(name)
    if (
      !Array.isArray(value) ||
      !Array.isArray(old) ||
      eq(value, old) ||
      value[0]?.toString().startsWith('node#')
    )
      continue
    if (value.length === old.length) {
      for (let i = 0; i < value.length; i++) {
        if (!eq(value[i], old[i])) {
          if (Array.isArray(value[i]) && Array.isArray(old[i])) {
            const j = value[i].findIndex((x, k) => !eq(x, old[i][k]))
            if (j >= 0)
              return `Cell (${i}, ${j}) in ${name} changes from ${brief(old[i][j], 45)} to ${brief(value[i][j], 45)}.`
          }
          return `Position ${i} in ${name} changes from ${brief(old[i], 45)} to ${brief(value[i], 45)}.`
        }
      }
    } else
      return `${name} ${value.length > old.length ? 'grows' : 'shrinks'} from ${old.length} to ${value.length} entries.`
  }
  for (const [name, value] of b) {
    if (!a.has(name) || eq(a.get(name), value) || typeof value === 'object')
      continue
    return `${name} changes from ${brief(a.get(name), 45)} to ${brief(value, 45)}.`
  }
  return ''
}
function specificStep(id, line, frame, next, source) {
  const v = frameVars(frame),
    read = (name) => v.get(name)
  if (id === 560) {
    if (
      /sum\s*\+=\s*x/.test(line) &&
      typeof read('sum') === 'number' &&
      typeof read('x') === 'number'
    )
      return `Add ${read('x')} to the running sum of ${read('sum')}. The new running total is ${read('sum') + read('x')}. We can now ask which earlier prefix would make a subarray total exactly ${read('k')}.`
    if (/ans\s*\+=\s*freq/.test(line) && typeof read('sum') === 'number')
      return `We need an earlier running sum of ${read('sum')}-${read('k')} = ${read('sum') - read('k')}. Every previous occurrence of that value gives one valid subarray ending here. Add its frequency to our answer.`
    if (/\+\+freq\[sum\]/.test(line))
      return `Record the current running sum of ${read('sum')}. Future positions may use it as a starting boundary. Count matches first so an empty range is never included.`
  }
  if (id === 1 && /\.find\(|\.count\(/.test(line)) {
    const nums = read('a') || read('nums'),
      i = read('i'),
      target = read('t') ?? read('target')
    if (
      Array.isArray(nums) &&
      Number.isInteger(i) &&
      typeof target === 'number' &&
      typeof nums[i] === 'number'
    )
      return `For the current number ${nums[i]}, we need ${target - nums[i]} to reach the target ${target}. Check the map for that number among the positions we have already visited.`
  }
  if (id === 104 && /return.*max\(/.test(line)) {
    const root = resolvePointer(read('root') ?? read('r'), nodesOf(frame))
    return root && root !== UNKNOWN
      ? `The height of the subtree at node ${root.value} is one plus the greater of its two child heights. Follow those child calls, then combine their results.`
      : 'A subtree adds one level above the deeper of its two children. A missing child contributes zero.'
  }
  if ([207, 210].includes(id) && /--.*\[|\[.*\]--/.test(line))
    return 'One prerequisite has just been satisfied. Reduce the remaining prerequisite count of the dependent course. It can enter the ready queue when that count reaches zero.'
  if (
    [200, 695, 733, 994, 542].includes(id) &&
    /\b(?:push|emplace_back)\s*\(/.test(line)
  )
    return 'Schedule the newly discovered cell for processing. Its neighbors will be considered when it reaches the front of the work list, preserving the traversal order.'
  if (
    [72, 1143, 516, 583, 718, 1035, 1092, 1312].includes(id) &&
    /\b(?:min|max)\s*\(/.test(line)
  )
    return 'Compare the applicable smaller states before filling the next one. Each already-filled value summarizes a shorter prefix or interval, so we can reuse it instead of solving the same subproblem again.'
  return ''
}
export function explainTraceStep({
  previous,
  frame,
  next,
  source,
  context = {},
}) {
  const line = source[(frame?.[0] || 0) - 1]?.trim() || '',
    vars = frameVars(frame),
    phase = frame?.[3] || 'before',
    code = source.join('\n'),
    why = purpose[context.profile?.key] || firstSentence(context.why),
    delta = observedChange(previous, frame),
    future = sameCall(frame, next) ? observedChange(frame, next) : '',
    specific = specificStep(context.id, line, frame, next, code)
  if (phase === 'operation' || !frame?.[0]) {
    const op = vars.get('operation'),
      args = vars.get('arguments') || [],
      result = vars.get('returned')
    return {
      title: 'Complete an operation',
      body: `We have finished ${op}(${
        Array.isArray(args)
          ? args
              .slice(1)
              .map((x) => brief(x, 40))
              .join(', ')
          : brief(args)
      }). ${result === null ? 'This operation has no recorded return value.' : `It returns ${brief(result)}.`} The next operation sees the updated data structure.`,
      why,
      change: delta,
    }
  }
  if (phase === 'after')
    return {
      title: 'See the completed state',
      body: delta
        ? delta + ' This change is now part of the algorithm’s state.'
        : 'This block has finished its current work. The diagram shows the state after the last statement completed.',
      why,
      change: '',
    }
  if (specific && phase === 'before')
    return {
      title: 'Work through this step',
      body: specific,
      why:
        context.id === 560
          ? 'An earlier prefix determines exactly where a matching subarray can start.'
          : why,
      change: future,
    }
  const conditional = line.match(/^\s*(?:else\s+)?(if|while)\s*\(/)
  if (conditional) {
    const test = parenthesized(line, conditional[1]),
      value =
        test === null ? UNKNOWN : evaluateTraceExpression(test, frame, code),
      outcome = truth(value)
    return {
      title:
        conditional[1] === 'while' ? 'Can we keep going?' : 'Make a decision',
      body:
        outcome === UNKNOWN
          ? 'Check the condition in the highlighted statement using the current highlighted values. The next executed checkpoint reveals which path the C++ solution takes.'
          : `The condition is ${outcome ? 'true' : 'false'} with the current values. ${conditional[1] === 'while' ? (outcome ? 'Continue this loop and process the next state.' : 'Leave the loop because its stopping condition is met.') : outcome ? 'Enter the branch that handles this case.' : 'Skip this branch and continue with the alternative or the following statement.'}`,
      why,
      change: delta,
    }
  }
  const loop = line.match(/^\s*for\s*\(/)
  if (loop) {
    const header = parenthesized(line, 'for'),
      range = header?.match(/\b([a-zA-Z_]\w*)\s*:\s*(.+)$/)
    return {
      title: 'Visit the next candidate',
      body: range
        ? `Go through the items in the selected collection one at a time. ${vars.has(range[1]) ? `The current item is ${brief(vars.get(range[1]), 55)}.` : 'The next checkpoint shows the current item.'}`
        : 'Advance the loop’s position and check whether another item remains. The highlighted index indicates which part of the input is being examined.',
      why,
      change: delta,
    }
  }
  if (/\breturn\b/.test(line)) {
    const expr = line.match(/\breturn\s+(.+?);/)?.[1],
      result = expr ? evaluateTraceExpression(expr, frame, code) : UNKNOWN
    return {
      title: 'Finish this part',
      body:
        result !== UNKNOWN
          ? `This path returns ${brief(result)}. ${frame?.[4]?.length > 1 ? 'The calling function can now use that value to finish its own subproblem.' : 'This value is available as the result of the current function.'}`
          : 'This path hands its computed value back to the caller. If it is a recursive helper, the caller combines this result with its other work.',
      why,
      change: delta,
    }
  }
  const method = line.match(
    /([\w.>\-]+)\.(push_back|push_front|push|emplace_back|emplace|pop_back|pop_front|pop|erase|insert|clear)\s*\((.*?)\)/,
  )
  if (method) {
    const removing = /^(pop|erase|clear)/.test(method[2]),
      value = evaluateTraceExpression(method[3], frame, code),
      target = method[1]
    return {
      title: removing ? 'Remove a finished candidate' : 'Record a candidate',
      body: removing
        ? `Remove ${method[2] === 'clear' ? 'the stored entries' : 'the selected item'} from ${target}. The remaining collection represents the candidates still needed.`
        : `Add ${value === UNKNOWN ? 'the selected item' : brief(value, 65)} to ${target}. This preserves information that a later step can use.`,
      why,
      change: future || delta,
    }
  }
  if (/\bsort\s*\(/.test(line))
    return {
      title: 'Put the values in order',
      body: 'Sort the selected values. Once they are ordered, comparisons can rule out whole groups of candidates instead of repeating every possible comparison.',
      why,
      change: future || delta,
    }
  if (/\bswap\s*\(/.test(line))
    return {
      title: 'Exchange two positions',
      body: 'Swap the two selected items. In the animation, follow the values as they move to their new positions.',
      why,
      change: future || delta,
    }
  const linked = line.match(
    /\b([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)->(left|right|next|random)\b/,
  )
  if (linked) {
    const target = resolvePointer(vars.get(linked[2]), nodesOf(frame)),
      link = target?.edges?.find((e) => e[0] === linked[3]),
      other = link ? nodesOf(frame).get(link[1]) : null
    return {
      title: 'Follow a link',
      body:
        target && target !== UNKNOWN
          ? `Move from node ${target.value} along its ${linked[3]} link ${other ? `to node ${other.value}` : 'to an empty link'}. The active reference moves with it.`
          : 'Follow the selected link to the next node and update the current reference.',
      why,
      change: future || delta,
    }
  }
  if (/->(?:left|right|next|random)\s*=/.test(line))
    return {
      title: 'Reconnect the structure',
      body: 'Change a link between nodes. Watch the edge in the diagram: changing a link changes which nodes the algorithm will visit next.',
      why,
      change: future || delta,
    }
  const assignment = line.match(
    /([A-Za-z_]\w*(?:\[[^;]+?\])*)\s*(\+=|-=|\*=|\/=|\^=|=(?!=))\s*(.+?)(?:;|$)/,
  )
  if (assignment) {
    const [, dest, op, expr] = assignment,
      value = evaluateTraceExpression(expr, frame, code),
      before = evaluateTraceExpression(dest, frame, code)
    const exact =
      op === '=' && value !== UNKNOWN
        ? dest.includes('[')
          ? `Store ${brief(value)} at ${dest}. This position now keeps the value that later steps can look up.`
          : value &&
              typeof value === 'object' &&
              !Array.isArray(value) &&
              'nodeId' in value
            ? `Update ${dest} to point at node ${value.value}. Follow the reference in the diagram.`
            : value === null
              ? `Set ${dest} to an empty value. The next relevant check can recognize that no item or node is currently selected.`
              : before === UNKNOWN
                ? `Start the working value ${dest} at ${brief(value)}. Subsequent operations will use this initialized state.`
                : `Update ${dest} to ${brief(value)}. The following operations use this new value.`
        : op === '+=' && typeof before === 'number' && typeof value === 'number'
          ? `Add ${value} to ${dest}, which holds ${before}, giving ${before + value}.`
          : op === '-=' &&
              typeof before === 'number' &&
              typeof value === 'number'
            ? `Subtract ${value} from ${dest}, which holds ${before}, giving ${before - value}.`
            : dest.includes('[')
              ? 'Update the referenced position using the values that are available at this checkpoint.'
              : 'Calculate the new state using the current values and retain it for subsequent steps.'
    return {
      title: dest.includes('[')
        ? 'Fill or update a position'
        : 'Update the running state',
      body: exact,
      why,
      change: future || delta,
    }
  }
  if (/\+\+|--/.test(line))
    return {
      title: 'Move the boundary',
      body: 'Advance or reduce the selected position or counter. This determines what the next iteration will examine.',
      why,
      change: future || delta,
    }
  if (call(next) !== call(frame) && next?.[4]?.length > frame?.[4]?.length)
    return {
      title: 'Explore a smaller subproblem',
      body: 'The solution is about to enter another helper or recursive call. Its parameters describe the smaller piece of the problem. Follow the call stack until that work returns.',
      why,
      change: delta,
    }
  if (
    /\b(?:vector|map|unordered_map|unordered_set|set|queue|stack|deque|priority_queue)\s*</.test(
      line,
    )
  )
    return {
      title: 'Prepare working memory',
      body: 'Create the collection that will hold information needed during the algorithm. Its entries will appear in the diagram as the solution fills it.',
      why,
      change: delta,
    }
  if (delta)
    return {
      title: 'Observe the next state',
      body:
        delta +
        ' The following checkpoint shows how the solution uses this state.',
      why,
      change: '',
    }
  return {
    title: 'Continue the solution',
    body: 'The highlighted line is the next part of the current computation. Follow the diagram and the call stack to see which values or links the next checkpoint changes.',
    why,
    change: future,
  }
}
