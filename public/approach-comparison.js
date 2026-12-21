import {analyzeCppComplexity} from './cpp-complexity.js'

export const strategyOptions = [
  ['brute-force', 'Brute force', 'Direct enumeration checks candidate solutions systematically. Its cost depends on how many candidates are examined and the work performed for each one.'],
  ['nested-iteration', 'Nested iteration', 'Nested passes multiply their iteration counts unless their work is shared or amortized. Check whether the inner pass restarts for each outer iteration.'],
  ['hashing', 'Hashing / frequency map', 'A hash table stores keys or counts for fast average-case lookups. It needs storage proportional to the number of entries, and worst-case lookups can be slower.'],
  ['two-pointers', 'Two pointers', 'Two pointers can eliminate repeated scans when their movement is monotonic. Sorting first, if needed, contributes its own time and memory cost.'],
  ['sliding-window', 'Sliding window', 'A sliding window reuses work as its boundaries advance. Its benefit depends on whether the window state can be updated efficiently.'],
  ['prefix-sum', 'Prefix sum', 'Prefix values reuse cumulative work. An extra array or map can speed up range queries or counting at the cost of storage.'],
  ['sorting', 'Sorting', 'Sorting creates useful order and can simplify later passes. Include its cost and any temporary memory used by the sort.'],
  ['binary-search', 'Binary search', 'Binary search discards part of an ordered search space on each step. If checking a candidate is expensive, multiply by the cost of that check.'],
  ['greedy', 'Greedy', 'A greedy method makes a local choice and relies on a correctness argument that this choice preserves an optimal solution. Count the work needed to maintain that choice.'],
  ['dynamic-programming', 'Dynamic programming', 'Dynamic programming reuses overlapping subproblems. Time depends on the number of states and transition cost, and space depends on how many states are stored.'],
  ['backtracking', 'Backtracking', 'Backtracking explores choices and undoes them when returning. Branching, pruning, and depth determine the search cost and recursion memory.'],
  ['dfs', 'Depth-first search', 'Depth-first search follows a branch before exploring alternatives. A visited structure and the depth of the traversal determine auxiliary storage.'],
  ['bfs', 'Breadth-first search', 'Breadth-first search processes the frontier in layers. Its queue can grow with the width of the traversal, and a visited structure may also be required.'],
  ['heap', 'Heap / priority queue', 'A heap exposes an extreme element efficiently. Insertions and removals typically cost logarithmic time in the heap size, and stored elements use space.'],
  ['monotonic-stack', 'Monotonic stack', 'A monotonic stack removes dominated elements as it scans. If each element is pushed and popped at most once, the stack work is linear.'],
  ['union-find', 'Disjoint set union', 'Disjoint set union maintains connected components. Compression and union by rank or size can make operations nearly constant amortized time, with storage for the elements.'],
  ['bit-manipulation', 'Bit manipulation', 'Bit operations can compact state or process flags. Count how many words, masks or subsets the algorithm actually examines.'],
  ['math', 'Mathematical reasoning', 'A mathematical method may avoid enumerating cases. Its complexity depends on the arithmetic operations and the size of the values involved.'],
  ['other', 'Other approach', 'Use the recorded approach notes to describe the algorithm and its assumptions.']
]

const strategyById = new Map(strategyOptions.map(([id, label, explanation]) => [id, {label, explanation}]))
export const timeBasisOptions=[['','Case not specified'],['worst','Worst-case'],['average','Average-case'],['expected','Expected'],['amortized','Amortized']]
const timeBasisLabel=basis=>timeBasisOptions.find(([id])=>id===basis&&id)?.[1]||''
const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const text = value => typeof value === 'string' ? value.trim().slice(0, 100) : ''

// Read a Big-O expression only when the learner explicitly labels it in their notes.
export function complexityFromNotes(notes, metric) {
  if (typeof notes !== 'string') return ''
  const label = metric === 'time' ? '(?:time(?:\\s+complexity)?|runtime)' : '(?:(?:auxiliary\\s+)?space(?:\\s+complexity)?|memory)'
  const match = new RegExp('\\b'+label+'\\s*(?:is\\s*)?(?:[:=–-]\\s*)?(?:worst[- ]case\\s*)?O\\s*\\(', 'i').exec(notes)
  if (!match) return ''
  const start = match.index + match[0].lastIndexOf('(')
  let depth = 1
  for (let i = start + 1; i < notes.length && i - start <= 98; i++) {
    if (notes[i] === '(') depth++
    else if (notes[i] === ')' && --depth === 0) return 'O' + notes.slice(start, i + 1)
  }
  return ''
}

