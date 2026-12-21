const escapeHtml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const keywords = new Set('alignas alignof asm auto bool break case catch char char8_t char16_t char32_t class concept const consteval constexpr constinit const_cast continue co_await co_return co_yield decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable namespace new noexcept nullptr operator private protected public register reinterpret_cast requires return short signed sizeof static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union unsigned using virtual void volatile wchar_t while and or not xor bitand bitor compl'.split(' '))
const types = new Set('string string_view vector array deque list forward_list map unordered_map multimap unordered_multimap set unordered_set multiset unordered_multiset pair tuple queue priority_queue stack bitset size_t ptrdiff_t int64_t uint64_t int32_t uint32_t TreeNode ListNode Node'.split(' '))
const normalize = source => source.replace(/\r\n?/g, '\n')

export function highlightCppLines(source, changedRanges = new Map()) {
  const input = normalize(source)
  const tokens = /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|(?![\s\S])))|(?<directive>^[\t ]*#[\t ]*[a-zA-Z_]\w*)|(?<raw>(?:u8|u|U|L)?R"(?<delimiter>[^\s()\\]{0,16})\([\s\S]*?\)\k<delimiter>")|(?<literal>(?:u8|u|U|L)?(?:"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'))|(?<number>\b(?:0[xX][\da-fA-F']+|0[bB][01']+|\d[\d']*(?:\.[\d']*)?(?:[eE][+-]?[\d']+)?)[uUlLfF]*\b)|(?<identifier>[a-zA-Z_]\w*)/gm
  const lines = ['']
  let column = 0
  const styled = (value, style) => value ? (style ? `<span class="${style}">${escapeHtml(value)}</span>` : escapeHtml(value)) : ''
  function append(value, style = '') {
    const parts = value.split('\n')
    for (let i = 0; i < parts.length; i++) {
      if (i) { lines.push(''); column = 0 }
      const part = parts[i], index = lines.length - 1, range = changedRanges.get(index)
      if (range && part.length && range[0] < column + part.length && range[1] > column) {
        const start = Math.max(0, range[0] - column), end = Math.min(part.length, range[1] - column)
        lines[index] += styled(part.slice(0, start), style) + `<mark class="diff-word">${styled(part.slice(start, end), style)}</mark>` + styled(part.slice(end), style)
      } else lines[index] += styled(part, style)
      column += part.length
    }
  }
  let offset = 0
  for (const match of input.matchAll(tokens)) {
    append(input.slice(offset, match.index))
    const value = match[0], group = match.groups
    const style = group.comment ? 'tokcomment' : group.directive ? 'tokdirective' : group.raw || group.literal || group.number ? 'tokval' : keywords.has(value) ? 'tokkw' : types.has(value) ? 'toktype' : /^\s*\(/.test(input.slice(match.index + value.length)) ? 'tokfn' : ''
    append(value, style)
    offset = match.index + value.length
  }
  append(input.slice(offset))
  return lines
}

export const highlightCpp = source => highlightCppLines(source).join('\n')

function sharedEdges(left, right, limit = Infinity) {
  const size = Math.min(left.length, right.length)
  let prefix = 0, suffix = 0
  while (prefix < size && prefix < limit && left[prefix] === right[prefix]) prefix++
  while (suffix < size - prefix && suffix < limit && left[left.length - suffix - 1] === right[right.length - suffix - 1]) suffix++
  return [prefix, suffix]
}

function changeCost(left, right) {
  const a = left.trim(), b = right.trim(), [prefix, suffix] = sharedEdges(a, b, 80)
  return 180 - Math.round(130 * (prefix + suffix) / Math.max(1, a.length, b.length))
}

// Pair similar lines within a changed block so inserted statements do not
// shift the following changed statements onto the wrong row.
function changedBlock(left, right, startLeft, startRight, endLeft, endRight) {
  const n = endLeft - startLeft, m = endRight - startRight, rows = []
  let i = 0, j = 0
  if (!n || !m || (n + 1) * (m + 1) > 40_000) {
    while (i < n || j < m) {
      const a = i < n ? startLeft + i++ : null, b = j < m ? startRight + j++ : null
      rows.push({ left: a, right: b, kind: a === null ? 'added' : b === null ? 'removed' : left[a] === right[b] ? 'same' : 'changed' })
    }
    return rows
  }
  const stride = m + 1, costs = new Uint32Array((n + 1) * stride), gap = 100
  for (let a = n; a >= 0; a--) costs[a * stride + m] = (n - a) * gap
  for (let b = m; b >= 0; b--) costs[n * stride + b] = (m - b) * gap
  for (let a = n - 1; a >= 0; a--) {
    for (let b = m - 1; b >= 0; b--) costs[a * stride + b] = Math.min(
      changeCost(left[startLeft + a], right[startRight + b]) + costs[(a + 1) * stride + b + 1],
      gap + costs[(a + 1) * stride + b], gap + costs[a * stride + b + 1]
    )
  }
  while (i < n || j < m) {
    const a = startLeft + i, b = startRight + j, cost = costs[i * stride + j]
    if (i < n && j < m && cost === changeCost(left[a], right[b]) + costs[(i + 1) * stride + j + 1]) {
      rows.push({ left: a, right: b, kind: left[a] === right[b] ? 'same' : 'changed' }); i++; j++
    } else if (i < n && cost === gap + costs[(i + 1) * stride + j]) { rows.push({ left: a, right: null, kind: 'removed' }); i++ }
    else { rows.push({ left: null, right: b, kind: 'added' }); j++ }
  }
  return rows
}

// Keep the matrix bounded even for unusually large imported submissions.
function commonLines(left, right, start, leftEnd, rightEnd) {
  const n = leftEnd - start, m = rightEnd - start
  if (!n || !m) return []
  const matches = []
  if ((n + 1) * (m + 1) > 2_000_000) {
    // The usual case is a short solution. For larger ones, match nearby lines
    // in order while keeping comparison work and memory bounded.
    const lookahead = 48
    let i = start, j = start
    while (i < leftEnd && j < rightEnd) {
      if (left[i] === right[j]) { matches.push([i++, j++]); continue }
      let skipLeft = 1, skipRight = 1
      while (skipLeft <= lookahead && i + skipLeft < leftEnd && left[i + skipLeft] !== right[j]) skipLeft++
      while (skipRight <= lookahead && j + skipRight < rightEnd && right[j + skipRight] !== left[i]) skipRight++
      const foundLeft = skipLeft <= lookahead && i + skipLeft < leftEnd
      const foundRight = skipRight <= lookahead && j + skipRight < rightEnd
      if (foundLeft && (!foundRight || skipLeft <= skipRight)) i += skipLeft
      else if (foundRight) j += skipRight
      else { i++; j++ }
    }
    return matches
  }
  const stride = m + 1, lengths = new Uint32Array((n + 1) * stride)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lengths[i * stride + j] = left[start + i] === right[start + j] ? 1 + lengths[(i + 1) * stride + j + 1] : Math.max(lengths[(i + 1) * stride + j], lengths[i * stride + j + 1])
    }
  }
  let i = 0, j = 0
  while (i < n && j < m) {
    if (left[start + i] === right[start + j]) { matches.push([start + i, start + j]); i++; j++ }
    else if (lengths[(i + 1) * stride + j] >= lengths[i * stride + j + 1]) i++
    else j++
  }
  return matches
}

