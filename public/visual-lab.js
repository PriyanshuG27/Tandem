// Derive diagrams from the real captured execution, never from a guessed result.

// This module is deliberately DOM-independent until mountVisualLab().

const scalar = (v) =>
  v === null || ['number', 'string', 'boolean'].includes(typeof v)

const display = (v) =>
  v === null ? 'empty' : typeof v === 'string' ? v : JSON.stringify(v)

const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const varMap = (frame) => new Map(frame?.[1] || [])

const hasNode = (value) =>
  Array.isArray(value) &&
  typeof value[0] === 'string' &&
  value[1] === 'value' &&
  /^node#\d+$/.test(value[0])

const nodeId = (value) => (hasNode(value) ? Number(value[0].slice(5)) : null)

const range = (n) =>
  Array.from({ length: Math.max(0, Math.min(100, n)) }, (_, i) => i)

const sourceLine = (code, frame) =>
  code.split(/\r?\n/)[(frame?.[0] || 0) - 1]?.trim() || ''

// Graphs represented as ordinary vectors have no allocated judge nodes. Their

// vertices and edges come from the published input signature for each problem.

const edgeSpecs = {
  207: [0, 1, 0, true, false, true],
  210: [0, 1, 0, true, false, true],
  310: [0, 1, 0, false],

  684: [null, 0, 1, false],
  743: [1, 0, 1, true, true],
  787: [0, 1, 0, true, true],

  851: [null, 0, 0, true],
  886: [0, 1, 1, false],
  997: [0, 1, 1, true],
  1042: [0, 1, 1, false],

  1192: [0, 1, 0, false],
  1319: [0, 1, 0, false],
  1334: [0, 1, 0, false, true],

  1443: [0, 1, 0, false],
  1462: [0, 1, 0, true],
  1466: [0, 1, 0, true],
  1489: [0, 1, 0, false, true],

  1514: [0, 1, 0, false],
  1557: [0, 1, 0, true],
  1971: [0, 1, 0, false],
  1976: [0, 1, 0, false, true],

  2492: [0, 1, 1, false, true],
  1202: [null, 1, 0, false],
  1129: [0, 1, 0, true],
}

const adjacencyIds = new Set([785, 797, 802, 841, 847])

const graphStateNames = [
  'dist',
  'distance',
  'd',
  'color',
  'colour',
  'seen',
  'visited',
  'vis',
  'indegree',
  'in',
  'deg',
  'p',
  'parent',
]

const graphReferenceNames = [
  'u',
  'v',
  'node',
  'cur',
  'current',
  'src',
  'dst',
  'source',
  'target',
  'from',
  'to',
  'root',
  'start',
  'end',
  'id',
]

