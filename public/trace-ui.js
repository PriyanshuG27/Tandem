import { explainTraceStep } from './trace-tutor.js'
import { visualLabView } from './visual-lab.js'
// Input stays in this browser. A worker isolates each run and is terminated
// when the time budget expires or when the dialog is closed.
let worker,
  pending,
  generation = 0
function ensureWorker() {
  if (!worker)
    worker = new Worker(new URL('./trace-worker.js', import.meta.url), {
      type: 'module',
    })
  return worker
}
export function cancelTrace() {
  generation++
  if (pending) {
    worker?.terminate()
    worker = null
    pending.reject(Error('Run cancelled.'))
    pending = null
  }
}
export function validateTraceInput(raw, meta) {
  if (typeof raw !== 'string' || raw.length > 12000)
    throw Error('Keep your custom input under 12,000 characters.')
  let input
  try {
    input = JSON.parse(raw)
  } catch {
    throw Error(
      'Enter valid JSON. Strings need double quotes, and arrays need square brackets.',
    )
  }
  if (!Array.isArray(input))
    throw Error(
      'Wrap the function arguments in a JSON array, as shown in the example.',
    )
  let count = 0
  const visit = (value, depth) => {
    if (++count > 600 || depth > 9)
      throw Error('Use a smaller example with at most 600 values.')
    if (Array.isArray(value)) {
      if (value.length > 100) throw Error('Use arrays of at most 100 values.')
      for (const item of value) visit(item, depth + 1)
      return
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)
        throw Error(
          'Numbers must be finite and fit within the example’s integer limit.',
        )
      return
    }
    if (typeof value === 'string') {
      if (value.length > 160 || /[^\x20-\x7e\t\n\r]/.test(value))
        throw Error('Use short ASCII strings of up to 160 characters.')
      return
    }
    if (value === null || typeof value === 'boolean') return
    throw Error('Use JSON numbers, strings, arrays, booleans or null.')
  }
  visit(input, 0)
  if (meta) {
    const args = (value, parameters, label) => {
      if (!Array.isArray(value) || value.length !== parameters.length)
        throw Error(
          label +
            ' needs ' +
            parameters.length +
            ' argument' +
            (parameters.length === 1 ? '' : 's') +
            '.',
        )
      parameters.forEach(([name, type], i) => {
        if (!matchesType(value[i], type))
          throw Error(
            label + ' argument ' + name + ' should match ' + type + '.',
          )
      })
    }
    if (meta.parameters) args(input, meta.parameters, 'The function')
    if (meta.operations) {
      if (input.length !== 2 || !Array.isArray(input[1]))
        throw Error('Use [constructor arguments, operations].')
      args(input[0], meta.constructor, 'Constructor')
      for (const op of input[1]) {
        if (
          !Array.isArray(op) ||
          typeof op[0] !== 'string' ||
          !Object.hasOwn(meta.operations, op[0])
        )
          throw Error('Use an available operation name.')
        args(op.slice(1), meta.operations[op[0]], op[0])
      }
    }
  }
  return input
}
function matchesType(value, type) {
  type = type.replace(/\s+/g, '')
  if (type === 'string') return typeof value === 'string'
  if (type === 'char') return typeof value === 'string' && value.length === 1
  if (type === 'bool')
    return typeof value === 'boolean' || value === 0 || value === 1
  if (type === 'double' || type === 'float') return typeof value === 'number'
  if (
    [
      'int',
      'long',
      'longlong',
      'unsigned',
      'unsignedint',
      'uint32_t',
      'int64_t',
    ].includes(type)
  )
    return (
      Number.isInteger(value) &&
      (type === 'uint32_t' || type.startsWith('unsigned')
        ? value >= 0 && value <= 4294967295
        : type === 'int'
          ? value >= -2147483648 && value <= 2147483647
          : true)
    )
  if (type === 'ListNode*' || type === 'TreeNode*')
    return (
      value === null ||
      (Array.isArray(value) &&
        value.every(
          (x) =>
            (type === 'TreeNode*' && x === null) ||
            (Number.isInteger(x) && x >= -2147483648 && x <= 2147483647),
        ))
    )
  if (type === 'Employee*')
    return (
      Array.isArray(value) &&
      value.length === 3 &&
      matchesType(value[0], 'int') &&
      matchesType(value[1], 'int') &&
      matchesType(value[2], 'vector<int>')
    )
  if (type.startsWith('vector<') && type.endsWith('>')) {
    const inner = type.slice(7, -1)
    return (
      (inner === 'char' && typeof value === 'string') ||
      (Array.isArray(value) && value.every((x) => matchesType(x, inner)))
    )
  }
  return true
}
export function runTrace(id, input) {
  if (pending) throw Error('A run is already in progress.')
  const token = ++generation,
    instance = ensureWorker()
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      if (pending?.token === token) pending = null
    }
    const timer = setTimeout(() => {
      cleanup()
      instance.terminate()
      worker = null
      reject(
        Error(
          'This example took too long. Check the input constraints or use a smaller example.',
        ),
      )
    }, 15000)
    pending = {
      token,
      reject: (error) => {
        cleanup()
        reject(error)
      },
    }
    instance.onmessage = (event) => {
      if (token !== generation) return
      cleanup()
      const result = event.data
      result.ok ? resolve(result) : reject(Error(result.error))
    }
    instance.onerror = () => {
      cleanup()
      instance.terminate()
      worker = null
      reject(
        Error(
          'The visualiser failed to load. Try again once your browser has finished loading the app.',
        ),
      )
    }
    instance.postMessage({ id, input })
  })
}
const brief = (value, limit = 170) => {
  const s = JSON.stringify(value)
  return s.length > limit ? s.slice(0, limit - 1) + '…' : s
}
export function changedValues(previous, current) {
  const before = new Map(previous?.[1] || [])
  return (current?.[1] || [])
    .filter(
      ([name, v]) =>
        !before.has(name) ||
        JSON.stringify(before.get(name)) !== JSON.stringify(v),
    )
    .map(([name, value]) => ({
      name,
      value,
      before: before.has(name) ? before.get(name) : undefined,
    }))
}
export function frameNarrative(previous, frame, source, next, context = {}) {
  const explanation = explainTraceStep({
    previous,
    frame,
    next,
    source,
    context,
  })
  return [explanation.body, explanation.change, explanation.why]
    .filter(Boolean)
    .join(' ')
}
function treeMarkup(values, esc) {
  if (!Array.isArray(values) || !values.length || values[0] === null)
    return '<span class="exec-empty">Empty tree</span>'
  const root = { v: values[0] },
    queue = [root]
  let i = 1
  for (let at = 0; at < queue.length && i < values.length; at++)
    for (const side of ['left', 'right']) {
      if (i >= values.length) break
      const v = values[i++]
      if (v !== null) {
        const child = { v }
        queue[at][side] = child
        queue.push(child)
      }
    }
  const node = (n) =>
    '<div class="exec-tree-node"><span>' +
    esc(String(n.v)) +
    '</span>' +
    (n.left || n.right
      ? '<div class="exec-tree-branches">' +
        (n.left ? node(n.left) : '<div class="exec-tree-missing">∅</div>') +
        (n.right ? node(n.right) : '<div class="exec-tree-missing">∅</div>') +
        '</div>'
      : '') +
    '</div>'
  return '<div class="exec-tree">' + node(root) + '</div>'
}
function listMarkup(values, esc) {
  return (
    '<div class="exec-list">' +
    (Array.isArray(values) && values.length
      ? values
          .map(
            (v, i) =>
              '<span><b>' +
              esc(brief(v, 55)) +
              '</b><small>' +
              i +
              '</small></span>',
          )
          .join('<em>→</em>')
      : '<span>Empty list</span>') +
    '</div>'
  )
}
function argumentMarkup(value, type, esc) {
  if (type === 'TreeNode*') return treeMarkup(value, esc)
  if (type === 'ListNode*') return listMarkup(value, esc)
  if (typeof value === 'string' && value.length > 1 && value.length <= 30)
    return valueMarkup([...value], esc)
  return valueMarkup(value, esc)
}
function inputPreview(session, esc) {
  if (!session.input) return ''
  const params = session.meta.parameters || [],
    special = session.meta.special
  return (
    '<details class="exec-input-preview"><summary>Input structure</summary><div class="exec-input-args">' +
    session.input
      .map((v, i) => {
        let type = params[i]?.[1] || ''
        if (i === 0 && [116, 235, 236, 297, 863].includes(special))
          type = 'TreeNode*'
        if (
          ([141, 142, 237].includes(special) && i === 0) ||
          (special === 160 && i < 3)
        )
          type = 'ListNode*'
        return (
          '<div><small>' +
          esc(params[i]?.[0] || 'Argument ' + (i + 1)) +
          '</small>' +
          argumentMarkup(v, type, esc) +
          '</div>'
        )
      })
      .join('') +
    '</div></details>'
  )
}
function resultMarkup(session, esc) {
  const output = session.result.output,
    meta = session.meta
  if (meta.resultKind === 'prefix')
    return (
      '<div class="exec-input-args"><div><small>Returned length</small>' +
      valueMarkup(output[0], esc) +
      '</div><div><small>Retained prefix</small>' +
      valueMarkup(output[1], esc) +
      '</div></div>'
    )
  if (
    meta.returnType === 'ListNode*' ||
    (meta.resultKind === 'mutated' && meta.parameters?.[0]?.[1] === 'ListNode*')
  )
    return listMarkup(output, esc)
  if (
    meta.returnType === 'TreeNode*' ||
    (meta.resultKind === 'mutated' && meta.parameters?.[0]?.[1] === 'TreeNode*')
  )
    return treeMarkup(output, esc)
  return valueMarkup(output, esc)
}
function valueMarkup(value, esc, level = 0) {
  if (Array.isArray(value)) {
    if (
      typeof value[0] === 'string' &&
      value[0].startsWith('node#') &&
      value[1] === 'value'
    )
      return (
        '<div class="exec-node-value"><strong>' +
        esc(value[0]) +
        '</strong><b>' +
        esc(brief(value[2])) +
        '</b>' +
        (value.length > 3
          ? '<small>' + esc(brief(value.slice(3), 200)) + '</small>'
          : '') +
        '</div>'
      )
    if (!value.length) return '<span class="exec-empty">[ ]</span>'
    if (level < 2 && value.every(Array.isArray))
      return (
        '<div class="exec-matrix">' +
        value
          .map(
            (row, i) =>
              '<div class="exec-matrix-row"><small>' +
              i +
              '</small>' +
              valueMarkup(row, esc, level + 1) +
              '</div>',
          )
          .join('') +
        '</div>'
      )
    if (level < 2 && value.every((x) => !Array.isArray(x)))
      return (
        '<div class="exec-cells">' +
        value
          .map(
            (x, i) =>
              '<span class="exec-cell"><small>' +
              i +
              '</small><b>' +
              esc(brief(x, 48)) +
              '</b></span>',
          )
          .join('') +
        '</div>'
      )
  }
  return '<code class="exec-value">' + esc(brief(value, 1200)) + '</code>'
}
export function traceFrameView(session, code, esc, btn, ic) {
  const result = session.result
  if (session.running)
    return '<div class="exec-loading" role="status"><span class="exec-sweep"></span><div><strong>Running the C++ solution</strong><p>Capturing source checkpoints and state changes in your browser.</p></div></div>'
  if (!result)
    return '<div class="exec-welcome"><strong>Start with the example or enter your own input.</strong><p>The runner executes the published solution and records its actual state at each checkpoint.</p></div>'
  const n = result.frames.length,
    index = session.index,
    done = index === n,
    frame = done ? null : result.frames[index],
    previous = index > 0 ? result.frames[index - 1] : null,
    source = code.split(/\r?\n/),
    changes = frame ? changedValues(previous, frame) : [],
    changed = new Set(changes.map((x) => x.name))
  const line = frame?.[0] || 0,
    sourceStart = Math.max(0, line - 4),
    sourceEnd = Math.min(source.length, line + 3)
  const snippet = line
    ? '<div class="exec-source">' +
      source
        .slice(sourceStart, sourceEnd)
        .map(
          (text, i) =>
            '<div class="exec-source-line ' +
            (sourceStart + i + 1 === line ? 'exec-current' : '') +
            '"><small>' +
            (sourceStart + i + 1) +
            '</small><code>' +
            esc(text || ' ') +
            '</code></div>',
        )
        .join('') +
      '</div>'
    : ''
  const states = frame
    ? '<div class="exec-states">' +
      (frame[1].length
        ? frame[1]
            .map(
              ([name, value]) =>
                '<div class="exec-state ' +
                (changed.has(name) ? 'exec-changed' : '') +
                '"><div class="between"><strong>' +
                esc(name) +
                '</strong>' +
                (changed.has(name) ? '<small>Updated</small>' : '') +
                '</div>' +
                valueMarkup(value, esc) +
                '</div>',
            )
            .join('')
        : '<p class="muted">No local variables at this checkpoint.</p>') +
      '</div>'
    : ''
  const explanation = done
    ? {
        title: 'The solution has finished',
        body: 'The algorithm has completed for your input. Compare the computed result with the final diagram and the problem’s output requirements.',
        why: '',
        change: '',
      }
    : explainTraceStep({
        previous,
        frame,
        next: result.frames[index + 1],
        source,
        context: session.context,
      })
  const tutor =
    '<section class="exec-tutor" aria-live="polite"><span class="tutor-label">' +
    ic('Lightbulb', 16) +
    ' Step explanation</span><h3>' +
    esc(explanation.title) +
    '</h3><p>' +
    esc(explanation.body) +
    '</p>' +
    (explanation.change
      ? '<div class="tutor-change"><strong>State change</strong><span>' +
        esc(explanation.change) +
        '</span></div>'
      : '') +
    (explanation.why
      ? '<div class="tutor-why"><strong>Why this matters</strong><p>' +
        esc(explanation.why) +
        '</p></div>'
      : '') +
    '</section>'
  const prediction = session.predictionOpen
    ? '<div class="exec-prediction"><strong>What happens next?</strong><p>Think about the highlighted node, condition or array position. Predict the next state in your own words.</p><textarea id="exec-prediction" rows="2" maxlength="1000" placeholder="My prediction…">' +
      esc(session.predictionText || '') +
      '</textarea>' +
      btn('execReveal', 'Reveal next checkpoint', 'Eye', 'primary') +
      '</div>'
    : session.predictionResult
      ? '<div class="exec-prediction"><strong>Your prediction</strong><p>' +
        esc(session.predictionResult) +
        '</p><small>Compare your prediction with the actual diagram and explanation.</small></div>'
      : ''
  const lab = visualLabView(session, code, esc, btn)
  const progress = Math.round((index / Math.max(1, n)) * 100)
  return (
    '<div class="exec-playback"><div class="exec-frame-header"><div><small>' +
    (done
      ? 'COMPUTED RESULT'
      : line
        ? 'SOURCE LINE ' + line
        : 'OPERATION COMPLETE') +
    '</small><h3>' +
    (done ? 'Your result' : 'Checkpoint ' + (index + 1)) +
    '</h3></div><div class="exec-player-meta"><span class="exec-live-state">' +
    (session.playing ? 'Playing' : done ? 'Complete' : 'Paused') +
    '</span><strong class="exec-step-count">' +
    (index + 1) +
    ' / ' +
    (n + 1) +
    '</strong></div></div><div class="exec-controls"><div class="exec-controls-actions">' +
    btn('execPrev', 'Previous', 'SkipBack', 'btn') +
    btn(
      'execPlay',
      session.playing ? 'Pause' : 'Play',
      session.playing ? 'Pause' : 'Play',
      session.playing ? 'primary' : 'btn',
    ) +
    btn('execNext', 'Next', 'SkipForward', 'primary') +
    btn('execEnd', 'Result', 'Check', 'btn') +
    btn('execSpeed', (session.speed || 1) + '×', '', 'btn') +
    (!done ? btn('execPredict', 'Predict next', 'Lightbulb', 'btn') : '') +
    btn('execEditInput', 'Input', 'Braces', 'btn') +
    '</div><div class="exec-scrubber"><input type="range" id="exec-step" min="0" max="' +
    n +
    '" value="' +
    index +
    '" style="--pct:' +
    progress +
    '%" aria-label="Execution checkpoint" aria-valuetext="Checkpoint ' +
    (index + 1) +
    ' of ' +
    (n + 1) +
    '"><small>' +
    progress +
    '%</small></div></div></div>' +
    '<div class="exec-canvas-column">' +
    lab +
    (done
      ? '<section class="exec-state exec-result"><div class="exec-result-label">' +
        ic('Check', 18) +
        '<strong>Computed output</strong></div>' +
        resultMarkup(session, esc) +
        '</section>'
      : '') +
    '</div><div class="exec-teaching-column">' +
    tutor +
    prediction +
    '</div>' +
    '<div class="exec-debug-column">' +
    inputPreview(session, esc) +
    (!done
      ? '<details class="exec-debug-details"><summary>Source code and captured variables</summary>' +
        snippet +
        states +
        '</details>'
      : '') +
    (result.total > n
      ? '<p class="muted exec-limit">The first ' +
        n +
        ' checkpoints are shown. The result was computed by completing the full execution.</p>'
      : '') +
    '</div>'
  )
}
export function traceDialogView(session, meta, esc, btn) {
  const operations = meta.operations
    ? '<details class="exec-operation-help"><summary>Available operations</summary><ul>' +
      Object.entries(meta.operations)
        .map(
          ([key, p]) =>
            '<li><code>' +
            esc(key + '(' + p.map((x) => x.join(': ')).join(', ') + ')') +
            '</code></li>',
        )
        .join('') +
      '</ul></details>'
    : ''
  return (
    '<div class="exec-dialog" id="exec-frame"><div class="exec-playback-slot"></div><div class="exec-canvas-slot"></div><div class="exec-insights"><div class="exec-teaching-slot"></div><div class="exec-editor" id="exec-editor"><div class="between"><strong>Custom input</strong><span class="exec-private">Runs on device</span></div><label for="exec-input">Arguments (JSON)</label><code class="exec-format">' +
    esc(meta.format) +
    '</code><textarea spellcheck="false" aria-label="Custom JSON input" id="exec-input" rows="3" maxlength="12000">' +
    esc(session.raw) +
    '</textarea><details class="exec-input-help"><summary>Input format and constraints</summary><p>Enter a short test case that obeys the LeetCode constraints. Each outer array item is one argument. For trees use level-order values with null for missing children; for lists use their values.</p></details>' +
    operations +
    '<div class="coach-actions">' +
    btn('execRun', 'Run C++', 'Play', 'primary') +
    btn('execReset', 'Use example', 'RotateCcw', 'btn') +
    '</div><p id="exec-error" class="error" role="alert"></p></div></div><div class="exec-debug-slot"></div></div>'
  )
}
export function workedExecutionView(sample, question, esc, btn) {
  if (!sample) return ''
  const format = (value) => '<code>' + esc(brief(value, 450)) + '</code>'
  return (
    '<div class="coach-concrete"><h4>Try the actual input</h4><div class="exec-example-grid"><div><small>ARGUMENTS</small>' +
    format(sample.input) +
    '</div><div><small>COMPUTED OUTPUT</small>' +
    format(sample.output) +
    '</div></div><p>Follow the real C++ execution. Each checkpoint describes what happens and why it matters for this solution.</p><ol class="coach-trace-reference">' +
    sample.checkpoints
      .map(
        (checkpoint) =>
          '<li><small>' +
          (checkpoint.line ? 'LINE ' + checkpoint.line : 'OPERATION') +
          '</small><p>' +
          esc(checkpoint.description) +
          '</p></li>',
      )
      .join('') +
    '</ol>' +
    btn('execOpen', 'Explore this input and change it', 'Play', 'primary') +
    '</div>'
  )
}
