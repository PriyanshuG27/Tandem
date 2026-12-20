import {hasSolved,activityByDay,streak,pairStreak,heatmap,weeklyStats,weaknesses,sharedWeakness,cleanTeam,overlapSlots,weekDays,localDay,shiftDay,reviewQueue,mistakeKinds} from './study-tools.js'

const minutes=value=>value>=60?Math.floor(value/60)+'h '+value%60+'m':value+'m'
const percent=(value,target)=>Math.min(100,Math.round(value*100/Math.max(1,target)))
const longDate=key=>new Date(key+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})
const shortDate=time=>new Date(time).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
const empty=(title,copy)=>'<div class="study-empty"><strong>'+title+'</strong><p>'+copy+'</p></div>'
const metric=(label,value,detail='',icon='')=>'<div class="study-metric"><span class="study-metric-label">'+(icon?'<span class="study-metric-icon">'+icon+'</span>':'')+label+'</span><strong>'+value+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</div>'
const section=(title,body,action='')=>'<section class="study-section"><div class="study-section-head"><h2>'+title+'</h2>'+action+'</div>'+body+'</section>'
const bar=(value,klass='')=>'<div class="study-bar '+klass+'" aria-hidden="true"><span style="--fill:'+Math.min(100,Math.max(0,Number(value)||0))+'%"></span></div>'

export function activityView({S,peer,me,esc,btn,ic=()=>''}){
 const own=activityByDay(S.records),other=activityByDay(peer?.records),selfStreak=streak(own),shared=pairStreak(own,other),weeks=heatmap(own,other)
 let lastMonth=''
 const columns=weeks.map((week,i)=>{
 const date=new Date(week[0].key+'T12:00:00'),month=date.toLocaleDateString(undefined,{month:'short'})
 const label=month!==lastMonth?month:''
 lastMonth=month
 return '<div class="heat-week"><span class="heat-month">'+(label||'&nbsp;')+'</span>'+week.map(cell=>{
 const kind=cell.future?'future':cell.own&&cell.peer?'both':cell.own?'own':cell.peer?'peer':'empty'
 const description=longDate(cell.key)+' · '+me()+' '+cell.own+' attempts'+(peer?' · '+peer.name+' '+cell.peer+' attempts':'')
 return cell.future?'<span class="heat-cell future" aria-hidden="true"></span>':'<button type="button" class="heat-cell '+kind+'" data-a="heat:'+cell.key+'" tabindex="'+(cell.key===localDay()?0:-1)+'" title="'+esc(description)+'" aria-label="'+esc(description)+'" style="--i:'+Math.min(i,20)+'"></button>'
 }).join('')+'</div>'
 }).join('')
 const metrics=metric('Your streak',selfStreak.current+' <small>'+ (selfStreak.current===1?'day':'days')+'</small>','Best '+selfStreak.longest+' days',ic('TrendingUp',18))+(peer?metric('Together streak',shared.current+' <small>'+ (shared.current===1?'day':'days')+'</small>','Best '+shared.longest+' days',ic('Users',18)):metric('Active days',Object.keys(own).length,'Across your history',ic('CalendarDays',18)))
 return section('Study activity','<div class="study-metrics duo">'+metrics+'</div><div class="heat-scroll"><div class="heat-grid"><div class="heat-days"><span>&nbsp;</span><span>Mon</span><span>&nbsp;</span><span>Wed</span><span>&nbsp;</span><span>Fri</span><span>&nbsp;</span><span>Sun</span></div>'+columns+'</div></div><div class="heat-legend"><span><i class="heat-cell empty"></i> No activity</span><span><i class="heat-cell own"></i> '+esc(me())+'</span>'+(peer?'<span><i class="heat-cell peer"></i> '+esc(peer.name)+'</span><span><i class="heat-cell both"></i> Both</span>':'')+'</div><p class="study-help">Each square represents a day. Select one to see the questions studied.</p>')
}

