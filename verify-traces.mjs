import fs from 'node:fs'
import assert from 'node:assert/strict'
import { executeTrace } from './public/trace-runtime.js'
import {
  changedValues,
  frameNarrative,
  validateTraceInput,
} from './public/trace-ui.js'
import { curriculum } from './curriculum.mjs'
const catalog = JSON.parse(
    fs.readFileSync('public/trace-catalog.json', 'utf8'),
  ),
  lessons = curriculum(true)
const module = await WebAssembly.compile(
  fs.readFileSync('public/trace-engine.wasm'),
)
const compare = process.argv.includes('--compare')
  ? await WebAssembly.compile(fs.readFileSync('dist/trace-plain.wasm'))
  : null
const write = process.argv.includes('--write-samples')
const ids = process.argv
  .slice(2)
  .filter((x) => /^\d+$/.test(x))
  .map(Number)
assert.deepEqual(
  Object.keys(catalog).map(Number),
  Object.keys(lessons).map(Number),
)
const selected = ids.length ? ids : Object.keys(catalog).map(Number),
  failures = [],
  samples = {}
function exampleFor(id, result) {
  const source = lessons[id][4].split(/\r?\n/),
    frames = result.frames
  // Pick checkpoints with changed variables across the actual execution, then
  // show them in execution order; additional states remain available live.
  const useful = frames
    .map((frame, i) => ({
      frame,
      i,
      changes: changedValues(frames[i - 1], frame),
    }))
    .filter(
      (x) =>
        x.changes.length && x.frame[1].some(([name]) => name !== 'arguments'),
    )
  const candidates = useful.length
    ? useful
    : frames.map((frame, i) => ({ frame, i }))
  const indices = new Set()
  const lines = new Set()
  for (const fraction of [0.08, 0.27, 0.48, 0.69, 0.88, 1]) {
    const target = Math.round((candidates.length - 1) * fraction)
    const near = candidates
      .map((x, i) => ({ x, d: Math.abs(i - target) }))
      .sort((a, b) => a.d - b.d)
    const found =
      near.find(
        ({ x, d }) =>
          d <= Math.max(2, candidates.length * 0.12) &&
          !indices.has(x.i) &&
          !lines.has(x.frame[0]),
      ) || near.find(({ x }) => !indices.has(x.i))
    if (found) {
      indices.add(found.x.i)
      lines.add(found.x.frame[0])
    }
  }
  const checkpoints = [...indices]
    .sort((a, b) => a - b)
    .map((i) => ({
      line: frames[i][0],
      code: source[frames[i][0] - 1]?.trim() || '',
      description: frameNarrative(frames[i - 1], frames[i], source),
    }))
  return { input: catalog[id].input, output: result.output, checkpoints }
}
for (const id of selected) {
  try {
    const input = validateTraceInput(
      JSON.stringify(catalog[id].input),
      catalog[id],
    )
    const result = await executeTrace(module, id, input)
    assert.ok(Array.isArray(result.frames) && result.frames.length > 0)
    assert.ok(
      result.frames.every(
        (f) =>
          Array.isArray(f) &&
          Array.isArray(f[1]) &&
          Number.isInteger(f[0]) &&
          f[0] >= 0 &&
          f[0] <= lessons[id][4].split(/\r?\n/).length,
      ),
    )
    if (compare) {
      const expected = await executeTrace(compare, id, input)
      if (id === 381)
        assert.ok(
          [4, 7].includes(result.output.at(-1)) &&
            [4, 7].includes(expected.output.at(-1)),
        )
      else
        assert.deepEqual(
          result.output,
          expected.output,
          'instrumented solution output differed',
        )
    }
    samples[id] = exampleFor(id, result)
    if (ids.length)
      console.log(
        id,
        JSON.stringify({
          output: result.output,
          frames: result.frames.length,
          total: result.total,
        }),
      )
  } catch (e) {
    console.log('FAIL', id, e.message)
    failures.push(id)
  }
}
assert.equal(failures.length, 0, 'Failed default cases: ' + failures.join(', '))
console.log(
  `${selected.length} custom-input adapters executed successfully${compare ? ' and matched uninstrumented C++ results' : ''}.`,
)
if (!write && !ids.length) {
  const published=JSON.parse(fs.readFileSync('public/trace-samples.json','utf8'))
  assert.deepEqual(Object.keys(published).map(Number),Object.keys(catalog).map(Number))
  for(const id of selected){assert.ok(published[id].checkpoints.length>0);assert.deepEqual(published[id].input,catalog[id].input);if(id!==381)assert.deepEqual(published[id].output,samples[id].output,'Published worked example LC '+id)}
}
if (write && selected.length === Object.keys(catalog).length) {
  fs.writeFileSync('public/trace-samples.json', JSON.stringify(samples))
  console.log('Wrote all 515 actual worked examples.')
}
// Independently specified alternate inputs cover every representation, plus
// mutating solutions, special judge nodes and stateful operation sequences.
const tests = [
  [1, [[2, 7, 11, 15], 9], [0, 1]],
  [2, [[0], [0]], [0]],
  [3, ['abcabcbb'], 3],
  [15, [[0, 0, 0]], [[0, 0, 0]]],
  [19, [[1], 1], []],
  [26, [[1, 1, 2]], [2, [1, 2]]],
  [29, [7, -3], -2],
  [31, [[3, 2, 1]], [1, 2, 3]],
  [33, [[4, 5, 1, 2], 3], -1],
  [42, [[0, 2, 0, 2]], 2],
  [
    54,
    [
      [
        [1, 2],
        [3, 4],
      ],
    ],
    [1, 2, 4, 3],
  ],
  [62, [3, 4], 10],
  [72, ['horse', 'ros'], 3],
  [91, ['06'], 0],
  [94, [[1, 2, 3]], [2, 1, 3]],
  [98, [[2, 1, 3]], true],
  [104, [[1, null, 2]], 2],
  [116, [[1, 2, 3]], [1, '#', 2, 3, '#']],
  [133, [[[2], [1, 3], [2]]], [[2], [1, 3], [2]]],
  [
    138,
    [
      [
        [7, null],
        [8, 0],
      ],
    ],
    [
      [7, null],
      [8, 0],
    ],
  ],
  [141, [[1, 2], -1], false],
  [142, [[1, 2, 3], 0], 0],
  [
    146,
    [
      [1],
      [
        ['put', 1, 5],
        ['put', 2, 7],
        ['get', 1],
        ['get', 2],
      ],
    ],
    [null, null, -1, 7],
  ],
  [160, [[1], [2], []], null],
  [
    173,
    [[[2, 1, 3]], [['next'], ['next'], ['next'], ['hasNext']]],
    [1, 2, 3, false],
  ],
  [189, [[1, 2, 3], 1], [3, 1, 2]],
  [200, [['11', '00']], 1],
  [
    208,
    [
      [],
      [
        ['insert', 'cat'],
        ['search', 'cat'],
        ['search', 'ca'],
        ['startsWith', 'ca'],
      ],
    ],
    [null, true, false, true],
  ],
  [234, [[1, 2]], false],
  [235, [[6, 2, 8, 0, 4], 0, 4], 2],
  [237, [[1, 2, 3], 2], [1, 3]],
  [297, [[1, 2, 3]], ['1 2 # # 3 # # ', [1, 2, 3]]],
  [374, [100, 73], 73],
  [416, [[1, 2, 5]], false],
  [494, [[0, 0, 1], 1], 4],
  [560, [[0, 0], 0], 3],
  [589, [[1, [2], [3, [4]]]], [1, 2, 3, 4]],
  [
    690,
    [
      [
        [1, 3, [2]],
        [2, 4, []],
      ],
      1,
    ],
    7,
  ],
  [
    733,
    [
      [
        [1, 1],
        [0, 1],
      ],
      0,
      0,
      5,
    ],
    [
      [5, 5],
      [0, 5],
    ],
  ],
  [785, [[[1], [0]]], true],
  [863, [[1, 2, 3], 2, 0], [2]],
  [994, [[[2, 0, 1]]], -1],
  [1143, ['abc', 'def'], 0],
  [
    1472,
    [
      ['home'],
      [
        ['visit', 'a'],
        ['back', 1],
        ['forward', 1],
      ],
    ],
    [null, 'home', 'a'],
  ],
  [1971, [3, [[0, 1]], 0, 2], false],
  [2226, [[5, 8, 6], 1000000000000], 0],
]
if (!ids.length) {
  for (const [id, input, expected] of tests) {
    const result = await executeTrace(
      module,
      id,
      validateTraceInput(JSON.stringify(input), catalog[id]),
    )
    assert.deepEqual(result.output, expected, 'Alternate input LC ' + id)
  }
  console.log(`${tests.length} additional custom-input checks passed.`)
}
assert.throws(() => validateTraceInput('{', catalog[1]))
assert.throws(() => validateTraceInput('[1,2]', catalog[1]))
assert.throws(() => validateTraceInput('[[],[["invalid"]]]', catalog[146]))
assert.throws(() => validateTraceInput('["文字"]', catalog[3]))