function ordinaryGraph(session, frame) {
  const a = session.input || [],
    id = session.id,
    vars = varMap(frame)

  let vertices = [],
    entries = [],
    directed = true,
    partial = false,
    labelsByKey = new Map()

  const append = (from, to, label = '') => {
    if (scalar(from) && scalar(to) && from !== null && to !== null)
      entries.push({
        from: String(from),
        to: String(to),
        label: String(label ?? ''),
      })
  }

  if (adjacencyIds.has(id) && Array.isArray(a[0])) {
    vertices = range(a[0].length)
    directed = ![785, 847].includes(id)

    a[0].forEach((neighbors, u) => {
      if (Array.isArray(neighbors)) neighbors.forEach((v) => append(u, v))
    })
  } else if (edgeSpecs[id]) {
    const [nArg, eArg, base, dir, weighted, reverse] = edgeSpecs[id],
      edges = a[eArg] || []
    directed = dir

    if (nArg !== null)
      vertices = range(Number(a[nArg]) || 0).map((i) => i + base)

    if (id === 1202) vertices = range((a[0] || '').length)

    if (id === 851) vertices = range((a[1] || []).length)

    for (const [i, e] of edges.entries())
      if (Array.isArray(e) && e.length >= 2)
        append(
          reverse ? e[1] : e[0],
          reverse ? e[0] : e[1],
          id === 1514 ? a[2]?.[i] : id === 1129 ? 'red' : weighted ? e[2] : '',
        )

    if (id === 1129) for (const e of a[2] || []) append(e[0], e[1], 'blue')
  } else if (id === 1579) {
    vertices = range(Number(a[0]) || 0).map((i) => i + 1)
    directed = false
    for (const e of a[1] || []) append(e[1], e[2], 'type ' + e[0])
  } else if (id === 1376) {
    vertices = range(Number(a[0]) || 0)
    for (const [i, m] of (a[2] || []).entries())
      if (m !== -1) append(m, i, a[3]?.[m] ?? '')
  } else if (id === 399) {
    for (const [i, e] of (a[0] || []).entries()) {
      append(e[0], e[1], a[1]?.[i])
      if (a[1]?.[i]) append(e[1], e[0], Number((1 / a[1][i]).toPrecision(4)))
    }
  } else if (id === 332) {
    for (const e of a[0] || []) append(e[0], e[1])
  } else if (id === 2115) {
    vertices = [...(a[2] || []), ...(a[0] || [])]
    for (const [i, ingredients] of (a[1] || []).entries())
      for (const ingredient of ingredients) append(ingredient, a[0][i])
  } else if (id === 2101) {
    vertices = range((a[0] || []).length)
    for (let i = 0; i < vertices.length; i++)
      for (let j = 0; j < vertices.length; j++) {
        const [x, y, r] = a[0][i],
          b = a[0][j]
        if (i !== j && (x - b[0]) ** 2 + (y - b[1]) ** 2 <= r * r) append(i, j)
      }
  } else if (id === 547) {
    vertices = range(a[0]?.length || 0)
    directed = false
    for (const i of vertices)
      for (const j of vertices) if (i !== j && a[0][i][j]) append(i, j)
  } else if (id === 690) {
    directed = true
    for (const [id, importance, subs] of a[0] || []) {
      vertices.push(id)
      labelsByKey.set(String(id), 'Employee ' + id)
      for (const sub of subs) append(id, sub, 'manages')
    }
  } else if (id === 127 || id === 433) {
    vertices = [...new Set([a[0], ...(a[2] || [])])]
    directed = false
    for (let i = 0; i < vertices.length; i++)
      for (let j = i + 1; j < vertices.length; j++) {
        const x = vertices[i],
          y = vertices[j]
        if (
          x.length === y.length &&
          [...x].filter((c, k) => c !== y[k]).length === 1
        )
          append(x, y)
      }
  } else if (id === 1306 || id === 1345) {
    vertices = range(a[0]?.length || 0)
    directed = id === 1306
    for (const i of vertices) {
      const values =
        id === 1306
          ? [i + a[0][i], i - a[0][i]]
          : [
              i - 1,
              i + 1,
              ...vertices.filter((j) => j !== i && a[0][j] === a[0][i]),
            ]
      for (const j of values) if (j >= 0 && j < vertices.length) append(i, j)
      labelsByKey.set(String(i), `${i}: ${a[0][i]}`)
    }
  } else if (id === 721) {
    directed = false
    for (const [i, account] of (a[0] || []).entries()) {
      const k = 'account ' + (i + 1)
      vertices.push(k)
      labelsByKey.set(k, account[0] + ' ' + (i + 1))
      for (const email of account.slice(1)) append(k, email)
    }
  } else if (id === 990) {
    directed = false
    for (const e of a[0] || []) {
      if (typeof e === 'string' && e.length === 4)
        append(e[0], e[3], e.slice(1, 3))
    }
  } else if (id === 947 || id === 1584) {
    vertices = range(a[0]?.length || 0)
    directed = false
    for (const i of vertices) {
      const [x, y] = a[0][i]
      labelsByKey.set(String(i), `(${x},${y})`)
      for (const j of vertices.slice(i + 1)) {
        const [u, v] = a[0][j]
        if (id === 1584 || x === u || y === v)
          append(
            i,
            j,
            id === 1584
              ? Math.abs(x - u) + Math.abs(y - v)
              : x === u
                ? 'row'
                : 'column',
          )
      }
    }
  } else if (id === 752) {
    partial = true
    const states = new Set(['0000', a[1]]),
      blocked = new Set(a[0] || [])
    const collect = (x) => {
      if (typeof x === 'string' && /^\d{4}$/.test(x)) states.add(x)
      else if (Array.isArray(x)) x.forEach(collect)
    }
    for (const val of vars.values()) collect(val)
    vertices = [...states]
      .filter((x) => typeof x === 'string' && !blocked.has(x))
      .slice(0, 60)
    directed = false
    for (let i = 0; i < vertices.length; i++)
      for (let j = i + 1; j < vertices.length; j++) {
        const x = vertices[i],
          y = vertices[j],
          indices = [...x]
            .map((c, k) => (c !== y[k] ? k : -1))
            .filter((k) => k >= 0)
        if (indices.length === 1) {
          const k = indices[0],
            d = Math.abs(Number(x[k]) - Number(y[k]))
          if (d === 1 || d === 9) append(x, y, 'turn')
        }
      }
  } else if (id === 1654) {
    partial = true
    const states = new Set(['0,0'])
    const q = vars.get('q') || []
    for (const item of q)
      if (Array.isArray(item) && item.length >= 2)
        states.add(item[0] + ',' + item[1])
    if (Number.isInteger(vars.get('i')) && Number.isInteger(vars.get('c')))
      states.add(vars.get('i') + ',' + vars.get('c'))
    vertices = [...states]
    for (const key of vertices) {
      const [i, c] = key.split(',').map(Number)
      labelsByKey.set(key, `${i} · ${c ? 'back' : 'ready'}`)
      const f = i + a[1] + ',0',
        b = i - a[2] + ',1'
      if (states.has(f)) append(key, f, 'forward')
      if (!c && states.has(b)) append(key, b, 'back')
    }
  } else return null

  const keys = [
    ...new Set([
      ...vertices.map(String),
      ...entries.flatMap((e) => [e.from, e.to]),
    ]),
  ].slice(0, 100)

  if (!keys.length) return null

  const allowed = new Set(keys),
    seen = new Set(),
    edges = []

  for (const e of entries) {
    if (!allowed.has(e.from) || !allowed.has(e.to)) continue
    const key = directed
      ? `${e.from}>${e.to}:${e.label}`
      : [e.from, e.to].sort().join('|') + ':' + e.label
    if (seen.has(key)) continue
    seen.add(key)
    edges.push({ ...e, key, directed })
  }

  const labels = new Map()

  const candidateNames = [
    ...graphReferenceNames,
    ...([1306, 1345].includes(id) ? ['i', 'j'] : id === 752 ? ['x'] : []),
  ]

  for (const name of candidateNames) {
    const v = vars.get(name)
    if (scalar(v) && allowed.has(String(v))) {
      const k = String(v)
      if (!labels.has(k)) labels.set(k, [])
      labels.get(k).push(name)
    }
  }

  const nodes = keys.map((key, i) => {
    const numeric = Number(key),
      index = Number.isInteger(numeric)
        ? numeric - (edgeSpecs[id]?.[2] || 0)
        : i

    const status = []

    for (const name of graphStateNames) {
      const arr = vars.get(name)
      if (
        Array.isArray(arr) &&
        arr.length === keys.length &&
        arr.every(scalar) &&
        index >= 0 &&
        index < arr.length &&
        status.length < 2
      )
        status.push(`${name}=${display(arr[index])}`)
    }

    const visited = ['seen', 'visited', 'vis'].some((name) => {
      const arr = vars.get(name)
      return (
        Array.isArray(arr) &&
        arr.length === keys.length &&
        arr.every((x) => x === true || x === false || x === 0 || x === 1) &&
        index >= 0 &&
        !!arr[index]
      )
    })
    return {
      key,
      label: labelsByKey.get(key) || key,
      refs: labels.get(key) || [],
      status,
      visited,
    }
  })

  return {
    kind: 'graph',
    nodes,
    edges: edges.slice(0, 600),
    total: nodes.length,
    caption: partial
      ? 'Diagram shows the visible states recorded at this checkpoint and the valid transitions between them.'
      : edges.length > 600
        ? 'This bounded view shows up to 600 input edges. Highlighted vertices are named in the current captured state.'
        : 'The edges come from your input. Highlighted vertices are named in the current captured state.',
  }
}