export function recapView({S,peer,me,esc,btn,offset=0}){
 const a=weeklyStats(S.records,Date.now(),offset),b=weeklyStats(peer?.records,Date.now(),offset),prior=weeklyStats(S.records,Date.now(),offset-1)
 const change=a.solves-prior.solves,range=longDate(a.start)+' – '+longDate(shiftDay(a.end,-1))
 const compare=(label,one,two,format=String)=>'<div class="recap-row"><span>'+label+'</span><strong>'+format(one)+'</strong>'+(peer?'<strong class="peer-value">'+format(two)+'</strong>':'')+'</div>'
 const body='<div class="recap-range"><span>'+esc(range)+'</span><div class="recap-nav">'+btn('recapPrevious','Previous','ChevronLeft','btn')+(offset<0?btn('recapNext','Next','ChevronRight','btn'):'')+'</div></div><div class="recap-hero"><div><small>Questions solved</small><strong data-roll="recap-own">'+a.solves+'</strong><span class="recap-change">'+(change>=0?'+':'')+change+' vs previous week</span></div>'+(peer?'<div class="recap-peer"><small>'+esc(peer.name)+'</small><strong data-roll="recap-peer">'+b.solves+'</strong><span>'+esc(me())+' + '+esc(peer.name)+' · '+(a.solves+b.solves)+' combined</span></div>':'')+'</div><div class="recap-table"><div class="recap-row recap-label"><span>Activity</span><span>'+esc(me())+'</span>'+(peer?'<span>'+esc(peer.name)+'</span>':'')+'</div>'+compare('Study time',a.minutes,b.minutes,minutes)+compare('Days active',a.active,b.active)+compare('Attempts',a.attempts,b.attempts)+compare('Independent solves',a.solo,b.solo)+compare('Needed help',a.helped,b.helped)+compare('Stuck',a.stuck,b.stuck)+'</div>'
 return section('Weekly recap',body)
}

export function weaknessView({S,peer,topics,esc,btn,shared=false,me}){
 const own=weaknesses(S.records,topics,Date.now(),!shared),other=weaknesses(peer?.records,topics,Date.now(),!shared)
 if(shared){
 const matches=sharedWeakness(own,other).slice(0,5)
 return section('Shared weaknesses',matches.length?'<p class="study-help">Topics where both of you recently needed help or struggled.</p>'+matches.map(w=>'<div class="weak-row"><div><strong>'+esc(w.topic)+'</strong><small>'+w.score+' / 100 combined difficulty</small></div><div class="weak-pair"><span>'+esc(me())+'</span>'+bar(w.own)+'<b>'+w.own+'</b><span>'+esc(peer?.name||'Partner')+'</span>'+bar(w.peer,'peer-bar')+'<b>'+w.peer+'</b></div></div>').join('')+btn('today','Open adaptive practice','ListChecks','btn'):empty('No common weak patterns yet.','When both partners have logged attempts, shared focus areas appear here.'))
 }
 const rows=own.slice(0,6)
 return section('Weakness analysis',rows.length?'<p class="study-help">Difficulty is based on recent outcomes, hints, time and overdue reviews. Higher scores indicate more practice is needed.</p>'+rows.map(w=>'<div class="weak-row"><div><strong>'+esc(w.topic)+'</strong><small>'+w.questions+' attempted · '+w.stuck+' stuck · '+w.helped+' helped</small></div><div class="weak-score">'+bar(w.score,w.score>=50?'warning-bar':'')+'<b>'+w.score+'</b></div></div>').join('')+btn('today','Practice weak patterns','ListChecks','btn'):empty('Build your first pattern profile.','Log some attempts and Tandem will identify which topics need more work.'))
}

