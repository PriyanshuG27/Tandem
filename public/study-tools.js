const dayMs=86400000
export const weekDays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const solved=a=>a?.result==='Solo'||a?.result==='Helped'
const validAttempt=a=>a&&Number.isFinite(a.time)&&Number.isFinite(a.seconds)&&['Solo','Helped','Stuck','Old'].includes(a.result)
export const localDay=(time=Date.now())=>{
 const d=new Date(time)
 return Number.isFinite(d.getTime())?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):''
}
const dayDate=key=>new Date(key+'T12:00:00')
export function shiftDay(key,delta){const value=dayDate(key);value.setDate(value.getDate()+delta);return localDay(value)}
export function monday(key=localDay()){return shiftDay(key,-((dayDate(key).getDay()+6)%7))}
export function attempts(records={}){
 return Object.entries(records||{}).flatMap(([id,list])=>Array.isArray(list)?list.filter(validAttempt).map(a=>({id:Number(id),...a})):[])
}
export function activityByDay(records){
 const grouped={}
 for(const attempt of attempts(records)){
 if(attempt.result==='Old')continue
 const key=localDay(attempt.time)
 if(!key)continue
 const bucket=grouped[key]??={attempts:0,seconds:0,solved:new Set(),ids:new Set()}
 bucket.attempts++;bucket.seconds+=attempt.seconds;bucket.ids.add(attempt.id);if(solved(attempt))bucket.solved.add(attempt.id)
 }
 return grouped
}
export function streak(days,today=localDay()){
 const active=key=>!!days[key]
 let cursor=active(today)?today:shiftDay(today,-1),current=0
 while(active(cursor)){current++;cursor=shiftDay(cursor,-1)}
 let longest=0,run=0,previous=''
 for(const key of Object.keys(days).sort()){
 run=previous&&shiftDay(previous,1)===key?run+1:1;longest=Math.max(longest,run);previous=key
 }
 return {current,longest}
}
export function pairStreak(first,second,today=localDay()){
 return streak(Object.fromEntries(Object.keys(first).filter(key=>second[key]).map(key=>[key,true])),today)
}
export function heatmap(first,second={},today=localDay(),weeks=53){
 const start=shiftDay(monday(today),-(weeks-1)*7)
 return Array.from({length:weeks},(_,week)=>Array.from({length:7},(_,day)=>{
 const key=shiftDay(start,week*7+day)
 return {key,future:key>today,own:first[key]?.attempts||0,peer:second[key]?.attempts||0}
 }))
}
export function weeklyStats(records,now=Date.now(),offset=0){
 const start=shiftDay(monday(localDay(now)),offset*7),end=shiftDay(start,7)
 const list=attempts(records).filter(a=>a.result!=='Old'&&localDay(a.time)>=start&&localDay(a.time)<end)
 const successes=new Set(list.filter(solved).map(a=>a.id))
 return {start,end,solves:successes.size,attempts:list.length,minutes:Math.round(list.reduce((n,a)=>n+a.seconds,0)/60),active:new Set(list.map(a=>localDay(a.time))).size,solo:list.filter(a=>a.result==='Solo').length,helped:list.filter(a=>a.result==='Helped').length,stuck:list.filter(a=>a.result==='Stuck').length,ids:[...successes]}
}
export function topicFor(row,lesson){
 let pattern=row?.[4]||''
 if(/mock|rehearsal|final interview|mixed/i.test(pattern))pattern=(typeof lesson==='string'?lesson:lesson?.[9])||pattern
 const rules=[
 [/window/i,'Sliding windows'],[/prefix|hash|frequenc|remainder|signature|mapping/i,'Prefix sums & hashing'],
 [/trie/i,'Tries'],[/backtrack|permutation|duplicate choices|partitioning|subset enumeration/i,'Backtracking'],
 [/shortest|graph|union.find|component|connectivity|colour|cycle.*order|directed|grid (search|bfs|dfs|spread)|bridges|dependency|minimum spanning|MST/i,'Graphs'],
 [/BST|binary tree|tree (level|view|reconstruction|recursion|path)|traversal|path aggregate|distance and depth/i,'Trees & BST'],
 [/state.machine|knapsack|subset and sign|unlimited choices|DP|sequence alignment|palindrome|interval decision|sequences/i,'Dynamic programming'],
 [/linked list|list rewiring|list arithmetic|copying/i,'Linked lists'],[/heap|merging sorted|selection/i,'Heaps'],
 [/stack|monotonic/i,'Stacks & queues'],[/binary search|search boundaries|search on an answer|rotation.*search|matrix search/i,'Binary search'],
 [/greedy|interval/i,'Greedy & intervals'],[/two pointer|partition|array|matrix/i,'Arrays & two pointers'],
 [/bit|xor/i,'Bit manipulation'],[/string|matching|substring/i,'Strings'],[/sort|inversion/i,'Sorting'],
 [/range|fenwick|segment/i,'Range queries'],[/math|power|root|divisor/i,'Maths'],[/cache|design/i,'Design']
 ]
 return rules.find(([patternRule])=>patternRule.test(pattern))?.[1]||'Mixed practice'
}
export function weaknesses(records,topics,now=Date.now(),includeReview=true){
 const groups={}
 for(const [id,list] of Object.entries(records||{})){
 const relevant=Array.isArray(list)?list.filter(a=>validAttempt(a)&&a.result!=='Old'):[]
 if(!relevant.length)continue
 const topic=topics[id]||'Mixed practice',last=relevant.at(-1),row=groups[topic]??={topic,questions:0,attempts:0,stuck:0,helped:0,solo:0,total:0,ids:[]}
 const base=last.result==='Stuck'?80:last.result==='Helped'?47:8
 const struggle=Math.min(15,Math.max(0,relevant.length-1)*5)+Math.min(12,Math.max(0,Number(last.hints)||0)*4)+Math.min(12,Math.max(0,last.seconds-1800)/180)
 const overdue=includeReview&&last.due&&last.due<now?8:0
 row.questions++;row.attempts+=relevant.length;row.total+=Math.min(100,base+struggle+overdue);row.ids.push(Number(id))
 row.stuck+=last.result==='Stuck'?1:0;row.helped+=last.result==='Helped'?1:0;row.solo+=last.result==='Solo'?1:0
 }
 return Object.values(groups).map(({total,...row})=>({...row,score:Math.round(total/row.questions)})).sort((a,b)=>b.score-a.score||b.questions-a.questions||a.topic.localeCompare(b.topic))
}
export function sharedWeakness(own,partner){
 const other=new Map(partner.map(row=>[row.topic,row]))
 return own.filter(row=>row.score>=35&&other.get(row.topic)?.score>=35).map(row=>({topic:row.topic,own:row.score,peer:other.get(row.topic).score,score:Math.round((row.score+other.get(row.topic).score)/2)})).sort((a,b)=>b.score-a.score)
}
export function nextReview(history,result,confidence,now=Date.now(),hints=0){
 const previous=history?.at(-1),oldGap=Math.max(1,Number(previous?.gap)||1),quality=Math.min(5,Math.max(1,Number(confidence)||3))
 let gap
 if(result==='Stuck')gap=1
 else if(result==='Helped')gap=quality>=4?3:2
 else if(result==='Old')gap=7
 else if(!previous||previous.result==='Stuck'||previous.result==='Helped')gap=quality>=4?7:quality>=3?4:2
 else gap=Math.round(oldGap*(quality>=4?2.2:quality===3?1.6:1.1))
 if(result==='Solo'&&hints>=2)gap=Math.min(gap,7)
 gap=Math.max(1,Math.min(90,gap))
 return {gap,due:now+gap*dayMs,confidence:quality}
}
export function reviewQueue(records,now=Date.now()){
 return Object.entries(records||{}).flatMap(([id,list])=>{
 const last=Array.isArray(list)?list.at(-1):null
 return validAttempt(last)&&Number.isFinite(last.due)?[{id:Number(id),...last,overdue:last.due<=now}]:[]
 }).sort((a,b)=>a.due-b.due||Number(b.result==='Stuck')-Number(a.result==='Stuck'))
}
export const hasSolved=list=>Array.isArray(list)&&list.some(a=>a?.result==='Solo'||a?.result==='Helped'||a?.result==='Old')
export function coldCandidates(records,bank,now=Date.now()){
 const known=new Set(bank.map(row=>row[2]))
 return Object.entries(records||{}).flatMap(([id,list])=>{
 const last=Array.isArray(list)?list.at(-1):null
 return known.has(Number(id))&&hasSolved(list)&&validAttempt(last)?[{id:Number(id),due:Number.isFinite(last.due)?last.due:Infinity,time:last.time}]:[]
 }).sort((a,b)=>Number(b.due<=now)-Number(a.due<=now)||a.due-b.due||a.time-b.time).map(row=>row.id)
}
export function mixedPractice({bank,topics,records={},day=1,count=3,random=Math.random}){
 const introduced=new Set(bank.filter(row=>(row[0]>0&&row[0]<=day)||records[row[2]]?.length).map(row=>topics[row[2]])),used=new Set(),chosen=[]
 const candidates=bank.map(row=>({id:row[2],topic:topics[row[2]],priority:(records[row[2]]?.length?2:0)+(introduced.has(topics[row[2]])?0:row[0]>0&&row[0]<=day+14?4:6),random:random()})).sort((a,b)=>a.priority-b.priority||a.random-b.random)
 for(const candidate of candidates){if(!used.has(candidate.topic)){used.add(candidate.topic);chosen.push(candidate.id);if(chosen.length===count)break}}
 return chosen
}
export function cleanPractice(value,rows){
 if(!value||!['mixed','cold'].includes(value.mode)||!Array.isArray(value.ids)||!value.ids.length||value.ids.length>3||(value.mode==='cold'&&value.ids.length!==1)||new Set(value.ids).size!==value.ids.length||value.ids.some(id=>!Number.isInteger(id)||!rows[id])||!Number.isInteger(value.index)||value.index<0||value.index>=value.ids.length)return null
 const clock={ms:Math.max(0,Math.min(86400000,Number(value.clock?.ms)||0))}
 if(Number.isFinite(value.clock?.start)&&value.clock.start<=Date.now()&&Date.now()-value.clock.start<86400000)clock.start=value.clock.start
 return {mode:value.mode,ids:[...value.ids],index:value.index,active:!!value.active,revealed:!!value.revealed,hintDepth:value.revealed?Math.max(1,Math.min(4,Number.isInteger(value.hintDepth)?value.hintDepth:1)):0,clock}
}
export function quickOutcome(result,confidence,revealed=false){
 if(!['Solo','Helped','Stuck','Old'].includes(result))throw Error('Choose an attempt result.')
 const outcome=revealed&&result==='Solo'?'Helped':result,defaults={Solo:3,Helped:3,Stuck:1,Old:3}
 const rating=Number(confidence)
 return {result:outcome,confidence:Number.isInteger(rating)&&rating>=1&&rating<=5?rating:defaults[outcome]}
}
export function adaptivePlan({records={},bank,topics,core=[],target=5,now=Date.now()}){
 const count=Math.max(1,Math.min(10,Number(target)||5)),chosen=[],seen=new Set()
 const add=(id,reason)=>{id=Number(id);if(chosen.length<count&&!seen.has(id)&&bank.some(r=>r[2]===id)){seen.add(id);chosen.push({id,reason})}}
 const queue=reviewQueue(records,now).filter(r=>r.overdue)
 for(const row of queue.slice(0,Math.max(1,Math.ceil(count*.4))))add(row.id,'Due for review')
 const weak=weaknesses(records,topics,now).find(row=>row.score>=35)
 if(weak){
 const candidate=bank.find(row=>topics[row[2]]===weak.topic&&!records[row[2]]?.length)||bank.find(row=>weak.ids.includes(row[2])&&records[row[2]]?.at(-1)?.result!=='Solo')
 if(candidate)add(candidate[2],'Focus · '+weak.topic)
 }
 for(const id of core)if(!solved(records[id]?.at(-1))&&records[id]?.at(-1)?.result!=='Old')add(id,'Today’s roadmap')
 for(const row of queue)add(row.id,'Due for review')
 for(const row of bank)if(!records[row[2]]?.length&&row[1]==='Core')add(row[2],'Next curriculum problem')
 for(const row of bank)if(!records[row[2]]?.length)add(row[2],'Extra practice')
 return {date:localDay(now),target:count,items:chosen}
}
export const mistakeKinds=['Pattern recognition','Incorrect logic','Edge case','Complexity','Implementation','Forgot technique','Other']
export function cleanAvailability(value){
 const timezone=typeof value?.timezone==='string'?value.timezone.slice(0,80):''
 try{new Intl.DateTimeFormat('en',{timeZone:timezone}).format()}catch{return {timezone:'',slots:[]}}
 const validTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 const slots=Array.isArray(value?.slots)?value.slots.filter(s=>Number.isInteger(s?.day)&&s.day>=0&&s.day<7&&validTime(s.start)&&validTime(s.end)&&s.start<s.end).slice(0,21).map(({day,start,end})=>({day,start,end})):[]
 return {timezone,slots}
}
export function cleanTeam(value,room){
 if(!value||value.room!==room)return {goal:null,availability:{timezone:'',slots:[]}}
 return {goal:Number.isInteger(value.goal)&&value.goal>=1&&value.goal<=100?value.goal:null,availability:cleanAvailability(value.availability)}
}
export function overlapSlots(first,second,now=Date.now()){
 if(!first.timezone||!second.timezone)return []
 if(first.timezone===second.timezone)return first.slots.flatMap(a=>second.slots.filter(b=>a.day===b.day).flatMap(b=>{
 const start=a.start>b.start?a.start:b.start,end=a.end<b.end?a.end:b.end
 return start<end?[{day:a.day,start,end}]:[]
 }))
 const week=monday(localDay(now)),formatter=zone=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const firstFormat=formatter(first.timezone),secondFormat=formatter(second.timezone)
 const parts=(f,time)=>Object.fromEntries(f.formatToParts(time).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]))
 const utc=p=>Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)
 const toTime=(key,clock,f)=>{
 const [year,month,day]=key.split('-').map(Number),[hour,minute]=clock.split(':').map(Number),target=Date.UTC(year,month-1,day,hour,minute)
 let guess=target;for(let i=0;i<3;i++)guess+=target-utc(parts(f,guess))
 return utc(parts(f,guess))===target?guess:null
 }
 const interval=(slot,offset,f)=>{const key=shiftDay(week,slot.day+offset);return {start:toTime(key,slot.start,f),end:toTime(key,slot.end,f)}}
 const clock=time=>{const p=parts(firstFormat,time);return String(p.hour).padStart(2,'0')+':'+String(p.minute).padStart(2,'0')}
 const partner=[-7,0,7].flatMap(offset=>second.slots.map(slot=>interval(slot,offset,secondFormat)))
 return first.slots.flatMap(slot=>{
 const own=interval(slot,0,firstFormat)
 if(own.start===null||own.end===null)return []
 return partner.flatMap(other=>{if(other.start===null||other.end===null)return [];const start=Math.max(own.start,other.start),end=Math.min(own.end,other.end);return start<end?[{day:slot.day,start:clock(start),end:clock(end)}]:[]})
 })
}
