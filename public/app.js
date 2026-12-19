import icons from './icons.js'
import {trace,examples} from './trace.js'
import {activePair,decryptSnapshot,encryptPrivate,decryptPrivate,encryptShared,inviteMaterial,shortInvitation,shortJoin,normaliseShort,downloadRecovery,lockVault,recoveryMaterial,randomKey,rememberedWrap,rememberWrap,forgetWrap,seal,unseal} from './crypto.js'
import {initialSnapshot,initialAssets,waitBeforeLogout} from './gate.js'
import {createSaveQueue} from './sync.js'
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ic=(k,n=20)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(icons[k]||'')+'</svg>'
const btn=(a,t,i='',style='btn')=>'<button type="button" class="'+style+'" data-a="'+a+'">'+(i?ic(i,17):'')+t+'</button>'
const ib=(a,i,label)=>'<button type="button" class="icon" title="'+label+'" aria-label="'+label+'" data-a="'+a+'">'+ic(i)+'</button>'
const fmt=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':')
const dateFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const when=t=>{const value=new Date(t);return Number.isFinite(value.getTime())?dateFormat.format(value):'Invalid date'}
const drafts={}
let timeout
function toast(t){$('#toast').textContent=t;$('#toast').className='show';clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').className='',3400)}
let profileId
async function api(body,token){
const headers=profileId?{'X-Tandem-Profile':profileId}:{}
if(token)headers['X-Tandem-Sync']=token
let r=await fetch('/api/study',body?{method:'POST',headers:{...headers,'Content-Type':'application/json','X-Tandem':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)}:{cache:'no-store',headers,signal:AbortSignal.timeout(20000)})
if(r.status===401||r.status===403){if(profileId)forgetWrap(profileId);location.reload();const error=Error('Your session changed. Sign in again.');error.status=r.status;throw error}
if(!r.ok){const error=Error((await r.json().catch(()=>({}))).error||'Cannot sync. Check the server and try again.');error.status=r.status;throw error}
return r.json()}
const get=p=>fetch(p).then(r=>r.json())
const [assets,initial]=await Promise.all([initialAssets||Promise.all([get('data.json'),get('catalog.json')]),initialSnapshot?Promise.resolve(initialSnapshot):api()])
const [D,L]=assets||await Promise.all([get('data.json'),get('catalog.json')])
profileId=initial.profileId;app.dataset.profile=profileId
let wrap=rememberedWrap(profileId),U,pendingRecovery
try{U=await decryptSnapshot(wrap,initial)}catch(error){forgetWrap(profileId);location.reload();throw error}
const storageKey=key=>'tandem:'+profileId+':'+key
const rows=Object.fromEntries(D.bank.map(x=>[x[2],x]))
let S=U.state,peer=U.partner,day=S.day||1,page='desk',id=sessionStorage[storageKey('last')]*1||560,tab='Visualise',step=2,playing,speed=1,hint=0,custom={},viewDay=day,filter='',search='',saving=false
if(!rows[id])id=560
if(!L[id]||id!==560){tab='Practice';step=0}
S.records??={};S.notes??={};S.mocks??={};S.chat??=[];S.az??={}
const me=()=>U.name==='Learner'?'You':U.name,latest=(i,r=S.records)=>r?.[i]?.at(-1),done=i=>!!latest(i)&&latest(i).result!=='Stuck'
const inviteCode=()=>U.hasInvite?U.vault.pairing?.code||null:null
const partnerLabel=()=>U.handshake||U.pairError?'Verify partner':'Invite partner'
const mycount=()=>Object.keys(S.records).filter(done).length
const due=()=>Object.keys(S.records).filter(i=>latest(i)?.due<=Date.now())
const link=i=>'https://leetcode.com/problems/'+rows[i][3].toLowerCase().replace(/['()`]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')+'/'
const lc=i=>'<a target="_blank" rel="noopener noreferrer" class="btn" href="'+link(i)+'">LeetCode '+ic('ExternalLink',15)+'</a>'
const avatar=(n,c='')=>'<span class="avatar '+c+'">'+esc(n[0].toUpperCase())+'</span>'
const brand='<button data-a="desk" class="brand"><svg width="35" height="32" viewBox="0 0 35 32" fill="currentColor"><path d="M1 23 16 2h7L8 23zm9 5L25 7h7L17 28z"/></svg>Tandem</button>'
let clock=JSON.parse(sessionStorage[storageKey('clock'+id)]||'{}')
const elapsed=()=>Math.floor(((clock.ms||0)+(clock.start?Date.now()-clock.start:0))/1000)
function tick(){document.querySelectorAll('[data-clock]').forEach(el=>el.textContent=fmt(elapsed()))}
function pause(){if(clock.start){clock.ms=(clock.ms||0)+Date.now()-clock.start;delete clock.start}sessionStorage[storageKey('clock'+id)]=JSON.stringify(clock)}
setInterval(tick,1000)
const routes=[['desk','House','Study desk'],['today','ListChecks','Today'],['map','Map','Roadmap'],['bank','BookOpen','Problems'],['library','Layers','Learn'],['review','RotateCcw','Review'],['mock','Timer','Mocks'],['room','Users','Together'],['stats','ChartNoAxesColumn','Insights']]
function popup(title,html){modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+ib('close','X','Close')+'</div>'+html;if(!modal.open)modal.showModal()}
function shell(body){
let dark=page==='map'
const focused=document.body.classList.contains('focus')
document.body.className=dark?'dark':''
if(focused)document.body.classList.add('focus')
let nav=routes.map(([k,i,t])=>'<button class="nav '+(k===page?'on':'')+'" title="'+t+'" aria-label="'+t+'" data-a="'+k+'">'+ic(i,21)+'<span>'+t+'</span></button>').join('')
app.innerHTML='<header>'+brand+'<div class="crumb">'+btn('today','Day '+String(day).padStart(2,0),'','text')+'<em>/</em><span>'+esc(D.days[day-1][1])+'</span>'+(page==='desk'?'<em>/</em><b>#'+id+'</b>':'')+'</div><div class="headerEnd">'+(peer?btn('room',avatar(me())+avatar(peer.name,'second')+'<span>'+(peer.online?'2 online':'Together')+'</span>','','people'):btn('invite',partnerLabel(),'UserPlus','invite'))+ib('search','Search','Find a problem')+ib('focus','Maximize','Toggle focus view')+'</div></header><div class="layout"><nav>'+nav+'<div class="spacer"></div>'+ib('settings','Settings','Profile and data')+'</nav>'+body+'</div>'
tick()
}
function field(l,input){return '<label>'+l+input+'</label>'}
function status(a){return !a?'<span class="muted">Pending</span>':'<span class="'+(a.result==='Stuck'?'warn':'success')+'">'+esc(a.result)+' · '+fmt(a.seconds)+'</span>'}
function pair(){
return '<div class="pair"><div>'+avatar(me())+'<b>'+esc(me())+'</b></div>'+status(latest(id))+'</div>'+(peer?'<div class="pair"><div>'+avatar(peer.name,'second')+'<b>'+esc(peer.name)+'</b></div>'+status(latest(id,peer.records))+'</div>':btn('invite','Add your study partner','UserRoundPlus','addpeer'))
}
const param=()=>[560,974].includes(id)||!!examples[id]?.[4]&&!!examples[id][1]
let modelCache
function model(){
 const input=custom[id]||examples[id]||L[id]
 if(modelCache?.id===id&&modelCache.input===input)return modelCache.value
 let value
 if(examples[id]){
  let [a,k]=input
  value={...trace(id,a,k),k}
 }else{
 let q=L[id]
 value={title:q[9],steps:q[8].map((text,i,arr)=>({label:i===0?'Input':i===arr.length-1?'Result':'Step '+i,text}))}
 }
 modelCache={id,input,value};return value
}
function walkthrough(){
 const {steps,title}=model(),s=steps[step],atEnd=step===steps.length-1
 const set=steps[0].text
 const values=set.match(/\[\s*-?\d+(?:\s*,\s*-?\d+){1,10}\s*\]/)?.[0]
 const row=values?values.slice(1,-1).split(',').map(v=>'<span>'+esc(v.trim())+'</span>').join(''):''
 return '<div class="stage walkthrough"><div class="between"><small>WORKED EXAMPLE</small><span>'+esc(title)+'</span></div><div class="walkbody"><div class="statebox">'+(step>0?'<div class="exampleinput">'+esc(set)+'</div>':'')+(row&&step===0?'<div class="examplevalues">'+row+'</div>':'')+'<div class="casecopy"><small>'+esc(s.label.toUpperCase())+'</small><p>'+esc(s.text)+'</p></div></div></div>'+controls(steps)+'</div><div class="explain"><h2>'+(atEnd?'Try a follow-up':'Before moving on')+'</h2><p>'+esc(atEnd?L[id][7]:(step===0?L[id][2]:'Can you predict the next state? Compare it with the next step.'))+'</p>'+btn('reset','Replay from start','RotateCcw','under')+btn('tab:Lesson','Read explanation','BookOpen','under')+'</div>'
}
function controls(steps){
 return '<div class="controls">'+ib('prev','SkipBack','Previous step')+ib('play',playing?'Pause':'Play',playing?'Pause':'Play')+ib('next','SkipForward','Next step')+'<input aria-label="Trace step" type="range" min="0" max="'+(steps.length-1)+'" value="'+step+'" id="step" style="--pct:'+100*step/Math.max(1,steps.length-1)+'%"><span>Step '+(step+1)+' / '+steps.length+'</span>'+btn('speed',speed+'×','','speed')+'</div>'
}
function lessonExtras(q){
 let near=D.bank.filter(([d,t,i])=>i!==id&&L[i]&&L[i][9].toLowerCase()===q[9].toLowerCase()).map(v=>v[2])
 const same=D.bank.filter(x=>x[4]===rows[id][4]&&x[2]!==id).map(x=>x[2])
 let next=[...new Set([...near,...same])].slice(0,3)
 return '<h3>Worked example</h3><ol class="walklist">'+q[8].map(str=>'<li>'+esc(str)+'</li>').join('')+'</ol><h3>Interview follow-up</h3><p>'+esc(q[7])+'</p>'+btn('tab:Visualise','Step through','Play')+btn('tab:C++','See C++','Code')+(next.length?'<h3>More practice</h3>'+next.map(i=>btn('q:'+i,'#'+i+' '+esc(rows[i][3]),'BookOpen','queue')).join(''):'')
}
function hilite(code){
 return code.split(/(\/\/[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:while|return|int|bool|char|auto|double|class|struct|public|private|long|void|unsigned|false|true|break|continue|for|if|else|const|static|using|typename|nullptr|new|delete|vector|string|unordered_map|unordered_set|map|pair|set|list|queue|stack|priority_queue|size_t|\d+)\b)/g).map((s,i)=>i%2?'<span class="tok'+(s.startsWith('//')?'comment':/^['"\d]/.test(s)?'val':'kw')+'">'+esc(s)+'</span>':esc(s)).join('')
}
function stage(){
if(!examples[id])return walkthrough()
let {a,steps,title,k}=model(),v=steps[step]||steps[0];a=v.a||a
return '<div class="stage"><div class="between"><small>'+title.toUpperCase()+'</small><span>'+(param()?'k = '+k:'LC '+id)+'</span></div><div class="arraywrap"><div class="tiles" style="--count:'+a.length+';--length:'+Math.max(2,...a.map(x=>String(x).length))+'">'+a.map((x,i)=>'<div class="tile '+(i>=v.l&&i<=v.r?'lit':'')+'">'+esc(x)+'<small>'+i+'</small></div>').join('')+'<div class="bracket" style="opacity:'+(v.l===-1?0:1)+';left:'+100*v.l/a.length+'%;width:'+100*(v.r-v.l+1)/a.length+'%"></div></div><div class="equation">'+esc(v.stats)+'</div></div><div class="controls">'+ib('prev','SkipBack','Previous step')+ib('play',playing?'Pause':'Play',playing?'Pause':'Play')+ib('next','SkipForward','Next step')+'<input aria-label="Trace step" type="range" min="0" max="'+(steps.length-1)+'" value="'+step+'" id="step" style="--pct:'+100*step/Math.max(1,steps.length-1)+'%"><span>Step '+(step+1)+' / '+steps.length+'</span>'+btn('speed',speed+'×','','speed')+'</div></div><div class="explain"><h2>What changed?</h2><p>'+esc(v.text)+'</p>'+btn('input','Try another input','','under')+btn('reset','Reset','','under')+'</div>'
}
function timeline(){return '<h3>Step notes</h3><div class="steps">'+model().steps.map((s,i)=>'<button data-a="step:'+i+'" class="'+(step===i?'chosen':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(s.label)+'</button>').join('')+'</div>'}
function lesson(){
let q=L[id]
if(tab==='Visualise')return stage()
if(tab==='Notes')return '<div class="reading"><h2>Private notebook</h2><p>Only you can read these notes.</p><textarea id="note" rows="9" placeholder="What helped you spot this pattern?">'+esc(drafts[id]??S.notes[id])+'</textarea>'+btn('note','Save notes','Check','primary')+'</div>'
if(tab==='Practice')return '<div class="reading"><h2>'+'Your task</h2><p>'+(q?esc(q[0]):'Try the problem on LeetCode. You can time and log the attempt here.')+'</p>'+lc(id)+(q?btn('tab:Hints','Get a hint','Lightbulb'):'')+'<h3>Attempt history</h3>'+history(id)+'</div>'
if(tab==='Hints')return '<article class="reading"><h2>Start with the constraint</h2><p>'+esc(q[0])+'</p><h3>First hint</h3><p>'+esc(q[2])+'</p>'+btn('hinglish','Stuck? Explain in Hinglish','MessageCircle')+(hint===2?'<blockquote>'+esc(q[6])+'</blockquote>':'')+'<p>'+btn('tab:Lesson','Read the explanation','BookOpen')+'</p></article>'
if(tab==='C++')return '<article class="reading"><div class="between"><h2>C++17 solution</h2>'+btn('copycode','Copy','Copy')+'</div><pre><code>'+hilite(q[4])+'</code></pre><p>'+esc(q[5])+'</p></article>'
return '<article class="reading editorial"><small>PATTERN LESSON</small><h2>'+esc(q[9])+'</h2><p>'+esc(q[0])+'</p><h3>Start with brute force</h3><p>'+esc(q[1])+'</p><blockquote>'+esc(q[2])+'</blockquote><h3>Why the faster method works</h3><p>'+esc(q[3])+'</p><p>'+esc(q[5])+'</p>'+lessonExtras(q)+'</article>'
}
function history(i,r=S.records){return (r[i]||[]).slice().reverse().map(a=>'<div class="entry">'+status(a)+' <small>'+when(a.time)+'</small><p>'+esc(a.approach)+'</p>'+(a.cpp?'<details><summary>View code</summary><pre>'+esc(a.cpp)+'</pre></details>':'')+'</div>').join('')||'<p class="muted">No attempts yet.</p>'}
function desk(){
let q=rows[id],tabs=L[id]?['Practice','Hints','Visualise','Lesson','C++','Notes']:['Practice','Notes']
shell('<main class="desk"><div class="headline"><h1>'+esc(q[3])+'</h1>'+lc(id)+'</div><div class="tabs">'+tabs.map(t=>btn('tab:'+t,t,'',tab===t?'active':'')).join('')+'</div><section id="lesson">'+lesson()+'</section></main><aside><div class="between"><h2>Session</h2><button data-a="clock" title="Start or pause your timer" class="time">'+ic(clock.start?'Pause':'Play',16)+'<span data-clock></span></button></div>'+pair()+'<div class="actions">'+btn('log','Log attempt','Check','primary')+btn('compare','Compare',peer&&latest(id)?'Users':'LockKeyhole')+'</div><hr><section id="steps">'+(tab==='Visualise'?timeline():queue(D.days[day-1][2]))+'</section><div class="bottom">'+btn('today','Today’s questions','ListChecks')+'</div></aside>')
}
const queue=ids=>'<h3>Today’s core</h3>'+ids.map(i=>btn('q:'+i,esc(rows[i][3]),done(i)?'CircleCheck':'Circle','queue')).join('')
function table(ids){
return '<div class="table"><div class="tr th"><span>Problem</span><span>You</span><span>'+esc(peer?.name||'Partner')+'</span></div>'+ids.map(i=>'<button class="tr" data-a="q:'+i+'"><span><small>'+i+'</small>'+esc(rows[i][3])+'</span>'+status(latest(i))+(peer?status(latest(i,peer.records)):'<span class="muted">—</span>')+'</button>').join('')+'</div>'
}
function all(day){return D.days[day-1].slice(2,4).flat()}
const title=(label,t,extra='')=>'<div class="eyebrow">'+label+'</div><div class="headline"><h1>'+esc(t)+'</h1>'+extra+'</div>'
function loglist(){
return [S,peer].filter(Boolean).flatMap((u,j)=>Object.entries(u.records).flatMap(([i,ls])=>ls.map(a=>({...a,i,user:j?peer.name:me()})))).sort((a,b)=>b.time-a.time).slice(0,20).map(a=>'<button data-a="q:'+a.i+'" class="entry activity"><b>'+esc(a.user)+' · #'+a.i+'</b>'+status(a)+'<small>'+when(a.time)+'</small></button>').join('')||'<p>Your first logged attempt will appear here.</p>'
}
const families=[
['Prefix sums and hashing','Count or find subarrays with an exact condition, especially when values may be negative.','Let P[j] be the total before position j. A range [i, j) has sum k exactly when P[i] = P[j] − k. A frequency map counts starts, an earliest index gives maximum length, and a set only answers existence.','With [1, −1, 1] and k = 1, the prefix totals are 0, 1, 0, 1. The last 1 pairs with both earlier zeros. Look up before inserting the current prefix.','Start from an empty prefix. Decide if your values represent counts, positions or membership.',[560,525,974,930,523,1248,128,49]],
['Two pointers','A sorted pair, in-place partition, or a left and right boundary.','Eliminate candidates only after proving they cannot improve the answer. With sorted input, a pair sum below target rules out the whole row for that left value. When preserving relative order use a write pointer and a read pointer.','In [1,3,4,7] with target 10, 1 + 7 is too small. Move the left index and find 3 + 7.','Can you explain exactly which pairs you discard after one move?',[167,15,11,75,80,42,16,18,283,977]],
['Sliding windows','An interval expands one position at a time, and adding or removing an element updates its state cheaply.','For a longest valid range shrink until valid. For a shortest covering range shrink while still valid. For counting at most k, each valid right endpoint contributes right − left + 1. Subtract the count at k − 1 to get exactly k when the measure is integer.','For abba with no duplicates, the second b forces the left boundary past the first b. A later a must never move that boundary back.','With signed sums, shrinking can remove a negative and increase the total. Check monotonicity.',[3,438,1004,424,209,567,904,992,76,1358,713]],
['Binary search','A sorted boundary or an optimisation problem with a monotone yes or no test.','For the first true value on an inclusive interval keep an answer inside [lo,hi]. A true midpoint can remain as hi. A false midpoint makes lo = mid + 1. For a last true search use an upper midpoint and reverse the updates.','For piles [3,6] and three hours, speed 2 takes five hours, speed 3 takes three. Every faster speed works, so 3 is minimal.','What makes the low and high bounds safe? Calculate totals with a wide integer type.',[34,33,153,875,1011,1482,1283,1552,410,1870,2226]],
['Monotonic stacks and queues','The next greater or smaller item, span, or a moving maximum.','Keep unresolved indices in monotone order. A strictly greater incoming value resolves smaller items on a decreasing stack. A deque can also discard expired indices from its front. Each entry is pushed and removed at most once.','For [70,70,72] both equal temperatures remain unresolved until 72. The distances are 2 and 1.','Do equal values count? For subarray contributions, assign ties to one side only.',[496,739,503,901,402,84,907,239,85]],
['Linked lists','Rewire links, detect a cycle, or find a position relative to the tail.','Draw the smallest possible list. Save the next node before redirecting an edge. A dummy node turns deletion at the head into ordinary deletion. For cycle detection, compare node identity and reset one pointer after a meeting.','Reversing 1 → 2 → 3 starts by saving 2. Point 1 to null, move prev to 1 and curr to 2. The processed prefix stays reversed.','Trace empty lists, singletons and head deletion. If you mutate a list, explain whether it must be restored.',[206,141,142,19,234,160,92,143,24,138,25]],
['Trees and BSTs','An answer about descendants, ancestors, levels, paths or sorted keys.','Define what one recursive call returns. A branch returning to its parent cannot fork. At a node you can combine two branches for a global answer. For an ordered tree, propagate bounds from all ancestors.','For root 2 with children 1 and 3, the maximum passing sum is 6. The branch sent to a parent contributes at most 5.','An all-negative tree still needs a nonempty path. Initialise the maximum below any node value.',[104,110,543,102,199,236,98,124,230,437,863,297]],
['BFS and DFS','Grid connectivity, flood propagation, equal-cost shortest paths or reachability.','DFS explores a component. BFS processes layers of equal distance. Mark visited when enqueuing, so a node enters once. For simultaneous spread, seed every source at distance zero before the first expansion.','In a line of five cells with sources at either end the arrival times are 0, 1, 2, 1, 0. Starting each source separately repeats work.','If arriving with a different key or budget matters, a cell alone is not a complete state.',[200,994,695,542,1091,130,785,127,752,1293,2258]],
['Dependency order','You must process prerequisites before dependants or detect a directed cycle.','Count incoming edges and enqueue zero-indegree vertices. Each processed edge removes one unmet requirement. An empty queue with unfinished vertices means no legal order can finish them all.','With A → C and B → C, C starts with two requirements. Completing A alone leaves one. Completing B releases C.','Write the edge direction explicitly. Include vertices without neighbours.',[207,210,802,1462,851,2115]],
['Weighted paths and connectivity','Weighted routes, merged components, redundant edges or minimum spanning trees.','Use Dijkstra when the path cost cannot improve by extending it. The minimum pending distance settles a node. For connectivity, merge component roots by size and compress parent links. Kruskal joins components by increasing edge weight.','Edges AB=2, BC=3, AC=9 give route A–B–C of cost 5. Never finalise C when first discovering its distance 9.','An MST minimises the sum of chosen edges. It need not give shortest routes from a fixed source.',[743,1631,1514,787,684,721,1584,827,1489,1192]],
['Heaps and data streams','Top k, a running median, or merging several sorted sequences.','Retain a min-heap of the k largest values. Its top is the weakest candidate retained. Replace that value only with a stronger one. For merging, store one current head per nonempty list.','With k = 2 and stream [4,1,3,5], the retained values end at [4,5]. The second largest is 4.','State whether equal values represent distinct occurrences. Compare O(n log k) with sorting.',[215,347,703,973,692,23,295,373,767]],
['Intervals and greedy choices','Overlapping events, scheduling or selecting candidates under a constraint.','For merging, sort by start and carry the furthest end. For maximum nonoverlapping selections, finishing earliest leaves at least as much room as any other legal first choice. Justify a greedy move with an exchange argument.','Selecting [1,5] first blocks [2,3] and [3,4]. If touching is allowed, earliest finish selects both short intervals.','Decide whether touching counts as overlap before choosing strict or non-strict comparisons.',[56,57,435,452,55,45,134,406,986,1094]],
['One-dimensional and grid DP','Repeated subproblems with a small set of choices at each position.','State exactly what the table entry means. Write a recurrence with explicit base cases, then fill dependencies before dependants. Compress memory only when old entries will never be read again.','For houses [2,7,9], the running best is 2, then 7, then max(7,2+9) = 11. Taking a house skips its neighbour.','Unreachable states may require infinity or a sentinel. A zero can also mean a legitimate result.',[70,746,198,213,62,64,63,120,931,91,221]],
['Knapsack and counting','Select items to reach a target, minimise cost, or count constructions.','A descending capacity loop uses each item once. An ascending loop can reuse the current item. Putting coins outside counts combinations, while totals outside can count different orders.','For [1,2] and amount 3, combinations are 1+1+1 and 1+2. If order matters, 2+1 is a third way.','For counting, initialise ways[0] = 1. For minimum cost, initialise cost[0] = 0 instead.',[322,518,377,416,494,1049,474,279,983]],
['Sequence and interval DP','You compare prefixes, align strings or split a segment into independent parts.','For two sequences use a grid of prefix lengths. For interval DP, choose the last operation so boundaries are fixed, then try each split and combine shorter intervals. Fill from short to long.','LCS of abc and ac is ac. If matching must be contiguous, the longest common substring has length 1.','Explain the difference between taking a diagonal, skipping an index and restarting a length at zero.',[300,673,1143,72,516,115,718,97,312,1547,174]],
['Backtracking and tries','Generate arrangements, search a board or match words by shared prefix.','For backtracking choose, explore and undo. Keep a start index for combinations, a used set for permutations and a path-local visited set for board search. A trie prunes paths that cannot begin any remaining word.','For [1,1,2], skip the second 1 as a sibling of the first choice. You may still select it deeper to produce [1,1].','A prefix need not be a complete word. Restore marked cells when returning from a branch.',[78,46,39,90,47,79,51,131,208,211,212,421]],
['Implementation and design','Design an API with fast updates, lookups or eviction.','Write the invariant relating your data structures. For an LRU cache, map each key to the exact list node holding it. Hits move that node to the front. Eviction removes the tail from both structures.','Capacity two, write A then B, read A, write C. The read made A recent, so B must leave.','Dry-run repeated updates, ties and capacity one. Be precise about expected versus worst-case cost.',[155,146,460,380,381,981,432,895,1396,355]],
['Bits, strings and range queries','Bit parity, repeated prefixes, text matching or sums over changing intervals.','XOR cancels equal pairs. In string matching, retain the longest usable prefix after a mismatch. Static range sums need one prefix table. For changing values, a Fenwick tree stores sums of ranges whose lengths are low bits.','For [2,3,5], sums at prefix lengths 0 to 3 are 0,2,5,10. The inclusive range at indices 1 to 2 has total 10 − 2 = 8.','Check indexing, empty prefixes, signed shifts and overflow in products.',[136,137,260,338,28,459,1392,303,304,307,493]]
]
const rehearsals=[
['Amazon',[1358,230,1376,827,901,956],[0,1,2],'Find the shortest product-ID window containing at least k distinct values. Return both indices, breaking ties by earliest start. Then explain a time you missed a deadline.'],
['PlaySimple',[75,155,496,124,146,72],[3,4,5],'Implement a leaderboard with updates, reset and top k. Explain the cost when reads outnumber writes. Then handle duplicate minima in a stack.'],
['MoveInSync',[322,518,124,207,76,1130],[6,7],'Compare minimum coins with counting combinations. Follow up with a booking schema and a transaction that prevents two users taking the same seat.'],
['Fidelity Investments',[20,46,47,268,125,167],[8,9,10],'Generate unique permutations of AAB. Then write a LEFT JOIN that includes students who have never borrowed a book. Explain why COUNT(book.id) matters.'],
['Uber',[542,1631,2258,1489,91,639],[11,12,13],'Explain how to calculate hazard arrival times, check a candidate delay and find the latest safe departure. What changes if a tie at the destination is safe?']
]
function library(){
return title('Study library','Patterns & interviews')+'<p>Pick a pattern to practise its decision rule, or rehearse one of your target companies.</p><div class="switches">'+btn('patterns','Patterns','Layers',mode==='patterns'?'primary':'btn')+btn('companies','Companies','Users',mode==='companies'?'primary':'btn')+'</div>'+(mode==='patterns'?families.map(([name,cue,rule,ex,test,ids])=>'<details class="block"><summary>'+name+'</summary><div class="chapter"><h3>When it fits</h3><p>'+cue+'</p><h3>How to reason</h3><p>'+rule+'</p><blockquote>'+ex+'</blockquote><h3>Test yourself</h3><p>'+test+'</p>'+table(ids)+'</div></details>').join(''):'<p>These are practice adaptations of candidate reports from different years and campuses. They do not predict a recruiting round.</p>'+rehearsals.map(([name,ids,refs,task])=>'<details class="block"><summary>'+name+'</summary><div class="chapter"><h3>Rehearsal</h3><p>'+task+'</p>'+table(ids)+'<h3>Reported interviews</h3>'+refs.map(r=>'<p><a target="_blank" rel="noopener" href="'+esc(D.refs[r][1])+'">'+esc(D.refs[r][0])+'</a></p>').join('')+'</div></details>').join(''))
}
let mode='patterns'

function sanitise(raw){
 const obj=raw.state||raw
 if(!obj||!obj.records||Array.isArray(obj.records)||typeof obj.records!=='object')throw Error('Select a Tandem progress JSON file.')
 const good=(v,max=20000)=>String(v??'').slice(0,max)
 const result={day:Number.isInteger(obj.day)&&obj.day>=1&&obj.day<=90?obj.day:1,records:{},az:{},notes:{},mocks:{},chat:S.chat||[],baseline:Number.isInteger(obj.baseline)?Math.min(10000,Math.max(0,obj.baseline)):0}
 for(let [i,entries] of Object.entries(obj.records)){
  if(!/^\d+$/.test(i)||!rows[i]||!Array.isArray(entries)||!entries.length)continue
  result.records[i]=entries.map(e=>{
   if(!['Old','Solo','Stuck','Helped'].includes(e.result)||!Number.isFinite(e.time)||!Number.isFinite(e.due)||!Number.isFinite(e.seconds))throw Error('This file contains an invalid attempt.')
   return {result:e.result,time:e.time,due:e.due,gap:Number(e.gap)||1,hints:Number(e.hints)||0,seconds:Math.max(0,Math.floor(e.seconds)),approach:good(e.approach),cpp:good(e.cpp)}
  })
 }
 for(let [i,n] of Object.entries(obj.notes||{}))if(/^\d+$/.test(i)&&rows[i])result.notes[i]=good(n,60000)
 for(let [i,n] of Object.entries(obj.az||{}))if(/^\d+$/.test(i)&&D.az[i]&&Number.isInteger(n))result.az[i]=Math.max(0,Math.min(n,D.az[i][1]))
 for(let [i,m] of Object.entries(obj.mocks||{}))if(/^\d+$/.test(i)&&D.days[i-1]?.[2].length===2&&Array.isArray(m.scores)&&m.scores.length===2&&m.scores.every(n=>/^[0-5]$/.test(String(n))))result.mocks[i]={scores:m.scores.map(Number),score:m.scores.map(Number).reduce((a,b)=>a+b,0)}
 return result
}
function statSummary(){
 const entries=Object.entries(S.records)
 let fresh=entries.filter(([i,v])=>rows[i]?.[1]!=='Review'&&!v.some(a=>a.result==='Old')&&v.some(a=>['Solo','Helped'].includes(a.result))).length
 let all=entries.flatMap(([i,v])=>v),uniqueDays=new Set(all.map(a=>new Date(a.time).toDateString()))
 const card=(label,v)=>'<div><small>'+label+'</small><strong>'+v+'</strong></div>'
 return '<div class="summary">'+card('New solves',fresh)+card('Total with baseline',fresh+(S.baseline||0))+card('Solo attempts',all.filter(a=>a.result==='Solo').length)+card('Active days',uniqueDays.size)+'</div><p class="muted">Set your starting LeetCode count in Settings. Earlier solves and review rows are excluded from new solves. Counts use your own logs.</p>'
}
function important(){
 const pending=Object.keys(S.records).filter(i=>['Helped','Stuck'].includes(latest(i)?.result)).sort((a,b)=>latest(a).due-latest(b).due)
 return pending.length?'<h3>Revisit these patterns</h3>'+pending.slice(0,6).map(i=>btn('q:'+i,esc(L[i]?.[9]||rows[i][4])+'<small>#'+i+' · '+esc(latest(i).result)+'</small>','','maprow')).join(''):''
}
function profile(){
 popup('Profile & data',field('Display name','<input id="name" value="'+esc(U.name)+'" maxlength="26">')+field('Starting LeetCode count','<input type="number" min="0" max="10000" id="baseCount" value="'+(S.baseline??0)+'">')+btn('rename','Save profile','Check','primary')+'<hr><p>Export a personal backup including private notes and code. Chat stays in the room.</p>'+btn('export','Export JSON','Download')+field('Restore a progress backup','<input id="backup" type="file" accept=".json,application/json">')+btn('restore','Import selected file','History')+'<p class="muted">Restoring replaces your study data after confirmation. Export a copy first.</p><p>Replace your recovery code and sign out other devices if it may have been exposed.</p>'+btn('rotateRecovery','Replace recovery code','LockKeyhole')+'<button type="button" class="btn" id="logout">Sign out</button>')
}
function pageBody(){
if(page==='library')return library()
let [n,t,core,extra,tip]=D.days[day-1]
if(page==='today')return title('Day '+day+' of 90',t,btn('map','Change day','CalendarDays'))+'<p>'+esc(tip)+'</p><h3>Core · '+core.filter(done).length+' / '+core.length+'</h3>'+table(core)+(extra.length?'<h3>Optional</h3>'+table(extra):'')+'<h3>Recent activity</h3>'+loglist()
if(page==='map')return title('90-day study plan','Roadmap',btn('today','Current day','CalendarDays'))+D.groups.map(([a,b,name])=>'<details class="block" '+(day>=a&&day<=b?'open':'')+'><summary><small>'+String(a).padStart(2,'0')+' – '+b+'</small>'+name+'</summary>'+D.days.slice(a-1,b).map(([j,x,c])=>'<button data-a="day:'+j+'" class="maprow '+(day===j?'selected':'')+'"><small>Day '+j+'</small>'+x+'<span>'+c.filter(done).length+' / '+c.length+'</span></button>').join('')+'</details>').join('')
if(page==='bank')return title('515 questions','Problem bank')+'<div class="tools"><input type="search" id="find" placeholder="Find by title, LC number or pattern" value="'+esc(search)+'"><select id="filter">'+['All','Core','Stretch','Swap','Review','With lesson','Unsolved'].map(x=>'<option '+(x===filter?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div id="results">'+results()+'</div>'
if(page==='review')return title('Spaced repetition','Review')+'<p>Retry stuck questions tomorrow, helped solves in 3 days and solo solves in 7. Successful retries move to 21 and then 45 days.</p><h3>Due now</h3>'+(due().length?table(due()):'<p>Nothing due yet.</p>')+'<h3>Upcoming</h3>'+Object.keys(S.records).filter(i=>latest(i).due>Date.now()).sort((a,b)=>latest(a).due-latest(b).due).map(i=>btn('q:'+i,esc(rows[i][3])+'<small>'+when(latest(i).due)+'</small>','','maprow')).join('')
if(page==='mock')return title('17 timed pairs','Blind mocks')+'<p>Use fresh questions. Give each solution one point each for approach, correct code, speed, testing and complexity.</p>'+D.days.filter(d=>d[2].length===2).map(([j,t,c,e,f])=>'<div class="mock"><b>Day '+j+'</b><div>'+c.map(i=>'<a href="'+link(i)+'" target="_blank" rel="noopener">#'+i+' '+ic('ExternalLink',14)+'</a>').join('')+'</div><small>'+(parseInt(f)||70)+' min</small><span>'+esc(S.mocks[j]?.score??'—')+' / 10</span>'+btn('mock:'+j,S.mocks[j]?.start?'Resume':'Open','Timer')+'</div>').join('')
if(page==='room')return title('Private room','Together',btn('invite',peer?'Manage room':'Invite partner','Users'))+(peer?'<p>'+esc(me())+' and '+esc(peer.name)+' · '+(peer.online?'Both online':'Partner offline')+'</p>':'<p>Share a single-use invite code to see each other’s work here.</p>')+'<h3>Today · Day '+day+'</h3>'+table(all(day))+(peer?'<h3>Discussion</h3><div class="tools"><input id="message" placeholder="Ask a question or share a tip" maxlength="500">'+btn('send','Send','Send','primary')+'</div>'+[...S.chat.filter(m=>m.room===U.room).map(m=>({...m,n:me()})),...peer.chat.map(m=>({...m,n:peer.name}))].sort((a,b)=>b.t-a.t).map(m=>'<div class="entry"><b>'+esc(m.n)+'</b> <small>'+when(m.t)+'</small><p>'+esc(m.text)+'</p></div>').join(''):'')+'<h3>Activity</h3>'+loglist()
if(page==='stats')return title('Your progress','Insights',btn('export','Export JSON','Download'))+statSummary()+important()+'<p>'+mycount()+' questions completed in Tandem · '+due().length+' due for review</p>'+D.groups.map(([a,b,g])=>{let ids=D.days.slice(a-1,b).flatMap(d=>d[2]);return '<div class="metric"><span>'+g+'</span><progress value="'+ids.filter(done).length+'" max="'+ids.length+'"></progress><b>'+ids.filter(done).length+' / '+ids.length+'</b></div>'}).join('')+'<h2>Striver A2Z</h2><p>Enter the item count you’ve completed on the <a href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" target="_blank" rel="noopener">original sheet</a>.</p>'+D.az.map(([name,n,d,tip],j)=>'<label class="metric"><span>'+name+'<small>'+tip+'</small></span><input data-az="'+j+'" type="number" value="'+(S.az[j]||0)+'" min="0" max="'+n+'"> / '+n+'</label>').join('')
}
function results(){let ids=D.bank.filter(([d,k,i,t,p])=>([i,t,p,L[i]?.[9]].join(' ').toLowerCase().includes(search.toLowerCase()))&&(!filter||filter==='All'||k===filter||filter==='With lesson'&&L[i]||filter==='Unsolved'&&!done(i))).map(x=>x[2]);return ids.length?table(ids):'<p>No problems match.</p>'}
function render(){if(page==='desk')desk();else shell('<main class="wide">'+pageBody()+'</main>')}

function stop(){clearInterval(playing);playing=null}
function goto(p){stop();page=p;document.body.classList.remove('focus');render();window.scrollTo(0,0)}
function updateStep(i){step=i;if(!examples[id]){const stageEl=$('.stage');$('#lesson').innerHTML=stage();$('#steps').innerHTML=timeline();return}let target=$('.stage'),old=target.querySelector('.bracket').getBoundingClientRect(),html=document.createElement('div');html.innerHTML=stage()
for(let selector of ['.tiles','.equation','.controls','.explain'])$(selector).replaceWith(html.querySelector(selector))
$('#steps').innerHTML=timeline()
let el=$('.bracket'),now=el.getBoundingClientRect()
if(now.width>0&&!matchMedia('(prefers-reduced-motion:reduce)').matches)el.animate([{transform:'translateX('+(old.x-now.x)+'px) scaleX('+old.width/now.width+')',transformOrigin:'left'},{transform:'none',transformOrigin:'left'}],{duration:280,easing:'ease-out'})
}
async function encryptedUpdate(vault=U.vault,state=S,name=U.name){
 const version=U.version+1
 const [encrypted,shared]=await Promise.all([encryptPrivate(vault,profileId,version,name,state),encryptShared(U.pairError?null:activePair(vault,U.pairTag),profileId,version,name,state,U.room)])
 return {version:U.version,pairTag:U.pairTag,state:encrypted,shared}
}
const draftKey=storageKey('pending-draft'),flightKey=storageKey('pending-flight'),conflictKey=storageKey('sync-conflict'),draftContext='tandem:pending:'+profileId
let draftWrite=0,refreshAfterSave=false
const saveQueue=createSaveQueue({
 prepare:async item=>({op:'save',...await encryptedUpdate(U.vault,item.state,item.name)}),
 send:api,
 onDraft(item){
 const revision=++draftWrite,draft={sequence:item.sequence,baseVersion:U.version,pairTag:U.pairTag,name:item.name,state:item.state}
 seal(U.vault.dataKey,draft,draftContext).then(value=>{if(revision===draftWrite&&saveQueue.status().dirty)sessionStorage.setItem(draftKey,value)}).catch(()=>{})
 },
 onFlight(item){try{sessionStorage.setItem(flightKey,JSON.stringify({sequence:item.sequence,version:item.payload.version,pairTag:item.payload.pairTag,state:item.payload.state}))}catch{}},
 onCommit(result,item){U.version=result.version;U.syncToken=null;if(item.message)toast(item.message)},
 onIdle(){draftWrite++;sessionStorage.removeItem(draftKey);sessionStorage.removeItem(flightKey);sessionStorage.removeItem(conflictKey);if(refreshAfterSave){refreshAfterSave=false;setTimeout(()=>refresh().catch(()=>{}),0)}},
 onStatus(status){
 const indicator=$('#sync-status');indicator.hidden=!status.dirty&&!status.error;indicator.dataset.error=String(!!status.error)
 indicator.textContent=status.blocked?'Sync conflict · review':status.error?'Unsynced · retry':'Saving…'
 if(status.blocked&&![401,403].includes(status.error?.status))sessionStorage.setItem(conflictKey,'1')
 }
})
function queueSave(message='Saved',refreshAfter=false){refreshAfterSave||=refreshAfter;saveQueue.enqueue({name:U.name,state:structuredClone(S),message})}
function flushSaves(){return saveQueue.flush()}
waitBeforeLogout(flushSaves)
window.addEventListener('online',()=>saveQueue.flush().catch(()=>{}))
window.addEventListener('beforeunload',e=>{if(saveQueue.status().dirty){e.preventDefault();e.returnValue=''}})
async function restorePending(){
 const encrypted=sessionStorage.getItem(draftKey),storedFlight=sessionStorage.getItem(flightKey)
 if(!encrypted&&!storedFlight)return
 try{
 const flight=storedFlight?JSON.parse(storedFlight):null
 const accepted=flight&&initial.version===flight.version+1&&initial.state===flight.state&&initial.pairTag===flight.pairTag
 let draft=encrypted?await unseal(U.vault.dataKey,encrypted,draftContext):null
 if(flight&&!accepted&&(!draft||flight.sequence>draft.sequence))draft={...await decryptPrivate(U.vault,profileId,flight.version+1,flight.state),baseVersion:flight.version,pairTag:flight.pairTag,sequence:flight.sequence}
 if(!draft||(accepted&&draft.sequence<=flight.sequence)){sessionStorage.removeItem(draftKey);sessionStorage.removeItem(flightKey);sessionStorage.removeItem(conflictKey);return}
 saveQueue.resumeSequence(Math.max(draft.sequence||0,flight?.sequence||0))
 const compatible=draft.pairTag===U.pairTag&&(draft.baseVersion===U.version||(flight&&flight.pairTag===U.pairTag&&flight.sequence<=draft.sequence&&(accepted||flight.version===U.version)))&&!sessionStorage.getItem(conflictKey)
 S={records:{},notes:{},chat:[],az:{},mocks:{},...draft.state};U.name=draft.name;day=S.day||1
 queueSave('Recovered progress saved')
 if(!compatible)saveQueue.block(Error('A different device saved changes. Export your unsynced draft before discarding it.'))
 }catch{saveQueue.block(Error('The pending draft cannot be opened with this recovery key.'))}
}
async function refresh(body,force=false){
if(!body&&(saving||saveQueue.status().dirty))return
let raw=await api(body,body?undefined:U.syncToken)
if(raw.unchanged||saving||saveQueue.status().dirty||raw.version<U.version)return
let v=await decryptSnapshot(wrap,raw,U)
if(saving||saveQueue.status().dirty||v.version<U.version)return
let old=JSON.stringify(peer),changed=v.version>U.version
const roomChanged=v.peerPublic!==U.peerPublic||v.pairTag!==U.pairTag||v.handshake?.confirmed!==U.handshake?.confirmed||v.hasInvite!==U.hasInvite||v.pairError!==U.pairError
if((changed||old!==JSON.stringify(v.partner))&&!body&&!force&&(modal.open||document.activeElement?.matches('input,textarea,select')||playing))return
if(changed){S={records:{},notes:{},chat:[],az:{},mocks:{},...v.state};day=S.day||1}
U=v;peer=v.partner
if((changed||roomChanged||old!==JSON.stringify(peer))&&!modal.open&&!document.activeElement.matches('input,textarea,select')&&!playing)render()
}
let checking=false
async function poll(){if(document.hidden||checking||saving||saveQueue.status().dirty)return;checking=true;try{await refresh()}catch{}finally{checking=false}}
setInterval(poll,12000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
function roomDialog(){
 const leave=btn('leave','Leave room','Users')
 if(U.pairError)return popup('Verify your partner','<p>'+esc(U.pairError)+'</p>'+leave)
 if(peer)return popup('Private study room','<p>Connected to '+esc(peer.name)+'. Leaving keeps each person’s own attempts and notes.</p>'+leave)
 if(U.handshake){
 const check=btn('checkPair','Check connection','RotateCcw')
 if(U.handshake.confirmed)return popup('Waiting for your partner','<p>You verified your partner. Ask them to verify their safety code too.</p>'+check+leave)
 return popup('Verify your partner','<p>Compare this safety code with your partner directly. Enter the code shown on their device to unlock shared progress.</p><div class="safety-code">'+esc(U.handshake.safety)+'</div>'+field('Safety code from your partner','<input id="partnerSafety" placeholder="0000-0000-0000-0000" autocomplete="off" spellcheck="false">')+btn('confirmPair','Verify and connect','LockKeyhole','primary')+check+leave)
 }
 const code=inviteCode()
 return popup('Private study room','<p>Share a six-character invitation. It expires in 30 minutes and works once.</p>'+field('Your name','<input id="name" maxlength="26" value="'+esc(U.name==='Learner'?'':U.name)+'" placeholder="Enter a display name">')+(code?'<div class="tools"><input class="short-code" readonly value="'+esc(code)+'">'+btn('copy','Copy code','Copy')+'</div>'+btn('checkPair','Check for partner','RotateCcw'):'')+btn('new',U.hasInvite?'Replace code':'Create code','Link','primary')+'<hr>'+field('Partner’s invite code','<input id="code" placeholder="ABC234" autocomplete="off" spellcheck="false">')+btn('join','Join room','Users'))
}
async function pairRoom(action,code){
 let invitation
 if(action==='new')invitation=await shortInvitation()
 else if(/^TI2-/i.test(code.trim()))invitation=await inviteMaterial(code)
 else {const short=normaliseShort(code);invitation=await shortJoin(short,await api({op:'lookupInvite',code:short}))}
 const vault={...U.vault,pairing:invitation.pairing}
 const pair=invitation.pairing,payload={version:U.version,pairTag:U.pairTag,vault:await lockVault(wrap,profileId,vault)}
 if(pair.mode==='short')Object.assign(payload,{op:action==='join'?'joinShort':'inviteShort',code:invitation.code,tag:pair.tag,publicKey:pair.publicKey,expectedPeer:pair.expectedPeer})
 else Object.assign(payload,{op:'join',inviteProof:invitation.proof,shared:await encryptShared(pair,profileId,U.version,U.name,S,null)})
 await refresh(payload,true)
}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch{popup('Copy text','<textarea readonly rows="6">'+esc(t)+'</textarea>')}}
let mockInt
function showMock(j){
let [,,c,,f]=D.days[j-1],v=S.mocks[j]||{}
popup('Day '+j+' mock','<h2 id="remain"></h2><p>Use the two questions below. Give each one a score out of five.</p>'+c.map((i,h)=>'<div class="tools"><a href="'+link(i)+'" target="_blank" rel="noopener">Problem '+(h+1)+' · #'+i+'</a><input aria-label="Score '+(h+1)+'" type="number" id="s'+h+'" min="0" max="5" value="'+(v.scores?.[h]??'')+'"></div>').join('')+(v.start?'':btn('begin:'+j,'Start timer','Play'))+btn('finish:'+j,'Save score','Check','primary'))
clearInterval(mockInt);function show(){if(!$('#remain'))return clearInterval(mockInt);$('#remain').textContent=fmt(Math.max(0,(parseInt(f)||70)*60-(v.start?Math.floor((Date.now()-v.start)/1000):0)))}show();mockInt=setInterval(show,1000)}
async function act(action){
let [a,val]=action.split(':'),j=Number(val)
if(a==='patterns'||a==='companies'){mode=a;return render()}
if(a==='close')return modal.close()
if(a==='focus')return document.body.classList.toggle('focus')
if(a==='mock'&&j)return showMock(j)
if(a==='begin'){S.mocks[j]={start:Date.now()};queueSave('Timer started');return showMock(j)}
if(a==='finish'){let scores=[$('#s0').value,$('#s1').value];if(scores.some(v=>!/^[0-5]$/.test(v)))throw Error('Enter both scores from 0 to 5.');S.mocks[j]={scores,score:+scores[0]+ +scores[1]};queueSave();modal.close();return render()}
if(routes.some(r=>r[0]===a))return goto(a)
if(a==='search'){search='';filter='';goto('bank');return $('#find').focus()}
if(a==='q'){if(!rows[j])return;pause();id=j;sessionStorage[storageKey('last')]=id;clock=JSON.parse(sessionStorage[storageKey('clock'+id)]||'{}');step=0;custom={};hint=clock.hint||0;tab='Practice';return goto('desk')}
if(a==='day'){day=j;S.day=j;queueSave('Day '+j+' selected');return goto('today')}
if(a==='tab'){stop();tab=val;if(tab==='Hints')hint=Math.max(hint,1);if(tab==='Visualise')hint=Math.max(hint,2);if(tab==='C++'||tab==='Lesson')hint=3;clock.hint=hint;sessionStorage[storageKey('clock'+id)]=JSON.stringify(clock);return desk()}
if(a==='hinglish'){hint=2;clock.hint=2;sessionStorage[storageKey('clock'+id)]=JSON.stringify(clock);return desk()}
if(a==='copycode')return copy(L[id][4])
if(a==='note'){S.notes[id]=$('#note').value;queueSave('Private note saved');delete drafts[id];return}
if(a==='clock'){if(clock.start)pause();else{clock.start=Date.now();sessionStorage[storageKey('clock'+id)]=JSON.stringify(clock)}$('.time').innerHTML=ic(clock.start?'Pause':'Play',16)+'<span data-clock></span>';tick();return}
if(a==='play'){
if(playing){stop();return updateStep(step)}
let n=model().steps.length;if(step>=n-1)step=0
playing=setInterval(()=>{let next=step+1;if(next>=n-1)stop();updateStep(Math.min(next,n-1))},(examples[id]?2000:4500)/speed);return updateStep(step)}
if(a==='speed'){speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;if(playing){stop();return act('play')}return updateStep(step)}
if(['prev','next','step','reset'].includes(a)){stop();if(a==='reset')delete custom[id];return updateStep(a==='prev'?Math.max(0,step-1):a==='next'?Math.min(step+1,model().steps.length-1):j||0)}
if(a==='input'){stop();let [raw,k]=custom[id]||examples[id];return popup('Try another input',field([3,20].includes(id)?'Enter text without commas':id===205?'Two strings, separated by a comma':id===290?'Pattern, then space-separated words':'Comma-separated values','<input id="raw" value="'+esc(raw)+'">')+(param()?field(examples[id]?.[4]||'k','<input type="number" id="k" value="'+k+'">'):'')+btn('apply','Run example','Play','primary'))}
if(a==='apply'){let input=[$('#raw').value,Number($('#k')?.value||0)];trace(id,...input);custom[id]=input;step=0;modal.close();return desk()}
if(a==='log'){
pause();stop();tick();$('.time').innerHTML=ic('Play',16)+'<span data-clock>'+fmt(elapsed())+'</span>'
return popup('Log attempt · #'+id,field('Result','<select id="result">'+['Solo','Helped','Stuck','Old'].map(x=>'<option '+(x===(hint?'Helped':'Solo')?'selected':'')+'>'+x+'</option>').join('')+'</select>')+field('Time in minutes','<input id="minutes" type="number" min="0" max="1440" step="any" value="'+(elapsed()/60).toFixed(2)+'">')+field('Approach or mistake','<textarea id="approach" rows="3" placeholder="What did you try?"></textarea>')+field('C++ code (optional)','<textarea id="cpp" rows="4" maxlength="16000"></textarea>')+'<p class="muted">Your partner can read your approach and code after logging their own attempt. Private notes stay separate.</p>'+btn('record','Save attempt','Check','primary'))}
if(a==='record'){
let result=$('#result').value,time=Date.now(),m=Number($('#minutes').value)
if(!Number.isFinite(m)||m<0||m>1440)throw Error('Check your minutes.')
let gap=result==='Stuck'?1:result==='Helped'?3:latest(id)?.gap>=21?45:latest(id)?.gap>=7?21:7
let arr=S.records[id]??=[];arr.push({result,time,gap,due:time+gap*86400000,seconds:Math.round(m*60),hints:hint,approach:$('#approach').value,cpp:$('#cpp').value})
queueSave('Logged · review in '+gap+' days',true)
clock={};pause();hint=0;modal.close();return desk()}
if(a==='compare'){if(!peer)return roomDialog()
return popup('Compare · #'+id,'<h3>Your attempts</h3>'+history(id)+'<h3>'+esc(peer.name)+'</h3>'+(latest(id)?history(id,peer.records):'<p>Log your attempt first to reveal their approach.</p>'))}
if(a==='invite'){roomDialog();poll();return}
if(a==='copy')return copy(inviteCode())
if(a==='checkPair'){await refresh(undefined,true);return roomDialog()}
if(a==='confirmPair'){
 await flushSaves()
 const handshake=U.handshake
 const entered=$('#partnerSafety').value.replace(/[^a-fA-F0-9]/g,'').toUpperCase()
 if(!handshake||entered!==handshake.safety.replaceAll('-',''))throw Error('Safety codes do not match. Check with your partner before continuing.')
 const vault={...U.vault,pairing:{...U.vault.pairing,key:handshake.key,peerPublic:handshake.peerPublic,confirmed:true}}
 await refresh({op:'confirmPair',peerPublic:handshake.peerPublic,vault:await lockVault(wrap,profileId,vault),...await encryptedUpdate(vault)},true)
 render();return roomDialog()
}
if(a==='new'||a==='join'||a==='rename'){
let name=$('#name').value.trim(),code=$('#code')?.value;if(!name)throw Error('Enter your name first.')
if(a==='rename'){let b=Number($('#baseCount').value);if(!Number.isInteger(b)||b<0||b>10000)throw Error('Use a whole number from 0 to 10,000.');S.baseline=b}
if(a==='rename'||U.name!==name){U.name=name;queueSave(a==='rename'?'Profile saved':'')}
if(a==='new'||a==='join'){await flushSaves();await pairRoom(a,code);render();return roomDialog()}modal.close();return render()}
if(a==='leave'){if(!confirm('Disconnect both study partners?'))return;await flushSaves();await refresh({op:'leave',version:U.version,pairTag:U.pairTag});modal.close();return render()}
if(a==='send'){let text=$('#message').value.trim();if(!text)return;S.chat.push({t:Date.now(),text,room:U.room});queueSave('Sent');return render()}
if(a==='settings')return profile()
if(a==='rotateRecovery'){pendingRecovery=await recoveryMaterial();return popup('Save your new recovery code','<p>Save this code privately before activating it. Activation replaces your current recovery code and signs out other devices.</p><textarea id="newRecovery" readonly rows="3">'+esc(pendingRecovery.code)+'</textarea><div class="recovery-actions">'+btn('copyRecovery','Copy code','Copy')+btn('downloadRecovery','Download .txt','Download')+'</div><p><label><input type="checkbox" id="savedRecovery"> I have saved the new code.</label></p>'+btn('activateRecovery','Activate recovery code','LockKeyhole','primary'))}
if(a==='copyRecovery')return copy($('#newRecovery').value)
if(a==='downloadRecovery'&&pendingRecovery)return downloadRecovery(pendingRecovery.code)
if(a==='activateRecovery'){
 if(!pendingRecovery||!$('#savedRecovery').checked)throw Error('Save your new recovery code first.')
 await flushSaves()
 if(saving)throw Error('Save in progress. Try again.')
 saving=true
 try{
 const material=pendingRecovery,vault={...U.vault,dataKey:randomKey()}
 const r=await api({op:'rotateRecovery',proof:material.proof,vault:await lockVault(material.wrap,profileId,vault),...await encryptedUpdate(vault)})
 wrap=material.wrap;rememberWrap(profileId,wrap);U.vault=vault;U.version=r.version;pendingRecovery=null;modal.close();toast('Recovery code replaced')
 }finally{saving=false}
 return
}
if(a==='restore'){
 const file=$('#backup').files[0]
 if(!file||file.size>1300000)throw Error('Choose a JSON backup smaller than 1.3 MB.')
 const incoming=sanitise(JSON.parse(await file.text()))
 if(!confirm('Replace your progress with this backup of '+Object.keys(incoming.records).length+' questions? Your room connection is preserved.'))return
 S=incoming;queueSave('Progress restored')
 day=S.day;modal.close();return goto('today')
}
if(a==='export'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,chat:[]},null,2)],{type:'application/json'}));a.download='tandem-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
if(a==='syncStatus'){
 const status=saveQueue.status()
 return popup('Sync status','<p>'+esc(status.error?.message||'Your changes are being saved securely in the background.')+'</p>'+(status.blocked?'':btn('retrySync','Retry now','RotateCcw'))+btn('exportPending','Download local draft','Download')+(status.blocked?btn('discardSync','Discard unsynced draft','X') : ''))
}
if(a==='exportPending'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));link.download='tandem-unsynced-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return}
if(a==='retrySync'){await flushSaves();modal.close();return toast('All changes saved')}
if(a==='discardSync'){if(confirm('Discard the unsynced changes on this device?')){saveQueue.discard();location.reload()}return}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!b||b.disabled)return;b.disabled=true;act(b.dataset.a).catch(e=>{if(modal.open){modal.querySelector('.error')?.remove();modal.insertAdjacentHTML('beforeend','<p class="error">'+esc(e.message)+'</p>')}else toast(e.message)}).finally(()=>b.disabled=false)})
document.addEventListener('input',e=>{if(e.target.id==='note')drafts[id]=e.target.value;if(e.target.id==='find'||e.target.id==='filter'){search=$('#find').value;filter=$('#filter').value;$('#results').innerHTML=results()}if(e.target.id==='step'){stop();step=Number(e.target.value);if(!examples[id]){const t=document.createElement('div');t.innerHTML=stage();for(let s of ['.walkbody','.explain'])$(s).replaceWith(t.querySelector(s));$('#steps').innerHTML=timeline();$('.controls span').textContent='Step '+(step+1)+' / '+model().steps.length;$('.controls [data-a="play"]').innerHTML=ic('Play');return}$('#steps').innerHTML=timeline();let tmp=document.createElement('div');tmp.innerHTML=stage();for(let s of ['.tiles','.equation','.explain'])$(s).replaceWith(tmp.querySelector(s));$('#step').style.setProperty('--pct',step*100/(Number($('#step').max)||1)+'%');$('.controls span').textContent='Step '+(step+1)+' / '+model().steps.length;$('.controls [data-a="play"]').innerHTML=ic('Play')}})
document.addEventListener('change',e=>{if(e.target.dataset.az){S.az[e.target.dataset.az]=Math.min(Number(e.target.max),Math.max(0,Math.floor(Number(e.target.value))));e.target.value=S.az[e.target.dataset.az];queueSave()}})
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('focus');if((e.ctrlKey||e.metaKey)&&e.key==='k'&&!modal.open){e.preventDefault();act('search')}})
await restorePending()
render()
if(U.handshake&&!U.handshake.confirmed)roomDialog()