export function teamView({S,peer,U,me,esc,btn}){
 const self=cleanTeam(S.team,U.room),other=peer?.team||{goal:null,availability:{timezone:'',slots:[]}},a=weeklyStats(S.records),b=weeklyStats(peer?.records)
 const target=(name,count,goal,klass='')=>'<div class="goal-row"><div><strong>'+esc(name)+'</strong><span>'+count+' / '+(goal||'—')+'</span></div>'+bar(goal?percent(count,goal):0,klass)+'</div>'
 const combined=self.goal&&other.goal?'<div class="combined-goal"><strong>'+(a.solves+b.solves)+' <small>/ '+(self.goal+other.goal)+'</small></strong><span>Combined weekly goal</span>'+bar(percent(a.solves+b.solves,self.goal+other.goal))+'</div>':'<p class="study-help">Set your target and ask your partner to set theirs to build a combined weekly goal.</p>'
 const goals=section('Shared goals',combined+target(me(),a.solves,self.goal)+(peer?target(peer.name,b.solves,other.goal,'peer-bar'):''),btn('editGoal','Set target','Target','btn'))
 const slotList=(name,value,own)=>'<div class="availability-person"><div class="between"><strong>'+esc(name)+'</strong><small>'+esc(value.timezone||'Not set')+'</small></div>'+(value.slots.length?value.slots.map((s,i)=>'<div class="availability-slot"><b>'+weekDays[s.day]+'</b><span>'+s.start+' – '+s.end+'</span>'+(own?btn('removeSlot:'+i,'Remove','X','btn'):'')+'</div>').join(''):'<p class="study-help">No hours added.</p>')+'</div>'
 const matches=overlapSlots(self.availability,other.availability)
 const overlap=matches.length?'<div class="overlap-notice"><strong>Overlapping hours · '+esc(self.availability.timezone)+'</strong>'+matches.map(s=>'<span>'+weekDays[s.day]+' '+s.start+'–'+s.end+'</span>').join('')+'</div>':peer&&self.availability.slots.length&&other.availability.slots.length?'<p class="study-help">No common weekly hours yet. Times are shown in each person’s own time zone.</p>':''
 const availability=section('Study availability','<p class="study-help">Share when you usually have time to study.</p><div class="availability-grid">'+slotList(me(),self.availability,true)+(peer?slotList(peer.name,other.availability,false):'')+'</div>'+overlap,btn('addAvailability','Add hours','CalendarDays','btn'))
 return '<div class="study-two-col">'+goals+availability+'</div>'
}

export function adaptiveView({S,plan,rows,esc,btn}){
 const doneToday=item=>(S.records[item.id]||[]).some(a=>a.result!=='Old'&&localDay(a.time)===plan.date)
 const total=plan.items.length,finished=plan.items.filter(doneToday).length
 const body='<div class="plan-head"><div><small>PLAN PROGRESS</small><strong><span data-roll="daily-finished">'+finished+'</span> / '+total+'</strong>'+bar(percent(finished,total))+'<small>Assigned items completed</small></div><div class="progress-ring" style="--progress:'+percent(finished,total)+'%" aria-label="'+percent(finished,total)+' percent complete"><span><b data-roll="daily-percent">'+percent(finished,total)+'</b><small>%</small></span></div></div>'+plan.items.map((item,i)=>'<button type="button" class="plan-item" data-a="q:'+item.id+'"><span class="plan-index">'+String(i+1).padStart(2,'0')+'</span><div><strong>'+esc(rows[item.id]?.[3]||'Problem '+item.id)+'</strong><small>'+esc(item.reason)+'</small></div><span class="plan-status '+(doneToday(item)?'is-done':'')+'">'+(doneToday(item)?'✓ Done':'Open ↗')+'</span></button>').join('')+(total?'':empty('You are caught up.','Explore the problem bank or review an older topic.'))
 return section('Adaptive daily plan',body,'<div class="study-section-actions">'+btn('planTarget','Daily target','Target','btn')+btn('replan','Rebuild','RotateCcw','btn')+'</div>')
}

