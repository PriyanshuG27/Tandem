// Small, bounded executable examples. Each step is produced by running the
// algorithm on the supplied values, including inputs edited by the learner.
const cases = {
  15: ['[-1,0,1,2,-1,-4]', null, 'Three sum'],
  26: ['[0,0,1,1,2]', null, 'Sorted array'],
  27: ['[3,2,2,3]', 3, 'Value to remove'],
  80: ['[0,0,1,1,1,2,3,3]', null, 'Sorted array'],
  189: ['[1,2,3,4,5,6,7]', 3, 'Rotation'],
  724: ['[1,7,3,6,5,6]', null, 'Pivot index'],
  217: ['[1,2,3,1]', null, 'Values'],
  219: ['[1,2,3,1]', 3, 'Maximum distance'],
  169: ['[2,2,1,1,1,2,2]', null, 'Majority vote'],
  41: ['[3,4,-1,1]', null, 'Missing positive'],
  33: ['[4,5,6,7,0,1,2]', 0, 'Target'],
  153: ['[3,4,5,1,2]', null, 'Rotated minimum'],
  540: ['[1,1,2,3,3,4,4,8,8]', null, 'Single element'],
  70: ['5', null, 'Stair count'],
  509: ['7', null, 'Fibonacci index'],
  1137: ['6', null, 'Tribonacci index'],
  746: ['[10,15,20]', null, 'Costs'],
  213: ['[2,3,2]', null, 'Circular houses'],
  62: ['[3,4]', null, 'Grid dimensions'],
  63: ['[[0,0,0],[0,1,0],[0,0,0]]', null, 'Obstacle grid'],
  64: ['[[1,3,1],[1,5,1],[4,2,1]]', null, 'Cost grid'],
  120: ['[[2],[3,4],[6,5,7],[4,1,8,3]]', null, 'Triangle'],
  221: ['[[1,0,1,0],[1,1,1,1],[1,1,1,1]]', null, 'Binary grid'],
  1277: ['[[1,1,0],[1,1,1],[0,1,1]]', null, 'Binary grid'],
  416: ['[1,5,11,5]', null, 'Partition'],
  494: ['[1,1,1,1,1]', 3, 'Target sum'],
  377: ['[1,2,3]', 4, 'Target'],
  279: ['12', null, 'Number'],
  91: ['"226"', null, 'Digit string'],
  72: ['["horse","ros"]', null, 'Word pair'],
  1143: ['["abcde","ace"]', null, 'String pair'],
  516: ['"bbbab"', null, 'Text'],
  242: ['["anagram","nagaram"]', null, 'String pair'],
  349: ['[[1,2,2,1],[2,2]]', null, 'Array pair'],
  350: ['[[4,9,5],[9,4,9,8,4]]', null, 'Array pair'],
  200: ['[[1,1,0],[0,1,0],[0,0,1]]', null, 'Island grid'],
  695: ['[[1,1,0],[0,1,0],[0,0,1]]', null, 'Island grid'],
  994: ['[[2,1,1],[1,1,0],[0,1,1]]', null, 'Orange grid'],
  733: ['[[1,1,1],[1,1,0],[1,0,1]]', 2, 'New color'],
}
export const extraExamples = Object.fromEntries(
  Object.entries(cases).map(([id, [raw, k, title]]) => [
    id,
    [raw, k ?? 0, null, null, title],
  ]),
)
export const extraParameter = (id) => cases[id]?.[1] !== null && !!cases[id]
export const extraInputLabel = (id) =>
  id === 733
    ? 'JSON grid (start at row 0, column 0)'
    : 'JSON input, following the example format'
const requireValue = (ok, message) => {
  if (!ok) throw Error(message)
}
const ints = (a, min = 0, max = 12) =>
  Array.isArray(a) &&
  a.length >= min &&
  a.length <= max &&
  a.every((x) => Number.isInteger(x) && Math.abs(x) <= 999)
const textValue = (s) =>
  typeof s === 'string' && s.length <= 12 && /^[a-z0-9]*$/i.test(s)