function objectGraph(frame, session, done) {
  const raw = done ? session.result?.structure : frame?.[2]

  const items = raw?.[0]

  if (!Array.isArray(items) || !items.length) return null

  const refs = new Map()

  const visit = (v, name) => {
    if (hasNode(v)) {
      const id = nodeId(v)
      if (!refs.has(id)) refs.set(id, [])
      if (!refs.get(id).includes(name)) refs.get(id).push(name)
    } else if (Array.isArray(v)) for (const item of v) visit(item, name)
  }

  for (const [name, v] of frame?.[1] || []) visit(v, name)

  const allEdges = items.flatMap(([id, , , connections]) =>
    connections.map(([role, target], index) => ({
      from: String(id),
      to: String(target),
      label: role,
      key: `${id}:${role}:${target}:${index}`,
      directed: true,
    })),
  )

  const ids = new Set(items.map((item) => String(item[0])))

  const edges = allEdges.filter((e) => ids.has(e.to))

  const kind =
    items.some((item) => item[1] === 'tree') ||
    edges.some((e) => ['left', 'right', 'child'].includes(e.label))
      ? 'tree'
      : items.some((item) => item[1] === 'list') ||
          edges.some((e) => ['next', 'random'].includes(e.label))
        ? 'list'
        : [116, 589, 590].includes(session.meta.special)
          ? 'tree'
          : 'graph'

  const nodes = items.map(([id, type, value]) => ({
    key: String(id),
    label: String(value),
    refs: refs.get(id) || [],
    status: ['#' + id],
    type,
    nodeId: id,
  }))

  return {
    kind,
    nodes,
    edges,
    total: raw[1],
    caption:
      'These are the actual live objects and links at this checkpoint. Temporary and disconnected objects may remain in memory while the solution reconnects nodes.',
  }
}

function graphLanes(frame, session, done) {
  return objectGraph(frame, session, done) || ordinaryGraph(session, frame)
}

const simpleIndex = (expression, vars) => {
  const match = expression
    .trim()
    .match(/^(-?\d+|[A-Za-z_]\w*)(?:\s*([+-])\s*(\d+|[A-Za-z_]\w*))?$/)

  if (!match) return null

  const read = (x) => (/^-?\d+$/.test(x) ? Number(x) : vars.get(x))

  const l = read(match[1]),
    r = match[3] ? read(match[3]) : 0

  if (!Number.isInteger(l) || !Number.isInteger(r)) return null

  return match[2] === '-' ? l - r : l + r
}

function activeCells(line, name, values, vars) {
  if (!/^[a-zA-Z_]\w*$/.test(name)) return new Map()

  const map = new Map(),
    re = new RegExp(
      '\\b' + name + '\\s*\\[([^\\]]+)\\](?:\\s*\\[([^\\]]+)\\])?',
      'g',
    )

  for (const m of line.matchAll(re)) {
    const row = simpleIndex(m[1], vars),
      col = m[2] ? simpleIndex(m[2], vars) : null

    if (row === null || row < 0 || row >= values.length) continue

    if (
      m[2] &&
      (col === null ||
        !Array.isArray(values[row]) ||
        col < 0 ||
        col >= values[row].length)
    )
      continue

    const key = m[2] ? `${row}:${col}` : String(row)

    map.set(key, m[2] ? `${m[1]}, ${m[2]}` : m[1].trim())
  }

  return map
}

function pointerLabels(name, values, vars, code) {
  const pointers = new Map()
  if (!/^[a-zA-Z_]\w*$/.test(name) || !values.every(scalar)) return pointers
  for (const [key, value] of vars) {
    if (
      !/^(?:i|j|l|r|lo|hi|left|right|mid|m|slow|fast|p1|p2|low|high)$/.test(
        key,
      ) ||
      !Number.isInteger(value) ||
      value < 0 ||
      value >= values.length
    )
      continue
    const access = new RegExp(
      '\\b' + name + '\\s*\\[\\s*' + key + '(?:\\s*[-+]\\s*\\d+)?\\s*\\]',
    )
    if (!access.test(code)) continue
    const k = String(value)
    if (!pointers.has(k)) pointers.set(k, [])
    pointers.get(k).push(key)
  }
  return pointers
}
function frontierOf(frame, code) {
  const vars = varMap(frame)
  for (const [name, value] of vars) {
    if (
      !Array.isArray(value) ||
      !value.length ||
      ![
        'q',
        'pq',
        'st',
        's',
        'queue',
        'stack',
        'heap',
        'frontier',
        'todo',
        'dq',
      ].includes(name)
    )
      continue
    const declaration = new RegExp(
      '\\b(?:queue|priority_queue|stack|deque)\\s*<[^;\\n]+?>\\s+' +
        name +
        '\\b',
    )
    if (declaration.test(code))
      return { name, items: value.slice(0, 12), total: value.length }
  }
  return null
}
function laneValues(v) {
  if (typeof v === 'string' && v.length > 1 && v.length <= 120) return [...v]
  if (!Array.isArray(v) || hasNode(v)) return null
  if (
    v.every(scalar) ||
    v.every((row) => Array.isArray(row) && row.every(scalar) && !hasNode(row))
  )
    return v
  return null
}

function dataLanes(session, frame, done, code) {
  const priorFrame = session.result?.frames?.[Math.max(0, session.index - 1)]
  const sameInvocation =
    frame?.[4]?.at(-1)?.[2] === priorFrame?.[4]?.at(-1)?.[2]
  const current = varMap(frame),
    previous = varMap(sameInvocation ? priorFrame : null),
    line = sourceLine(code, frame),
    lanes = []

  const inputNames = session.meta.parameters || []

  const add = (name, value, kind, old) => {
    const values = laneValues(value)
    if (values === null) return
    const previousValues = laneValues(old)
    const matrix = values.some(Array.isArray)
    lanes.push({
      name,
      values,
      matrix,
      kind,
      previous: previousValues,
      active: activeCells(line, name, values, current),
      pointers: pointerLabels(name, values, current, code),
    })
  }

  if (done) {
    add('Result', session.result.output, 'Computed output', undefined)
  } else
    for (const [name, value] of current)
      add(name, value, 'Captured state', previous.get(name))

  for (const [i, value] of (session.input || []).entries()) {
    const name = inputNames[i]?.[0] || 'Input ' + (i + 1)

    if (
      !lanes.some((l) => l.name === name) &&
      !(inputNames[i]?.[1] || '').endsWith('*')
    )
      add(name, value, 'Original input', undefined)
  }

  if (!lanes.length) {
    const values = []
    for (const [name, value] of current)
      if (scalar(value)) values.push([name, value])
    if (values.length)
      lanes.push({
        name: 'Local values',
        values,
        matrix: true,
        kind: 'Captured state',
        active: new Map(),
      })
  }

  // Prefer a collection explicitly accessed by the highlighted statement, then

  // a changing collection, then the first argument. User selection overrides it.

  lanes.sort(
    (a, b) =>
      Number(b.active.size > 0) - Number(a.active.size > 0) ||
      Number(
        b.previous !== null &&
          b.previous !== undefined &&
          !equal(b.values, b.previous),
      ) -
        Number(
          a.previous !== null &&
            a.previous !== undefined &&
            !equal(a.values, a.previous),
        ) ||
      Number(a.kind === 'Original input') - Number(b.kind === 'Original input'),
  )

  return lanes
}

