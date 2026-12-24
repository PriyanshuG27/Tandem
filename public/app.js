import {motionEnabled,captureRows,animateRows,animateStudyPage,animateFiltered,installMotionFeedback,installPremiumPointer,installAccordionMotion,observePageReveals,animateCommandResults,captureDeskState,animateDeskState,observeLessonOutline} from './ui-motion.js'
import {extraExamples,extraParameter,extraInputLabel} from './extra-traces.js'
import icons from './icons.js'
import {trace,examples} from './trace.js'
import {activePair,decryptSnapshot,encryptPrivate,decryptPrivate,encryptShared,inviteMaterial,shortInvitation,shortJoin,normaliseShort,downloadRecovery,lockVault,recoveryMaterial,randomKey,rememberedWrap,rememberWrap,forgetWrap,seal,unseal} from './crypto.js'
import {initialSnapshot,initialData,initialOffline,offlineAuthProof,waitBeforeLogout} from './gate.js'
import {createSaveQueue} from './sync.js'
import {cacheSnapshot,writePending,clearPending,storedPending,pendingForProfile,sameStudyState} from './offline.js'
import {topicFor,adaptivePlan,nextReview,localDay,shiftDay,attempts,activityByDay,streak,cleanTeam,cleanAvailability,mistakeKinds,weekDays,hasSolved,coldCandidates,mixedPractice,cleanPractice,quickOutcome} from './study-tools.js'
import {activityView,recapView,weaknessView,teamView,adaptiveView,reviewView,journalView} from './study-ui.js'
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ic=(k,n=20)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(icons[k]||'')+'</svg>'
const btn=(a,t,i='',style='btn')=>'<button type="button" class="'+style+'" data-a="'+a+'">'+(i?ic(i,17):'')+t+'</button>'
const ib=(a,i,label)=>'<button type="button" class="icon" title="'+label+'" aria-label="'+label+'" data-a="'+a+'">'+ic(i)+'</button>'
const fmt=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':')
const dateFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const when=t=>{const value=new Date(t);return Number.isFinite(value.getTime())?dateFormat.format(value):'Invalid date'}
const drafts={}
let timeout
function toast(t){const notice=$('#toast');notice.textContent=t;notice.className='show';if(motionEnabled()){notice.getAnimations().forEach(animation=>animation.cancel());notice.animate([{opacity:0,transform:'translate(-50%,12px) scale(.94)'},{opacity:1,transform:'translate(-50%,0) scale(1)'}],{duration:280,easing:'cubic-bezier(.2,.85,.3,1)'})}clearTimeout(timeout);timeout=setTimeout(()=>notice.className='',3400)}
function showSolveFeedback(){
 if(!motionEnabled())return
 document.querySelector('.solve-celebration')?.remove()
 const notice=document.createElement('div');notice.className='solve-celebration';notice.setAttribute('aria-hidden','true');notice.innerHTML='<div class="solve-emblem">'+ic('Check',30)+'</div>'+Array.from({length:8},(_,i)=>'<i style="--angle:'+(i*45)+'deg;--distance:'+(40+i%2*16)+'px"></i>').join('')
 document.body.append(notice);setTimeout(()=>notice.remove(),950)
}
let profileId
let localMode=initialOffline,authRecovery=null
async function api(body,token){
if(!navigator.onLine){localMode=true;throw Error('You are offline. Changes are saved locally.')}
const headers=profileId?{'X-Tandem-Profile':profileId}:{}
if(token)headers['X-Tandem-Sync']=token
const request=()=>fetch('/api/study',body?{method:'POST',headers:{...headers,'Content-Type':'application/json','X-Tandem':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)}:{cache:'no-store',headers,signal:AbortSignal.timeout(20000)})
let r=await request()
if(r.status===401&&offlineAuthProof&&profileId){
 authRecovery??=fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json','X-Tandem':'1'},body:JSON.stringify({op:'recover',proof:offlineAuthProof}),signal:AbortSignal.timeout(20000)}).then(async response=>response.ok&&(await response.json()).profileId===profileId).catch(()=>false).finally(()=>{authRecovery=null})
 if(await authRecovery)r=await request()
}
if(r.status===401||r.status===403){if(profileId)forgetWrap(profileId);location.reload();const error=Error('Your session changed. Sign in again.');error.status=r.status;throw error}
if(!r.ok){const error=Error((await r.json().catch(()=>({}))).error||'Cannot sync. Check the server and try again.');error.status=r.status;throw error}
localMode=false
return r.json()}
async function get(path){
 const response=await fetch(path)
 if(!response.ok)throw Error('Study data could not load.')
 return response.json()
}
const [D,initial]=await Promise.all([Promise.resolve(initialData).then(data=>data??get('/data.json')),initialSnapshot??api()])
let L,deskTools,deskLoad,deskLoadError=false
const lessonPattern=problem=>D.patterns?.[problem]??L?.[problem]?.[9]
const loadDesk=()=>deskLoad??=Promise.all([get('/catalog.json'),import('./desk-tools.js')]).then(([catalog,tools])=>{
 L=catalog;deskTools=tools
 if(page==='desk')desk()
},()=>{
 deskLoad=null;deskLoadError=true
 if(page==='desk')desk()
})
profileId=initial.profileId;app.dataset.profile=profileId
let wrap=rememberedWrap(profileId),U,pendingRecovery
try{U=await decryptSnapshot(wrap,initial)}catch(error){forgetWrap(profileId);location.reload();throw error}
const storageKey=key=>'tandem:'+profileId+':'+key
const rows=Object.fromEntries(D.bank.map(x=>[x[2],x]))
const topics=Object.fromEntries(D.bank.map(row=>[row[2],topicFor(row,lessonPattern(row[2]))]))
let S=U.state,peer=U.partner,day=S.day||1,page='today',id=sessionStorage[storageKey('last')]*1||560,tab='Visualise',step=2,playing,speed=1,hint=0,custom={},viewDay=day,filter='',search='',saving=false
if(!rows[id])id=560
if(id!==560){tab='Practice';step=0}
S.records??={};S.notes??={};S.mocks??={};S.chat??=[];S.az??={}
const legacyClockKeys=new Map()
let journalMode='all',recapOffset=0,positionTimer=null,practiceOpen=false,chartMode='attempts'
const currentPractice=()=>practiceOpen&&S.practice?.active?S.practice:null
const me=()=>U.name==='Learner'?'You':U.name,latest=(i,r=S.records)=>r?.[i]?.at(-1),done=i=>!!latest(i)&&latest(i).result!=='Stuck'
const inviteCode=()=>U.hasInvite?U.vault.pairing?.code||null:null
const partnerLabel=()=>U.handshake||U.pairError?'Verify partner':'Invite partner'
const mycount=()=>Object.keys(S.records).filter(done).length
const due=()=>Object.keys(S.records).filter(i=>latest(i)?.due<=Date.now())
const link=i=>'https://leetcode.com/problems/'+rows[i][3].toLowerCase().replace(/['()`]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')+'/'
const lc=i=>'<a target="_blank" rel="noopener noreferrer" class="btn" href="'+link(i)+'">LeetCode '+ic('ExternalLink',15)+'</a>'
const avatar=(n,c='')=>'<span class="avatar '+c+'">'+esc(n[0].toUpperCase())+'</span>'
const brand='<button data-a="today" class="brand" aria-label="Tandem dashboard"><img class="tandem-mark" src="/tandem.png" width="34" height="34" alt="">Tandem</button>'
function loadClock(problem){
 if(S.clocks?.[problem])return {...S.clocks[problem]}
 const key=storageKey('clock'+problem),value=sessionStorage.getItem(key)
 if(value)try{legacyClockKeys.set(problem,key);return JSON.parse(value)}catch{}
 return {hintDepth:0}
}
let clock=loadClock(id)
const clockSeconds=value=>Math.max(0,Math.floor(((value.ms||0)+(value.start?Date.now()-value.start:0))/1000))
const elapsed=()=>clockSeconds(currentPractice()?.clock||clock)
function tick(){
 const value=fmt(elapsed())
 document.querySelectorAll('[data-clock]').forEach(el=>{if(el.textContent!==value)el.textContent=value})
 const running=!!(currentPractice()?.clock||clock).start
 if(document.body.dataset.timerRunning!==String(running))document.body.dataset.timerRunning=String(running)
 const dock=$('.session-dock');if(dock){dock.classList.toggle('visible',running&&page!=='desk');dock.toggleAttribute('inert',!running||page==='desk')}
}
function storeClock(){S.clocks??={};S.clocks[id]={...clock}}
function pause(){if(clock.start){clock.ms=(clock.ms||0)+Date.now()-clock.start;delete clock.start}storeClock()}
setInterval(tick,1000)
const routes=[['today','House','Today'],['desk','ListChecks','Study desk'],['map','Map','Roadmap'],['bank','BookOpen','Problems'],['library','Layers','Learn'],['review','RotateCcw','Review'],['journal','NotebookPen','Journal'],['mock','Timer','Mocks'],['room','Users','Together'],['stats','ChartNoAxesColumn','Insights']]
const navGroups=[['Workspace',['today','desk','map','bank']],['Practice',['library','review','journal','mock']],['Progress',['room','stats']]]
function navigation(){
 const item=key=>{
  const [_,icon,label]=routes.find(route=>route[0]===key)
  return '<button class="nav '+(key===page?'on':'')+'" title="'+label+'" aria-label="'+label+'" '+(key===page?'aria-current="page" ':'')+'data-a="'+key+'">'+(key===page?'<i class="nav-indicator" aria-hidden="true"></i>':'')+ic(icon,19)+'<span>'+label+'</span></button>'
 }
 return navGroups.map(([label,keys])=>'<div class="nav-group"><span class="nav-label">'+label+'</span>'+keys.map(item).join('')+'</div>').join('')+'<div class="spacer"></div><button type="button" class="profile-link" data-a="settings" aria-label="Settings" title="Settings">'+avatar(me())+'<span><strong>'+esc(me())+'</strong><small>Profile & settings</small></span>'+ic('Settings',18)+'</button>'
}
let interactionOrigin=null
const motionAllowed=motionEnabled
function popup(title,html){
 const source=interactionOrigin?.isConnected?interactionOrigin.getBoundingClientRect():null
 delete modal.dataset.compareProblem
 modal.classList.toggle('settings-dialog',title==='Settings')
 modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+ib('close','X','Close')+'</div>'+html
 if(modal.open)return
 modal.classList.toggle('origin-modal',!!source&&motionAllowed());modal.showModal()
 if(!source||!motionAllowed())return
 const target=modal.getBoundingClientRect(),x=source.x+source.width/2-target.x-target.width/2,y=source.y+source.height/2-target.y-target.height/2
 modal.animate([{transform:'translate('+Math.max(-100,Math.min(100,x*.20))+'px,'+Math.max(-100,Math.min(100,y*.20))+'px) scale(.88)',opacity:0},{transform:'scale(1.008)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:360,easing:'cubic-bezier(.16,1,.3,1)'})
}
function commandResults(query=''){
 const term=query.trim().toLowerCase()
 const actions=[...routes.map(([key,icon,label])=>({key,icon,label,detail:'Page'})),{key:'settings',icon:'Settings',label:'Settings',detail:'Appearance and profile'}]
 const matches=actions.filter(item=>item.label.toLowerCase().includes(term))
 if(term)matches.push(...D.bank.filter(([, ,number,name,pattern])=>[number,name,pattern].join(' ').toLowerCase().includes(term)).slice(0,8).map(([, ,number,name,pattern])=>({key:'q:'+number,icon:'BookOpen',label:name,detail:'#'+number+' · '+pattern})))
 return matches.slice(0,12).map((item,index)=>'<button type="button" class="command-row" id="command-'+index+'" role="option" aria-selected="'+(index===0)+'" data-a="commandOpen:'+esc(item.key)+'">'+ic(item.icon,19)+'<span><strong>'+esc(item.label)+'</strong><small>'+esc(item.detail)+'</small></span><span class="command-enter" aria-hidden="true">↵</span></button>').join('')||'<p class="muted">No matching pages or problems.</p>'
}
function openCommand(){
 popup('Quick search','<div class="command-search">'+ic('Search',20)+'<input id="command-input" role="combobox" aria-label="Search pages and questions" aria-controls="command-results" aria-expanded="true" autocomplete="off" placeholder="Find a page or problem…"></div><div id="command-results" role="listbox" aria-label="Search results">'+commandResults()+'</div><div class="command-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>')
 animateCommandResults($('#command-results'));const input=$('#command-input');input.setAttribute('aria-activedescendant','command-0');input.focus()
}
function shell(body){
const moving=['.nav-indicator','.tab-indicator','.chart-indicator','.filter-indicator'];const before=moving.map(selector=>$(selector)?.getBoundingClientRect());
const previousMetrics=new Map([...document.querySelectorAll('[data-roll]')].map(el=>[el.dataset.roll,Number(el.textContent)]))
const previousDesk=captureDeskState($('main.desk'));
const previousPage=document.body.dataset.view
const previousRows=previousPage===page&&page!=='today'?captureRows($('main')):new Map()
const previousGoal=$('.daily-ring')?.style.getPropertyValue('--ring-value')
const previousGoalAngle=$('.premium-dial')?.style.getPropertyValue('--goal-angle')
const previousPlan=new Map(previousPage==='today'&&page==='today'?[...document.querySelectorAll('.plan-item')].map(el=>[el.dataset.a,{rect:el.getBoundingClientRect(),done:!!el.querySelector('.is-done')} ]):[])
const previousBars=new Map(previousPage==='today'&&page==='today'?[...document.querySelectorAll('.chart-column')].map(el=>[el.dataset.a,el.querySelector('.chart-track i').getBoundingClientRect().height]):[])
const focusedControl=document.activeElement?.closest('#app [data-a]');const focusKey=focusedControl?.matches(':focus-visible')?focusedControl.dataset.a:null

const roadmap=page==='map'
const focused=document.body.classList.contains('focus')
document.body.className=roadmap?'roadmap':''
if(focused)document.body.classList.add('focus')
const nav=navigation()
document.body.dataset.pageArrival=String(document.body.dataset.view!==page)
document.body.dataset.view=page
const practice=currentPractice(),crumb=practice?'<span>'+ (practice.mode==='mixed'?'Mixed practice':'Cold re-solve')+'</span>':page==='desk'?'<span>Study desk</span><em>/</em><b>#'+id+'</b>': '<span>Workspace</span><em>/</em><b>'+esc(routes.find(route=>route[0]===page)?.[2]||'Today')+'</b>'
app.innerHTML='<header>'+brand+'<div class="crumb">'+crumb+'</div><div class="headerEnd">'+(peer?btn('room',avatar(me())+avatar(peer.name,'second')+'<span>'+(peer.online?'2 online':'Together')+'</span>','','people'):btn('invite',partnerLabel(),'UserPlus','invite'))+'<button type="button" class="icon theme-toggle" data-theme-toggle aria-label="Toggle color theme" title="Toggle color theme"><span class="theme-sun">'+ic('Sun')+'</span><span class="theme-moon">'+ic('Moon')+'</span></button>'+'<button type="button" class="header-search" data-a="command" aria-label="Quick search (Ctrl+K)">'+ic('Search',18)+'<span>Quick search</span><kbd>Ctrl K</kbd></button>'+ib('focus','Maximize','Toggle focus view')+'</div></header><div class="layout"><nav>'+nav+'</nav>'+body+'</div><div class="session-dock" inert><span class="session-dot"></span><button data-a="desk" class="dock-return"><strong>Study session</strong><small>Return to question</small></button><span class="dock-clock" data-clock></span><button class="icon" data-a="dockPause" aria-label="Pause study timer">'+ic('Pause',18)+'</button>'+timerResetButton(true)+'</div>'
if(motionAllowed()){for(const el of document.querySelectorAll('[data-roll]')){const end=Number(el.textContent),start=previousMetrics.get(el.dataset.roll);if(!Number.isFinite(start)||start===end||!Number.isFinite(end))continue;const began=performance.now();const update=now=>{if(!el.isConnected)return;const t=Math.min(1,(now-began)/420);el.textContent=Math.round(start+(end-start)*(1-Math.pow(1-t,3)));if(t<1)requestAnimationFrame(update)};requestAnimationFrame(update)}}
tick();animateDeskState($('main.desk'),previousDesk);observeLessonOutline($('main.desk'));if(motionEnabled()){
 moving.forEach((selector,index)=>{const marker=$(selector),previous=before[index];if(!marker||!previous?.width)return;const next=marker.getBoundingClientRect();if(!next.width||!next.height)return;const x=previous.x-next.x,y=previous.y-next.y;if(Math.abs(x)+Math.abs(y)<1&&Math.abs(previous.width-next.width)<1)return;marker.animate([{transform:'translate('+x+'px,'+y+'px) scale('+previous.width/next.width+','+previous.height/next.height+')'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.85,.3,1)'})})
}
observePageReveals($('main'),previousPage!==page||previousDesk?.tab!==$('main.desk')?.dataset.deskTab);if(previousPage!==page&&page!=='today')animateStudyPage($('main'));else if(previousPage===page&&page!=='today')animateRows($('main'),previousRows)
if(motionAllowed()&&previousPage!==page&&page==='today'&&document.documentElement.dataset.motion!=='calm'){
 const cards=[...document.querySelectorAll('.dashboard-top>section,.dashboard-stats>button,.dashboard-grid .study-section,.dashboard-grid .dashboard-card')]
 cards.forEach((card,i)=>{card.animate([{opacity:.15,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'none'}],{duration:450,delay:Math.min(i*45,180),easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})})
}
if(previousPage===page&&focusKey&&!modal.open){const target=[...app.querySelectorAll('[data-a]')].find(el=>el.dataset.a===focusKey);target?.focus({preventScroll:true})}
if(motionAllowed()&&previousPage==='today'&&page==='today'){
 const goal=$('.daily-ring'),nextGoal=goal?.style.getPropertyValue('--ring-value');if(goal&&previousGoal&&nextGoal&&previousGoal!==nextGoal)goal.animate([{'--ring-display':previousGoal},{'--ring-display':nextGoal}],{duration:650,easing:'cubic-bezier(.16,1,.3,1)'})
 const dial=$('.premium-dial'),marker=dial?.querySelector('.orbit-progress-marker'),nextAngle=dial?.style.getPropertyValue('--goal-angle');if(marker&&previousGoalAngle&&nextAngle&&previousGoalAngle!==nextAngle)marker.animate([{transform:'rotate('+previousGoalAngle+')'},{transform:'rotate('+nextAngle+')'}],{duration:650,easing:'cubic-bezier(.16,1,.3,1)'})
 for(const item of document.querySelectorAll('.plan-item')){
  const old=previousPlan.get(item.dataset.a),now=item.getBoundingClientRect()
  if(old){const dy=old.rect.y-now.y;if(Math.abs(dy)>1)item.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:360,easing:'cubic-bezier(.18,.8,.22,1)'})
   const badge=item.querySelector('.plan-status.is-done');if(badge&&!old.done)badge.animate([{opacity:.4,transform:'scale(.7)'},{opacity:1,transform:'scale(1.08)'},{opacity:1,transform:'scale(1)'}],{duration:350,easing:'ease-out'})
  }else item.animate([{opacity:0,transform:'translateY(7px) scale(.985)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
 }
 for(const column of document.querySelectorAll('.chart-column')){
  const bar=column.querySelector('.chart-track i'),old=previousBars.get(column.dataset.a),height=bar.getBoundingClientRect().height
  if(old!==undefined&&height&&Math.abs(old-height)>1)bar.animate([{transform:'scaleY('+old/height+')'},{transform:'scaleY(1)'}],{duration:480,easing:'cubic-bezier(.2,.75,.25,1)'})
 }
}
}
function field(l,input){return '<label>'+l+input+'</label>'}
function status(a){return !a?'<span class="muted">Pending</span>':'<span class="'+(a.result==='Stuck'?'warn':'success')+'">'+esc(a.result)+' · '+fmt(a.seconds)+'</span>'}
function pair(){
return '<div class="pair"><div>'+avatar(me())+'<b>'+esc(me())+'</b></div>'+status(latest(id))+'</div>'+(peer?'<div class="pair"><div>'+avatar(peer.name,'second')+'<b>'+esc(peer.name)+'</b></div>'+status(latest(id,peer.records))+'</div>'+btn('compare','Compare solutions','Code','btn partner-code-link'):btn('invite','Add your study partner','UserRoundPlus','addpeer'))
}
const guides=new Map(),coachSessions=new Map(),manualDrafts=new Map()
let traceCatalogPromise,liveExecution,traceClock
const loadTraceCatalog=()=>traceCatalogPromise??=fetch('trace-catalog.json').then(r=>{if(!r.ok)throw Error('The example catalog could not load.');return r.json()}).catch(error=>{traceCatalogPromise=null;throw error})
let traceSamples={}
// The small, precomputed examples are used only for reading lessons.
const loadTraceSamples=()=>fetch('trace-samples.json').then(r=>r.ok?r.json():{}).then(samples=>{traceSamples=samples;if(page==='desk'&&tab==='Lesson'&&!modal.open)desk()}).catch(()=>{sampleRequested=false})
function stopTracePlayback(){clearInterval(traceClock);traceClock=null;if(liveExecution)liveExecution.playing=false}
function renderLiveFrame(){
 const target=$('#exec-frame'),session=liveExecution;if(!session||!target)return
 const code=L[session.id][4],before=deskTools.captureVisual(target,Number(target.dataset.index)!==session.index),active=document.activeElement,keyboardFocus=active?.matches(':focus-visible'),key=active?.closest('[data-a]')?.dataset.a,nodeKey=active?.closest('[data-viz-node]')?.dataset.vizNode,cellKey=active?.closest('[data-viz-cell]')?.dataset.vizCell
 const previewOpen=target.querySelector('.exec-input-preview')?.open,debugOpen=target.querySelector('.exec-debug-details')?.open,viewport=target.querySelector('.viz-viewport'),scroll=viewport?{x:viewport.scrollLeft,y:viewport.scrollTop}:null
 const oldIndex=Number(target.dataset.index),oldTutor=target.querySelector('.exec-tutor')?.textContent
 const template=document.createElement('template');template.innerHTML=deskTools.traceFrameView(session,code,esc,btn,ic)
 const next=template.content,player=target.querySelector('.exec-playback-slot'),canvas=target.querySelector('.exec-canvas-slot'),teaching=target.querySelector('.exec-teaching-slot'),debug=target.querySelector('.exec-debug-slot'),nextPlayer=next.querySelector('.exec-playback'),currentPlayer=player.querySelector('.exec-playback')
 if(currentPlayer&&nextPlayer){
  // Keep the native range in the DOM so a drag or keyboard scrub never loses its target.
  currentPlayer.querySelector('.exec-frame-header').replaceWith(nextPlayer.querySelector('.exec-frame-header'))
  const currentActions=currentPlayer.querySelector('.exec-controls-actions'),nextActions=nextPlayer.querySelector('.exec-controls-actions')
  if(currentActions.innerHTML!==nextActions.innerHTML)currentActions.replaceWith(nextActions)
  const range=currentPlayer.querySelector('#exec-step'),replacement=nextPlayer.querySelector('#exec-step')
  range.max=replacement.max;range.value=replacement.value;range.style.cssText=replacement.style.cssText;range.setAttribute('aria-valuetext',replacement.getAttribute('aria-valuetext'))
  currentPlayer.querySelector('.exec-scrubber small').textContent=nextPlayer.querySelector('.exec-scrubber small').textContent
 }else if(nextPlayer)player.replaceChildren(nextPlayer);else player.replaceChildren()
 if(nextPlayer){
  canvas.replaceChildren(next.querySelector('.exec-canvas-column'))
  teaching.replaceChildren(next.querySelector('.exec-teaching-column'))
  debug.replaceChildren(next.querySelector('.exec-debug-column'))
 }else{
  canvas.replaceChildren(next);teaching.replaceChildren();debug.replaceChildren()
 }
 target.dataset.index=String(session.index);target.dataset.playing=String(!!session.playing)
 if(previewOpen&&target.querySelector('.exec-input-preview'))target.querySelector('.exec-input-preview').open=true
 if(debugOpen&&target.querySelector('.exec-debug-details'))target.querySelector('.exec-debug-details').open=true
 const nextViewport=target.querySelector('.viz-viewport');if(scroll&&nextViewport){nextViewport.scrollLeft=scroll.x;nextViewport.scrollTop=scroll.y}
 deskTools.mountVisualLab(target.querySelector('.visual-lab'),session,code,before,renderLiveFrame)
 if(motionAllowed()&&document.documentElement.dataset.motion!=='calm'){
  const newTutor=target.querySelector('.exec-tutor')
  if(newTutor&&oldTutor!==newTutor.textContent){
   const direction=session.index<oldIndex?-1:1,duration=Math.max(110,Math.round(240/Math.max(1,session.speed||1)))
   ;[...newTutor.children].slice(1,5).forEach((el,i)=>el.animate([{opacity:.48,transform:'translateY('+direction*6+'px)'},{opacity:1,transform:'none'}],{duration,delay:i*18,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))
  }
  if(Number.isFinite(oldIndex)&&oldIndex!==session.index)target.querySelector('.exec-step-count')?.animate([{opacity:.5,transform:'translateY('+(session.index<oldIndex?-4:4)+'px)'},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'})
 }
 if(keyboardFocus){const controls=[...target.querySelectorAll('[data-a],[data-viz-node],[data-viz-cell]')];controls.find(el=>key&&el.dataset.a===key||nodeKey&&el.dataset.vizNode===nodeKey||cellKey&&el.dataset.vizCell===cellKey)?.focus({preventScroll:true})}
}
async function openExecution(){
 stop();stopTracePlayback();const problem=id,meta=(await loadTraceCatalog())[problem];if(id!==problem||page!=='desk')return;if(!meta)throw Error('Example format unavailable.')
 const guide=guideFor(problem);liveExecution={id:problem,meta,context:{id:problem,profile:guide.profile,why:guide.why},raw:JSON.stringify(meta.input),index:0,running:false,result:null,speed:1};noteHelp(2)
 popup('Live C++ visualiser',deskTools.traceDialogView(liveExecution,meta,esc,btn));renderLiveFrame();return executeCustom()
}
async function executeCustom(returnToPlayback=false){
 const session=liveExecution;if(!session||session.running)return
 stopTracePlayback();const error=$('#exec-error');error.textContent='';session.raw=$('#exec-input').value
 let input;try{input=deskTools.validateTraceInput(session.raw,session.meta)}catch(e){error.textContent=e.message;return}
 session.input=input;session.running=true;session.result=null;session.index=0;session.vizSelected=null;session.vizLane=null;session.vizOffsets={};session.vizZoom=1;session.predictionOpen=false;session.predictionResult=null;renderLiveFrame()
 try{const result=await deskTools.runTrace(session.id,input);if(liveExecution!==session||!modal.open)return;session.result=result}
 catch(e){if(liveExecution===session&&modal.open)error.textContent=e.message}
 finally{if(liveExecution===session){session.running=false;renderLiveFrame();if(returnToPlayback&&session.result&&matchMedia('(max-width:760px)').matches){$('#exec-step')?.focus({preventScroll:true});$('.exec-playback-slot')?.scrollIntoView({block:'start',behavior:motionAllowed()?'smooth':'auto'})}}}
}
function setExecutionStep(value,prediction=null){const session=liveExecution;if(!session?.result)return;session.index=Math.max(0,Math.min(session.result.frames.length,value));session.predictionOpen=false;session.predictionText='';session.predictionResult=prediction;renderLiveFrame()}
function toggleExecutionPlay(){const session=liveExecution;if(!session?.result)return;if(session.playing){stopTracePlayback();return renderLiveFrame()}if(session.index===session.result.frames.length)session.index=0;session.playing=true;session.predictionOpen=false;renderLiveFrame();traceClock=setInterval(()=>{if(liveExecution!==session||!modal.open){stopTracePlayback();return}if(session.index>=session.result.frames.length-1){stopTracePlayback();setExecutionStep(session.result.frames.length)}else setExecutionStep(session.index+1)},800/(session.speed||1))}
modal.addEventListener('close',()=>{if(liveExecution&&!modal.open){stopTracePlayback();deskTools.cancelTrace();liveExecution=null}})
let sampleRequested=false
function requestTraceSamples(){if(!sampleRequested){sampleRequested=true;loadTraceSamples()}}

const guideFor=problem=>{if(!guides.has(problem))guides.set(problem,deskTools.lessonGuide(problem,L[problem]));return guides.get(problem)}
function coachSession(problem=id){
 if(!coachSessions.has(problem))coachSessions.set(problem,{})
 return coachSessions.get(problem)
}
const hintDepth=()=>Number.isInteger(clock.hintDepth)?Math.min(4,Math.max(0,clock.hintDepth)):hint>=3?4:hint===2?3:hint===1?1:0
function noteHelp(level){clock.hintDepth??=hintDepth();hint=Math.max(hint,level);clock.hint=hint;storeClock();rememberPosition()}
function revealCoachHint(depth){
 const allowed=Math.min(4,hintDepth()+1)
 if(!Number.isInteger(depth)||depth<1||depth>allowed)return
 clock.hintDepth=Math.max(hintDepth(),depth);noteHelp(depth<=2?1:depth===3?2:3);return desk()
}
function practiceGuide(p,problem){
 if(!p.revealed)return ''
 const guide=guideFor(problem),depth=Math.min(4,p.hintDepth||1),q=L[problem]
 return '<div class="reading practice-guide"><div class="between"><h3>Guided help</h3><small>'+depth+' / 4</small></div>'+guide.hints.slice(0,depth).map(item=>'<div class="coach-callout"><strong>'+esc(item.title)+'</strong><p>'+esc(item.text)+'</p></div>').join('')+(depth<4?btn('practiceHint','Reveal next hint','Lightbulb','btn'):'<details><summary>Reference solution</summary><pre><code>'+hilite(q[4])+'</code></pre><p>'+esc(q[5])+'</p></details>')+'</div>'
}
function coachRelated(q){
 const near=D.bank.filter(row=>row[2]!==id&&L[row[2]]&&L[row[2]][9].toLowerCase()===q[9].toLowerCase()).map(row=>row[2])
 const same=D.bank.filter(row=>row[4]===rows[id][4]&&row[2]!==id).map(row=>row[2])
 const next=[...new Set([...near,...same])].slice(0,3)
 return next.length?'<h4>Apply it to related questions</h4><div class="coach-related">'+next.map(i=>btn('q:'+i,esc(rows[i][3]),'BookOpen','queue')).join('')+'</div>':''
}
function dryRunActions(){return '<div class="coach-actions trace-actions">'+btn('execOpen','Run custom C++ input','Code','primary')+btn('predict','Predict next step','Lightbulb','primary')+btn('manualTrace','My own dry run','NotebookPen','btn')+'</div>'}
function openPrediction(reveal=false){
 stop();const modelSteps=model().steps,session=coachSession(),currentStep=reveal?session.predictionStep:(step>=modelSteps.length-1?-1:step),target=currentStep+1
 if(target>=modelSteps.length)return
 if(!reveal){session.predictionStep=currentStep;session.predictionText=''}else session.predictionText=$('#prediction-answer')?.value||session.predictionText||''
 const previous=currentStep>=0?modelSteps[currentStep]:null,next=modelSteps[target]
 return popup('Predict the next step','<p>'+(previous?'Given the current state, what should the algorithm do next?':'Before starting, what initial state should the algorithm establish?')+'</p>'+(previous?'<div class="coach-callout"><strong>'+esc(previous.label)+'</strong><p>'+esc(previous.text)+'</p>'+(previous.stats?'<p>'+esc(previous.stats)+'</p>':'')+'</div>':'<div class="coach-callout"><strong>Problem</strong><p>'+esc(L[id][0])+'</p></div>')+field('Your prediction','<textarea id="prediction-answer" rows="4" maxlength="3000" placeholder="Write what changes and why">'+esc(session.predictionText)+'</textarea>')+(reveal?'<div class="coach-callout prediction-answer"><strong>Compare with the reference step</strong><p>'+esc(next.text)+'</p>'+(next.stats?'<p>'+esc(next.stats)+'</p>':'')+'<small>Check what you predicted and explain any difference.</small></div>'+btn('predictionNext','Continue to this step','Check','primary'):btn('predictionReveal','Reveal reference step','Eye','primary')))
}
function readManualDraft(){
 const editor=$('.manual-worksheet');if(!editor)return
 const draft=manualDrafts.get(id);draft.input=$('#manual-input').value;draft.result=$('#manual-result').value
 draft.rows=[...editor.querySelectorAll('.manual-row')].map(row=>[...row.querySelectorAll('input')].map(input=>input.value))
 return draft
}
function openManualTrace(){
 stop();const q=L[id],guide=guideFor(id)
 if(!manualDrafts.has(id))manualDrafts.set(id,{input:q[8][0],result:'',rows:Array.from({length:3},()=>['','',''])})
 const draft=manualDrafts.get(id),columns=guide.profile.columns
 return popup('My own dry run','<div class="manual-worksheet"><p>Choose your own input and work through the algorithm one state at a time.</p><div class="coach-callout"><strong>What to record</strong><p>'+esc(guide.profile.state)+'</p><small>'+ (examples[id]?'You can also run supported custom inputs in the visualiser.':'This is a guided worksheet for custom inputs. The reference example below is a worked answer, and custom states are your own reasoning.')+'</small></div>'+field('Input','<textarea id="manual-input" rows="2" maxlength="2000">'+esc(draft.input)+'</textarea>')+'<div class="manual-scroll"><div class="manual-head">'+columns.map(column=>'<span>'+esc(column)+'</span>').join('')+'</div>'+draft.rows.map((row,i)=>'<div class="manual-row">'+row.map((value,j)=>'<input aria-label="Step '+(i+1)+' '+esc(columns[j])+'" maxlength="500" value="'+esc(value)+'" placeholder="Step '+(i+1)+'">').join('')+'</div>').join('')+'</div><div class="coach-actions">'+btn('manualAdd','Add step','Plus','btn')+btn('manualReset','Clear worksheet','RotateCcw','btn')+'</div>'+field('Your predicted output','<textarea id="manual-result" rows="2" maxlength="2000">'+esc(draft.result)+'</textarea>')+'<details class="manual-reference"><summary>Compare with the published example</summary><ol>'+q[8].map(value=>'<li>'+esc(value)+'</li>').join('')+'</ol></details><p class="muted">Saved worksheets go in your encrypted private notebook.</p>'+btn('manualSave','Save to private notes','Check','primary')+'</div>')
}
function saveManualTrace(){
 const draft=readManualDraft();if(!draft)return
 const guide=guideFor(id),lines=['Dry run · '+new Date().toLocaleDateString(),'Input: '+draft.input,guide.profile.columns.join(' | '),...draft.rows.filter(row=>row.some(value=>value.trim())).map(row=>row.join(' | ')),'Predicted output: '+draft.result]
 const current=drafts[id]??S.notes[id]??'',updated=(current?current+'\n\n':'')+lines.join('\n')
 if(updated.length>60000)throw Error('Your notebook is too long. Shorten this worksheet or existing notes before saving.')
 S.notes[id]=updated;delete drafts[id];queueSave('Dry run saved to private notes');modal.close();return desk()
}
const param=()=>extraExamples[id]?extraParameter(id):[560,974].includes(id)||!!examples[id]?.[4]&&!!examples[id][1]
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
 const {steps,title}=model(),s=steps[step]||steps[0],atEnd=step===steps.length-1
 const set=steps[0].text
 const values=set.match(/\[\s*-?\d+(?:\s*,\s*-?\d+){1,10}\s*\]/)?.[0]
 const row=values?values.slice(1,-1).split(',').map(v=>'<span>'+esc(v.trim())+'</span>').join(''):''
 return '<div class="stage walkthrough"><div class="between"><small>WORKED EXAMPLE</small><span>'+esc(title)+'</span></div><div class="walkbody"><div class="statebox">'+(step>0?'<div class="exampleinput">'+esc(set)+'</div>':'')+(row&&step===0?'<div class="examplevalues">'+row+'</div>':'')+'<div class="casecopy"><small>'+esc(s.label.toUpperCase())+'</small><p>'+esc(s.text)+'</p></div></div></div>'+controls(steps)+'</div><div class="explain"><h2>'+(atEnd?'Try a follow-up':'Before moving on')+'</h2><p>'+esc(atEnd?L[id][7]:(step===0?L[id][2]:'Can you predict the next state? Compare it with the next step.'))+'</p>'+dryRunActions()+btn('reset','Replay from start','RotateCcw','under')+btn('tab:Lesson','Read explanation','BookOpen','under')+'</div>'
}
function controls(steps){
 return '<div class="controls">'+ib('prev','SkipBack','Previous step')+ib('play',playing?'Pause':'Play',playing?'Pause':'Play')+ib('next','SkipForward','Next step')+'<input aria-label="Trace step" type="range" min="0" max="'+(steps.length-1)+'" value="'+step+'" id="step" aria-valuetext="Step '+(step+1)+' of '+steps.length+'" style="--pct:'+100*step/Math.max(1,steps.length-1)+'%"><span class="step-count">Step '+(step+1)+' / '+steps.length+'</span>'+btn('speed',speed+'×','','speed')+'</div>'
}
function hilite(code){
 return code.split(/(\/\/[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:while|return|int|bool|char|auto|double|class|struct|public|private|long|void|unsigned|false|true|break|continue|for|if|else|const|static|using|typename|nullptr|new|delete|vector|string|unordered_map|unordered_set|map|pair|set|list|queue|stack|priority_queue|size_t|\d+)\b)/g).map((s,i)=>i%2?'<span class="tok'+(s.startsWith('//')?'comment':/^['"\d]/.test(s)?'val':'kw')+'">'+esc(s)+'</span>':esc(s)).join('')
}
function stage(){
if(!examples[id])return walkthrough()
let {a,steps,title,k}=model(),v=steps[step]||steps[0];a=v.a||a
return '<div class="stage"><div class="between"><small>'+title.toUpperCase()+'</small><span>'+(param()?esc(extraExamples[id]?extraExamples[id][4]:'k')+' = '+k:'LC '+id)+'</span></div><div class="arraywrap"><div class="tiles" style="--count:'+a.length+';--length:'+Math.max(2,...a.map(x=>String(x).length))+'">'+a.map((x,i)=>'<div class="tile '+(i>=v.l&&i<=v.r?'lit':'')+'">'+esc(x)+'<small>'+i+'</small></div>').join('')+'<div class="bracket" style="opacity:'+(v.l===-1?0:1)+';left:'+100*v.l/a.length+'%;width:'+100*(v.r-v.l+1)/a.length+'%"></div></div><div class="equation">'+esc(v.stats)+'</div></div>'+controls(steps)+ '</div><div class="explain"><span class="step-explanation-label">'+esc(v.label)+'</span><h2>What changed?</h2><p>'+esc(v.text)+'</p>'+dryRunActions()+btn('input','Try another input','','under')+btn('reset','Reset','','under')+'</div>'
}
function timeline(){
 const steps=model().steps
 return '<div class="step-notes-head"><h3>Step notes</h3><small>'+ (step+1) +' / '+steps.length+'</small></div><div class="step-notes-progress"><i style="--step-fill:'+100*(step+1)/steps.length+'%"></i></div><div class="steps">'+steps.map((s,i)=>'<button type="button" data-a="step:'+i+'" '+(step===i?'aria-current="step"':'')+' class="'+(step===i?'chosen':i<step?'passed':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(s.label)+'</strong></button>').join('')+'</div>'
}
function lesson(){
 const q=L[id]
 if(tab==='Visualise')return '<div class="exec-launch"><span class="exec-launch-icon">'+ic('MonitorPlay',25)+'</span><div><strong>Live C++ visualiser</strong><p>Run any valid custom input and follow the actual data, source and reasoning.</p></div>'+btn('execOpen','Open visualiser','Play','primary')+'</div>'+stage()
 if(tab==='Notes')return '<div class="reading notebook-panel"><div class="notebook-head"><h2>Private notebook</h2><span>'+ic('LockKeyhole',15)+' Encrypted on your device</span></div><p>Only you can read these notes.</p><textarea id="note" rows="9" placeholder="What helped you spot this pattern?">'+esc(drafts[id]??S.notes[id])+'</textarea>'+btn('note','Save notes','Check','primary')+'</div>'
 if(!q)return '<div class="reading"><h2>Your task</h2><p>Try the problem on LeetCode. You can time and log the attempt here.</p>'+lc(id)+emptyAttemptHistory()+'</div>'
 const guide=guideFor(id),session=coachSession(),shared={question:q,guide,esc,btn,ic}
 if(tab==='Practice')return '<article class="coach-page practice-page"><div class="coach-intro"><span class="coach-eyebrow">INDEPENDENT PRACTICE</span><h2>Your task</h2><p>'+esc(q[0])+'</p><p class="muted">Read the full constraints on LeetCode and sketch an approach before opening help.</p><div class="coach-actions">'+lc(id)+btn('tab:Hints','Get progressive hints','Lightbulb','btn')+btn('tab:Recall','Test pattern recognition','Lightbulb','btn')+'</div></div>'+emptyAttemptHistory()+'</article>'
 if(tab==='Hints')return deskTools.hintsView({...shared,depth:hintDepth(),showHinglish:!!session.hinglish})
 if(tab==='C++')return deskTools.solutionView({...shared,selected:session.line,hilite})
 if(tab==='Recall')return deskTools.recallView({...shared,selected:session.choice,followupOpen:!!session.followup})
 requestTraceSamples();return deskTools.explanationView({...shared,related:coachRelated(q),concrete:deskTools.workedExecutionView(traceSamples[id],q,esc,btn)})
}
const hasQuestionAttempts=problem=>!!(latest(problem)||latest(problem,peer?.records||{}))
function emptyAttemptHistory(){return hasQuestionAttempts(id)?'':'<section class="attempt-history"><h3>Attempt history</h3><p class="muted">No attempts yet.</p></section>'}
function analyzeQuestionCode(problem,code){const lesson=L[problem];return deskTools.analyzeCppComplexity(code,lesson?{code:lesson[4],complexity:lesson[5]}:null)}
function comparedAttempts(problem,records){
 return (records[problem]||[]).map((attempt,index)=>({attempt,index,code:typeof attempt.cpp==='string'&&attempt.cpp.trim()?attempt.cpp:'',analysis:analyzeQuestionCode(problem,attempt.cpp)})).reverse()
}
function featuredAttempt(entries){return entries.find(entry=>entry.code)||entries[0]}
const openApproachComparisons=new Set()
document.addEventListener('toggle',event=>{
 const details=event.target
 if(!details.matches?.('[data-approach-comparison]')||!details.isConnected)return
 const problem=comparisonProblem()||id
 if(details.open)openApproachComparisons.add(problem);else openApproachComparisons.delete(problem)
},true)
function attemptEntry(entry,own,showCode=true){
 if(!entry)return '<p class="muted">No attempts yet.</p>'
 const {attempt,index,code}=entry
 const explanation=attempt.approach?'<p class="attempt-approach">'+esc(attempt.approach)+'</p>':''
 const empty=own?'No code saved.':Object.hasOwn(attempt,'cpp')?'No code was saved for this attempt.':'Waiting for the shared attempt to sync.'
 const codeView=showCode?(code?'<pre class="attempt-code" tabindex="0" aria-label="Submitted C++ code"><code>'+deskTools.highlightCpp(code)+'</code></pre>':'<p class="muted">'+empty+'</p>'):''
 const time=deskTools.solutionComplexity(attempt,'time',entry.analysis).value,space=deskTools.solutionComplexity(attempt,'space',entry.analysis).value
 const bounds=time||space?'<div class="attempt-complexities">'+(time?'<span>Time <code>'+esc(time)+'</code></span>':'')+(space?'<span>Space <code>'+esc(space)+'</code></span>':'')+'</div>':''
 const edit=own?btn('editAttemptCode:'+index,code?'Edit solution':'Add code or analysis','Code','btn attempt-edit'):''
 return '<div class="entry shared-attempt"><div class="attempt-heading">'+status(attempt)+' <small>'+when(attempt.time)+'</small></div>'+explanation+bounds+codeView+edit+'</div>'
}
function otherAttempts(entries,primary,own){
 const others=entries.filter(entry=>entry!==primary)
 return others.length?'<details class="other-attempts"><summary>Other attempts ('+others.length+')</summary>'+others.map(entry=>attemptEntry(entry,own)).join('')+'</details>':''
}
function history(entries,own,featured){
 if(!entries.length)return '<p class="muted">No attempts yet.</p>'
 if(!featured)return entries.map(entry=>attemptEntry(entry,own)).join('')
 const primary=featuredAttempt(entries)
 return attemptEntry(primary,own)+otherAttempts(entries,primary,own)
}
function comparisonMarkup(problem,featured=false){
 const own=comparedAttempts(problem,S.records),unlocked=!!(peer&&latest(problem)),partner=unlocked?comparedAttempts(problem,peer.records):[]
 const left=featuredAttempt(own),right=featuredAttempt(partner),canCompare=!!(left?.code&&right?.code)
 const ownContent=canCompare?attemptEntry(left,true,false):history(own,true,featured)
 const partnerContent=!peer?'<p class="muted">Connect and verify your study partner to share solutions.</p>'+btn('invite','Study room','Users'):!unlocked?'<p class="muted">Log your own attempt to unlock your partner’s shared solution.</p>':canCompare?attemptEntry(right,false,false):history(partner,false,featured)
 const columns='<section class="comparison-column"><h3>'+avatar(me())+(featured||canCompare?'Your solution':'Your attempts')+'</h3>'+ownContent+'</section><section class="comparison-column"><h3>'+avatar(peer?.name||'Partner','second')+esc(peer?.name||'Partner')+'</h3>'+partnerContent+'</section>'
 const partnerAnalysis=right?.attempt&&Object.hasOwn(right.attempt,'cpp')?right.attempt:null
 const analysis=left?deskTools.approachComparisonView(left.attempt,partnerAnalysis,peer?.name||'Partner',{open:openApproachComparisons.has(problem),ownAnalysis:left.analysis,partnerAnalysis:partnerAnalysis?right.analysis:null,editButton:btn('editAttemptCode:'+left.index,'Edit code or correct estimate','Code','btn')}):''
 if(!canCompare)return columns+analysis
 const ownHistory=otherAttempts(own,left,true),partnerHistory=otherAttempts(partner,right,false)
 return columns+analysis+deskTools.codeComparisonView(left.code,right.code,peer.name)+(ownHistory?'<div class="comparison-history comparison-history-own">'+ownHistory+'</div>':'')+(partnerHistory?'<div class="comparison-history comparison-history-partner">'+partnerHistory+'</div>':'')
}
function questionSolutions(problem){
 if(!hasQuestionAttempts(problem))return ''
 return '<section class="question-solutions attempt-history" aria-labelledby="question-solutions-title"><div class="question-solutions-heading"><h2 id="question-solutions-title">Your shared solutions</h2><span>'+ic('LockKeyhole',14)+' End-to-end encrypted</span></div><div class="comparison-layout">'+comparisonMarkup(problem,true)+'</div></section>'
}
function comparisonProblem(){return modal.open&&Number(modal.dataset.compareProblem)||null}
let comparisonHtml=''
function renderComparison(){
 const problem=comparisonProblem(),content=$('#comparison-content')
 if(problem&&content){const html=comparisonMarkup(problem);if(comparisonHtml!==html){content.innerHTML=html;comparisonHtml=html}}
}
function openComparison(problem){
 comparisonHtml=comparisonMarkup(problem)
 popup('Compare solutions · #'+problem,'<div class="comparison-toolbar"><span>'+ic('LockKeyhole',16)+' Shared code is encrypted</span>'+btn('refreshComparison','Refresh','RotateCcw')+'</div><p id="comparison-status" class="muted" role="status"></p><div id="comparison-content" class="comparison-layout">'+comparisonHtml+'</div>')
 modal.dataset.compareProblem=String(problem)
 refreshComparison()
}
let editingSharedAttempt=null
function analysisFields(attempt={},problem=id){
 const common=['O(1)','O(log n)','O(n)','O(n log n)','O(n^2)','O(n^3)','O(2^n)','O(n!)','O(n + m)','O(V + E)']
 const preview=typeof attempt.cpp==='string'&&attempt.cpp.trim()?deskTools.automaticAnalysisPreview(analyzeQuestionCode(problem,attempt.cpp)):deskTools.automaticAnalysisPreview(null)
 return '<div id="automatic-analysis-preview" class="automatic-analysis-preview" data-problem="'+problem+'" aria-live="polite">'+preview+'</div><details class="attempt-analysis-details"><summary>Optional complexity corrections</summary><div class="attempt-analysis-fields">'+field('Approach category (optional)','<select id="attempt-strategy"><option value="">Automatic detection</option>'+deskTools.strategyOptions.map(([key,label])=>'<option value="'+key+'"'+(attempt.strategy===key?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>')+'<div class="complexity-inputs">'+field('Time complexity override','<input id="attempt-time-complexity" list="complexity-options" maxlength="100" spellcheck="false" placeholder="Automatic" value="'+esc(attempt.timeComplexity)+'">')+field('Auxiliary space override','<input id="attempt-space-complexity" list="complexity-options" maxlength="100" spellcheck="false" placeholder="Automatic" value="'+esc(attempt.spaceComplexity)+'">')+'</div>'+field('Time bound assumption (optional)','<select id="attempt-time-basis">'+deskTools.timeBasisOptions.map(([key,label])=>'<option value="'+key+'"'+(attempt.timeBasis===key?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>')+'<datalist id="complexity-options">'+common.map(value=>'<option value="'+value+'"></option>').join('')+'</datalist><p class="muted">Leave these fields empty to use automatic estimates. Fill them only if you want to correct or specify the analysis.</p>'+btn('clearComplexityOverrides','Use automatic estimates','RotateCcw','btn')+'</div></details>'
}
let analysisTimer
document.addEventListener('input',event=>{
 const input=event.target
 if(input.id!=='cpp'&&input.id!=='shared-attempt-code')return
 clearTimeout(analysisTimer)
 analysisTimer=setTimeout(()=>{
  const preview=$('#automatic-analysis-preview');if(!preview||!input.isConnected)return
  preview.innerHTML=deskTools.automaticAnalysisPreview(input.value.trim()?analyzeQuestionCode(Number(preview.dataset.problem),input.value):null)
 },220)
})
function readAttemptAnalysis(){return {strategy:$('#attempt-strategy').value,timeComplexity:$('#attempt-time-complexity').value.trim(),spaceComplexity:$('#attempt-space-complexity').value.trim(),timeBasis:$('#attempt-time-basis').value}}
function editAttemptCode(index){
 const problem=comparisonProblem()||id,attempt=S.records[problem]?.[index]
 if(!attempt)return
 editingSharedAttempt={problem,index,time:attempt.time,fromComparison:!!comparisonProblem()}
 popup('Edit shared solution · #'+problem,'<p>Your partner can read this after logging their own attempt.</p>'+field('Your C++ code','<textarea class="attempt-code-input" id="shared-attempt-code" rows="8" maxlength="'+Math.max(16000,attempt.cpp?.length||0)+'" placeholder="Paste your solution from LeetCode">'+esc(attempt.cpp)+'</textarea>')+field('Approach to share','<textarea id="shared-attempt-approach" rows="3">'+esc(attempt.approach)+'</textarea>')+analysisFields(attempt,problem)+btn('saveAttemptCode','Save shared solution','Check','primary'))
}
modal.addEventListener('close',()=>{if(!modal.open&&modal.dataset.compareProblem){delete modal.dataset.compareProblem;if(page==='desk')render()}})
const deskTabIcons={Practice:'Target',Hints:'Lightbulb',Visualise:'MonitorPlay',Lesson:'BookOpen','C++':'Code',Recall:'BrainCircuit',Notes:'NotebookPen'}
const timerButton=(klass='time')=>'<button type="button" data-a="clock" title="Start or pause your timer" aria-label="Start or pause your timer" class="'+klass+'">'+ic(clock.start?'Pause':'Play',20)+'<span data-clock></span></button>'
const timerResetButton=(compact=false)=>'<button type="button" data-a="resetClock" class="'+(compact?'icon timer-reset':'btn timer-reset')+'" title="Reset timer to 00:00" aria-label="Reset study timer">'+ic('RotateCcw',16)+(compact?'':'Reset')+'</button>'
function updateTimerButtons(running){
 for(const button of document.querySelectorAll('[data-a="clock"]'))button.innerHTML=ic(running?'Pause':'Play',20)+'<span data-clock>'+fmt(elapsed())+'</span>'
 for(const state of document.querySelectorAll('.session-state'))state.textContent=running?'Running':(currentPractice()?.clock||clock).ms?'Paused':'Ready'
 tick()
}
function resetStudyTimer(){
 const practice=currentPractice(),timer=practice?.clock||clock
 timer.ms=0;delete timer.start
 if(!practice){storeClock();rememberPosition(false);clearTimeout(positionTimer)}
 queueSave('Timer reset');updateTimerButtons(false)
}
function desk(){
 if(!deskTools){
  shell('<main class="wide desk-loading"><div class="study-page-head"><div><h1>Study desk</h1><p role="status">'+(deskLoadError?'The lessons could not load.':'Loading the study desk…')+'</p></div>'+(deskLoadError?btn('retryDesk','Try again','RotateCcw'):'')+'</div></main>')
  if(!deskLoadError)loadDesk()
  return
 }
 if(currentPractice())return practiceDesk()
 if(!L[id]&&tab!=='Notes')tab='Practice'
 if(tab==='Visualise')step=Math.min(step,model().steps.length-1)
 const q=rows[id],tabs=L[id]?['Practice','Hints','Visualise','Lesson','C++','Recall','Notes']:['Practice','Notes'],selected=tabs.indexOf(tab)
 const state=latest(id),statusText=state?state.result==='Stuck'?'Needs review':state.result==='Old'?'Previously solved':'Solved':'New problem'
 const tabbar='<div class="tabs" role="tablist" aria-label="Study modes">'+tabs.map((t,index)=>'<button type="button" class="desk-tab '+(tab===t?'active':'')+'" id="desk-tab-'+index+'" role="tab" data-a="tab:'+t+'" aria-controls="lesson" aria-selected="'+(tab===t)+'" tabindex="'+(tab===t?0:-1)+'">'+(tab===t?'<i class="tab-indicator" aria-hidden="true"></i>':'')+ic(deskTabIcons[t],16)+'<span>'+t+'</span></button>').join('')+'</div>'
 const summary='<div class="desk-context"><span>'+ic('BookOpen',15)+' Problem #'+id+'</span>'+(tab==='Recall'?'':'<span>'+esc(topics[id])+'</span>')+'<span class="desk-problem-status '+(state&&state.result!=='Stuck'?'complete':'')+'">'+ic(state&&state.result!=='Stuck'?'CircleCheck':state?'RotateCcw':'Circle',13)+statusText+'</span></div>'
 const session='<section class="side-card session-card"><div class="card-heading"><h2>Study session</h2><span class="session-state">'+(clock.start?'Running':clock.ms?'Paused':'Ready')+'</span></div><div class="session-timer"><div class="timer-controls">'+timerButton()+timerResetButton()+'</div><small>Time on this question</small></div><div class="actions">'+btn('log','Log attempt','Check','primary')+btn('compare','Compare',peer&&latest(id)?'Users':'LockKeyhole')+'</div>'+(hasSolved(S.records[id])?btn('cold:'+id,'Cold re-solve','RotateCcw','btn'):'')+'</section>'
 const partners='<section class="side-card partner-card"><div class="card-heading"><h2>Study partners</h2>'+ic('Users',18)+'</div>'+pair()+'</section>'
 const outline=tab==='Visualise'?timeline():tab==='Lesson'?deskTools.lessonOutlineView():queue(D.days[day-1][2])
 shell('<main class="desk" data-desk-tab="'+tab+'" data-problem="'+id+'"><div class="desk-heading">'+summary+'<div class="headline"><h1>'+esc(q[3])+'</h1>'+lc(id)+'</div><div class="desk-mobile-session"><div><small>Study timer</small>'+timerButton('time desk-mini-time')+timerResetButton(true)+'</div>'+btn('log','Log attempt','Check','primary')+'</div></div><section class="desk-workspace">'+tabbar+questionSolutions(id)+'<section id="lesson" role="tabpanel" aria-labelledby="desk-tab-'+selected+'">'+lesson()+'</section></section></main><aside class="desk-sidebar">'+session+'<section id="steps" class="side-card steps-card">'+outline+'</section>'+partners+'<div class="bottom">'+btn('today','Today’s questions','ListChecks')+'</div></aside>')
}
function practiceDesk(){
 const p=currentPractice(),problem=p.ids[p.index],lesson=L[problem],mixed=p.mode==='mixed'
 shell('<main class="wide practice-focus"><div class="study-page-head"><div><small>'+ (mixed?'QUESTION '+(p.index+1)+' OF '+p.ids.length:'FROM MEMORY')+'</small><h1>'+esc(rows[problem][3])+'</h1><p>Try the problem independently before revealing help.</p></div>'+btn('pausePractice','Pause session','Pause')+'</div>'+(mixed?'<div class="practice-segments" aria-label="Question '+(p.index+1)+' of '+p.ids.length+'">'+p.ids.map((_,i)=>'<i class="'+(i<p.index?'visited':i===p.index?'current':'')+'" aria-hidden="true"></i>').join('')+'</div>':'')+'<section class="study-section practice-panel"><div class="between"><span>Session timer</span><div class="timer-controls"><button data-a="clock" class="time" aria-label="Start or pause your timer">'+ic(p.clock.start?'Pause':'Play',16)+'<span data-clock></span></button>'+timerResetButton()+'</div></div><div class="practice-actions">'+lc(problem)+btn('log','Log attempt','Check','primary')+'</div><div class="practice-actions">'+(lesson&&!p.revealed?btn('revealPractice','Reveal help','Eye'):'')+btn('skipPractice','Skip question','SkipForward')+'</div>'+(lesson?practiceGuide(p,problem):'')+'</section></main>')
}
function stopPracticeClock(p){if(p.clock.start){p.clock.ms=(p.clock.ms||0)+Date.now()-p.clock.start;delete p.clock.start}}
function pausePractice(){
 const p=currentPractice();if(!p)return
 stopPracticeClock(p);p.active=false;practiceOpen=false;queueSave('')
}
function startPractice(mode,target){
 const previous=cleanPractice(S.practice,rows)
 if(previous&&previous.mode===mode&&(!target||previous.ids[previous.index]===target)){S.practice=previous}
 else{
  const ids=mode==='mixed'?mixedPractice({bank:D.bank,topics,records:S.records,day}):target&&rows[target]&&hasSolved(S.records[target])?[target]:coldCandidates(S.records,D.bank).slice(0,1)
  if(!ids.length)return toast('Log a solved problem first.')
  if(previous&&!confirm('Replace your unfinished practice session?'))return
  S.practice={mode,ids,index:0,active:false,revealed:false,clock:{ms:0}}
 }
 pause();rememberPosition(false);S.practice.active=true;S.practice.clock.start??=Date.now();practiceOpen=true
 if(modal.open)modal.close();queueSave('');return goto('desk')
}
function advancePractice(message){
 const p=currentPractice();if(!p)return
 if(++p.index<p.ids.length){p.revealed=false;p.hintDepth=0;p.clock={ms:0,start:Date.now()};queueSave(message);return desk()}
 delete S.practice;practiceOpen=false;queueSave(message||'Practice complete');return goto(p.mode==='mixed'?'today':'review')
}
const queue=ids=>'<h3>Today’s core</h3>'+ids.map(i=>btn('q:'+i,esc(rows[i][3]),done(i)?'CircleCheck':'Circle','queue')).join('')
function table(ids,details=false){
 const heading='<div class="tr th"><span>Problem</span><span>You</span><span>'+esc(peer?.name||'Partner')+'</span></div>'
 return '<div class="table '+(details?'bank-table':'')+'">'+heading+ids.map(i=>{
  const row=rows[i],problem=details?'<span class="bank-question"><span class="bank-number">#'+i+'</span><span class="bank-question-copy"><strong>'+esc(row[3])+'</strong><small>'+esc(lessonPattern(i)||topics[i])+' · '+esc(row[1])+'</small></span></span>':'<span><small>'+i+'</small>'+esc(row[3])+'</span>'
  return '<button class="tr" data-a="q:'+i+'">'+problem+status(latest(i))+(peer?status(latest(i,peer.records)):'<span class="muted">—</span>')+'</button>'
 }).join('')+'</div>'
}
function all(day){return D.days[day-1].slice(2,4).flat()}
const title=(label,t,extra='')=>'<div class="eyebrow">'+label+'</div><div class="headline"><h1>'+esc(t)+'</h1>'+extra+'</div>'
function loglist(limit=20){
 return [S,peer].filter(Boolean).flatMap((u,j)=>Object.entries(u.records).flatMap(([i,ls])=>ls.map(a=>({...a,i,user:j?peer.name:me()})))).filter(a=>rows[a.i]).sort((a,b)=>b.time-a.time).slice(0,limit).map(a=>'<button data-a="q:'+a.i+'" class="entry activity"><span class="activity-icon '+(a.result==='Stuck'?'activity-warn':'')+'">'+ic(a.result==='Stuck'?'RotateCcw':'Check',16)+'</span><span class="activity-description"><strong>'+esc(rows[a.i][3])+'</strong><small>'+esc(a.user)+' · '+esc(a.result)+'</small></span><small>'+when(a.time)+'</small></button>').join('')||'<div class="activity-empty"><span>'+ic('CalendarDays',24)+'</span><strong>No attempts yet</strong><p>Start a question to build your study history.</p></div>'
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
return title('Study library','Patterns & interviews')+'<p>Pick a pattern to practise its decision rule, or rehearse one of your target companies.</p><div class="switches">'+btn('patterns','Patterns','Layers',mode==='patterns'?'primary':'btn')+btn('companies','Companies','Users',mode==='companies'?'primary':'btn')+'</div><div class="library-grid">'+(mode==='patterns'?families.map(([name,cue,rule,ex,test,ids])=>'<details class="block library-block"><summary><span class="library-summary">'+ic('Layers',20)+'<span><strong>'+esc(name)+'</strong><small>'+esc(cue)+'</small></span></span><span class="library-progress" aria-label="'+ids.filter(done).length+' of '+ids.length+' problems completed" title="Completed questions"><b class="library-count">'+ids.filter(done).length+' / '+ids.length+'</b><i><em style="--phase-fill:'+Math.round(100*ids.filter(done).length/Math.max(1,ids.length))+'%"></em></i></span></summary><div class="chapter"><h3>When it fits</h3><p>'+cue+'</p><h3>How to reason</h3><p>'+rule+'</p><blockquote>'+ex+'</blockquote><h3>Test yourself</h3><p>'+test+'</p>'+table(ids)+'</div></details>').join(''):'<p>These are practice adaptations of candidate reports from different years and campuses. They do not predict a recruiting round.</p>'+rehearsals.map(([name,ids,refs,task])=>'<details class="block"><summary>'+name+'</summary><div class="chapter"><h3>Rehearsal</h3><p>'+task+'</p>'+table(ids)+'<h3>Reported interviews</h3>'+refs.map(r=>'<p><a target="_blank" rel="noopener" href="'+esc(D.refs[r][1])+'">'+esc(D.refs[r][0])+'</a></p>').join('')+'</div></details>').join(''))+'</div>'
}
let mode='patterns'
const roadmapPhases=new Map()

function sanitise(raw){
 const obj=raw.state||raw
 if(!obj||!obj.records||Array.isArray(obj.records)||typeof obj.records!=='object')throw Error('Select a Tandem progress JSON file.')
 const good=(v,max=20000)=>String(v??'').slice(0,max)
 const result={day:Number.isInteger(obj.day)&&obj.day>=1&&obj.day<=90?obj.day:1,records:{},az:{},notes:{},mocks:{},chat:S.chat||[],baseline:Number.isInteger(obj.baseline)?Math.min(10000,Math.max(0,obj.baseline)):0}
 for(let [i,entries] of Object.entries(obj.records)){
  if(!/^\d+$/.test(i)||!rows[i]||!Array.isArray(entries)||!entries.length)continue
  result.records[i]=entries.map(e=>{
   if(!['Old','Solo','Stuck','Helped'].includes(e.result)||!Number.isFinite(e.time)||!Number.isFinite(e.due)||!Number.isFinite(e.seconds))throw Error('This file contains an invalid attempt.')
   return {result:e.result,time:e.time,due:e.due,gap:Number(e.gap)||1,confidence:Math.min(5,Math.max(1,Number(e.confidence)||3)),hints:Number(e.hints)||0,seconds:Math.max(0,Math.floor(e.seconds)),approach:good(e.approach),cpp:good(e.cpp),strategy:good(e.strategy,40),timeComplexity:good(e.timeComplexity,100),spaceComplexity:good(e.spaceComplexity,100),timeBasis:good(e.timeBasis,20),...(['mixed','cold'].includes(e.practiceMode)?{practiceMode:e.practiceMode,revealed:!!e.revealed}:{})}
  })
 }
 for(let [i,n] of Object.entries(obj.notes||{}))if(/^\d+$/.test(i)&&rows[i])result.notes[i]=good(n,60000)
 for(let [i,n] of Object.entries(obj.az||{}))if(/^\d+$/.test(i)&&D.az[i]&&Number.isInteger(n))result.az[i]=Math.max(0,Math.min(n,D.az[i][1]))
 for(let [i,m] of Object.entries(obj.mocks||{}))if(/^\d+$/.test(i)&&D.days[i-1]?.[2].length===2&&Array.isArray(m.scores)&&m.scores.length===2&&m.scores.every(n=>/^[0-5]$/.test(String(n))))result.mocks[i]={scores:m.scores.map(Number),score:m.scores.map(Number).reduce((a,b)=>a+b,0)}
 result.studyTarget=Number.isInteger(obj.studyTarget)?Math.max(1,Math.min(10,obj.studyTarget)):5
 result.clocks={};for(const [problem,value] of Object.entries(obj.clocks||{}))if(rows[problem]&&value&&Number.isFinite(value.ms))result.clocks[problem]={ms:Math.max(0,Math.min(86400000,value.ms)),hint:Math.max(0,Math.min(3,Number(value.hint)||0)),...(Number.isInteger(value.hintDepth)?{hintDepth:Math.max(0,Math.min(4,value.hintDepth))}:{})}
 result.mistakes=Array.isArray(obj.mistakes)?obj.mistakes.filter(e=>rows[e?.problem]&&mistakeKinds.includes(e.kind)&&typeof e.text==='string'&&e.text.trim()&&Number.isFinite(e.time)).slice(0,1000).map(e=>({id:crypto.randomUUID(),problem:Number(e.problem),kind:e.kind,text:good(e.text,6000),fix:good(e.fix,6000),time:e.time,resolved:!!e.resolved})):[]
 if(obj.resume&&rows[obj.resume.id])result.resume={id:Number(obj.resume.id),tab:good(obj.resume.tab,20),step:Math.max(0,Math.min(10000,Number(obj.resume.step)||0)),hint:Math.max(0,Math.min(3,Number(obj.resume.hint)||0)),clock:{ms:Math.max(0,Math.min(86400000,Number(obj.resume.clock?.ms)||0)),...(Number.isInteger(obj.resume.clock?.hintDepth)?{hintDepth:Math.max(0,Math.min(4,obj.resume.clock.hintDepth))}:{})},...(Array.isArray(obj.resume.input)&&typeof obj.resume.input[0]==='string'?{input:[good(obj.resume.input[0],2000),Number(obj.resume.input[1])||0]}:{})}
 const practice=cleanPractice(obj.practice,rows);if(practice){stopPracticeClock(practice);result.practice={...practice,active:false}}
 result.team=obj.team?.room===U.room?{room:U.room,...cleanTeam(obj.team,U.room)}:S.team
 return result
}
function statSummary(){
 const entries=Object.entries(S.records)
 let fresh=entries.filter(([i,v])=>rows[i]?.[1]!=='Review'&&!v.some(a=>a.result==='Old')&&v.some(a=>['Solo','Helped'].includes(a.result))).length
 let all=entries.flatMap(([i,v])=>v),uniqueDays=new Set(all.map(a=>new Date(a.time).toDateString()))
 const card=(label,v,icon,key)=>'<div><span class="insight-icon">'+ic(icon,19)+'</span><small>'+label+'</small><strong data-roll="insight-'+key+'">'+v+'</strong></div>'
 return '<div class="summary">'+card('New solves',fresh,'CircleCheck','new')+card('Total with baseline',fresh+(S.baseline||0),'TrendingUp','total')+card('Solo attempts',all.filter(a=>a.result==='Solo').length,'Target','solo')+card('Active days',uniqueDays.size,'CalendarDays','days')+'</div><p class="muted">Set your starting LeetCode count in Settings. Earlier solves and review rows are excluded from new solves. Counts use your own logs.</p>'
}
function profile(){
 const account='<section class="settings-account"><h3>Profile & data</h3><div class="settings-block">'+field('Display name','<input id="name" value="'+esc(U.name)+'" maxlength="26">')+field('Starting LeetCode count','<input type="number" min="0" max="10000" id="baseCount" value="'+(S.baseline??0)+'">')+btn('rename','Save profile','Check','primary')+'</div><div class="settings-block"><h4>Progress backup</h4><p>Export your private notes and code, or restore a progress backup.</p>'+btn('export','Export JSON','Download')+field('Restore a progress backup','<input id="backup" type="file" accept=".json,application/json">')+btn('restore','Import selected file','History')+'<p class="muted">Restoring replaces your study data after confirmation.</p></div><div class="settings-block"><h4>Account security</h4><p>Replace your recovery code and sign out other devices if it may have been exposed.</p>'+btn('rotateRecovery','Replace recovery code','LockKeyhole')+'<button type="button" class="btn" id="logout">Sign out</button></div></section>'
 popup('Settings','<div class="settings-layout">'+window.TandemTheme.picker()+account+'</div>')
}
const context=()=>({S,peer,U,D,rows,topics,me,esc,btn,ic,offset:recapOffset})
function makePlan(){return {...adaptivePlan({records:S.records,bank:D.bank,topics,core:D.days[day-1][2],target:S.studyTarget||5}),day}}
function currentPlan(){const p=S.plan;return p?.date===localDay()&&p.day===day&&p.target===(S.studyTarget||5)&&Array.isArray(p.items)&&p.items.every(item=>rows[item.id])?p:makePlan()}
function ensurePlan(){const p=currentPlan();if(p!==S.plan){S.plan=p;queueSave('')}}
function restorePosition(){
 const position=S.resume
 if(!position||!rows[position.id])return
 id=Number(position.id);tab=['Practice','Hints','Visualise','Lesson','C++','Recall','Notes'].includes(position.tab)?position.tab:'Practice'
 hint=Math.min(3,Math.max(0,Number(position.hint)||0));step=Math.max(0,Number(position.step)||0)
 custom={};if(examples[id]&&Array.isArray(position.input)&&typeof position.input[0]==='string')try{trace(id,...position.input);custom[id]=position.input}catch{}
 clock={ms:Math.max(0,Number(position.clock?.ms)||0),hint,...(Number.isInteger(position.clock?.hintDepth)?{hintDepth:Math.max(0,Math.min(4,position.clock.hintDepth))}:{})}
 if(Number.isFinite(position.clock?.start)&&position.clock.start<=Date.now()&&Date.now()-position.clock.start<86400000)clock.start=position.clock.start
}
function rememberPosition(immediate=true){
 const value={id,tab,step,hint,clock:{ms:clock.ms||0,...(Number.isInteger(clock.hintDepth)?{hintDepth:Math.max(0,Math.min(4,clock.hintDepth))}:{}),...(clock.start?{start:clock.start}:{})},...(custom[id]?{input:custom[id]}:{})}
 if(JSON.stringify(S.resume)!==JSON.stringify(value)){
 S.resume=value;clearTimeout(positionTimer)
 if(immediate)queueSave('');else positionTimer=setTimeout(()=>queueSave(''),350)
 }
}
function editMistake(entry){
 popup(entry?'Edit private mistake':'New private mistake',field('LeetCode problem number','<input id="mistakeProblem" type="number" min="1" value="'+(entry?.problem||id)+'">')+field('Mistake type','<select id="mistakeKind">'+mistakeKinds.map(kind=>'<option '+(kind===entry?.kind?'selected':'')+'>'+esc(kind)+'</option>').join('')+'</select>')+field('What happened?','<textarea id="mistakeText" rows="3" maxlength="6000">'+esc(entry?.text||'')+'</textarea>')+field('What will you do differently?','<textarea id="mistakeFix" rows="3" maxlength="6000">'+esc(entry?.fix||'')+'</textarea>')+'<p class="muted">This entry stays in your encrypted personal notebook.</p>'+btn('saveMistake:'+(entry?.id||'new'),'Save private entry','Check','primary'))
}
function saveMistake(entryId){
 const problem=Number($('#mistakeProblem').value),kind=$('#mistakeKind').value,text=$('#mistakeText').value.trim(),fix=$('#mistakeFix').value.trim()
 if(!rows[problem])throw Error('Choose a problem in the Tandem bank.')
 if(!mistakeKinds.includes(kind)||!text)throw Error('Describe the mistake.')
 S.mistakes??=[]
 const previous=S.mistakes.find(e=>e.id===entryId),entry={id:previous?.id||crypto.randomUUID(),problem,kind,text:text.slice(0,6000),fix:fix.slice(0,6000),time:previous?.time||Date.now(),resolved:previous?.resolved||false}
 if(previous)S.mistakes[S.mistakes.indexOf(previous)]=entry;else S.mistakes.push(entry)
 queueSave('Private mistake saved');modal.close();goto('journal')
}
function teamSettings(){return cleanTeam(S.team,U.room)}
function updateTeam(change){S.team={room:U.room,...teamSettings(),...change};queueSave('Partner settings saved');modal.close();render()}
function showHeat(key){
 const list=(records,name)=>'<h3>'+esc(name)+'</h3>'+attempts(records).filter(a=>localDay(a.time)===key&&a.result!=='Old'&&rows[a.id]).map(a=>btn('q:'+a.id,esc(rows[a.id][3])+'<small>'+esc(a.result)+' · '+Math.round(a.seconds/60)+' min</small>','','maprow')).join('')||''
 const own=attempts(S.records).filter(a=>localDay(a.time)===key&&a.result!=='Old')
 const other=attempts(peer?.records).filter(a=>localDay(a.time)===key&&a.result!=='Old')
 return popup(new Date(key+'T12:00:00').toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}),(own.length?list(S.records,me()):'<p>No personal study attempts that day.</p>')+(peer?(other.length?list(peer.records,peer.name):'<p>'+esc(peer.name)+' had no study attempts.</p>'):''))
}
function todayDashboard(){
 const [,topic,core,extra,tip]=D.days[day-1],plan=currentPlan(),activity=activityByDay(S.records),today=localDay(),streakDays=streak(activity).current
 const completedToday=Object.values(S.records).filter(records=>records.some(a=>a.result!=='Old'&&localDay(a.time)===plan.date)).length
 const dailyTotal=plan.target||S.studyTarget||5,dailyPercent=Math.min(100,Math.round(100*completedToday/Math.max(1,dailyTotal)))
 const recent=Array.from({length:7},(_,index)=>{const key=shiftDay(today,index-6),attempts=activity[key]?.attempts||0;return {key,attempts,count:chartMode==='solves'?(activity[key]?.solved.size||0):attempts}}),max=Math.max(1,...recent.map(d=>d.count)),weekTotal=recent.reduce((total,d)=>total+d.count,0)
 const nextProblem=plan.items.find(item=>!(S.records[item.id]||[]).some(a=>a.result!=='Old'&&localDay(a.time)===plan.date))||plan.items[0]
 const resume=S.resume&&rows[S.resume.id]?rows[S.resume.id]:null
 const action=(key,icon,label,detail)=>'<button class="dashboard-action" data-a="'+key+'"><span class="action-icon">'+ic(icon,19)+'</span><span><strong>'+esc(label)+'</strong><small>'+esc(detail)+'</small></span>'+ic('ChevronRight',18)+'</button>'
 const stat=(label,value,caption,icon,key,id,detail)=>'<button class="dashboard-stat premium-stat" data-a="'+key+'"><span class="stat-icon">'+ic(icon,20)+'</span><span class="stat-copy"><strong>'+esc(label)+'</strong><small>'+esc(caption)+'</small></span><strong class="stat-value" data-roll="'+id+'">'+value+'</strong><span class="stat-visual">'+detail+'</span></button>'
 const meter=(value,max)=>'<span class="metric-meter" aria-hidden="true"><i style="--metric-progress:'+Math.min(100,Math.round(value/Math.max(1,max)*100))+'%"></i></span>'
 const weekDots='<span class="metric-days" aria-hidden="true">'+recent.map(d=>'<i class="'+(d.attempts?'active':'')+'"></i>').join('')+'</span>'
 const unit=chartMode==='solves'?'solves':'attempts'
 const chartSwitch='<div class="chart-switch" aria-label="Chart metric">'+['attempts','solves'].map(mode=>'<button type="button" data-a="chartMode:'+mode+'" aria-pressed="'+(mode===chartMode)+'">'+(mode===chartMode?'<i class="chart-indicator" aria-hidden="true"></i>':'')+'<span>'+(mode==='solves'?'Solved':'Attempts')+'</span></button>').join('')+'</div>'
 const chart='<section class="dashboard-card weekly-card premium-chart"><div class="card-heading"><div><h2>Study activity</h2><p>Last 7 days</p></div>'+btn('stats','Insights','ChartNoAxesColumn','bare')+'</div><div class="chart-summary"><div class="chart-total"><strong data-roll="weekly-attempts">'+weekTotal+'</strong><span>'+(weekTotal===1?unit.slice(0,-1):unit)+'</span></div>'+chartSwitch+'</div><div class="activity-chart">'+recent.map(d=>'<button data-a="heat:'+d.key+'" class="chart-column '+(d.key===today?'chart-today':'')+'" title="'+d.key+' | '+d.count+' '+unit+'" aria-label="'+d.key+' | '+d.count+' '+unit+'"><span class="chart-track"><i style="--bar-height:'+Math.round(d.count/max*100)+'%"></i><b>'+d.count+'</b></span><small>'+new Date(d.key+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})+'</small></button>').join('')+'</div></section>'
 const date=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})
 const totalDone=mycount(),reviews=due().length
 const stats='<div class="dashboard-stats premium-stats">'+stat('Completed',totalDone,'of 515 problems','CircleCheck','stats','dashboard-completed',meter(totalDone,D.bank.length))+stat('Review queue',reviews,'Ready for revision','RotateCcw','review','dashboard-due',meter(reviews,Math.max(totalDone,reviews)))+stat('Current streak',streakDays,streakDays===1?'Day of practice':'Days of practice','TrendingUp','stats','dashboard-streak',weekDots)+'</div>'
 const hero='<section class="dashboard-hero premium-hero"><span class="hero-atmosphere" aria-hidden="true"></span><span class="hero-beam" aria-hidden="true"></span><div class="hero-copy"><span class="hero-tag">'+ic('CalendarDays',15)+' Day '+day+' of 90</span><h2>'+esc(topic)+'</h2><p>'+esc(tip)+'</p>'+(nextProblem?'<button type="button" data-a="q:'+nextProblem.id+'" class="hero-next"><span class="hero-next-icon">'+ic('BookOpen',18)+'</span><span class="hero-next-copy"><small>Up next</small><strong>'+esc(rows[nextProblem.id][3])+'</strong></span>'+ic('ChevronRight',17)+'</button>':'')+'<div class="hero-actions">'+(resume?btn('resume','Continue studying','Play','primary'):nextProblem?btn('q:'+nextProblem.id,'Start today’s practice','Play','primary'):btn('bank','Browse problems','BookOpen','primary'))+btn('mixed',S.practice?.mode==='mixed'?'Resume mixed practice':'Mixed practice','Shuffle','btn')+'</div></div><button class="hero-progress-orbit premium-dial" data-a="stats" aria-label="'+dailyPercent+' percent of today’s plan completed" style="--goal-angle:'+(dailyPercent*3.6-90)+'deg"><span class="orbit-ticks" aria-hidden="true"></span><span class="orbit-decor orbit-outer"></span><span class="orbit-decor orbit-inner"></span><span class="daily-ring" style="--ring-value:'+dailyPercent+'%"><span class="ring-center"><small>DAILY GOAL</small><strong><span data-roll="goal-completed">'+completedToday+'</span><em>/ '+dailyTotal+'</em></strong><span>'+dailyPercent+'% completed</span></span></span><span class="orbit-progress-marker" aria-hidden="true"><i></i></span></button><div class="hero-progress"><span>Current day</span><div><i style="--fill:'+Math.round(day/90*100)+'%"></i></div><strong>'+day+' / 90</strong></div></section>'
 const quick='<section class="dashboard-card quick-card"><div class="card-heading"><h2>Quick actions</h2></div>'+action(resume?'resume':nextProblem?'q:'+nextProblem.id:'bank','Play',resume?'Resume question':'Open a question',resume?resume[3]:nextProblem?rows[nextProblem.id][3]:'Browse the problem bank')+action('mixed','Shuffle','Blind mixed practice','Train pattern recognition')+action('review','RotateCcw','Spaced repetition','Revisit due questions')+action('journal','NotebookPen','Mistake journal','Review notes from attempts')+'</section>'
 const curriculum='<section class="study-section curriculum-card"><div class="study-section-head"><div><h2>Curriculum</h2><p class="study-help">'+esc(topic)+'</p></div>'+btn('bank','All problems','BookOpen','bare')+'</div><h3>Core · '+core.filter(done).length+' / '+core.length+'</h3>'+table(core)+(extra.length?'<h3>Optional</h3>'+table(extra):'')+'</section>'
 return '<div class="dashboard-heading study-page-head premium-heading"><div><h1>Today’s practice</h1><p>'+(U.name==='Learner'?'Your daily study plan.':'Welcome back, '+esc(me())+'.')+'</p></div><div class="dashboard-heading-actions"><span class="dashboard-date">'+ic('CalendarDays',15)+esc(date)+'</span>'+btn('map','View roadmap','Map','btn')+'</div></div><div class="dashboard-top premium-overview">'+hero+stats+'</div><div class="dashboard-grid premium-dashboard-grid"><div class="dashboard-primary">'+adaptiveView({...context(),plan})+curriculum+'</div><div class="dashboard-secondary">'+chart+quick+'<section class="dashboard-card activity-card"><div class="card-heading"><h2>Recent activity</h2>'+btn('room','Together','Users','bare')+'</div>'+loglist(5)+'</section></div></div>'

}
function pageBody(){
if(page==='library')return library()
if(page==='journal')return journalView({...context(),mode:journalMode})
let [n,t,core,extra,tip]=D.days[day-1]
if(page==='today')return todayDashboard()
if(page==='map'){
 const assigned=D.days.flatMap(d=>d[2]),finished=assigned.filter(done).length,progress=Math.round(1000*finished/Math.max(1,assigned.length))/10
 return title('90-day study plan','Roadmap',btn('today','Current day','CalendarDays'))+
 '<section class="roadmap-overview"><div class="roadmap-overview-icon">'+ic('Map',27)+'</div><div><small>Current day</small><strong>Day '+day+' <em>of 90</em></strong><p>'+esc(t)+'</p></div><div class="roadmap-overview-progress"><div><span>Core assignments completed</span><b>'+finished+' / '+assigned.length+'</b></div><i><em style="--phase-fill:'+progress+'%"></em></i></div></section>'+
 D.groups.map(([a,b,name])=>{
  const dates=D.days.slice(a-1,b),ids=dates.flatMap(d=>d[2]),complete=ids.filter(done).length,phase=Math.round(complete*100/Math.max(1,ids.length)),current=day>=a&&day<=b
  const open=roadmapPhases.get(String(a))??current
  return '<details class="block roadmap-phase '+(current?'current-phase':'')+'" data-phase-start="'+a+'" '+(open?'open':'')+'><summary><span class="phase-copy"><small>Days '+String(a).padStart(2,'0')+' – '+b+'</small><strong>'+esc(name)+'</strong></span><span class="phase-summary-progress"><b>'+complete+' / '+ids.length+'</b><i><em style="--phase-fill:'+phase+'%"></em></i></span></summary>'+dates.map(([j,x,c])=>'<button data-a="day:'+j+'" class="maprow '+(day===j?'selected':'')+'"><small>Day '+j+'</small><span class="map-day-title">'+esc(x)+(day===j?'<span class="phase-current-label">Current</span>':'')+'</span><span class="map-day-progress"><b>'+c.filter(done).length+' / '+c.length+'</b><i><em style="--day-progress:'+Math.round(c.filter(done).length/Math.max(1,c.length)*100)+'%"></em></i></span></button>').join('')+'</details>'
 }).join('')
}
if(page==='bank')return title('515 questions','Problem bank')+'<div class="tools bank-tools"><label class="bank-search-field">'+ic('Search',18)+'<input type="search" id="find" aria-label="Search problems" placeholder="Find by title, LC number or pattern" value="'+esc(search)+'"></label><label class="bank-filter-field">'+ic('SlidersHorizontal',17)+'<select id="filter" aria-label="Filter problems">'+['All','Core','Stretch','Swap','Review','With lesson','Unsolved'].map(x=>'<option '+(x===filter?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div><div id="results">'+results()+'</div>'
if(page==='review')return '<div class="study-page-head"><div><small>SPACED REPETITION</small><h1>Review schedule</h1><p>Intervals adapt to your confidence, results and previous attempts.</p></div>'+((S.practice?.mode==='cold'||coldCandidates(S.records,D.bank).length)?btn('cold',S.practice?.mode==='cold'?'Resume cold re-solve':'Cold re-solve','RotateCcw','primary'):'')+'</div>'+reviewView(context())
if(page==='mock'){
 const mocks=D.days.filter(d=>d[2].length===2)
 return title('17 timed pairs','Blind mocks')+'<p>Use fresh questions. Give each solution one point each for approach, correct code, speed, testing and complexity.</p><div class="mock-grid">'+mocks.map(([j,t,c,e,f])=>{
  const attempt=S.mocks[j],scored=Number.isFinite(attempt?.score),running=!!attempt?.start
  return '<article class="mock mock-panel"><div class="mock-card-title"><span class="mock-icon">'+ic('Timer',21)+'</span><div><strong>Day '+j+'</strong><small>'+ (running?'In progress':scored?'Scored':'Ready to start') +'</small></div><span class="mock-duration">'+(parseInt(f)||70)+' min</span></div><div class="mock-problems">'+c.map(i=>'<a href="'+link(i)+'" target="_blank" rel="noopener">#'+i+' '+ic('ExternalLink',14)+'</a>').join('')+'</div><div class="mock-card-footer"><span class="mock-score"><i style="--mock-fill:'+(scored?attempt.score*10:0)+'%"></i><b>'+esc(attempt?.score??'—')+' / 10</b></span>'+btn('mock:'+j,running?'Resume':scored?'Open score':'Open mock','Timer','btn')+'</div></article>'
 }).join('')+'</div>'
}
if(page==='room')return '<div class="study-page-head together-head"><div><small>PRIVATE STUDY SPACE</small><h1>Together</h1><div class="together-people">'+avatar(me())+(peer?avatar(peer.name,'second'):'')+'<span>'+(peer?esc(me())+' & '+esc(peer.name)+' · '+(peer.online?'Partner online':'Partner offline'):'Your private workspace')+'</span></div></div>'+btn('invite',peer?'Manage room':'Invite partner','Users','primary')+'</div>'+teamView(context())+activityView(context())+'<div class="study-two-col">'+recapView(context())+weaknessView({...context(),shared:true})+'</div><section class="study-section"><h2>Today · Day '+day+'</h2>'+table(all(day))+'</section>'+(peer?'<section class="study-section"><h2>Discussion</h2><div class="tools"><input id="message" placeholder="Ask a question or share a tip" maxlength="500">'+btn('send','Send','Send','primary')+'</div>'+[...S.chat.filter(m=>m.room===U.room).map(m=>({...m,n:me()})),...peer.chat.map(m=>({...m,n:peer.name}))].sort((a,b)=>b.t-a.t).map(m=>'<div class="entry"><b>'+esc(m.n)+'</b> <small>'+when(m.t)+'</small><p>'+esc(m.text)+'</p></div>').join('')+'</section>':'')+'<section class="study-section"><h2>Recent activity</h2>'+loglist()+'</section>'
if(page==='stats')return '<div class="study-page-head"><div><small>PERSONAL PROGRESS</small><h1>Insights</h1><p>Understand what is improving and what needs more work.</p></div>'+btn('export','Export JSON','Download')+'</div>'+statSummary()+activityView({...context(),peer:null})+'<div class="study-two-col">'+weaknessView({...context(),peer:null})+recapView({...context(),peer:null})+'</div><section class="study-section"><h2>Curriculum coverage</h2><p>'+mycount()+' questions completed · '+due().length+' due for review</p>'+D.groups.map(([a,b,g])=>{let ids=D.days.slice(a-1,b).flatMap(d=>d[2]);return '<div class="metric"><span>'+g+'</span><progress value="'+ids.filter(done).length+'" max="'+ids.length+'"></progress><b>'+ids.filter(done).length+' / '+ids.length+'</b></div>'}).join('')+'</section><section class="study-section"><h2>Striver A2Z</h2><p>Enter the item count you’ve completed on the <a href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" target="_blank" rel="noopener">original sheet</a>.</p>'+D.az.map(([name,n,d,tip],j)=>'<label class="metric"><span>'+name+'<small>'+tip+'</small></span><input data-az="'+j+'" type="number" value="'+(S.az[j]||0)+'" min="0" max="'+n+'"> / '+n+'</label>').join('')+'</section>'
}
function results(){let ids=D.bank.filter(([d,k,i,t,p])=>([i,t,p,lessonPattern(i)].join(' ').toLowerCase().includes(search.toLowerCase()))&&(!filter||filter==='All'||k===filter||filter==='With lesson'&&lessonPattern(i)||filter==='Unsolved'&&!done(i))).map(x=>x[2]);return '<div class="bank-result-meta"><strong>'+ids.length+' '+(ids.length===1?'question':'questions')+'</strong><small>'+esc(filter||'All')+'</small></div>'+(ids.length?table(ids,true):'<p class="bank-empty">No problems match your search.</p>')}
function render(){
 for(const phase of document.querySelectorAll('[data-phase-start]')){
  const target=phase.dataset.accordionTarget
  const open=target===undefined?phase.open:target==='true'
  if(open===phase.classList.contains('current-phase'))roadmapPhases.delete(phase.dataset.phaseStart)
  else roadmapPhases.set(phase.dataset.phaseStart,open)
 }
 const heatScroll=$('.heat-scroll')?.scrollLeft
 if(page==='desk')desk();else shell('<main class="wide view-'+page+(page==='today'?' dashboard':'')+'">'+pageBody()+'</main>')
 const heat=$('.heat-scroll');if(heat)heat.scrollLeft=heatScroll??heat.scrollWidth
 const nav=$('nav'),active=nav?.querySelector('.nav.on')
 if(nav&&active&&matchMedia('(max-width:680px)').matches)nav.scrollLeft=Math.max(0,active.offsetLeft-nav.clientWidth/2+active.offsetWidth/2)
}

function stop(){clearInterval(playing);playing=null}
let activeTransition=null,activeShared=null,transitionRevision=0
function goto(p,animate=true){
 const revision=++transitionRevision;activeTransition?.skipTransition()
 if(activeShared)activeShared.style.viewTransitionName=''
 activeShared=null
 const oldHeading=$('main h1');if(oldHeading?.style.viewTransitionName==='question-title')oldHeading.style.viewTransitionName=''
 if(p!=='desk')pausePractice();const changed=page!==p;stop();page=p;document.body.classList.remove('focus');if(p==='today')ensurePlan()
 const source=p==='desk'&&interactionOrigin?.dataset.a?.startsWith('q:')?(interactionOrigin.querySelector('strong')||interactionOrigin.querySelector('span:first-child')):null
 const shared=source?.getBoundingClientRect().width?source:null
 const update=()=>{if(revision!==transitionRevision)return;render();window.scrollTo(0,0);if(shared){const heading=$('main h1');if(heading)heading.style.viewTransitionName='question-title'}}
 if((changed||shared)&&animate&&document.startViewTransition&&motionAllowed()){
  if(shared){shared.style.viewTransitionName='question-title';activeShared=shared}
  const transition=document.startViewTransition(update);activeTransition=transition
  transition.ready.catch(()=>{})
  transition.finished.catch(()=>{}).finally(()=>{if(activeTransition===transition){if(shared)shared.style.viewTransitionName='';activeShared=null;const heading=$('main h1');if(heading?.style.viewTransitionName==='question-title')heading.style.viewTransitionName='';activeTransition=null}})
 }else{activeTransition=null;render();window.scrollTo(0,0)}
}
function updateStep(i){
 const previous=step,oldBracket=$('.stage .bracket')?.getBoundingClientRect()
 const oldTiles=[...document.querySelectorAll('.stage .tile')].map(el=>({value:el.firstChild?.textContent,lit:el.classList.contains('lit')}))
 step=Math.max(0,Math.min(model().steps.length-1,i))
 const html=document.createElement('div');html.innerHTML=stage()
 const parts=examples[id]?['.tiles','.equation','.explain']:['.walkbody','.explain']
 for(const selector of parts)$(selector)?.replaceWith(html.querySelector(selector))
 const controls=$('.controls'),range=controls?.querySelector('#step'),count=controls?.querySelector('.step-count'),play=controls?.querySelector('[data-a="play"]'),rate=controls?.querySelector('[data-a="speed"]')
 if(range){range.max=model().steps.length-1;range.value=step;range.style.setProperty('--pct',100*step/Math.max(1,Number(range.max))+'%');range.setAttribute('aria-valuetext','Step '+(step+1)+' of '+model().steps.length)}
 if(count)count.textContent='Step '+(step+1)+' / '+model().steps.length
 if(play){const text=playing?'Pause':'Play';play.innerHTML=ic(text);play.title=text;play.setAttribute('aria-label',text)}
 if(rate)rate.textContent=speed+'×'
 $('#steps').innerHTML=timeline()
 if(!motionAllowed()||previous===step)return
 const bracket=$('.stage .bracket'),now=bracket?.getBoundingClientRect()
 if(oldBracket&&now&&oldBracket.width>0&&now.width>0)bracket.animate([{transform:'translateX('+(oldBracket.x-now.x)+'px) scaleX('+oldBracket.width/now.width+')',transformOrigin:'left'},{transform:'none',transformOrigin:'left'}],{duration:280,easing:'cubic-bezier(.16,1,.3,1)'})
 if(document.documentElement.dataset.motion==='calm')return
 const direction=step<previous?-1:1
 $('.steps button.chosen span')?.animate([{transform:'scale(.84)'},{transform:'scale(1.1)'},{transform:'none'}],{duration:250,easing:'cubic-bezier(.16,1,.3,1)'})
 document.querySelectorAll('.stage .tile').forEach((tile,index)=>{
  const old=oldTiles[index],value=tile.firstChild?.textContent
  if(!old||old.value!==value||(!old.lit&&tile.classList.contains('lit')))tile.animate([{transform:'translateY(4px) scale(.93)',opacity:.55},{transform:'none',opacity:1}],{duration:240,delay:Math.min(index*16,80),easing:'cubic-bezier(.16,1,.3,1)'})
 })
 for(const selector of ['.stage .walkbody','.stage .equation','.explain']){
  const el=$(selector);if(el)el.animate([{opacity:.55,transform:'translateY('+direction*5+'px)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.16,1,.3,1)'})
 }
}
async function encryptedUpdate(vault=U.vault,state=S,name=U.name){
 const version=U.version+1
 const [encrypted,shared]=await Promise.all([encryptPrivate(vault,profileId,version,name,state),encryptShared(U.pairError?null:activePair(vault,U.pairTag),profileId,version,name,state,U.room)])
 return {version:U.version,pairTag:U.pairTag,state:encrypted,shared}
}
const draftKey=storageKey('pending-draft'),flightKey=storageKey('pending-flight'),conflictKey=storageKey('sync-conflict'),draftContext='tandem:pending:'+profileId
const ownerKey=storageKey('offline-owner'),offlineOwner=sessionStorage.getItem(ownerKey)||crypto.randomUUID()
sessionStorage.setItem(ownerKey,offlineOwner)
let draftWrite=0,refreshAfterSave=false,latestDraftSequence=0,persistedSequence=0,recoveredSource=null
function updateSyncStatus(status){
 const indicator=$('#sync-status'),offline=localMode||!navigator.onLine
 indicator.hidden=!status.dirty&&!status.error&&!offline;indicator.dataset.error=String(!!status.error||offline)
 indicator.textContent=status.blocked?'Sync conflict · review':offline?(status.dirty?(persistedSequence===latestDraftSequence?'Offline · saved on device':'Offline · saving draft'):'Offline · study desk ready'):status.error?'Unsynced · retry':'Saving…'
}
const saveQueue=createSaveQueue({
 prepare:async item=>({op:'save',...await encryptedUpdate(U.vault,item.state,item.name)}),
 send:api,
 canSend:()=>navigator.onLine,
 onDraft(item){
 latestDraftSequence=item.sequence
 const revision=++draftWrite,draft={sequence:item.sequence,baseVersion:U.version,pairTag:U.pairTag,name:item.name,state:item.state}
 seal(U.vault.dataKey,draft,draftContext).then(async value=>{
 if(revision!==draftWrite||!saveQueue.status().dirty)return
 try{sessionStorage.setItem(draftKey,value)}catch{}
 await writePending(profileId,offlineOwner,{draft:value,sequence:item.sequence})
 if(revision===draftWrite){persistedSequence=item.sequence;updateSyncStatus(saveQueue.status())}
 }).catch(()=>{})
 },
 async onFlight(item){const flight={sequence:item.sequence,version:item.payload.version,pairTag:item.payload.pairTag,state:item.payload.state};try{sessionStorage.setItem(flightKey,JSON.stringify(flight))}catch{};await writePending(profileId,offlineOwner,{flight}).catch(()=>{})},
 async onCommit(result,item){U.version=result.version;U.syncToken=null;localMode=false;await cacheSnapshot({...U.encryptedSnapshot,version:result.version,state:item.payload.state,syncToken:null}).catch(()=>{});for(const [problem,key] of legacyClockKeys)if(item.state.clocks?.[problem]){sessionStorage.removeItem(key);legacyClockKeys.delete(problem)}if(item.state.resume)sessionStorage.removeItem(storageKey('last'));if(item.message)toast(item.message)},
 onIdle(){draftWrite++;persistedSequence=latestDraftSequence;sessionStorage.removeItem(draftKey);sessionStorage.removeItem(flightKey);sessionStorage.removeItem(conflictKey);clearPending(profileId,offlineOwner).catch(()=>{});if(recoveredSource){clearPending(profileId,recoveredSource.owner,recoveredSource.updated).catch(()=>{});recoveredSource=null}if(refreshAfterSave){refreshAfterSave=false;setTimeout(()=>refresh().catch(()=>{}),0)}},
 onStatus(status){
 updateSyncStatus(status)
 if(status.blocked&&![401,403].includes(status.error?.status)){sessionStorage.setItem(conflictKey,'1');if(status.dirty)writePending(profileId,offlineOwner,{conflict:true}).catch(()=>{})}
 }
})
function queueSave(message='Saved',refreshAfter=false){refreshAfterSave||=refreshAfter;saveQueue.enqueue({name:U.name,state:structuredClone(S),message})}
function flushSaves(){return saveQueue.flush()}
waitBeforeLogout(flushSaves)
window.addEventListener('online',async()=>{updateSyncStatus(saveQueue.status());try{await saveQueue.flush();await refresh()}catch{}finally{updateSyncStatus(saveQueue.status())}})
window.addEventListener('offline',()=>{localMode=true;updateSyncStatus(saveQueue.status());if(peer)peer={...peer,online:false};if(!modal.open)render()})
window.addEventListener('beforeunload',e=>{if(saveQueue.status().dirty&&persistedSequence!==latestDraftSequence){e.preventDefault();e.returnValue=''}})
async function restorePending(){
 let encrypted=sessionStorage.getItem(draftKey),storedFlight=sessionStorage.getItem(flightKey),durable=null
 try{
 durable=await storedPending(profileId,offlineOwner)
 if(!durable&&!encrypted&&!storedFlight){const alternatives=await pendingForProfile(profileId);durable=alternatives[0]||null;if(durable)recoveredSource={owner:durable.owner,updated:durable.updated}}
 if(durable){encrypted??=durable.draft;storedFlight??=(durable.flight?JSON.stringify(durable.flight):null)}
 }catch{}
 if(!encrypted&&!storedFlight)return
 try{
 const flight=storedFlight?JSON.parse(storedFlight):null
 const accepted=flight&&initial.version===flight.version+1&&initial.state===flight.state&&initial.pairTag===flight.pairTag
 let draft=encrypted?await unseal(U.vault.dataKey,encrypted,draftContext):null
 if(flight&&!accepted&&(!draft||flight.sequence>draft.sequence))draft={...await decryptPrivate(U.vault,profileId,flight.version+1,flight.state),baseVersion:flight.version,pairTag:flight.pairTag,sequence:flight.sequence}
 const alreadySaved=draft&&draft.name===U.name&&sameStudyState(draft.state,U.state)
 if(!draft||alreadySaved||(accepted&&draft.sequence<=flight.sequence)){sessionStorage.removeItem(draftKey);sessionStorage.removeItem(flightKey);sessionStorage.removeItem(conflictKey);if(durable)await clearPending(profileId,durable.owner,durable.updated).catch(()=>{});return}
 saveQueue.resumeSequence(Math.max(draft.sequence||0,flight?.sequence||0))
 const compatible=draft.pairTag===U.pairTag&&(draft.baseVersion===U.version||(flight&&flight.pairTag===U.pairTag&&flight.sequence<=draft.sequence&&(accepted||flight.version===U.version)))&&!sessionStorage.getItem(conflictKey)&&!durable?.conflict
 S={records:{},notes:{},chat:[],az:{},mocks:{},...draft.state};U.name=draft.name;day=S.day||1
 queueSave('Recovered progress saved')
 if(!compatible)saveQueue.block(Error('A different device saved changes. Export your unsynced draft before discarding it.'))
 }catch{saveQueue.block(Error('The pending draft cannot be opened with this recovery key.'))}
}
async function refresh(body,force=false){
if(!body&&(saving||saveQueue.status().dirty||!navigator.onLine))return
let raw=await api(body,body?undefined:U.syncToken)
if(!raw.unchanged)cacheSnapshot(raw).catch(()=>{})
updateSyncStatus(saveQueue.status())
if(raw.unchanged||saving||saveQueue.status().dirty||raw.version<U.version)return
let v=await decryptSnapshot(wrap,raw,U)
if(saving||saveQueue.status().dirty||v.version<U.version)return
let old=JSON.stringify(peer),changed=v.version>U.version
const roomChanged=v.peerPublic!==U.peerPublic||v.pairTag!==U.pairTag||v.handshake?.confirmed!==U.handshake?.confirmed||v.hasInvite!==U.hasInvite||v.pairError!==U.pairError
const comparing=!!comparisonProblem(),partnerChanged=old!==JSON.stringify(v.partner)
if((changed||partnerChanged)&&!body&&!force&&!comparing&&(modal.open||document.activeElement?.matches('input,textarea,select')||playing))return
if(changed){S={records:{},notes:{},chat:[],az:{},mocks:{},...v.state};if(S.practice)S.practice=cleanPractice(S.practice,rows);practiceOpen=practiceOpen&&!!S.practice?.active;day=S.day||1}
U=v;peer=v.partner
if(comparing){if(changed||roomChanged||partnerChanged)renderComparison()}
else if((changed||roomChanged||partnerChanged)&&!modal.open&&!document.activeElement.matches('input,textarea,select')&&!playing)render()
}
let checking=null,comparisonSync=null
function comparisonStatus(message){if(comparisonProblem())$('#comparison-status').textContent=message}
async function refreshComparison(){
 if(!navigator.onLine){comparisonStatus('Offline · showing last saved solutions.');return}
 comparisonStatus('Checking for encrypted updates…')
 if(comparisonSync)return comparisonSync
 comparisonSync=(async()=>{
  try{await checking;await flushSaves();if(!comparisonProblem())return;await refresh();renderComparison();comparisonStatus('Up to date · automatically checks for updates.')}
  catch{comparisonStatus('Could not sync. Your saved solutions will sync when the connection returns.')}
 })().finally(()=>{comparisonSync=null})
 return comparisonSync
}
async function poll(){
 if(document.hidden||checking||comparisonSync||saving||saveQueue.status().dirty||!navigator.onLine)return
 checking=refresh().then(()=>comparisonStatus('Up to date · automatically checks for updates.')).catch(()=>comparisonStatus('Connection unavailable · showing last saved solutions.')).finally(()=>{checking=null})
 return checking
}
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
async function copy(t){const source=interactionOrigin;try{await navigator.clipboard.writeText(t);if(source?.isConnected){const icon=source.querySelector('svg');if(icon){const old=icon.outerHTML;icon.outerHTML=ic('Check',17);const current=source.querySelector('svg');if(motionAllowed())current.animate([{opacity:0,scale:.55,filter:'blur(3px)'},{opacity:1,scale:1,filter:'blur(0)'}],{duration:200,easing:'ease-out'});setTimeout(()=>{if(current.isConnected)current.outerHTML=old},1000)}}toast('Copied')}catch{popup('Copy text','<textarea readonly rows="6">'+esc(t)+'</textarea>')}}
let mockInt
function showMock(j){
let [,,c,,f]=D.days[j-1],v=S.mocks[j]||{}
popup('Day '+j+' mock','<div class="mock-timer-card"><span>'+ic('Timer',22)+' '+(v.start?'Time remaining':'Time available')+'</span><h2 id="remain"></h2></div><p>Use the two questions below. Give each one a score out of five.</p>'+c.map((i,h)=>'<div class="tools mock-question-fields"><a href="'+link(i)+'" target="_blank" rel="noopener">Problem '+(h+1)+' · #'+i+'</a><input aria-label="Score '+(h+1)+'" type="number" id="s'+h+'" min="0" max="5" value="'+(v.scores?.[h]??'')+'"></div>').join('')+(v.start?'':btn('begin:'+j,'Start timer','Play'))+btn('finish:'+j,'Save score','Check','primary'))
clearInterval(mockInt);function show(){if(!$('#remain'))return clearInterval(mockInt);$('#remain').textContent=fmt(Math.max(0,(parseInt(f)||70)*60-(v.start?Math.floor((Date.now()-v.start)/1000):0)))}show();mockInt=setInterval(show,1000)}
async function act(action){
let [a,val]=action.split(':'),j=Number(val)
if(a==='patterns'||a==='companies'){mode=a;return render()}
if(a==='close')return modal.close()
if(a==='heat')return showHeat(val)
if(a==='chartMode'&&['attempts','solves'].includes(val)){chartMode=val;return render()}
if(a==='recapPrevious'){recapOffset=Math.max(-52,recapOffset-1);return render()}
if(a==='recapNext'){recapOffset=Math.min(0,recapOffset+1);return render()}
if(a==='planTarget')return popup('Daily practice target',field('Questions per day','<input id="dailyTarget" type="number" min="1" max="10" value="'+(S.studyTarget||5)+'">')+btn('savePlanTarget','Save target','Check','primary'))
if(a==='savePlanTarget'){const value=Number($('#dailyTarget').value);if(!Number.isInteger(value)||value<1||value>10)throw Error('Choose between 1 and 10 questions.');S.studyTarget=value;S.plan=makePlan();queueSave('Daily plan updated');modal.close();return render()}
if(a==='replan'){S.plan=makePlan();queueSave('Practice plan refreshed');return render()}
if(a==='mixed')return startPractice('mixed')
if(a==='cold')return startPractice('cold',j||undefined)
if(a==='pausePractice'){const mode=currentPractice()?.mode;pausePractice();return goto(mode==='cold'?'review':'today')}
if(a==='skipPractice')return advancePractice('Question skipped')
if(a==='revealPractice'){const p=currentPractice();if(p){p.revealed=true;p.hintDepth=1;queueSave('');return desk()}return}
if(a==='practiceHint'){const p=currentPractice();if(p?.revealed){p.hintDepth=Math.min(4,(p.hintDepth||1)+1);queueSave('');return desk()}return}
if(a==='resume'){pausePractice();restorePosition();if(modal.open)modal.close();return goto('desk')}
if(a==='journalFilter'){journalMode=['all','open','resolved'].includes(val)?val:'all';return render()}
if(a==='journalAdd')return editMistake(null)
if(a==='journalEdit'){const entry=S.mistakes?.find(e=>e.id===val);if(entry)return editMistake(entry);return}
if(a==='saveMistake')return saveMistake(val)
if(a==='journalResolve'){const entry=S.mistakes?.find(e=>e.id===val);if(entry){entry.resolved=!entry.resolved;queueSave(entry.resolved?'Mistake resolved':'Mistake reopened');render()}return}
if(a==='journalDelete'){if(confirm('Delete this private journal entry?')){S.mistakes=(S.mistakes||[]).filter(e=>e.id!==val);queueSave('Entry deleted');render()}return}
if(a==='editGoal')return popup('Weekly shared goal',field('Your weekly target','<input id="weeklyGoal" type="number" min="1" max="100" value="'+(teamSettings().goal||10)+'">')+'<p class="muted">Your partner can see this target in your encrypted study space.</p>'+btn('saveGoal','Save target','Check','primary'))
if(a==='saveGoal'){const goal=Number($('#weeklyGoal').value);if(!Number.isInteger(goal)||goal<1||goal>100)throw Error('Choose a target from 1 to 100 questions.');return updateTeam({goal})}
if(a==='addAvailability')return popup('Share study hours',field('Day of week','<select id="availabilityDay">'+weekDays.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select>')+field('From','<input type="time" id="availabilityStart" value="19:00">')+field('Until','<input type="time" id="availabilityEnd" value="21:00">')+'<p class="muted">Your time zone: '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</p>'+btn('saveAvailability','Add hours','Check','primary'))
if(a==='saveAvailability'){
 const day=Number($('#availabilityDay').value),start=$('#availabilityStart').value,end=$('#availabilityEnd').value,timezone=Intl.DateTimeFormat().resolvedOptions().timeZone
 const previous=teamSettings().availability
 if(!start||!end||start>=end)throw Error('Choose an end time after the start time.')
 if(previous.slots.length>=21)throw Error('You can share up to 21 time slots.')
 const slots=previous.timezone===timezone?previous.slots:[]
 if(previous.slots.length&&previous.timezone!==timezone&&!confirm('Replace old time-zone availability with your current time zone?'))return
 if(slots.some(s=>s.day===day&&s.start===start&&s.end===end))throw Error('That time slot already exists.')
 return updateTeam({availability:cleanAvailability({timezone,slots:[...slots,{day,start,end}].sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start))})})
}
if(a==='removeSlot'){const availability=teamSettings().availability;return updateTeam({availability:{...availability,slots:availability.slots.filter((_,index)=>index!==j)}})}
if(a==='focus')return document.body.classList.toggle('focus')
if(a==='mock'&&j)return showMock(j)
if(a==='begin'){S.mocks[j]={start:Date.now()};queueSave('Timer started');return showMock(j)}
if(a==='finish'){let scores=[$('#s0').value,$('#s1').value];if(scores.some(v=>!/^[0-5]$/.test(v)))throw Error('Enter both scores from 0 to 5.');S.mocks[j]={scores,score:+scores[0]+ +scores[1]};queueSave();modal.close();return render()}
if(routes.some(r=>r[0]===a))return goto(a)
if(a==='retryDesk'){deskLoadError=false;return desk()}
if(a==='command')return openCommand()
if(a==='commandOpen'){const target=action.slice('commandOpen:'.length);modal.close();return act(target)}
if(a==='search'){search='';filter='';goto('bank',false);return $('#find')?.focus()}
if(a==='q'){if(!rows[j])return;pausePractice();pause();id=j;clock=loadClock(id);step=0;custom={};hint=clock.hint||0;tab='Practice';rememberPosition();if(modal.open)modal.close();return goto('desk')}
if(a==='day'){day=j;S.day=j;queueSave('Day '+j+' selected');return goto('today')}
if(a==='tab'){
 const allowed=['Practice','Notes',...(L[id]?['Hints','Visualise','Lesson','C++','Recall']:[])];if(!allowed.includes(val))return
 stop();tab=val;const level=tab==='Visualise'?2:['C++','Lesson'].includes(tab)?3:0
 clock.hintDepth??=hintDepth();if(level)hint=Math.max(hint,level);clock.hint=hint;storeClock();rememberPosition();return desk()
}
if(a==='lessonJump'){const section=$('#lesson-section-'+j);if(section){section.scrollIntoView({block:'start',behavior:motionAllowed()?'smooth':'auto'});section.animate?.([{boxShadow:'inset 3px 0 var(--accent)'},{boxShadow:'none'}],{duration:motionAllowed()?450:0})}return}
if(a==='coachHint')return revealCoachHint(j)
if(a==='hinglish'){const session=coachSession();session.hinglish=!session.hinglish;if(session.hinglish)noteHelp(2);return desk()}
if(a==='coachChoice'){const choice=guideFor(id).choices.find(item=>item.key===val);if(!choice)return;coachSession().choice=choice.key;noteHelp(1);return desk()}
if(a==='coachFollowup'){const session=coachSession();session.followup=!session.followup;if(session.followup)noteHelp(2);return desk()}
if(a==='coachLine'){const anchor=guideFor(id).annotations.find(item=>item.line===j);if(anchor){coachSession().line=j;desk();document.querySelector('[data-code-line="'+j+'"]')?.scrollIntoView({block:'nearest',behavior:motionAllowed()?'smooth':'auto'})}return}
if(a==='predict')return openPrediction()
if(a==='predictionReveal')return openPrediction(true)
if(a==='predictionNext'){const target=coachSession().predictionStep+1;modal.close();updateStep(Math.min(target,model().steps.length-1));rememberPosition();return}
if(a==='manualTrace')return openManualTrace()
if(a==='manualAdd'){const draft=readManualDraft();if(draft&&draft.rows.length<16){draft.rows.push(['','','']);return openManualTrace()}return}
if(a==='manualReset'){manualDrafts.delete(id);return openManualTrace()}
if(a==='manualSave')return saveManualTrace()
if(a==='execOpen')return openExecution()
if(a==='execRun')return executeCustom(true)
if(a==='execEditInput'){const input=$('#exec-input');input?.focus({preventScroll:true});input?.scrollIntoView({block:'center',behavior:motionAllowed()?'smooth':'auto'});return}
if(a==='execReset'&&liveExecution){$('#exec-input').value=JSON.stringify(liveExecution.meta.input);return executeCustom(true)}
if(a==='execPrev'||a==='execNext'||a==='execEnd'){stopTracePlayback();if(liveExecution?.result)return setExecutionStep(a==='execEnd'?liveExecution.result.frames.length:liveExecution.index+(a==='execNext'?1:-1));return}
if(a==='execPlay')return toggleExecutionPlay()
if(a==='execSpeed'&&liveExecution?.result){const playing=liveExecution.playing;stopTracePlayback();liveExecution.speed=liveExecution.speed===.5?1:liveExecution.speed===1?2:.5;return playing?toggleExecutionPlay():renderLiveFrame()}
if(a==='execPredict'&&liveExecution?.result){stopTracePlayback();liveExecution.predictionOpen=!liveExecution.predictionOpen;liveExecution.predictionResult=null;return renderLiveFrame()}
if(a==='execReveal'&&liveExecution?.result){const answer=$('#exec-prediction')?.value.trim();return setExecutionStep(liveExecution.index+1,answer||null)}
if(a==='vizMode'&&liveExecution&&['structure','data'].includes(val)){liveExecution.vizMode=val;liveExecution.vizSelected=null;return renderLiveFrame()}
if(a==='vizBars'&&liveExecution){liveExecution.vizBars=!liveExecution.vizBars;return renderLiveFrame()}
if(['vizZoomIn','vizZoomOut','vizReset'].includes(a)&&liveExecution){if(a==='vizReset'){liveExecution.vizZoom=1;liveExecution.vizOffsets={};liveExecution.vizSelected=null}else liveExecution.vizZoom=Math.max(.7,Math.min(1.8,(liveExecution.vizZoom||1)+(a==='vizZoomIn'?.2:-.2)));return renderLiveFrame()}
if(a==='copycode')return copy(L[id][4])
if(a==='note'){S.notes[id]=$('#note').value;queueSave('Private note saved');delete drafts[id];return}
if(a==='dockPause'){pause();rememberPosition();tick();return}
if(a==='resetClock')return resetStudyTimer()
if(a==='clock'){const p=currentPractice();if(p){if(p.clock.start)stopPracticeClock(p);else p.clock.start=Date.now();queueSave('');return desk()}if(clock.start)pause();else{clock.start=Date.now();storeClock()}updateTimerButtons(!!clock.start);rememberPosition();return}
if(a==='play'){
if(playing){stop();rememberPosition();return updateStep(step)}
let n=model().steps.length;if(step>=n-1)step=0
playing=setInterval(()=>{let next=step+1;if(next>=n-1)stop();updateStep(Math.min(next,n-1));if(!playing)rememberPosition()},(examples[id]?2000:4500)/speed);return updateStep(step)}
if(a==='speed'){speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;if(playing){stop();return act('play')}return updateStep(step)}
if(['prev','next','step','reset'].includes(a)){stop();if(a==='reset')delete custom[id];updateStep(a==='prev'?Math.max(0,step-1):a==='next'?Math.min(step+1,model().steps.length-1):j||0);rememberPosition(false);return}
if(a==='input'){stop();let [raw,k]=custom[id]||examples[id];return popup('Try another input',field(extraExamples[id]?extraInputLabel(id):[3,20].includes(id)?'Enter text without commas':id===205?'Two strings, separated by a comma':id===290?'Pattern, then space-separated words':'Comma-separated values','<input id="raw" value="'+esc(raw)+'">')+(param()?field(examples[id]?.[4]||'k','<input type="number" id="k" value="'+k+'">'):'')+btn('apply','Run example','Play','primary'))}
if(a==='apply'){let input=[$('#raw').value,Number($('#k')?.value||0)];trace(id,...input);custom[id]=input;step=0;rememberPosition();modal.close();return desk()}
if(a==='log'){
 const p=currentPractice(),problem=p?p.ids[p.index]:id
 if(p){stopPracticeClock(p);queueSave('')}else{pause();rememberPosition()}
 stop();updateTimerButtons(false)
 const options=(p?.revealed?['Helped','Stuck']:hint&&!p?['Helped','Solo','Stuck']:['Solo','Helped','Stuck']).map(result=>btn('record:'+result,result==='Solo'?'Solved solo':result==='Helped'?'Solved with help':'Stuck','','quick-result '+(result===(p?.revealed||(!p&&hint)?'Helped':'Solo')?'primary':''))).join('')
 return popup('Log attempt · #'+problem,field('Time in minutes','<input id="minutes" type="number" min="0" max="1440" step="any" value="'+(elapsed()/60).toFixed(2)+'">')+'<div class="attempt-share-fields">'+field('Your C++ code (optional)','<textarea class="attempt-code-input" id="cpp" rows="5" maxlength="16000" placeholder="Paste your solution from LeetCode"></textarea>')+field('Approach to share (optional)','<textarea id="approach" rows="2" placeholder="What did you try?"></textarea>')+analysisFields({},problem)+'<p class="muted">Your partner can read your approach, code and complexity after logging their own attempt.</p></div><details class="quick-details"><summary>Confidence and private mistake (optional)</summary>'+field('Confidence','<select id="confidence"><option value="">Automatic</option><option value="1">1 — Could not explain it</option><option value="2">2 — Needed substantial help</option><option value="3">3 — Understand the approach</option><option value="4">4 — Could solve again</option><option value="5">5 — Can explain and adapt it</option></select>')+'<details class="private-capture"><summary>Private mistake journal (optional)</summary>'+field('Mistake type','<select id="attemptMistakeKind">'+mistakeKinds.map(k=>'<option>'+esc(k)+'</option>').join('')+'</select>')+field('What went wrong?','<textarea id="attemptMistake" rows="3" maxlength="6000"></textarea>')+field('What to remember next time','<textarea id="attemptFix" rows="2" maxlength="6000"></textarea>')+'</details><p class="muted">Confidence and journal entries stay private.</p></details><div class="quick-results">'+options+'</div>'+(!p?btn('record:Old','Previously solved','','text'):'') )
}
if(a==='record'){
 const p=currentPractice(),problem=p?p.ids[p.index]:id,m=Number($('#minutes').value),time=Date.now()
 if(!Number.isFinite(m)||m<0||m>1440)throw Error('Check your minutes.')
 const {result,confidence}=quickOutcome(val,$('#confidence').value,!!p?.revealed),hints=p?(p.revealed?3:0):hint,arr=S.records[problem]??=[],schedule=nextReview(arr,result,confidence,time,hints)
 arr.push({result,time,...schedule,seconds:Math.round(m*60),hints,approach:$('#approach').value,cpp:$('#cpp').value,...readAttemptAnalysis(),...(p?{practiceMode:p.mode,revealed:p.revealed}:{})})
 const mistake=$('#attemptMistake').value.trim()
 if(mistake){S.mistakes??=[];S.mistakes.push({id:crypto.randomUUID(),problem,kind:$('#attemptMistakeKind').value,text:mistake,fix:$('#attemptFix').value.trim(),time,resolved:false})}
 const message='Logged · review in '+schedule.gap+' days'
 modal.close();if(result==='Solo'||result==='Helped')showSolveFeedback();if(p)return advancePractice(message)
 clock={};hint=0;pause();rememberPosition(false);clearTimeout(positionTimer);queueSave(message,true);return desk()
}
if(a==='compare')return openComparison(id)
if(a==='refreshComparison')return refreshComparison()
if(a==='clearComplexityOverrides'){for(const selector of ['#attempt-time-complexity','#attempt-space-complexity','#attempt-time-basis']){const field=$(selector);if(field)field.value=''}return}
if(a==='editAttemptCode'&&Number.isInteger(j))return editAttemptCode(j)
if(a==='saveAttemptCode'&&editingSharedAttempt){
 const {problem,index,time,fromComparison}=editingSharedAttempt,attempt=S.records[problem]?.[index]
 if(!attempt||attempt.time!==time)throw Error('This attempt changed. Reopen it and try again.')
 attempt.cpp=$('#shared-attempt-code').value;attempt.approach=$('#shared-attempt-approach').value
 Object.assign(attempt,readAttemptAnalysis())
 editingSharedAttempt=null;queueSave('Shared solution saved',true)
 if(fromComparison)return openComparison(problem)
 modal.close();return render()
}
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
 const payload={op:'rotateRecovery',proof:material.proof,vault:await lockVault(material.wrap,profileId,vault),...await encryptedUpdate(vault)}
 const r=await api(payload)
 wrap=material.wrap;rememberWrap(profileId,wrap);U.vault=vault;U.version=r.version;U.syncToken=null;cacheSnapshot({...U.encryptedSnapshot,vault:payload.vault,state:payload.state,version:r.version,syncToken:null}).catch(()=>{});pendingRecovery=null;modal.close();toast('Recovery code replaced')
 }finally{saving=false}
 return
}
if(a==='restore'){
 const file=$('#backup').files[0]
 if(!file||file.size>1300000)throw Error('Choose a JSON backup smaller than 1.3 MB.')
 const incoming=sanitise(JSON.parse(await file.text()))
 if(!confirm('Replace your progress with this backup of '+Object.keys(incoming.records).length+' questions? Your room connection is preserved.'))return
 S=incoming;practiceOpen=false;queueSave('Progress restored')
 day=S.day;modal.close();return goto('today')
}
if(a==='export'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,chat:[]},null,2)],{type:'application/json'}));a.download='tandem-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
if(a==='syncStatus'){
 const status=saveQueue.status()
 const offline=localMode||!navigator.onLine,message=status.error?.message||(offline?'Offline study is enabled. Encrypted changes stay on this device and sync when you reconnect.':'Your changes are being saved securely in the background.')
 return popup('Sync status','<p>'+esc(message)+'</p>'+(!status.blocked&&navigator.onLine&&status.dirty?btn('retrySync','Retry now','RotateCcw'):'')+btn('exportPending','Download local draft','Download')+(status.blocked?btn('discardSync','Discard unsynced draft','X') : ''))
}
if(a==='exportPending'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));link.download='tandem-unsynced-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return}
if(a==='retrySync'){await flushSaves();modal.close();return toast('All changes saved')}
if(a==='discardSync'){if(confirm('Discard the unsynced changes on this device?')){saveQueue.discard();location.reload()}return}
}
installMotionFeedback()
installPremiumPointer()
installAccordionMotion()
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!b||b.disabled)return;interactionOrigin=b;const immediate=b.matches('[role=tab]')||!!b.closest('.exec-controls,.controls,.steps');if(!immediate)b.disabled=true;act(b.dataset.a).catch(e=>{if(modal.open){modal.querySelector('.error')?.remove();modal.insertAdjacentHTML('beforeend','<p class="error">'+esc(e.message)+'</p>')}else toast(e.message)}).finally(()=>{if(!immediate)b.disabled=false;if(interactionOrigin===b)interactionOrigin=null})})
let execScrubFrame=0
document.addEventListener('input',e=>{if(e.target.id==='exec-step'&&liveExecution?.result){const session=liveExecution;stopTracePlayback();cancelAnimationFrame(execScrubFrame);const value=Number(e.target.value);execScrubFrame=requestAnimationFrame(()=>{if(liveExecution===session&&modal.open)setExecutionStep(value)});return}if(e.target.id==='exec-prediction'&&liveExecution){liveExecution.predictionText=e.target.value;return}if(e.target.closest('.manual-worksheet')){readManualDraft();return}if(e.target.id==='command-input'){ $('#command-results').innerHTML=commandResults(e.target.value);animateCommandResults($('#command-results'));if($('#command-0'))e.target.setAttribute('aria-activedescendant','command-0');else e.target.removeAttribute('aria-activedescendant');return}if(e.target.id==='note')drafts[id]=e.target.value;if(e.target.id==='find'||e.target.id==='filter'){search=$('#find').value;filter=$('#filter').value;animateFiltered($('#results'),()=>{$('#results').innerHTML=results()})}if(e.target.id==='step'){stop();updateStep(Number(e.target.value));rememberPosition(false)}})
document.addEventListener('change',e=>{if(e.target.id==='viz-lane'&&liveExecution){liveExecution.vizLane=e.target.value;liveExecution.vizSelected=null;return renderLiveFrame()}if(e.target.id==='exec-step'){cancelAnimationFrame(execScrubFrame);stopTracePlayback();const value=Number(e.target.value);if(liveExecution?.index!==value)setExecutionStep(value);return}if(e.target.dataset.az){S.az[e.target.dataset.az]=Math.min(Number(e.target.max),Math.max(0,Math.floor(Number(e.target.value))));e.target.value=S.az[e.target.dataset.az];queueSave()}})
document.addEventListener('keydown',e=>{if(liveExecution?.result&&modal.open&&!e.target.closest('input,textarea,select,button,[data-viz-node]')&&['ArrowLeft','ArrowRight',' '].includes(e.key)){e.preventDefault();if(e.key===' ')return toggleExecutionPlay();stopTracePlayback();return setExecutionStep(liveExecution.index+(e.key==='ArrowRight'?1:-1))}if(e.key==='Escape')document.body.classList.remove('focus');if((e.ctrlKey||e.metaKey)&&e.key==='k'&&!modal.open){e.preventDefault();act('command')}})
document.addEventListener('keydown',event=>{
 if(event.target.id!=='command-input'||!['ArrowUp','ArrowDown','Enter'].includes(event.key))return
 const options=[...document.querySelectorAll('.command-row')];if(!options.length)return
 event.preventDefault();const current=options.findIndex(option=>option.getAttribute('aria-selected')==='true')
 if(event.key==='Enter'){options[Math.max(0,current)].click();return}
 const next=(current+(event.key==='ArrowDown'?1:-1)+options.length)%options.length
 options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===next)))
 event.target.setAttribute('aria-activedescendant',options[next].id);options[next].scrollIntoView({block:'nearest'})
})
document.addEventListener('keydown',e=>{const cell=e.target.closest?.('[data-a^="heat:"]'),offset={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1}[e.key];if(!cell||!offset)return;e.preventDefault();const next=document.querySelector('[data-a="heat:'+shiftDay(cell.dataset.a.slice(5),offset)+'"]');if(next){cell.tabIndex=-1;next.tabIndex=0;next.focus()}})
await restorePending()
if(S.practice)S.practice=cleanPractice(S.practice,rows)
practiceOpen=!!S.practice?.active
restorePosition()
if(practiceOpen||clock.start)page='desk';else ensurePlan()
render()
updateSyncStatus(saveQueue.status())
if(U.handshake&&!U.handshake.confirmed)roomDialog()

document.addEventListener('keydown',event=>{
 const current=event.target.closest('.desk .tabs [role="tab"]')
 if(!current||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
 const tabs=[...current.parentElement.querySelectorAll('[role="tab"]')],index=tabs.indexOf(current)
 const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
 event.preventDefault();tabs[next].focus();tabs[next].click()
})