export function recordedComplexity(attempt, metric) {
  const explicit = text(attempt?.[metric+'Complexity'])
  const fromNotes = explicit ? '' : complexityFromNotes(attempt?.approach, metric)
  const raw = explicit || fromNotes
  if (!raw || /^(?:O\()?\s*(?:unknown|not sure|unsure|n\/a|depends|\?)\s*\)?$/i.test(raw)) return {value:'', source:''}
  const value = /^o\s*\(/i.test(raw) ? 'O' + raw.slice(raw.indexOf('(')) : /^[\w\s+*^!()./⁰¹²³⁴⁵⁶⁷⁸⁹√×·-]+$/u.test(raw) ? 'O(' + raw + ')' : raw
  return {value, source:explicit ? 'Recorded' : 'From approach notes'}
}

export function solutionComplexity(attempt,metric,analysis=analyzeCppComplexity(attempt?.cpp)){
  const recorded=recordedComplexity(attempt,metric),automatic=analysis?.[metric]
  if(recorded.source==='Recorded')return {...recorded,basis:metric==='time'?attempt?.timeBasis||'':'',automatic:false}
  if(automatic?.value)return {value:automatic.value,source:automatic.reference?'Reference match':'Automatic estimate',basis:automatic.basis||'',automatic:true}
  return {...recorded,basis:metric==='time'?attempt?.timeBasis||'':'',automatic:false}
}

const superscripts = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9'}
function expression(value) {
  const match = /^O\((.*)\)$/i.exec(value)
  if (!match) return ''
  return match[1].toLowerCase().replace(/\s+/g,'').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, digits => '^'+Array.from(digits, digit=>superscripts[digit]).join('')).replace(/\*\*/g,'^').replace(/[×·]/g,'*').replace(/log(?:_?\d+)?\(([a-z])\)/g,'log$1').replace(/log_?\d+(?=[a-z])/g,'log')
}

function canonical(expr) {
  // Simple sums/products are commutative, including common graph bounds V+E.
  return /^[a-z0-9+*^!]+$/.test(expr) ? expr.split('+').map(term=>term.split('*').sort().join('*')).sort().join('+') : expr
}

function compareOrders(a,b){
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
  return 0
}

// Rank only single-input standard growth classes. Bounds involving independent
// variables or unfamiliar expressions are displayed without imposing an order.
function growth(expr) {
  if (/^\d+(?:\.\d+)?$/.test(expr)) return {variable:'', order:[0,0,0]}
  if(expr.includes('+')||expr.includes('*')){
    const sum=expr.includes('+'),parts=expr.split(sum?'+':'*').map(growth)
    if(parts.some(part=>!part))return null
    const variables=new Set(parts.map(part=>part.variable).filter(Boolean))
    if(variables.size>1)return null
    if(sum)return parts.reduce((largest,part)=>compareOrders(part.order,largest.order)>0?part:largest)
    if(parts.some(part=>part.order[0]>1))return null
    const powers=parts.reduce((total,part)=>total+part.order[1],0),logs=parts.reduce((total,part)=>total+part.order[2],0)
    return powers||logs?{variable:[...variables][0]||'',order:[1,powers,logs]}:{variable:'',order:[0,0,0]}
  }
  const value = expr.replace(/^\d+(?:\.\d+)?\*?(?=[a-z])/, '')
  let match = /^([a-z])!$/.exec(value)
  if (match) return {variable:match[1],order:[3,0,0]}
  match = /^(\d+(?:\.\d+)?)\^([a-z])$/.exec(value)
  if (match && +match[1] > 1) return {variable:match[2],order:[2,+match[1],0]}
  match = /^log(?:\^(\d+))?([a-z])$/.exec(value)
  if (match) return +(match[1]||1)===0?{variable:'',order:[0,0,0]}:{variable:match[2],order:[1,0,+(match[1]||1)]}
  match = /^(?:sqrt\(([a-z])\)|√([a-z]))$/.exec(value)
  if (match) return {variable:match[1]||match[2],order:[1,.5,0]}
  match = /^([a-z])(?:\^(\d+(?:\.\d+)?))?(?:\*?log(?:\^(\d+))?([a-z]))?$/.exec(value)
  if (match && (!match[4] || match[4]===match[1])) {
    const power=+(match[2]||1),logs=match[4]?+(match[3]||1):0
    return power||logs?{variable:match[1],order:[1,power,logs]}:{variable:'',order:[0,0,0]}
  }
  return null
}