export function visualModel(session, code) {
  const result = session.result
  if (!result) return null

  const done = session.index === result.frames.length,
    frame = done ? null : result.frames[session.index],
    graph = graphLanes(frame, session, done),
    lanes = dataLanes(session, frame, done, code)

  const mode =
    session.vizMode === 'data' && lanes.length
      ? 'data'
      : session.vizMode === 'structure' && graph
        ? 'structure'
        : graph
          ? 'structure'
          : 'data'

  const lane = lanes.find((l) => l.name === session.vizLane) || lanes[0]

  return {
    graph,
    lanes,
    lane,
    mode,
    frame,
    done,
    frontier: frontierOf(frame, code),
  }
}

function arrangeTree(graph) {
  const children = new Map(graph.nodes.map((n) => [n.key, []])),
    incoming = new Set()
  for (const edge of graph.edges)
    if (['left', 'right', 'child'].includes(edge.label)) {
      children.get(edge.from)?.push(edge)
      incoming.add(edge.to)
    }
  const visited = new Set(),
    positions = new Map()
  let slot = 0,
    maxDepth = 0
  const walk = (key, depth) => {
    if (visited.has(key)) return null
    visited.add(key)
    maxDepth = Math.max(maxDepth, depth)
    const edges = children.get(key) || [],
      binary = edges.some((e) => e.label === 'left' || e.label === 'right')
    let x
    if (binary) {
      const left = edges.find((e) => e.label === 'left'),
        right = edges.find((e) => e.label === 'right')
      if (left) walk(left.to, depth + 1)
      x = slot++ * 75 + 40
      if (right) walk(right.to, depth + 1)
    } else {
      const childXs = edges
        .map((e) => walk(e.to, depth + 1))
        .filter((v) => v !== null)
      x = childXs.length ? (childXs[0] + childXs.at(-1)) / 2 : slot++ * 75 + 40
    }
    positions.set(key, { x, y: 43 + depth * 87 })
    return x
  }
  const root = (key) => {
    walk(key, 0)
    slot += 0.5
  }
  for (const n of graph.nodes)
    if (!incoming.has(n.key) && !visited.has(n.key)) root(n.key)
  for (const n of graph.nodes) if (!visited.has(n.key)) root(n.key)
  const used = Math.max(100, slot * 75 + 32),
    width = Math.max(570, used),
    height = Math.max(220, (maxDepth + 1) * 87 + 43),
    offset = (width - used) / 2
  for (const p of positions.values()) p.x += offset
  return { width, height, positions }
}
function arrangeList(graph) {
  const next = new Map(
      graph.edges.filter((e) => e.label === 'next').map((e) => [e.from, e.to]),
    ),
    incoming = new Set(next.values()),
    visited = new Set(),
    rows = []

  const walk = (root) => {
    const row = []
    for (
      let n = root;
      n && !visited.has(n) && next.size + graph.nodes.length > row.length;
      n = next.get(n)
    ) {
      visited.add(n)
      row.push(n)
    }
    if (row.length) rows.push(row)
  }

  for (const n of graph.nodes) if (!incoming.has(n.key)) walk(n.key)

  for (const n of graph.nodes) if (!visited.has(n.key)) walk(n.key)

  const width = Math.max(570, ...rows.map((r) => r.length * 90 + 45)),
    height = Math.max(200, rows.length * 107 + 50),
    positions = new Map()

  rows.forEach((row, y) =>
    row.forEach((key, x) =>
      positions.set(key, { x: 42 + x * 90, y: 53 + y * 107 }),
    ),
  )

  return { width, height, positions }
}

function arrangeGraph(graph) {
  const count = graph.nodes.length,
    width = Math.max(570, count > 14 ? Math.min(1240, 70 * count) : 570),
    height = count > 14 ? Math.min(1000, Math.ceil(count / 8) * 95 + 160) : 300,
    positions = new Map()

  if (count > 20) {
    const columns = Math.min(10, Math.ceil(Math.sqrt(count * 1.5)))
    graph.nodes.forEach((n, i) =>
      positions.set(n.key, {
        x: 50 + ((i % columns) * (width - 100)) / Math.max(1, columns - 1),
        y:
          44 +
          (Math.floor(i / columns) * (height - 88)) /
            Math.max(1, Math.ceil(count / columns) - 1),
      }),
    )
  } else
    graph.nodes.forEach((n, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, count)
      positions.set(n.key, {
        x:
          count === 1
            ? width / 2
            : width / 2 + Math.cos(angle) * (width / 2 - 70),
        y:
          count === 1
            ? height / 2
            : height / 2 + Math.sin(angle) * (height / 2 - 46),
      })
    })

  return { width, height, positions }
}

export function layoutGraph(graph, offsets = {}) {
  const layout =
    graph.kind === 'tree'
      ? arrangeTree(graph)
      : graph.kind === 'list'
        ? arrangeList(graph)
        : arrangeGraph(graph)

  if (graph.kind === 'graph')
    for (const [key, p] of layout.positions) {
      const offset = offsets[key]
      if (offset) {
        p.x = Math.max(25, Math.min(layout.width - 25, p.x + offset.x))
        p.y = Math.max(25, Math.min(layout.height - 25, p.y + offset.y))
      }
    }

  return layout
}