export function alignCodeLines(leftSource, rightSource) {
  const left = normalize(leftSource).split('\n'), right = normalize(rightSource).split('\n')
  let start = 0, leftEnd = left.length, rightEnd = right.length
  const matches = []
  while (start < leftEnd && start < rightEnd && left[start] === right[start]) { matches.push([start, start]); start++ }
  while (leftEnd > start && rightEnd > start && left[leftEnd - 1] === right[rightEnd - 1]) { leftEnd--; rightEnd-- }
  for (const match of commonLines(left, right, start, leftEnd, rightEnd)) matches.push(match)
  for (let i = leftEnd, j = rightEnd; i < left.length; i++, j++) matches.push([i, j])
  const rows = []
  let i = 0, j = 0
  for (const [nextLeft, nextRight] of [...matches, [left.length, right.length]]) {
    for (const row of changedBlock(left, right, i, j, nextLeft, nextRight)) rows.push(row)
    i = nextLeft; j = nextRight
    if (nextLeft < left.length) {
      rows.push({ left: i++, right: j++, kind: 'same' })
    }
  }
  return rows
}

function diffCell(index, side, kind, lines) {
  if (index === null) return `<td class="diff-gutter diff-gap" aria-hidden="true"></td><td class="diff-line diff-gap" data-side="${side}" aria-hidden="true"></td>`
  const marker = kind === 'changed' ? '~' : kind === 'removed' ? '−' : kind === 'added' ? '+' : ''
  const label = kind === 'same' ? 'Unchanged' : kind === 'changed' ? 'Changed' : kind === 'removed' ? 'Only in your solution' : 'Only in partner solution'
  return `<td class="diff-gutter" aria-label="Line ${index + 1}, ${label}"><span aria-hidden="true">${marker}</span>${index + 1}</td><td class="diff-line" data-side="${side}"><code>${lines[index]}</code></td>`
}

export function codeComparisonView(left, right, partnerName) {
  const rows = alignCodeLines(left, right), leftLines = normalize(left).split('\n'), rightLines = normalize(right).split('\n')
  const leftRanges = new Map(), rightRanges = new Map()
  for (const row of rows) if (row.kind === 'changed') {
    const a = leftLines[row.left], b = rightLines[row.right], [prefix, suffix] = sharedEdges(a, b)
    if (prefix || suffix) {
      if (prefix < a.length - suffix) leftRanges.set(row.left, [prefix, a.length - suffix])
      if (prefix < b.length - suffix) rightRanges.set(row.right, [prefix, b.length - suffix])
    }
  }
  const a = highlightCppLines(left, leftRanges), b = highlightCppLines(right, rightRanges)
  const counts = { changed: 0, added: 0, removed: 0 }
  for (const row of rows) if (row.kind !== 'same') counts[row.kind]++
  const identical = !counts.changed && !counts.added && !counts.removed
  const legend = identical ? '<span class="diff-identical">Identical code</span>' : `<span class="diff-key diff-key-changed">${counts.changed} changed</span><span class="diff-key diff-key-removed">${counts.removed} only yours</span><span class="diff-key diff-key-added">${counts.added} only partner’s</span>`
  const body = rows.map(row => `<tr class="diff-row diff-${row.kind}">${diffCell(row.left, 'own', row.kind, a)}${diffCell(row.right, 'partner', row.kind, b)}</tr>`).join('')
  return `<section class="code-comparison"><div class="code-comparison-heading"><h3>Code differences</h3><div class="diff-legend">${legend}</div></div><div class="diff-viewport" tabindex="0" aria-label="Side-by-side C++ code comparison"><table class="diff-table"><colgroup><col class="diff-gutter-col"><col></colgroup><colgroup><col class="diff-gutter-col"><col></colgroup><thead><tr><th colspan="2" scope="colgroup">Your code</th><th colspan="2" scope="colgroup">${escapeHtml(partnerName)}’s code</th></tr></thead><tbody>${body}</tbody></table></div></section>`
}