function growthDescription(bound) {
  if (!bound) return ''
  const [category,power,logs]=bound.order
  if (!category) return 'constant growth'
  if (category===3) return 'factorial growth'
  if (category===2) return 'exponential growth'
  if (!power) return logs===1?'logarithmic growth':'growth in a power of a logarithm'
  if (logs) return power===1&&logs===1?'linearithmic growth (an extra logarithmic factor)':'polynomial growth with a logarithmic factor'
  if (power===1) return 'linear growth (roughly doubles when the input doubles)'
  if (power===2) return 'quadratic growth (roughly quadruples when the input doubles)'
  if (power===3) return 'cubic growth (roughly eightfold when the input doubles)'
  return 'polynomial growth with exponent '+power
}

export function compareComplexity(left, right, metric) {
  if (!left || !right) return {kind:'missing', explanation:'Add a Big-O estimate for both solutions to compare their growth.'}
  const a = expression(left), b = expression(right)
  const first = growth(a), second = growth(b)
  let difference = null
  if (a && canonical(a)===canonical(b)) difference = 0
  else if (first && second && (!first.variable || !second.variable || first.variable===second.variable)) {
    difference = compareOrders(first.order,second.order)
  }
  if (difference===null) return {kind:'unranked',explanation:'These bounds cannot be ranked safely without common input-size assumptions. Compare what each variable represents.'}
  if (!difference) return {kind:'same',explanation:metric==='time'?'Both stated bounds have the same growth rate. Constants and implementation details can still affect runtime.':'Both stated bounds have the same growth rate. Actual allocations and recursion depth can still differ.'}
  const owner = difference<0?'Your':'Your partner’s'
  const context=first&&second?` Your stated bound has ${growthDescription(first)}. Your partner’s has ${growthDescription(second)}.`:''
  return {kind:difference<0?'own':'partner',explanation:(metric==='time'?`${owner} stated bound grows more slowly for large inputs, which scales better in time under these assumptions.`:`${owner} stated bound grows more slowly for large inputs, which uses less auxiliary memory asymptotically under these assumptions.`)+context}
}