function edgeGeometry(a, b, kind, role) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = Math.hypot(dx, dy)

  if (d < 1)
    return {
      d: `M ${a.x} ${a.y - 22} C ${a.x - 52} ${a.y - 75} ${a.x + 52} ${a.y - 75} ${a.x + 19} ${a.y - 13}`,
      mx: a.x,
      my: a.y - 62,
    }

  const sx = a.x + (dx / d) * 25,
    sy = a.y + (dy / d) * 25,
    ex = b.x - (dx / d) * 26,
    ey = b.y - (dy / d) * 26

  if (
    role === 'random' ||
    (kind === 'list' && Math.abs(dx) > 110) ||
    (role === 'neighbor' && kind === 'graph')
  ) {
    const bend = role === 'random' ? 35 : kind === 'list' ? 42 : 12

    const cx = (sx + ex) / 2 - (dy / d) * bend,
      cy = (sy + ey) / 2 + (dx / d) * bend

    return { d: `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`, mx: cx, my: cy - 7 }
  }

  return {
    d: `M ${sx} ${sy} L ${ex} ${ey}`,
    mx: (sx + ex) / 2,
    my: (sy + ey) / 2 - 7,
  }
}

function nodeText(node, esc) {
  const text =
    node.label.length > 16 ? node.label.slice(0, 15) + '…' : node.label
  return esc(text)
}

function graphView(model, session, esc) {
  const graph = model.graph,
    layout = layoutGraph(graph, session.vizOffsets),
    selected = graph.nodes.some((node) => node.key === session.vizSelected)
      ? session.vizSelected
      : null,
    connected = new Set([selected]),
    zoom = session.vizZoom || 1

  for (const e of graph.edges)
    if (e.from === selected || e.to === selected) {
      connected.add(e.from)
      connected.add(e.to)
    }

  const positions = layout.positions

  const activeKeys = new Set(
    graph.nodes
      .filter((n) =>
        n.refs.some((name) =>
          ['u', 'v', 'i', 'j', 'p', 'q', 'node', 'cur', 'x'].includes(name),
        ),
      )
      .map((n) => n.key),
  )
  const paths = graph.edges
    .map((e) => {
      const a = positions.get(e.from),
        b = positions.get(e.to)
      if (!a || !b) return ''
      const g = edgeGeometry(a, b, graph.kind, e.label),
        active = selected && (e.from === selected || e.to === selected),
        referenced = activeKeys.has(e.from) && activeKeys.has(e.to)
      return `<g class="viz-edge ${active ? 'edge-selected' : ''} ${referenced ? 'edge-referenced' : ''}" data-edge-key="${esc(e.key)}" data-edge-from="${esc(e.from)}" data-edge-to="${esc(e.to)}" data-edge-role="${esc(e.label)}"><path d="${g.d}" ${e.directed ? 'marker-end="url(#viz-arrow)"' : ''}></path>${e.label && e.label !== 'neighbor' ? `<text x="${g.mx}" y="${g.my}">${esc(e.label)}</text>` : ''}</g>`
    })
    .join('')

  const nodes = graph.nodes
    .map((n) => {
      const p = positions.get(n.key),
        active = n.refs.length > 0,
        cls = [
          active ? 'is-active' : '',
          n.visited ? 'is-visited' : '',
          selected === n.key ? 'is-selected' : '',
          selected && !connected.has(n.key) ? 'is-muted' : '',
        ].join(' ')
      return `<g class="viz-node ${cls}" data-viz-node="${esc(n.key)}" data-viz-x="${p.x}" data-viz-y="${p.y}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-pressed="${selected === n.key}" aria-label="${esc('Node ' + n.label + (n.refs.length ? ', referenced by ' + n.refs.join(', ') : '') + (n.visited ? ', visited' : ''))}"><g class="viz-node-face"><circle class="viz-halo" r="28"/><circle class="viz-node-circle" r="23"/><text class="viz-value" y="4" text-anchor="middle">${nodeText(n, esc)}</text>${n.refs.length ? `<text class="viz-node-ref" y="-33" text-anchor="middle">${esc(n.refs.slice(0, 3).join(', '))}</text>` : ''}${n.status.length ? `<text class="viz-node-status" ${n.nodeId ? 'x="30" y="5" text-anchor="start"' : 'y="38" text-anchor="middle"'}>${esc(n.status.join(' · '))}</text>` : ''}</g></g>`
    })
    .join('')

  const choice = graph.nodes.find((n) => n.key === selected),
    links = choice
      ? graph.edges
          .filter((e) => e.from === choice.key || e.to === choice.key)
          .map(
            (e) =>
              `${e.from === choice.key ? 'To' : 'From'} ${graph.nodes.find((n) => n.key === (e.from === choice.key ? e.to : e.from))?.label ?? '?'}${e.label ? ' (' + e.label + ')' : ''}`,
          )
      : []

  const detail = choice
    ? `<div class="viz-inspector"><strong>Selected ${graph.kind === 'list' ? 'list node' : 'vertex'} ${esc(choice.label)}</strong><span>${esc(choice.refs.length ? 'Referenced by ' + choice.refs.join(', ') : 'No local reference highlighted here.')}</span><span>${esc(links.length ? links.join(' · ') : 'No displayed incoming or outgoing links.')}</span></div>`
    : '<div class="viz-inspector"><span>Select a node to inspect its connections.' +
      (graph.kind === 'graph' ? ' Drag a node to rearrange the diagram.' : '') +
      '</span></div>'

  return `<div class="viz-viewport graph-viewport"><svg class="viz-graph" data-kind="${graph.kind}" viewBox="0 0 ${layout.width} ${layout.height}" width="${Math.round(layout.width * zoom)}" height="${Math.round(layout.height * zoom)}" aria-label="${esc(graph.kind + ' execution diagram')}" role="group"><defs><marker id="viz-arrow" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L6,3 z" class="viz-arrowhead"/></marker></defs><g class="viz-edges">${paths}</g><g class="viz-nodes">${nodes}</g></svg></div>${detail}${graph.total > graph.nodes.length ? `<small class="viz-note">Showing ${graph.nodes.length} of ${graph.total} live nodes.</small>` : ''}<small class="viz-note">${esc(graph.caption)}</small>`
}

function sameMultiset(a, b) {
  if (
    !Array.isArray(a) ||
    !Array.isArray(b) ||
    a.length !== b.length ||
    !a.every(scalar) ||
    !b.every(scalar)
  )
    return false
  const counts = new Map()
  for (const x of a) {
    const k = JSON.stringify(x)
    counts.set(k, (counts.get(k) || 0) + 1)
  }
  for (const x of b) {
    const k = JSON.stringify(x)
    if (!counts.get(k)) return false
    counts.set(k, counts.get(k) - 1)
  }
  return true
}