const fmt = (value) => JSON.stringify(value)
export function extraTrace(id, raw, k) {
  let a
  try {
    a = JSON.parse(raw)
  } catch {
    throw Error('Use valid JSON, including quotes around strings.')
  }
  requireValue(
    Number.isInteger(k) && Math.abs(k) <= 1000,
    'Use an integer parameter between −1000 and 1000.',
  )
  const steps = [],
    title = cases[id][2]
  let shown = Array.isArray(a)
    ? a.map((x) => (typeof x === 'object' ? fmt(x) : x))
    : typeof a === 'string'
      ? [...a]
      : [a]
  const push = (label, text, stats, l = -1, r = l, values = shown) =>
    steps.push({
      label,
      text,
      stats,
      l: Math.min(l, r),
      r: Math.max(l, r),
      a: values.length ? [...values] : ['∅'],
    })
  const finish = (result, text = 'The computed state gives the answer.') => {
    push('Result', text, 'Result = ' + fmt(result))
    return { a: shown.length ? shown : ['∅'], title, steps, result }
  }
  const sorted = (x) => x.every((v, i) => i === 0 || x[i - 1] <= v)
  const arr = (min = 1) =>
    requireValue(ints(a, min), 'Use up to 12 integers in a JSON array.')
  const grid = (max = 999) => {
    requireValue(
      Array.isArray(a) &&
        a.length > 0 &&
        a.length <= 6 &&
        a.every(
          (row) =>
            ints(row, 1, 6) &&
            row.length === a[0].length &&
            row.every((v) => v >= 0 && v <= max),
        ),
      'Use a rectangular grid up to 6×6 with values from 0 to ' + max + '.',
    )
    shown = a.map((row) => fmt(row))
  }
  push(
    'Input',
    'Identify the state you need before processing the input.',
    'Input = ' + fmt(a),
  )
  if ([26, 27, 80].includes(id)) {
    arr(0)
    if (id !== 27) requireValue(sorted(a), 'Use a sorted array.')
    let w = 0
    shown = [...a]
    for (let i = 0; i < a.length; i++) {
      const value = a[i],
        keep =
          id === 27
            ? value !== k
            : id === 26
              ? w === 0 || shown[w - 1] !== value
              : w < 2 || shown[w - 2] !== value
      if (keep) shown[w++] = value
      push(
        keep ? 'Keep ' + value : 'Skip ' + value,
        keep
          ? 'Write this value at the next output position.'
          : 'This value violates the filter or duplicate limit.',
        'Read = ' + i + ' · Length = ' + w,
        i,
      )
    }
    shown = shown.slice(0, w)
    return finish(w, 'The first ' + w + ' values are ' + fmt(shown) + '.')
  }
  if (id === 15) {
    arr(0)
    shown = [...a].sort((x, y) => x - y)
    const result = []
    for (let i = 0; i < shown.length - 2; i++) {
      if (i && shown[i] === shown[i - 1]) continue
      let l = i + 1,
        r = shown.length - 1
      while (l < r) {
        let s = shown[i] + shown[l] + shown[r]
        push(
          'Check three values',
          'Fix ' +
            shown[i] +
            '. Compare ' +
            shown[l] +
            ' + ' +
            shown[r] +
            ' with ' +
            -shown[i] +
            '.',
          'Sum = ' + s,
          l,
          r,
        )
        if (s < 0) l++
        else if (s > 0) r--
        else {
          result.push([shown[i], shown[l], shown[r]])
          let x = shown[l],
            y = shown[r]
          while (l < r && shown[l] === x) l++
          while (l < r && shown[r] === y) r--
        }
      }
    }
    return finish(result)
  }
  if (id === 189) {
    arr()
    requireValue(k >= 0, 'Rotation must be nonnegative.')
    shown = [...a]
    const reverse = (l, r) => {
      while (l < r) {
        ;[shown[l], shown[r]] = [shown[r], shown[l]]
        push(
          'Swap ends',
          'Reverse the selected range in place.',
          'Array = ' + fmt(shown),
          l,
          r,
        )
        l++
        r--
      }
    }
    k %= a.length
    reverse(0, a.length - 1)
    reverse(0, k - 1)
    reverse(k, a.length - 1)
    return finish(shown)
  }
  if (id === 724) {
    arr()
    let left = 0,
      total = a.reduce((s, v) => s + v, 0)
    for (let i = 0; i < a.length; i++) {
      let right = total - left - a[i]
      push(
        'Compare sides',
        'Exclude the current element from both sums.',
        'Left = ' + left + ' · Right = ' + right,
        i,
      )
      if (left === right) return finish(i)
      left += a[i]
    }
    return finish(-1)
  }
  if (id === 217 || id === 219) {
    arr(0)
    requireValue(k >= 0, 'Distance must be nonnegative.')
    const last = new Map()
    for (let i = 0; i < a.length; i++) {
      const j = last.get(a[i])
      push(
        'Look up ' + a[i],
        j === undefined
          ? 'No earlier occurrence.'
          : 'Previous occurrence is at index ' + j + '.',
        'Distance = ' + (j === undefined ? 'unseen' : i - j),
        i,
      )
      if (j !== undefined && (id === 217 || i - j <= k)) return finish(true)
      last.set(a[i], i)
    }
    return finish(false)
  }
  if (id === 169) {
    arr()
    requireValue(
      a.some((v) => a.filter((x) => x === v).length > a.length / 2),
      'The input must contain a strict majority.',
    )
    let vote = 0,
      candidate
    for (let i = 0; i < a.length; i++) {
      if (!vote) candidate = a[i]
      vote += a[i] === candidate ? 1 : -1
      push(
        'Cancel votes',
        'Matching values support the candidate. Other values cancel one vote.',
        'Candidate = ' + candidate + ' · Vote = ' + vote,
        i,
      )
    }
    return finish(candidate)
  }
  if (id === 41) {
    arr()
    shown = [...a]
    for (let i = 0; i < a.length; i++) {
      while (
        shown[i] > 0 &&
        shown[i] <= a.length &&
        shown[shown[i] - 1] !== shown[i]
      ) {
        let j = shown[i] - 1
        ;[shown[i], shown[j]] = [shown[j], shown[i]]
        push(
          'Place value',
          'A positive value x belongs at index x − 1.',
          'Array = ' + fmt(shown),
          i,
          j,
        )
      }
    }
    return finish(
      shown.findIndex((v, i) => v !== i + 1) === -1
        ? a.length + 1
        : shown.findIndex((v, i) => v !== i + 1) + 1,
    )
  }
  if ([33, 153, 540].includes(id)) {
    arr()
    let l = 0,
      r = a.length - 1
    if (id === 540)
      requireValue(
        sorted(a) &&
          a.length % 2 === 1 &&
          [...new Set(a)].filter((v) => a.filter((x) => x === v).length === 1)
            .length === 1 &&
          [...new Set(a)].every((v) => a.filter((x) => x === v).length <= 2),
        'Use sorted pairs and one unpaired value.',
      )
    else
      requireValue(
        new Set(a).size === a.length &&
          a.filter((v, i) => v > a[(i + 1) % a.length]).length <= 1,
        'Use a rotated strictly increasing array.',
      )
    while (l <= r) {
      let m = Math.floor((l + r) / 2)
      if (id === 540) {
        m -= m % 2
        push(
          'Check the pair',
          'Before the singleton, pairs begin at even indices.',
          'Low = ' + l + ' · Mid = ' + m + ' · High = ' + r,
          l,
          r,
        )
        if (m === r) return finish(a[m])
        if (a[m] === a[m + 1]) l = m + 2
        else r = m
      } else if (id === 153) {
        push(
          'Check sorted boundary',
          'Compare the midpoint with the rightmost value.',
          'Mid = ' + a[m] + ' · Right = ' + a[r],
          l,
          r,
        )
        if (l === r) return finish(a[l])
        if (a[m] > a[r]) l = m + 1
        else r = m
      } else {
        push(
          'Find ordered half',
          'One half is sorted. Keep it only if the target lies within its boundaries.',
          'Mid = ' + a[m],
          l,
          r,
        )
        if (a[m] === k) return finish(m)
        if (a[l] <= a[m]) {
          if (a[l] <= k && k < a[m]) r = m - 1
          else l = m + 1
        } else if (a[m] < k && k <= a[r]) l = m + 1
        else r = m - 1
      }
    }
    return finish(-1)
  }
  if ([70, 509, 1137].includes(id)) {
    requireValue(
      Number.isInteger(a) && a >= (id === 70 ? 1 : 0) && a <= 20,
      'Use a valid index up to 20.',
    )
    let values = id === 70 ? [1, 1] : id === 509 ? [0, 1] : [0, 1, 1]
    for (let i = values.length; i <= a; i++) {
      let prev = values.slice(-(id === 1137 ? 3 : 2))
      values.push(prev.reduce((s, v) => s + v, 0))
      push(
        'Compute state ' + i,
        'Combine the previous ' + prev.length + ' states.',
        'Sum = ' + prev.join(' + ') + ' = ' + values[i],
        -1,
        -1,
        values,
      )
    }
    shown = values
    return finish(values[a])
  }
  if (id === 746 || id === 213) {
    arr(id === 746 ? 2 : 1)
    requireValue(
      a.every((v) => v >= 0),
      'Use nonnegative values.',
    )
    if (id === 746) {
      let f = [0, 0]
      for (let i = 2; i <= a.length; i++) {
        f[i] = Math.min(f[i - 1] + a[i - 1], f[i - 2] + a[i - 2])
        push(
          'Reach step ' + i,
          'Choose the cheaper of the previous two starting steps.',
          'Minimum cost = ' + f[i],
          -1,
          -1,
          f,
        )
      }
      return finish(f.at(-1))
    }
    if (a.length === 1) return finish(a[0])
    const rob = (start, end) => {
      let prev = 0,
        current = 0
      for (let i = start; i < end; i++) {
        ;[prev, current] = [current, Math.max(current, prev + a[i])]
        push(
          'House ' + i,
          'Choose between skipping this house and adding it to the best nonadjacent total.',
          'Best = ' + current,
          i,
        )
      }
      return current
    }
    return finish(Math.max(rob(0, a.length - 1), rob(1, a.length)))
  }
  if ([62, 63, 64, 221, 1277].includes(id)) {
    if (id === 62) {
      requireValue(
        ints(a, 2, 2) && a.every((v) => v >= 1 && v <= 6),
        'Use [rows, columns] with sizes 1–6.',
      )
      a = Array.from({ length: a[0] }, () => Array(a[1]).fill(0))
      shown = a.map((row) => fmt(row))
    } else grid(id === 64 ? 999 : 1)
    const d = Array.from({ length: a.length }, () => Array(a[0].length).fill(0))
    let best = 0,
      total = 0
    for (let r = 0; r < a.length; r++)
      for (let c = 0; c < a[0].length; c++) {
        let up = r ? d[r - 1][c] : 0,
          left = c ? d[r][c - 1] : 0,
          diag = r && c ? d[r - 1][c - 1] : 0
        if (id === 62 || id === 63)
          d[r][c] = a[r][c] ? 0 : r === 0 && c === 0 ? 1 : up + left
        else if (id === 64)
          d[r][c] =
            a[r][c] + (r && c ? Math.min(up, left) : r ? up : c ? left : 0)
        else if (a[r][c]) d[r][c] = 1 + Math.min(up, left, diag)
        best = Math.max(best, d[r][c])
        total += d[r][c]
        push(
          'Cell (' + r + ', ' + c + ')',
          'Use the already computed neighboring states' +
            (a[r][c] === 1 && id === 63
              ? ' only if the current cell is open.'
              : '.'),
          'State = ' + d[r][c],
          r,
          r,
          d.map((row) => fmt(row)),
        )
      }
    return finish(
      id === 221 ? best * best : id === 1277 ? total : d.at(-1).at(-1),
    )
  }
  if (id === 120) {
    requireValue(
      Array.isArray(a) &&
        a.length >= 1 &&
        a.length <= 6 &&
        a.every((x, i) => ints(x, i + 1, i + 1)),
      'Use a triangle of up to six rows.',
    )
    let d = [...a.at(-1)]
    for (let r = a.length - 2; r >= 0; r--) {
      for (let c = 0; c <= r; c++) {
        d[c] = a[r][c] + Math.min(d[c], d[c + 1])
        push(
          'Triangle cell (' + r + ', ' + c + ')',
          'Add the cell to the cheaper of its two children.',
          'Minimum = ' + d[c],
          c,
          c,
          d,
        )
      }
      d = d.slice(0, r + 1)
    }
    return finish(d[0])
  }
  if (id === 416 || id === 494) {
    arr()
    requireValue(
      a.every((v) => v >= 0) && a.reduce((s, v) => s + v, 0) <= 100,
      'Use nonnegative values with sum at most 100.',
    )
    if (id === 416) {
      let sum = a.reduce((s, v) => s + v, 0)
      if (sum % 2)
        return finish(false, 'An odd total cannot split into equal integers.')
      let target = sum / 2,
        reachable = new Set([0])
      for (let i = 0; i < a.length; i++) {
        for (let value of [...reachable])
          if (value + a[i] <= target) reachable.add(value + a[i])
        push(
          'Include or skip ' + a[i],
          'Copy the previous reachable sums before adding the current value.',
          'Reachable = ' + fmt([...reachable].sort((x, y) => x - y)),
          i,
        )
      }
      return finish(reachable.has(target))
    }
    let counts = new Map([[0, 1]])
    for (let i = 0; i < a.length; i++) {
      const next = new Map()
      for (const [s, n] of counts)
        for (const v of [s + a[i], s - a[i]])
          next.set(v, (next.get(v) || 0) + n)
      counts = next
      push(
        'Place a sign',
        'Each previous sum contributes to both plus and minus choices.',
        'Ways to target so far = ' + (counts.get(k) || 0),
        i,
      )
    }
    return finish(counts.get(k) || 0)
  }
  if (id === 377 || id === 279) {
    if (id === 279) {
      requireValue(
        Number.isInteger(a) && a >= 1 && a <= 50,
        'Use a number from 1 to 50.',
      )
      k = a
      a = Array.from(
        { length: Math.floor(Math.sqrt(k)) },
        (_, i) => (i + 1) ** 2,
      )
      shown = a
    } else {
      arr()
      requireValue(
        a.every((v) => v > 0) &&
          new Set(a).size === a.length &&
          k >= 0 &&
          k <= 25,
        'Use distinct positive integers and a target from 0 to 25.',
      )
    }
    let d = Array(k + 1).fill(id === 279 ? Infinity : 0)
    d[0] = id === 279 ? 0 : 1
    for (let t = 1; t <= k; t++) {
      for (let v of a)
        if (v <= t) {
          if (id === 279) d[t] = Math.min(d[t], 1 + d[t - v])
          else d[t] += d[t - v]
        }
      push(
        'Build target ' + t,
        'Try each allowed final choice and reuse the smaller state.',
        'DP[' + t + '] = ' + d[t],
        -1,
        -1,
        d.slice(0, t + 1).map((x) => (Number.isFinite(x) ? x : '∞')),
      )
    }
    return finish(d[k])
  }
  if (id === 91) {
    requireValue(
      typeof a === 'string' && /^[0-9]{1,12}$/.test(a),
      'Use a quoted nonempty digit string.',
    )
    let d = [1]
    for (let i = 1; i <= a.length; i++) {
      let one = a[i - 1] !== '0' ? d[i - 1] : 0,
        two =
          i > 1 &&
          Number(a.slice(i - 2, i)) >= 10 &&
          Number(a.slice(i - 2, i)) <= 26
            ? d[i - 2]
            : 0
      d.push(one + two)
      push(
        'Decode prefix ' + i,
        'Count legal one-digit and two-digit endings separately.',
        'Ways = ' + one + ' + ' + two + ' = ' + d[i],
        -1,
        -1,
        d,
      )
    }
    return finish(d.at(-1))
  }
  if ([72, 1143, 242].includes(id)) {
    requireValue(
      Array.isArray(a) && a.length === 2 && a.every(textValue),
      'Use two quoted strings up to 12 letters or digits.',
    )
    let [x, y] = a
    if (id === 242) {
      const counts = new Map()
      for (const s of x) counts.set(s, (counts.get(s) || 0) + 1)
      for (const s of y) {
        counts.set(s, (counts.get(s) || 0) - 1)
        push(
          'Cancel ' + s,
          'Subtract one occurrence from the first string’s counts.',
          'Count = ' + counts.get(s),
        )
      }
      return finish([...counts.values()].every((v) => v === 0))
    }
    let d = Array.from({ length: x.length + 1 }, (_, i) =>
      Array.from({ length: y.length + 1 }, (_, j) =>
        (id === 72 && !i) || (id === 72 && !j) ? i + j : 0,
      ),
    )
    for (let i = 1; i <= x.length; i++)
      for (let j = 1; j <= y.length; j++) {
        const same = x[i - 1] === y[j - 1]
        d[i][j] =
          id === 72
            ? same
              ? d[i - 1][j - 1]
              : 1 + Math.min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
            : same
              ? 1 + d[i - 1][j - 1]
              : Math.max(d[i - 1][j], d[i][j - 1])
        push(
          'Compare ' + x[i - 1] + ' and ' + y[j - 1],
          same
            ? 'The final characters match. Reuse the aligned prefix state.'
            : 'Compare the permitted shorter prefix states.',
          'DP[' + i + ',' + j + '] = ' + d[i][j],
          -1,
          -1,
          d[i].slice(0, j + 1),
        )
      }
    return finish(d.at(-1).at(-1))
  }
  if (id === 516) {
    requireValue(
      textValue(a) && a.length,
      'Use a quoted word of 1–12 letters or digits.',
    )
    let d = Array.from({ length: a.length }, () => Array(a.length).fill(0))
    for (let i = a.length - 1; i >= 0; i--) {
      d[i][i] = 1
      for (let j = i + 1; j < a.length; j++) {
        d[i][j] =
          a[i] === a[j]
            ? 2 + (d[i + 1]?.[j - 1] || 0)
            : Math.max(d[i + 1][j], d[i][j - 1])
        push(
          'Substring ' + i + '–' + j,
          'Match both ends or keep the better shorter interval.',
          'Length = ' + d[i][j],
          i,
          j,
        )
      }
    }
    return finish(d[0].at(-1))
  }
  if (id === 349 || id === 350) {
    requireValue(
      Array.isArray(a) && a.length === 2 && a.every((v) => ints(v, 0)),
      'Use two arrays of up to 12 integers.',
    )
    let counts = new Map(),
      result = []
    for (let v of a[0]) counts.set(v, (counts.get(v) || 0) + 1)
    for (let v of a[1]) {
      if (counts.get(v) > 0) {
        result.push(v)
        counts.set(v, id === 349 ? 0 : counts.get(v) - 1)
      }
      push(
        'Look up ' + v,
        'Emit a value only when an unused matching occurrence exists.',
        'Intersection = ' + fmt(result),
      )
    }
    return finish(result)
  }
  if ([200, 695, 994, 733].includes(id)) {
    grid(id === 994 ? 2 : id === 733 ? 999 : 1)
    const h = a.length,
      w = a[0].length,
      g = a.map((row) => [...row]),
      directions = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ],
      neighbors = (r, c) =>
        directions
          .map(([dr, dc]) => [r + dr, c + dc])
          .filter(([nr, nc]) => nr >= 0 && nr < h && nc >= 0 && nc < w),
      snapshot = () => g.map((row) => fmt(row))
    let best = 0,
      count = 0
    if (id === 994) {
      let q = [],
        fresh = 0,
        minutes = 0
      for (let r = 0; r < h; r++)
        for (let c = 0; c < w; c++)
          if (g[r][c] === 2) q.push([r, c])
          else if (g[r][c] === 1) fresh++
      while (q.length && fresh) {
        let next = []
        for (let [r, c] of q)
          for (let [nr, nc] of neighbors(r, c))
            if (g[nr][nc] === 1) {
              g[nr][nc] = 2
              fresh--
              next.push([nr, nc])
            }
        if (!next.length) break
        minutes++
        q = next
        push(
          'Minute ' + minutes,
          'Rot spreads simultaneously to fresh neighbors of the current frontier.',
          'Fresh = ' + fresh,
          -1,
          -1,
          snapshot(),
        )
      }
      shown = snapshot()
      return finish(fresh ? -1 : minutes)
    }
    const fill = (sr, sc, from, to) => {
      if (from === to) return 0
      let q = [[sr, sc]],
        area = 0
      g[sr][sc] = to
      for (let i = 0; i < q.length; i++) {
        let [r, c] = q[i]
        area++
        for (let [nr, nc] of neighbors(r, c))
          if (g[nr][nc] === from) {
            g[nr][nc] = to
            q.push([nr, nc])
          }
        push(
          'Visit (' + r + ', ' + c + ')',
          'Mark the cell when discovered; only enqueue unvisited matching neighbors.',
          'Visited = ' + area,
          r,
          r,
          snapshot(),
        )
      }
      return area
    }
    if (id === 733) {
      requireValue(k >= 0, 'Use a nonnegative new color.')
      fill(0, 0, g[0][0], k)
      shown = snapshot()
      return finish(g)
    }
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++)
        if (g[r][c] === 1) {
          count++
          best = Math.max(best, fill(r, c, 1, 0))
        }
    shown = snapshot()
    return finish(id === 200 ? count : best)
  }
  throw Error('No executable walkthrough for this problem.')
}
