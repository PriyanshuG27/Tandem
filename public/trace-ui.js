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
function statementMeaning(line, vars) {
  const identifiers = [
    ...new Set(line.match(/\b[a-zA-Z_]\w*\b/g) || []),
  ].filter((name) => vars.has(name))
  const context = identifiers
    .slice(0, 3)
    .map((name) => `${name} = ${brief(vars.get(name), 68)}`)
    .join(', ')
  const suffix = context ? ' In this checkpoint, ' + context + '.' : ''
  const condition = line.match(/\b(?:if|while)\s*\((.*)\)/)
  if (condition)
    return (
      'Check whether ' +
      condition[1] +
      ' holds. This decides whether the enclosed statements execute.' +
      suffix
    )
  const loop = line.match(/\bfor\s*\((.*)\)/)
  if (loop)
    return (
      'The loop advances according to ' +
      loop[1] +
      '. The next iteration only runs while its condition holds.' +
      suffix
    )
  const ret = line.match(/\breturn\s+(.+?);/)
  if (ret)
    return (
      'This path returns ' +
      ret[1] +
      '. The caller receives that value and continues from the call site, or it becomes the final answer.' +
      suffix
    )
  const method = line.match(
    /([\w.>\-]+)\.(push_back|push_front|push|emplace_back|emplace|pop_back|pop_front|pop|erase|insert|clear)\s*\((.*?)\)/,
  )
  if (method) {
    const actions = {
      push_back: 'append to the end of',
      push_front: 'add to the front of',
      push: 'add to',
      emplace_back: 'construct an item at the end of',
      emplace: 'construct and insert into',
      pop_back: 'remove the last item from',
      pop_front: 'remove the first item from',
      pop: 'remove the next item from',
      erase: 'erase a selected entry from',
      insert: 'insert into',
      clear: 'remove all entries from',
    }
    return (
      'This operation aims to ' +
      actions[method[2]] +
      ' ' +
      method[1] +
      (method[3] ? ' using ' + method[3] : '') +
      '.' +
      suffix
    )
  }
  if (/\bsort\s*\(/.test(line))
    return (
      'Sort the chosen range so later comparisons can rely on its ordering.' +
      suffix
    )
  if (/\bswap\s*\(/.test(line))
    return (
      'Swap the two selected values or references. Compare their positions before and after the exchange.' +
      suffix
    )
  const assignment = line.match(
    /([A-Za-z_]\w*(?:\[[^;]+?\]|(?:->|\.)[A-Za-z_]\w*)*)\s*(\+=|-=|\*=|\/=|\^=|=(?!=))\s*(.+?)(?:;|$)/,
  )
  if (assignment) {
    const [_, destination, op, expression] = assignment
    const action = {
      '+=': 'add to',
      '-=': 'subtract from',
      '*=': 'multiply',
      '/=': 'divide',
      '^=': 'XOR with',
    }[op]
    return op === '='
      ? 'Evaluate ' +
          expression +
          ' and store the result in ' +
          destination +
          '.' +
          suffix
      : 'Evaluate ' +
          expression +
          ' and ' +
          action +
          ' ' +
          destination +
          '.' +
          suffix
  }
  const increment = line.match(/(?:\+\+|--)([^;]+);|([^;]+?)(\+\+|--);/)
  if (increment)
    return (
      'Advance or reduce the stored counter or position in this statement.' +
      suffix
    )
  if (/\bcontinue\s*;/.test(line))
    return (
      'Skip the remainder of this iteration and move to the next loop check.' +
      suffix
    )
  if (/\bbreak\s*;/.test(line))
    return (
      'Exit this loop or switch now, preserving the state reached so far.' +
      suffix
    )
  if (
    /\b(?:vector|map|unordered_map|unordered_set|set|queue|stack|deque|priority_queue)\s*</.test(
      line,
    )
  )
    return (
      'Set up the collection that will hold the next part of the algorithm’s state.' +
      suffix
    )
  return line
    ? 'Read the source statement with the displayed state, then compare the next checkpoint.' +
        suffix
    : 'Continue to the next source checkpoint.'
}
export function frameNarrative(previous, frame, source) {
  const vars = new Map(frame[1])
  const changes = changedValues(previous, frame).filter(
    (x) => x.name !== 'operation',
  )
  if (!frame[0])
    return (
      'Completed ' +
      brief(vars.get('operation')) +
      ' with arguments ' +
      brief(vars.get('arguments'), 100) +
      '. Return value: ' +
      brief(vars.get('returned'), 100) +
      '. Check how this operation affects the next one.'
    )
  const line = source[frame[0] - 1]?.trim() || ''
  const ranked = changes.sort(
    (a, b) =>
      Number(b.before !== undefined) - Number(a.before !== undefined) ||
      Number(Array.isArray(b.value)) - Number(Array.isArray(a.value)),
  )
  const observed = ranked
    .slice(0, 3)
    .map(({ name, value, before }) =>
      before === undefined
        ? name + ' = ' + brief(value, 75)
        : name + ': ' + brief(before, 55) + ' -> ' + brief(value, 75),
    )
  return (
    (observed.length ? 'Observed state. ' + observed.join('. ') + '. ' : '') +
    statementMeaning(line, vars)
  )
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
  const narrative = done
    ? 'The function has finished. This is the computed output for the input you entered.'
    : frameNarrative(previous, frame, source)
  return (
    '<div class="exec-frame-header"><div><small>' +
    (done
      ? 'COMPUTED RESULT'
      : line
        ? 'SOURCE LINE ' + line
        : 'OPERATION COMPLETE') +
    '</small><h3>' +
    (done ? 'Your result' : 'Checkpoint ' + (index + 1)) +
    '</h3></div><span class="exec-step-count">' +
    (index + 1) +
    ' / ' +
    (n + 1) +
    '</span></div><div class="exec-progress" style="--exec-progress:' +
    Math.round((index / Math.max(1, n)) * 100) +
    '%"><i></i></div><div class="exec-controls">' +
    btn('execPrev', 'Previous', 'SkipBack', 'btn') +
    btn(
      'execPlay',
      session.playing ? 'Pause' : 'Play',
      session.playing ? 'Pause' : 'Play',
      'btn',
    ) +
    btn('execNext', 'Next', 'SkipForward', 'primary') +
    btn('execEnd', 'Result', 'Check', 'btn') +
    '<input type="range" id="exec-step" min="0" max="' +
    n +
    '" value="' +
    index +
    '" aria-label="Execution checkpoint"></div><div class="exec-narrative" aria-live="polite">' +
    esc(narrative) +
    '</div>' +
    inputPreview(session, esc) +
    snippet +
    (done
      ? '<section class="exec-state exec-result">' +
        resultMarkup(session, esc) +
        '</section>'
      : states) +
    (result.total > n
      ? '<p class="muted exec-limit">The first ' +
        n +
        ' checkpoints are shown. The result was computed by completing the full execution.</p>'
      : '')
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
    '<div class="exec-dialog"><div class="exec-editor"><div class="between"><strong>Custom input</strong><span class="exec-private">Runs on device</span></div><p>Enter a short test case that obeys the LeetCode constraints. Each outer array item is one argument. For trees use level-order values with null for missing children; for lists use their values.</p><code class="exec-format">' +
    esc(meta.format) +
    '</code><textarea spellcheck="false" aria-label="Custom JSON input" id="exec-input" rows="4" maxlength="12000">' +
    esc(session.raw) +
    '</textarea>' +
    operations +
    '<div class="coach-actions">' +
    btn('execRun', 'Run C++', 'Play', 'primary') +
    btn('execReset', 'Use example', 'RotateCcw', 'btn') +
    '</div><p id="exec-error" class="error" role="alert"></p></div><div class="exec-frame" id="exec-frame"></div></div>'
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
    '</div></div><p>Follow these values captured by an actual run of the reference C++ solution. Each checkpoint shows the algorithm’s state alongside the code that is executing.</p><ol class="coach-trace-reference">' +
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