function cellKey(value, seen) {
  const str = JSON.stringify(value),
    n = seen.get(str) || 0
  seen.set(str, n + 1)
  return `${str}#${n}`
}

function dataView(model, session, esc) {
  const lane = model.lane
  if (!lane)
    return '<div class="viz-empty">This checkpoint has no collection to draw. Use the explanation or source panel to follow the scalar operation.</div>'

  const { values, matrix, previous, active } = lane,
    bar =
      !matrix && session.vizBars && values.every((x) => typeof x === 'number'),
    signed = bar && values.some((value) => value < 0),
    max = Math.max(1, ...(bar ? values.map(Math.abs) : [])),
    reorder =
      !matrix && sameMultiset(values, previous) && !equal(values, previous),
    seen = new Map()

  const cells = (row, r) =>
    row
      .map((value, c) => {
        const key = matrix ? `${r}:${c}` : String(c),
          old = matrix ? previous?.[r]?.[c] : previous?.[c],
          changed = old !== undefined && !equal(old, value),
          lanedKey = `${lane.name}:${key}`,
          ref = active.get(key),
          pointer = lane.pointers?.get(key),
          selected = session.vizSelected === lanedKey,
          val = display(value),
          moveKey = matrix ? key : cellKey(value, seen)
        return `<button type="button" class="viz-cell ${ref ? 'is-active' : ''} ${changed ? 'is-changed' : ''} ${selected ? 'is-selected' : ''} ${bar ? 'viz-bar-cell' : ''}" data-viz-cell="${esc(lanedKey)}" data-viz-index="${esc(key)}" data-viz-value-key="${esc(moveKey)}" ${ref ? `title="${esc('Accessed at ' + ref)}"` : ''} aria-pressed="${selected}" aria-label="${esc('Index ' + key + ', value ' + val + (ref ? ', accessed' : '') + (changed ? ', changed value' : ''))}"><span class="viz-cell-index">${matrix ? `${r},${c}` : c}</span>${bar ? `<span class="viz-bar-track ${signed ? 'signed' : ''}"><i class="${value < 0 ? 'negative' : value === 0 ? 'zero' : ''}" style="--bar:${(Math.abs(value) / max) * 100}%"></i></span>` : ''}<strong>${esc(val.length > 38 ? val.slice(0, 37) + '…' : val)}</strong>${ref ? `<small class="viz-cell-ref">${esc(ref)}</small>` : ''}${changed ? '<span class="viz-cell-change" aria-hidden="true">↕</span>' : ''}${pointer?.length ? `<span class="viz-pointer-label">${esc(pointer.join(', '))}</span>` : ''}</button>`
      })
      .join('')

  const shown = matrix
    ? values
        .map((row, r) => `<div class="viz-matrix-row">${cells(row, r)}</div>`)
        .join('')
    : cells(values, 0)

  let detail =
    'Select a cell to see its captured value and the value at the preceding checkpoint.'

  if (session.vizSelected?.startsWith(lane.name + ':')) {
    const key = session.vizSelected.slice(lane.name.length + 1),
      [r, c] = key.split(':').map(Number),
      value = matrix ? values[r]?.[c] : values[r],
      old = matrix ? previous?.[r]?.[c] : previous?.[r]
    if (value !== undefined)
      detail = `Cell ${key} contains ${display(value)}.${old !== undefined && !equal(old, value) ? ` Previously it contained ${display(old)}.` : ''}${active.has(key) ? ` The highlighted source statement references it using ${active.get(key)}.` : ''}`
  }

  const output = values.length
    ? `<div class="viz-array ${matrix ? 'viz-matrix' : ''} ${bar ? 'viz-bars' : ''}" data-viz-lane="${esc(lane.name)}" data-viz-reorder="${reorder}">${shown}</div>`
    : '<div class="viz-empty">Empty collection</div>'

  return `<div class="viz-viewport data-viewport">${output}</div><div class="viz-inspector"><span>${esc(detail)}</span></div><small class="viz-note">${esc(lane.kind)} · ${matrix ? 'Each row and column shows its actual index.' : signed ? 'Negative values extend below the zero baseline. Select a cell to inspect changes.' : 'Select a cell to inspect its value and previous state.'}</small>`
}

export function visualLabView(session, code, esc, btn) {
  const model = visualModel(session, code)
  if (!model) return ''

  const modes =
    model.graph && model.lanes.length
      ? `<div class="viz-segment"><button data-a="vizMode:structure" aria-pressed="${model.mode === 'structure'}">Structure</button><button data-a="vizMode:data" aria-pressed="${model.mode === 'data'}">Collections</button></div>`
      : ''

  const lane =
    model.mode === 'data' && model.lanes.length
      ? `<label class="viz-lane-label">Collection <select id="viz-lane">${model.lanes.map((l) => `<option value="${esc(l.name)}" ${l.name === model.lane?.name ? 'selected' : ''}>${esc(l.name)} · ${esc(l.kind)}</option>`).join('')}</select></label>`
      : ''

  const tools =
    model.mode === 'structure'
      ? `<div class="viz-tools">${btn('vizZoomOut', '−', '', 'btn')}${btn('vizZoomIn', '+', '', 'btn')}${btn('vizReset', 'Reset', '', 'btn')}</div>`
      : model.lane &&
          !model.lane.matrix &&
          model.lane.values.every((v) => typeof v === 'number')
        ? `<button type="button" class="btn viz-display" data-a="vizBars">${session.vizBars ? 'Cells' : 'Bars'}</button>`
        : ''

  const stack = model.frame?.[4] || [],
    callStack =
      stack.length > 1
        ? `<div class="viz-call-stack"><small>Call stack</small>${stack.map(([name, line], i) => `<span class="${i === stack.length - 1 ? 'current' : ''}">${esc(name)} <em>L${line}</em></span>`).join('<b>›</b>')}</div>`
        : ''

  const label =
    model.mode === 'structure'
      ? `${model.graph.kind === 'tree' ? 'Tree' : model.graph.kind === 'list' ? 'Linked list' : 'Graph'} · ${model.graph.nodes.length} nodes`
      : model.lane?.name || 'Execution state'

  const frontier = model.frontier
    ? `<div class="viz-frontier"><span class="viz-frontier-label">Work list · ${esc(model.frontier.name)}</span><div class="viz-frontier-items">${model.frontier.items.map((item, i) => `<span class="${i === 0 ? 'first' : ''}">${esc(display(item))}</span>`).join('')}${model.frontier.total > model.frontier.items.length ? '<span>…</span>' : ''}</div></div>`
    : ''
  return `<section class="visual-lab"><div class="viz-heading"><div><small>LIVE DIAGRAM</small><h3>${esc(label)}</h3></div>${modes}</div><div class="viz-toolbar">${lane}${tools}<span class="viz-legend"><span><i class="legend-active"></i> ${model.mode === 'structure' ? 'Referenced' : 'Accessed'}</span><span><i class="legend-change"></i> ${model.mode === 'structure' ? 'Visited' : 'Changed'}</span><span><i class="legend-selected"></i> Selected</span></span></div>${model.mode === 'structure' ? graphView(model, session, esc) : dataView(model, session, esc)}${frontier}${callStack}</section>`
}