const codeSignals = [
  {id:'hash',match:/\b(?:unordered_map|unordered_set|unordered_multimap|unordered_multiset)\b/,label:'Hash containers',explanation:'Hash-table lookup and insertion are average-case constant time per operation, with memory for the stored entries. Worst-case collisions can increase the cost.'},
  {id:'ordered',match:/\b(?:map|set|multimap|multiset)\s*</,label:'Ordered containers',explanation:'Ordered map and set operations usually take O(log k), where k is the number of stored entries, while maintaining sorted order.'},
  {id:'sort',match:/\b(?:sort|stable_sort|partial_sort)\s*\(/,label:'Sorting call',explanation:'A full comparison sort generally contributes O(n log n) time for n elements. Partial sorting and custom comparisons have additional parameters or costs.'},
  {id:'binary',match:/\b(?:binary_search|lower_bound|upper_bound|equal_range)\s*\(/,label:'Binary-search library calls',explanation:'These routines perform logarithmically many comparisons on a sorted range. Iterator movement and the number of calls also matter.'},
  {id:'heap',match:/\bpriority_queue\b|\b(?:make_heap|push_heap|pop_heap)\s*\(/,label:'Heap operations',explanation:'Heap push/pop operations are logarithmic in heap size. Building a heap from a range can be linear, and stored elements consume memory.'},
  {id:'queue',match:/\b(?:queue|deque)\s*</,label:'Queue / deque',explanation:'A queue or deque can hold a traversal frontier or sliding-window state. Its maximum occupancy determines the storage cost.'},
  {id:'stack',match:/\bstack\s*</,label:'Explicit stack',explanation:'A stack stores pending elements or traversal state. Its largest size, rather than the number of pushes alone, determines auxiliary space.'},
  {id:'vector',match:/\b(?:vector|array)\s*</,label:'Array-like storage',explanation:'Vectors and arrays can hold input, output, or temporary state. Count only additional storage when reporting auxiliary space.'},
  {id:'allocation',match:/\bnew\s+|\b(?:make_unique|make_shared)\s*</,label:'Dynamic allocation',explanation:'Allocated nodes or objects may add memory usage. Count how many are alive at once and whether they belong to the required output.'}
]

export function observedCodeSignals(code) {
  if (typeof code !== 'string') return []
  // Ignore comments and string contents so an API name in a note or literal
  // does not become a claimed code observation.
  const source = code.replace(/(?:u8|u|U|L)?R"([^\s()\\]{0,16})\([\s\S]*?\)\1"|\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'/g,' ')
  const signals=codeSignals.filter(signal=>signal.match.test(source))
  const loops=[...source.matchAll(/\b(?:for|while)\s*\(/g)].length
  if(loops)signals.push({id:'loops-'+loops,label:loops+' explicit loop '+(loops===1?'statement':'statements'),explanation:'How many iterations run, whether loops are nested, and the work inside each loop determine the time bound. The loop count alone is insufficient.'})
  return signals
}

const noteStrategies=[['brute-force',/\bbrute[- ]force\b/i],['hashing',/\b(?:hash(?:ing|\s?map|\s?table|\s?set)|frequency map|unordered_map|unordered_set)\b/i],['two-pointers',/\btwo[- ]pointers?\b/i],['sliding-window',/\bsliding[- ]window\b/i],['prefix-sum',/\bprefix[- ]sums?\b/i],['sorting',/\bsort(?:ing|ed)?\b/i],['binary-search',/\bbinary[- ]search\b/i],['greedy',/\bgreedy\b/i],['dynamic-programming',/\b(?:dynamic programming|dp|memoization|tabulation)\b/i],['backtracking',/\bbacktracking\b/i],['dfs',/\b(?:dfs|depth[- ]first search)\b/i],['bfs',/\b(?:bfs|breadth[- ]first search)\b/i],['heap',/\b(?:heap|priority queue)\b/i],['monotonic-stack',/\bmonotonic[- ]stack\b/i],['union-find',/\b(?:union[- ]find|disjoint set union|dsu)\b/i],['bit-manipulation',/\b(?:bit manipulation|bitmask)\b/i]]
function strategyInfo(attempt,analysis){
 const selected=strategyById.get(attempt?.strategy)
 if(selected)return {...selected,id:attempt.strategy,source:'Recorded strategy'}
 const detected=strategyById.get(analysis?.strategy)
 if(detected)return {...detected,id:analysis.strategy,source:'Detected code pattern'}
 const matches=noteStrategies.filter(([,pattern])=>pattern.test(attempt?.approach||''))
 if(matches.length!==1)return null
 const [id]=matches[0]
 return {...strategyById.get(id),id,source:'Mentioned in notes'}
}

function strategyView(strategy) {
  return strategy ? `<strong>${escapeHtml(strategy.label)}</strong><small>${escapeHtml(strategy.source)}</small><p>${escapeHtml(strategy.explanation)}</p>` : '<strong>Approach category uncertain</strong><p>The code observations below can help identify the algorithm.</p>'
}

function signalsView(signals,hasCode=true) {
  return signals.length ? '<ul>'+signals.map(signal=>`<li><strong>${escapeHtml(signal.label)}</strong><p>${escapeHtml(signal.explanation)}</p></li>`).join('')+'</ul>' : `<p class="muted">${hasCode?'No additional supported code signals in this comparison.':'No saved code to inspect.'}</p>`
}

export function compareAttemptComplexity(own,partner,metric,ownAnalysis,partnerAnalysis){
  const left=solutionComplexity(own,metric,ownAnalysis),right=solutionComplexity(partner,metric,partnerAnalysis)
  const a=timeBasisLabel(left.basis),b=timeBasisLabel(right.basis)
  if(metric==='time'&&left.value&&right.value&&a&&b&&a!==b&&!left.automatic&&!right.automatic)return {kind:'unranked',explanation:`These time bounds describe different assumptions (${a} and ${b}). Compare the same case before deciding which scales better.`}
  let comparison=compareComplexity(left.value,right.value,metric)
  if(left.automatic||right.automatic)comparison={...comparison,explanation:comparison.explanation.replaceAll('stated','estimated')}
  if(comparison.kind==='missing')return {...comparison,explanation:'A bound is unavailable for at least one solution. Check the analysis details or enter an optional correction.'}
  if(metric==='time'&&left.value&&right.value&&a&&b&&a!==b)return {...comparison,explanation:comparison.explanation+` The estimates use ${a.toLowerCase()} and ${b.toLowerCase()} assumptions, so the worst-case ordering is uncertain.`}
  if(metric==='time'&&left.value&&right.value&&!!a!==!!b)return {...comparison,explanation:comparison.explanation+' One attempt’s time case is unspecified.'}
  return comparison
}

function analysisDetails(analysis,metric,item){
  const auto=analysis?.[metric]
  if(!auto)return ''
  const label=!item.automatic&&auto.value?'<small>Automatic estimate · '+escapeHtml(auto.value)+'</small>':''
  const reasons=auto.reasons?.length?'<ul class="complexity-reasons">'+auto.reasons.map(reason=>'<li>'+escapeHtml(reason)+'</li>').join('')+'</ul>':''
  const uncertainties=auto.uncertainties?.length?'<ul class="complexity-uncertainties">'+auto.uncertainties.map(reason=>'<li>'+escapeHtml(reason)+'</li>').join('')+'</ul>':''
  return label+reasons+uncertainties
}

function metricView(label, metric, own, partner, ownAnalysis,partnerAnalysis) {
  const left = solutionComplexity(own,metric,ownAnalysis), right = solutionComplexity(partner,metric,partnerAnalysis), result = compareAttemptComplexity(own,partner,metric,ownAnalysis,partnerAnalysis)
  const value = (item,analysis)=> (item.value?`<code>${escapeHtml(item.value)}</code><small>${escapeHtml(item.source)}${metric==='time'&&timeBasisLabel(item.basis)?' · '+escapeHtml(timeBasisLabel(item.basis)):''}</small>`:'<span class="muted">Estimate unavailable</span>')+analysisDetails(analysis,metric,item)
  return `<section class="complexity-metric"><h4>${label}</h4><div class="complexity-values"><div class="complexity-value ${result.kind==='own'?'complexity-better':''}"><span>Your solution</span>${value(left,ownAnalysis)}</div><div class="complexity-value ${result.kind==='partner'?'complexity-better':''}"><span>Partner’s solution</span>${value(right,partnerAnalysis)}</div></div><p>${escapeHtml(result.explanation)}</p></section>`
}

function tradeoffView(own,partner,ownAnalysis,partnerAnalysis){
  const time=compareAttemptComplexity(own,partner,'time',ownAnalysis,partnerAnalysis).kind
  const space=compareAttemptComplexity(own,partner,'space',ownAnalysis,partnerAnalysis).kind
  if(!['own','partner'].includes(time)||!['own','partner'].includes(space))return ''
  const faster=time==='own'?'Your solution':'Your partner’s solution', lowerSpace=space==='own'?'your solution':'your partner’s solution'
  const summary=time===space?`${faster} has lower time and auxiliary-space growth under the compared assumptions.`:`${faster} has lower time growth, while ${lowerSpace} has lower auxiliary-space growth under the compared assumptions. This is a useful speed–memory trade-off to discuss.`
  return `<div class="complexity-tradeoff"><strong>Combined comparison</strong><p>${escapeHtml(summary)}</p></div>`
}

export function approachComparisonView(own, partner, partnerName, options = {}) {
  const {open=false,editButton='',ownAnalysis=own?analyzeCppComplexity(own.cpp):null,partnerAnalysis=partner?analyzeCppComplexity(partner.cpp):null} = options
  const timeLeft=solutionComplexity(own,'time',ownAnalysis).value, timeRight=solutionComplexity(partner,'time',partnerAnalysis).value
  const preview=timeLeft&&timeRight?`<span>${escapeHtml(timeLeft)} · ${escapeHtml(timeRight)}</span>`:''
  let body = `<div class="approach-comparison-body"><p class="muted">Automatic estimates are calculated on your device from decrypted C++ code. The analysis shows its assumptions and leaves unsupported bounds uncertain. Optional recorded estimates can override them.</p>${metricView('Time complexity','time',own,partner,ownAnalysis,partnerAnalysis)}${metricView('Auxiliary space complexity','space',own,partner,ownAnalysis,partnerAnalysis)}${tradeoffView(own,partner,ownAnalysis,partnerAnalysis)}${editButton}`
  if (partner) {
    const a=strategyInfo(own,ownAnalysis), b=strategyInfo(partner,partnerAnalysis), ownSignals=observedCodeSignals(own?.cpp), peerSignals=observedCodeSignals(partner.cpp)
    const common=ownSignals.filter(signal=>peerSignals.some(other=>other.id===signal.id)), leftOnly=ownSignals.filter(signal=>!common.some(other=>other.id===signal.id)), rightOnly=peerSignals.filter(signal=>!common.some(other=>other.id===signal.id))
    const comparison=a&&b?(a.id===b.id?`Both attempts identify ${a.label}. The implementation and data structures can still affect the costs.`:`${a.source==='Recorded strategy'?'You selected':a.source==='Detected code pattern'?'Your code suggests':'Your notes mention'} ${a.label}. ${partnerName}${b.source==='Recorded strategy'?' selected':b.source==='Detected code pattern'?'’s code suggests':'’s notes mention'} ${b.label}.`):'The code observations provide clues when the strategy cannot be identified reliably.'
    const ownCode=typeof own?.cpp==='string'&&!!own.cpp.trim(),partnerCode=typeof partner.cpp==='string'&&!!partner.cpp.trim()
    body += `<section class="approach-strategies"><h4>Approach differences</h4><p>${escapeHtml(comparison)}</p><div class="approach-strategy-grid"><div><span>Your strategy</span>${strategyView(a)}</div><div><span>${escapeHtml(partnerName)}’s strategy</span>${strategyView(b)}</div></div><h4>What the code reveals</h4><div class="approach-strategy-grid"><div><span>${partnerCode?'Only in your code':'Observed in your code'}</span>${signalsView(leftOnly,ownCode)}</div><div><span>${ownCode?'Only in':'Observed in'} ${escapeHtml(partnerName)}’s code</span>${signalsView(rightOnly,partnerCode)}</div></div>${common.length?`<div class="approach-common"><span>Shared code signals</span>${signalsView(common)}</div>`:''}</section>`
  } else body += '<p class="muted">Your partner’s analysis will appear here after both attempts have been logged and their shared details sync.</p>'
  return `<details class="approach-comparison" data-approach-comparison${open?' open':''}><summary><span><strong>Compare complexity &amp; approaches</strong><small>Time, auxiliary space and strategy trade-offs</small></span>${preview}</summary>${body}</div></details>`
}

export function automaticAnalysisPreview(analysis){
  if(!analysis)return '<div class="automatic-analysis-title"><strong>Automatic code analysis</strong><span>On-device</span></div><p class="muted">Paste your C++ solution to estimate time and auxiliary space automatically.</p>'
  const value=metric=>{const item=analysis?.[metric];return `<div><span>${metric==='time'?'Time complexity':'Auxiliary space'}</span><strong>${escapeHtml(item?.value||'Uncertain')}</strong><small>${escapeHtml(item?.reasons?.[0]||item?.uncertainties?.[0]||'Paste C++ code to analyse.')}</small></div>`}
  return `<div class="automatic-analysis-title"><strong>Automatic code analysis</strong><span>On-device</span></div><div class="automatic-analysis-grid">${value('time')}${value('space')}</div>`
}