export function reviewView({S,rows,esc,btn,ic=()=>''}){
 const queue=reviewQueue(S.records).filter(r=>rows[r.id]),due=queue.filter(r=>r.overdue),upcoming=queue.filter(r=>!r.overdue),today=localDay()
 const row=r=>'<button type="button" class="review-row" data-a="'+(hasSolved(S.records[r.id])?'cold:':'q:')+r.id+'"><span class="review-row-icon">'+ic(r.overdue?'RotateCcw':'CalendarDays',18)+'</span><div><strong>'+esc(rows[r.id][3])+'</strong><small>#'+r.id+' · '+esc(r.result)+' · '+(hasSolved(S.records[r.id])?'Cold re-solve · ':'')+(r.confidence?'Confidence '+r.confidence+'/5':'Review scheduled')+'</small></div><div><b class="'+(r.overdue?'review-due':'')+'">'+(r.overdue?(localDay(r.due)===today?'Today':'Overdue'):shortDate(r.due))+'</b><small>'+Math.max(1,Number(r.gap)||1)+'-day interval</small></div></button>'
 return '<div class="study-metrics duo">'+metric('Due for review',due.length,'Prioritized by date',ic('RotateCcw',18))+metric('Upcoming',upcoming.length,'Scheduled from your attempts',ic('CalendarDays',18))+'</div><div class="review-columns">'+section('Due now',due.length?due.map(row).join(''):empty('Nothing due today.','Your next review will appear when its interval ends.'))+section('Upcoming reviews',upcoming.length?upcoming.map(row).join(''):empty('No upcoming reviews.','Log a problem to start spaced repetition.'))+'</div>'
}

export function journalView({S,rows,esc,btn,mode,ic=()=>''}){
 const entries=Array.isArray(S.mistakes)?S.mistakes:[],pending=entries.filter(e=>!e.resolved),filtered=entries.filter(e=>mode==='all'||(mode==='open'?!e.resolved:e.resolved)).slice().sort((a,b)=>b.time-a.time)
 const body='<div class="study-metrics duo">'+metric('To revisit',pending.length,'',ic('NotebookPen',18))+metric('Resolved',entries.length-pending.length,'',ic('CircleCheck',18))+'</div><div class="journal-filters">'+['all','open','resolved'].map(value=>'<button type="button" data-a="journalFilter:'+value+'" aria-pressed="'+(mode===value)+'" class="'+(mode===value?'primary':'btn')+'">'+(mode===value?'<i class="filter-indicator" aria-hidden="true"></i>':'')+(value==='all'?'All':value==='open'?'Open':'Resolved')+'</button>').join('')+'</div><div class="journal-grid">'+filtered.map(entry=>'<article class="journal-entry '+(entry.resolved?'resolved':'')+'"><div class="between"><span class="journal-kind">'+esc(entry.kind)+'</span><span class="journal-state">'+ic(entry.resolved?'CircleCheck':'Circle',13)+(entry.resolved?'Resolved':'Open')+'</span></div><h3>'+esc(rows[entry.problem]?.[3]||'Problem '+entry.problem)+'</h3><small class="journal-date">#'+entry.problem+' · '+shortDate(entry.time)+'</small><p>'+esc(entry.text)+'</p>'+(entry.fix?'<div class="journal-fix"><small>WHAT TO REMEMBER</small><p>'+esc(entry.fix)+'</p></div>':'')+'<div class="journal-actions">'+btn('q:'+entry.problem,'Open question','BookOpen','btn')+btn('journalEdit:'+esc(entry.id),'Edit','Pencil','btn')+btn('journalResolve:'+esc(entry.id),entry.resolved?'Reopen':'Resolve','Check','btn')+btn('journalDelete:'+esc(entry.id),'Delete','Trash2','btn')+'</div></article>').join('')+'</div>'
 return '<div class="study-page-head"><div><small>PRIVATE WORKSPACE</small><h1>Mistake journal</h1><p>Turn mistakes into reminders you can revisit before interviews.</p></div>'+btn('journalAdd','Add entry','Plus','primary')+'</div>'+body+(!filtered.length?empty('No entries in this view.','Add a mistake from an attempt or create an entry here. Your partner cannot see the journal.'):'')
}