// Capture the prior geometry before the app replaces a frame. Stable identities

// let cells and nodes travel between old and new positions instead of flashing.

export function captureVisual(root, captureExitsOnChange = true) {
  const nodes = new Map(),
    edges = new Map(),
    cells = new Map(),
    values = new Map()
  if (!root) return { nodes, edges, cells, values }
  const captureExits =
    captureExitsOnChange &&
    !reduceMotion() &&
    document.documentElement.dataset.motion !== 'calm'
  for (const el of root.querySelectorAll('[data-viz-node]')) {
    nodes.set(el.dataset.vizNode, {
      x: Number(el.dataset.vizX),
      y: Number(el.dataset.vizY),
      active: el.classList.contains('is-active'),
      visited: el.classList.contains('is-visited'),
      label: el.querySelector('.viz-value')?.textContent,
      ghost: captureExits ? el.cloneNode(true) : null,
    })
  }
  for (const el of root.querySelectorAll('[data-edge-key]')) {
    edges.set(el.dataset.edgeKey, {
      d: el.querySelector('path')?.getAttribute('d'),
      referenced: el.classList.contains('edge-referenced'),
      ghost: captureExits ? el.cloneNode(true) : null,
    })
  }
  for (const el of root.querySelectorAll('[data-viz-cell]')) {
    const state = {
      rect: el.getBoundingClientRect(),
      value: el.querySelector('strong')?.textContent,
      active: el.classList.contains('is-active'),
      bar: parseFloat(
        el.querySelector('.viz-bar-track i')?.style.getPropertyValue('--bar'),
      ),
    }
    cells.set(el.dataset.vizCell, state)
    values.set(el.dataset.vizValueKey, state)
  }
  return {
    nodes,
    edges,
    cells,
    values,
    lane: root.querySelector('[data-viz-lane]')?.dataset.vizLane,
    kind: root.querySelector('.viz-graph')?.dataset.kind,
  }
}

const reduceMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset.motion === 'reduced'

function animateGeometry(root, before, session) {
  if (reduceMotion()) return
  const calm = document.documentElement.dataset.motion === 'calm'
  const duration = Math.round(
    (calm ? 165 : 320) / Math.max(0.8, session.speed || 1),
  )
  const easing = 'cubic-bezier(.16,1,.3,1)'
  const nodes = [...root.querySelectorAll('[data-viz-node]')]
  const edges = [...root.querySelectorAll('[data-edge-key]')]
  const nodeKeys = new Set(nodes.map((el) => el.dataset.vizNode))
  const edgeKeys = new Set(edges.map((el) => el.dataset.edgeKey))

  // Exiting objects are inert and exist only for the duration of the transition.
  if (!calm && root.querySelector('.viz-graph')?.dataset.kind === before.kind) {
    const exit = (ghost, layer, attributes) => {
      if (!ghost || !layer) return
      attributes.forEach((attribute) => ghost.removeAttribute(attribute))
      ghost.removeAttribute('tabindex')
      ghost.removeAttribute('role')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.classList.add('viz-ghost')
      layer.prepend(ghost)
      ghost
        .animate([{ opacity: 0.7 }, { opacity: 0 }], {
          duration: duration * 0.7,
          easing,
        })
        .finished.catch(() => {})
        .finally(() => ghost.remove())
    }
    for (const [key, old] of before.edges)
      if (!edgeKeys.has(key))
        exit(old.ghost, root.querySelector('.viz-edges'), [
          'data-edge-key',
          'data-edge-from',
          'data-edge-to',
        ])
    for (const [key, old] of before.nodes)
      if (!nodeKeys.has(key))
        exit(old.ghost, root.querySelector('.viz-nodes'), [
          'data-viz-node',
          'data-viz-x',
          'data-viz-y',
        ])
  }

  for (const el of nodes) {
    const old = before.nodes.get(el.dataset.vizNode),
      face = el.querySelector('.viz-node-face')
    if (!old) {
      face.animate(
        [
          { opacity: 0, transform: 'scale(.72)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration, easing },
      )
      continue
    }
    if (
      (!old.active && el.classList.contains('is-active')) ||
      (!old.visited && el.classList.contains('is-visited'))
    )
      el.querySelector('.viz-halo').animate(
        [
          { strokeWidth: 5, opacity: 0.35 },
          { strokeWidth: 1.8, opacity: 1 },
        ],
        { duration, easing },
      )
    const dx = old.x - Number(el.dataset.vizX),
      dy = old.y - Number(el.dataset.vizY)
    if (Math.abs(dx) + Math.abs(dy) > 1)
      face.animate(
        [
          { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
          { transform: 'none' },
        ],
        { duration, easing },
      )
    if (old.label !== el.querySelector('.viz-value')?.textContent)
      el.querySelector('.viz-value')?.animate(
        [{ opacity: 0.35 }, { opacity: 1 }],
        { duration, easing },
      )
  }

  for (const el of edges) {
    const path = el.querySelector('path'),
      old = before.edges.get(el.dataset.edgeKey),
      next = path.getAttribute('d')
    if (!old) {
      const length = path.getTotalLength()
      if (length > 0)
        path.animate(
          [
            {
              strokeDasharray: length + ' ' + length,
              strokeDashoffset: length,
            },
            { strokeDashoffset: 0 },
          ],
          { duration, easing },
        )
      continue
    }
    if (!old.referenced && el.classList.contains('edge-referenced'))
      path.animate(
        [
          { opacity: 0.45, strokeWidth: 4 },
          { opacity: 1, strokeWidth: 2.3 },
        ],
        { duration, easing },
      )
    if (old.d === next) continue
    const oldNumbers = old.d?.match(/-?\d+(?:\.\d+)?/g),
      newNumbers = next.match(/-?\d+(?:\.\d+)?/g)
    if (oldNumbers?.length !== newNumbers?.length) {
      path.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration, easing })
      continue
    }
    const start = performance.now()
    path.dataset.edgeTween = 'active'
    path.setAttribute('d', old.d)
    const animate = (now) => {
      if (!path.isConnected || path.dataset.edgeTween !== 'active') return
      const progress = Math.min(1, (now - start) / duration),
        t = 1 - (1 - progress) ** 3
      let i = 0
      path.setAttribute(
        'd',
        next.replace(/-?\d+(?:\.\d+)?/g, () => {
          const k = i++
          return String(
            Number(oldNumbers[k]) +
              (Number(newNumbers[k]) - Number(oldNumbers[k])) * t,
          )
        }),
      )
      if (progress < 1) requestAnimationFrame(animate)
      else delete path.dataset.edgeTween
    }
    requestAnimationFrame(animate)
  }
  const array = root.querySelector('[data-viz-lane]')
  const sameLane = array?.dataset.vizLane === before.lane
  const reorder = sameLane && array?.dataset.vizReorder === 'true'
  const measured = [...root.querySelectorAll('[data-viz-cell]')].map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
    old: sameLane
      ? reorder
        ? before.values.get(el.dataset.vizValueKey)
        : before.cells.get(el.dataset.vizCell)
      : null,
  }))
  for (const { el, rect, old } of measured) {
    if (!old) {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(5px) scale(.96)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: duration * 0.8, easing },
      )
      continue
    }
    const dx = old.rect.x - rect.x,
      dy = old.rect.y - rect.y
    if (Math.abs(dx) + Math.abs(dy) > 2)
      el.animate(
        [
          { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
          { transform: 'none' },
        ],
        { duration, easing },
      )
    const value = el.querySelector('strong'),
      bar = el.querySelector('.viz-bar-track i')
    if (value && old.value !== value.textContent)
      value.animate(
        [
          { opacity: 0.35, transform: 'translateY(5px) scale(.93)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: duration * 0.8, easing },
      )
    if (!old.active && el.classList.contains('is-active'))
      el.animate(
        [
          { outlineColor: 'transparent', outlineOffset: '0px' },
          { outlineColor: 'var(--viz-focus)', outlineOffset: '3px' },
        ],
        { duration: duration * 0.8, easing },
      )
    const nextBar = parseFloat(bar?.style.getPropertyValue('--bar'))
    if (bar && Number.isFinite(old.bar) && nextBar > 0 && old.bar !== nextBar)
      bar.animate(
        [
          { transform: 'scaleY(' + old.bar / nextBar + ')' },
          { transform: 'scaleY(1)' },
        ],
        { duration, easing },
      )
  }
}

export function mountVisualLab(root, session, code, before, refresh) {
  if (!root) return

  animateGeometry(root, before || captureVisual(null), session)

  const svg = root.querySelector('.viz-graph')

  const select = (key) => {
    session.vizSelected = session.vizSelected === key ? null : key
    refresh()
  }

  root
    .querySelectorAll('[data-viz-cell]')
    .forEach((el) =>
      el.addEventListener('click', () => select(el.dataset.vizCell)),
    )

  if (!svg) return

  const model = visualModel(session, code)
  let drag = null

  const point = (event) => {
    const p = svg.createSVGPoint()
    p.x = event.clientX
    p.y = event.clientY
    return p.matrixTransform(svg.getScreenCTM().inverse())
  }

  const syncEdges = () => {
    const positions = new Map(
      [...svg.querySelectorAll('[data-viz-node]')].map((g) => [
        g.dataset.vizNode,
        { x: Number(g.dataset.vizX), y: Number(g.dataset.vizY) },
      ]),
    )
    for (const edge of svg.querySelectorAll('[data-edge-key]')) {
      const a = positions.get(edge.dataset.edgeFrom),
        b = positions.get(edge.dataset.edgeTo)
      if (!a || !b) continue
      const geometry = edgeGeometry(
        a,
        b,
        model.graph.kind,
        edge.dataset.edgeRole,
      )
      const path = edge.querySelector('path')
      delete path.dataset.edgeTween
      path.setAttribute('d', geometry.d)
      const text = edge.querySelector('text')
      if (text) {
        text.setAttribute('x', geometry.mx)
        text.setAttribute('y', geometry.my)
      }
    }
  }

  for (const el of svg.querySelectorAll('[data-viz-node]')) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        select(el.dataset.vizNode)
      }
    })

    el.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return
      const p = point(event)
      drag = {
        el,
        key: el.dataset.vizNode,
        p,
        x: Number(el.dataset.vizX),
        y: Number(el.dataset.vizY),
        offset: session.vizOffsets?.[el.dataset.vizNode] || { x: 0, y: 0 },
        moved: false,
      }
      el.setPointerCapture(event.pointerId)
    })

    el.addEventListener('pointermove', (event) => {
      if (!drag || drag.el !== el || model.graph.kind !== 'graph') return
      const p = point(event),
        dx = p.x - drag.p.x,
        dy = p.y - drag.p.y
      if (Math.hypot(dx, dy) < 4 && !drag.moved) return
      drag.moved = true
      const box = svg.viewBox.baseVal,
        x = Math.max(25, Math.min(box.width - 25, drag.x + dx)),
        y = Math.max(25, Math.min(box.height - 25, drag.y + dy))
      el.dataset.vizX = x
      el.dataset.vizY = y
      el.setAttribute('transform', `translate(${x} ${y})`)
      session.vizOffsets ??= {}
      session.vizOffsets[drag.key] = {
        x: drag.offset.x + x - drag.x,
        y: drag.offset.y + y - drag.y,
      }
      syncEdges()
    })

    const end = () => {
      if (!drag || drag.el !== el) return
      const moved = drag.moved
      drag = null
      if (!moved) select(el.dataset.vizNode)
    }

    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', () => {
      drag = null
    })
  }
}
