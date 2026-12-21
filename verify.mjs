import {serve,adapter} from './backend.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {createSaveQueue} from './public/sync.js'
import {activityByDay,streak,pairStreak,heatmap,weeklyStats,weaknesses,sharedWeakness,adaptivePlan,nextReview,cleanAvailability,overlapSlots,topicFor,localDay,mixedPractice,coldCandidates,hasSolved,quickOutcome,cleanPractice} from './public/study-tools.js'
import {sameStudyState} from './public/offline.js'
import {recoveryMaterial,inviteMaterial,shortInvitation,shortJoin,pairingHandshake,activePair,newVault,lockVault,unlockVault,encryptPrivate,decryptPrivate,encryptShared,decryptSnapshot,randomKey,seal,unseal} from './public/crypto.js'
const db=new DatabaseSync(':memory:')
const schema=readFileSync('api/study.js','utf8').split('database().query(`')[1].split('`)')[0].replaceAll('ADD COLUMN IF NOT EXISTS','ADD COLUMN')
db.exec(schema)
const env={DATABASE_URL:'mock',TANDEM_KEY_1:randomUUID()}
let anonymousStatus
await serve({method:'GET',headers:{}},{setHeader(){},status(code){anonymousStatus=code;return this},json(){}},()=>{throw Error('Anonymous requests must not initialise the database')},env)
assert.equal(anonymousStatus,401)
let queryCount=0
const binding=adapter({query:(s,a)=>{queryCount++;return {rows:db.prepare(s.replace(/\$\d+/g,'?')).all(...a)}}})
const digest=s=>createHash('sha256').update(s).digest('hex')
async function request(cookie='',body,status=200,origin='https://unit.test',profile,syncToken){
 let result={statusCode:200,setHeader(k,v){if(k==='Set-Cookie'){this.cookie=v.split(';')[0];this.cookieFlags=v}},status(v){this.statusCode=v;return this},json(v){this.body=v}}
 const uid=profile??(cookie?db.prepare('SELECT uid FROM tandem_sessions WHERE token_hash=?').get(digest(cookie.split('=')[1]))?.uid:undefined)
 await serve({method:body?'POST':'GET',headers:{cookie,host:'unit.test',origin,'x-tandem':'1','x-tandem-profile':uid,'x-tandem-sync':syncToken,'x-vercel-forwarded-for':'127.0.0.1'},body},result,()=>binding,env)
 assert.equal(result.statusCode,status,result.body?.error)
 return result
}
const snapshot=async account=>decryptSnapshot(account.recovery.wrap,(await request(account.cookie)).body)
async function setup(name,invitation,mode='create',status=200){
 const recovery=await recoveryMaterial(),profileId=randomUUID(),room=randomUUID(),vault=newVault(invitation.pairing)
 const payload={op:mode,profileId,room,proof:recovery.proof,inviteProof:invitation.proof,vault:await lockVault(recovery.wrap,profileId,vault),state:await encryptPrivate(vault,profileId,0,name,{}),shared:await encryptShared(invitation.pairing,profileId,0,name,{},room)}
 const result=await request('',payload,status)
 return {cookie:result.cookie,profileId,recovery,vault,name,payload,result}
}
async function save(account,state,version,room,pair=account.vault.pairing){
 const payload={op:'save',version,pairTag:pair?.tag||null,state:await encryptPrivate(account.vault,account.profileId,version+1,account.name,state),shared:await encryptShared(pair,account.profileId,version+1,account.name,state,room)}
 await request(account.cookie,payload)
 return payload
}
await request('',null,401)
await request('',{op:'recover',proof:'invalid'},401)
const invitation=await inviteMaterial()
const a=await setup('Private Alice',invitation)
assert.match(a.result.cookieFlags,/Secure; HttpOnly; SameSite=Strict/)
assert.equal(a.result.body.recovery,undefined)
assert.equal(a.result.body.invite,undefined)
const stored=db.prepare('SELECT * FROM tandem_learners WHERE uid=?').get(a.profileId)
assert.equal(stored.name,'Encrypted learner')
assert.equal(stored.recovery_hash,digest(a.recovery.proof))
assert.equal(stored.invite,digest(invitation.proof))
assert.notEqual(a.recovery.proof,a.recovery.wrap)
assert.notEqual(invitation.proof,invitation.pairing.key)
assert.equal(db.prepare('SELECT token_hash FROM tandem_sessions').get().token_hash,digest(a.cookie.split('=')[1]))
await request(a.cookie+'x',null,401)
await request(a.cookie,{op:'leave'},403,'https://other.test')
await assert.rejects(unlockVault(randomKey(),a.profileId,stored.vault))
await assert.rejects(unlockVault(a.recovery.proof,a.profileId,stored.vault))
const room=(await snapshot(a)).room
const record={result:'Solo',time:123,seconds:60,hints:0,approach:'my secret approach',cpp:'my secret C++',strategy:'brute-force',timeComplexity:'O(n^2)',spaceComplexity:'O(1)',timeBasis:'worst'}
const privateState={records:{560:[{...record,confidence:5,practiceMode:'cold',revealed:false}]},practice:{mode:'cold',ids:[560],index:0,active:true,clock:{ms:0}},notes:{560:'private notebook text'},mistakes:[{id:'private-entry',text:'private journal mistake'}],resume:{id:560,tab:'Practice'},plan:{items:[{id:560,reason:'private practice'}]},team:{room,goal:12,availability:{timezone:'Asia/Kolkata',slots:[{day:0,start:'18:00',end:'20:00'}]}},chat:[{room:'old',t:10,text:'old private chat'},{room,t:11,text:'room chat secret'}]}
queryCount=0
const firstSave=await save(a,privateState,0,room)
assert.equal(queryCount,1)
await request(a.cookie,firstSave)
await request(a.cookie,{...firstSave,state:await encryptPrivate(a.vault,a.profileId,1,a.name,{notes:{560:'stale change'}})},409)
await request(a.cookie,{op:'save',version:1,pairTag:invitation.pairing.tag,state:{notes:{560:'plaintext'}},shared:null},400)
const dbText=JSON.stringify(db.prepare('SELECT * FROM tandem_learners').all())
for(const secret of ['Private Alice','private notebook text','private journal mistake','private practice','Asia/Kolkata','my secret approach','my secret C++',record.strategy,record.timeComplexity,record.spaceComplexity,'room chat secret','old private chat',a.recovery.code,invitation.code,a.vault.dataKey,invitation.pairing.key])assert.ok(!dbText.includes(secret))
const aView=await snapshot(a)
queryCount=0
assert.equal((await request(a.cookie,null,200,'https://unit.test',a.profileId,aView.syncToken)).body.unchanged,true)
assert.equal(queryCount,1)
assert.equal(aView.state.notes[560],'private notebook text')
assert.equal(aView.name,'Private Alice')
const b=await setup('Private Bob',await inviteMaterial(invitation.code),'joinSpace')
await setup('Intruder',invitation,'joinSpace',409)
let bView=await snapshot(b)
assert.equal(bView.partner.name,'Private Alice')
assert.equal(bView.partner.notes,undefined)
assert.equal(bView.partner.mistakes,undefined)
assert.equal(bView.partner.practice,undefined)
assert.equal(bView.partner.records[560][0].practiceMode,undefined)
assert.equal(bView.partner.plan,undefined)
assert.equal(bView.partner.resume,undefined)
assert.equal(bView.partner.records[560][0].confidence,undefined)
assert.equal(bView.partner.team.goal,12)
assert.deepEqual(bView.partner.team.availability.slots,[{day:0,start:'18:00',end:'20:00'}])
assert.equal(bView.partner.records[560][0].approach,undefined)
assert.equal(bView.partner.records[560][0].cpp,undefined)
assert.equal(bView.partner.records[560][0].strategy,undefined)
assert.equal(bView.partner.records[560][0].timeComplexity,undefined)
assert.equal(bView.partner.records[560][0].spaceComplexity,undefined)
assert.equal(bView.partner.records[560][0].timeBasis,undefined)
assert.equal(bView.partner.records[560][0].seconds,60)
assert.deepEqual(bView.partner.chat,[{text:'room chat secret',t:11}])
const rawB=(await request(b.cookie)).body
assert.deepEqual(rawB.partner.shared.reveals,{})
assert.equal(rawB.partner.vault,undefined)
assert.equal(rawB.partner.state,undefined)
const directShared=await unseal(invitation.pairing.key,rawB.partner.shared.summary,'tandem:shared:'+invitation.pairing.tag+':'+a.profileId+':1:summary')
assert.equal(directShared.notes,undefined)
assert.equal(directShared.mistakes,undefined)
assert.equal(directShared.resume,undefined)
assert.equal(directShared.plan,undefined)
assert.equal(directShared.records[560][0].approach,undefined)
assert.equal(directShared.records[560][0].timeComplexity,undefined)
assert.equal(directShared.records[560][0].spaceComplexity,undefined)
assert.equal(directShared.records[560][0].strategy,undefined)
assert.equal(directShared.records[560][0].timeBasis,undefined)
assert.ok(!JSON.stringify(directShared).includes('private notebook text'))
await save(b,{records:{560:[{...record,approach:'Bob approach',cpp:'Bob solution'}]}},0,room)
const unlockedB=await decryptSnapshot(b.recovery.wrap,(await request(b.cookie)).body,bView)
assert.equal(unlockedB.partner.records[560][0].approach,'my secret approach')
assert.equal(unlockedB.partner.records[560][0].cpp,record.cpp)
assert.equal(unlockedB.partner.records[560][0].strategy,record.strategy)
assert.equal(unlockedB.partner.records[560][0].timeComplexity,record.timeComplexity)
assert.equal(unlockedB.partner.records[560][0].spaceComplexity,record.spaceComplexity)
assert.equal(unlockedB.partner.records[560][0].timeBasis,record.timeBasis)
assert.equal((await snapshot(a)).partner.records[560][0].approach,'Bob approach')
assert.equal((await snapshot(a)).partner.records[560][0].cpp,'Bob solution')
const other=await setup('Other person',await inviteMaterial())
assert.equal((await snapshot(other)).partner,null)
await request(other.cookie,{op:'leave'},403,'https://unit.test',a.profileId)
const otherRaw=(await request(other.cookie)).body
await assert.rejects(decryptPrivate(a.vault,other.profileId,otherRaw.version,otherRaw.state))
const a2=(await request('',{op:'recover',proof:a.recovery.proof})).cookie
assert.equal((await decryptSnapshot((await recoveryMaterial(a.recovery.code)).wrap,(await request(a2)).body)).state.notes[560],'private notebook text')
const re=await recoveryMaterial(),newer={...a.vault,dataKey:randomKey()}
await request(a.cookie,{op:'rotateRecovery',version:1,pairTag:invitation.pairing.tag,proof:re.proof,vault:await lockVault(re.wrap,a.profileId,newer),state:await encryptPrivate(newer,a.profileId,2,a.name,privateState),shared:await encryptShared(newer.pairing,a.profileId,2,a.name,privateState,room)})
await request(a2,null,401)
await request('',{op:'recover',proof:a.recovery.proof},401)
const raw=(await request(a.cookie)).body
await assert.rejects(decryptSnapshot(a.recovery.wrap,raw))
await assert.rejects(decryptPrivate(a.vault,a.profileId,2,raw.state))
assert.equal((await decryptSnapshot(re.wrap,raw)).state.notes[560],'private notebook text')
a.recovery=re;a.vault=newer
await request(b.cookie,{op:'leave',version:1,pairTag:invitation.pairing.tag})
assert.equal((await snapshot(a)).partner,null)
assert.equal((await snapshot(a)).pairTag,null)
assert.equal((await snapshot(a)).state.notes[560],'private notebook text')
assert.equal(db.prepare('SELECT shared FROM tandem_learners WHERE uid=?').get(a.profileId).shared,null)
await setup('Old invite',invitation,'joinSpace',409)
const fresh=await inviteMaterial(),freshVault={...newer,pairing:fresh.pairing}
const oldRoom=(await snapshot(a)).room
await request(a.cookie,{op:'invite',version:2,pairTag:null,inviteProof:fresh.proof,vault:await lockVault(re.wrap,a.profileId,freshVault),shared:await encryptShared(fresh.pairing,a.profileId,2,a.name,privateState,oldRoom)})
a.vault=freshVault
const c=await setup('New partner',fresh,'joinSpace')
assert.deepEqual((await snapshot(c)).partner.chat,[])
await assert.rejects(unseal(invitation.pairing.key,(await request(c.cookie)).body.partner.shared.summary,'wrong'))
await request(a.cookie,{op:'logout'})
await request(a.cookie,null,401)
// A previous account is converted on its own device; its previous plaintext and credential are replaced.
const oldCode=randomKey(),legacyUid='student-1'
db.prepare('INSERT INTO tandem_learners(uid,name,room,seat,state,seen,recovery_hash) VALUES(?,?,?,1,?,?,?)').run(legacyUid,'Legacy plaintext','legacy-room',JSON.stringify({notes:{1:'old private data'}}),Date.now(),digest(oldCode))
const legacy=(await request('',{op:'recoverLegacy',code:oldCode})).cookie
const old=(await request(legacy)).body
assert.equal(old.legacy,true)
const migrated=await recoveryMaterial(),migratedVault=newVault()
await request(legacy,{op:'upgrade',version:old.version,proof:migrated.proof,vault:await lockVault(migrated.wrap,legacyUid,migratedVault),state:await encryptPrivate(migratedVault,legacyUid,old.version+1,old.name,old.state)})
await request('',{op:'recoverLegacy',code:oldCode},401)
const after=(await request(legacy)).body
assert.equal((await decryptSnapshot(migrated.wrap,after)).state.notes[1],'old private data')
assert.ok(!JSON.stringify(db.prepare('SELECT * FROM tandem_learners WHERE uid=?').get(legacyUid)).includes('old private data'))
const key=randomKey(),cipher1=await seal(key,{a:1},'test'),cipher2=await seal(key,{a:1},'test')
assert.notEqual(cipher1,cipher2)
await assert.rejects(unseal(key,cipher1,'different-context'))
const parts=cipher1.split('.');parts[2]=(parts[2][0]==='A'?'B':'A')+parts[2].slice(1)
await assert.rejects(unseal(key,parts.join('.'),'test'))
console.log('Encrypted database contents, isolated keys, reveal gating, room rotation, recovery, legacy migration, and tamper rejection passed.')

db.exec('DELETE FROM tandem_auth_limits')
async function setupShort(name,invitation,mode='createShort',status=200){
 const recovery=await recoveryMaterial(),profileId=randomUUID(),room=randomUUID(),vault=newVault(invitation.pairing),pair=invitation.pairing
 const payload={op:mode,profileId,room,proof:recovery.proof,code:invitation.code,tag:pair.tag,publicKey:pair.publicKey,expectedPeer:pair.expectedPeer,vault:await lockVault(recovery.wrap,profileId,vault),state:await encryptPrivate(vault,profileId,0,name,{})}
 const result=await request('',payload,status)
 return {cookie:result.cookie,profileId,recovery,vault,name,payload,result}
}
const short=await shortInvitation()
assert.match(short.code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
const host=await setupShort('Short host',short)
const offer=(await request('',{op:'lookupInvite',code:short.code})).body
assert.deepEqual(offer,{tag:short.pairing.tag,publicKey:short.pairing.publicKey})
const hostBefore=await snapshot(host)
assert.equal(hostBefore.partner,null)
assert.equal(hostBefore.handshake,null)
assert.equal(hostBefore.hasInvite,true)
assert.equal(activePair(host.vault,short.pairing.tag),null)
const guestInvite=await shortJoin(short.code,offer)
const guest=await setupShort('Short guest',guestInvite,'joinShortSpace')
await request('',{op:'lookupInvite',code:short.code},409)
await setupShort('Reuse',guestInvite,'joinShortSpace',409)
const hostPending=await snapshot(host),guestPending=await snapshot(guest)
assert.equal(hostPending.hasInvite,false)
assert.equal(hostPending.handshake.safety,guestPending.handshake.safety)
assert.equal(hostPending.handshake.key,guestPending.handshake.key)
assert.equal(hostPending.handshake.confirmed,false)
assert.equal(guestPending.partner,null)
assert.equal(db.prepare('SELECT shared FROM tandem_learners WHERE uid=?').get(host.profileId).shared,null)
const replacement=await shortInvitation()
const wrong=await pairingHandshake(short.pairing,replacement.pairing.publicKey)
assert.notEqual(wrong.safety,hostPending.handshake.safety)
assert.notEqual(wrong.key,hostPending.handshake.key)
const pendingState={notes:{560:'short private note'},records:{560:[record]}}
await request(host.cookie,{op:'save',version:0,pairTag:short.pairing.tag,state:await encryptPrivate(host.vault,host.profileId,1,host.name,pendingState),shared:null})
const pending=(await snapshot(host))
assert.equal(pending.state.notes[560],'short private note')
assert.equal((await request(guest.cookie)).body.partner,null)
async function confirmShort(account,state){
 const view=await snapshot(account),handshake=view.handshake
 const vault={...view.vault,pairing:{...view.vault.pairing,key:handshake.key,peerPublic:handshake.peerPublic,confirmed:true}}
 const version=view.version+1
 await request(account.cookie,{op:'confirmPair',version:view.version,pairTag:view.pairTag,peerPublic:handshake.peerPublic,vault:await lockVault(account.recovery.wrap,account.profileId,vault),state:await encryptPrivate(vault,account.profileId,version,account.name,state),shared:await encryptShared(vault.pairing,account.profileId,version,account.name,state,view.room)})
 account.vault=vault
}
await confirmShort(host,pendingState)
assert.equal((await snapshot(guest)).partner,null)
await confirmShort(guest,{records:{560:[record]}})
assert.equal((await snapshot(guest)).partner.records[560][0].approach,record.approach)
assert.equal((await snapshot(guest)).partner.records[560][0].cpp,record.cpp)
assert.equal((await snapshot(guest)).partner.notes,undefined)
const beforeCodeEdit=await snapshot(host),guestBeforeEdit=await snapshot(guest)
const editedCode='int answer = 560; // edited after solving'
await save(guest,{...guestBeforeEdit.state,records:{560:[{...record,cpp:editedCode,strategy:'hashing',timeComplexity:'O(n log n)',spaceComplexity:'O(n)'}]}},guestBeforeEdit.version,guestBeforeEdit.room)
const afterCodeEdit=await decryptSnapshot(host.recovery.wrap,(await request(host.cookie)).body,beforeCodeEdit)
assert.equal(afterCodeEdit.partner.records[560][0].cpp,editedCode)
assert.equal(afterCodeEdit.partner.records[560][0].time,record.time)
assert.equal(afterCodeEdit.partner.records[560][0].strategy,'hashing')
assert.equal(afterCodeEdit.partner.records[560][0].timeComplexity,'O(n log n)')
assert.equal(afterCodeEdit.partner.records[560][0].spaceComplexity,'O(n)')
assert.ok(!JSON.stringify(db.prepare('SELECT * FROM tandem_learners WHERE uid=?').get(guest.profileId)).includes(editedCode))
const shortStored=db.prepare('SELECT * FROM tandem_learners WHERE uid=?').get(host.profileId)
assert.ok(!JSON.stringify(shortStored).includes('short private note'))
assert.ok(!JSON.stringify(shortStored).includes(hostPending.handshake.key))
await assert.rejects(decryptPrivate({dataKey:hostPending.handshake.key},host.profileId,2,shortStored.state))
await request(host.cookie,{op:'leave',version:2,pairTag:short.pairing.tag})
const newerInvite=await shortInvitation(),ownerView=await snapshot(host),ownerVault={...ownerView.vault,pairing:newerInvite.pairing}
await request(host.cookie,{op:'inviteShort',version:ownerView.version,pairTag:null,code:newerInvite.code,tag:newerInvite.pairing.tag,publicKey:newerInvite.pairing.publicKey,vault:await lockVault(host.recovery.wrap,host.profileId,ownerVault)})
const secondOffer=(await request(guest.cookie,{op:'lookupInvite',code:newerInvite.code})).body
const secondJoin=await shortJoin(newerInvite.code,secondOffer),guestView=await snapshot(guest),guestVault={...guestView.vault,pairing:secondJoin.pairing}
await request(guest.cookie,{op:'joinShort',version:guestView.version,pairTag:null,code:newerInvite.code,tag:secondJoin.pairing.tag,publicKey:secondJoin.pairing.publicKey,expectedPeer:secondJoin.pairing.expectedPeer,vault:await lockVault(guest.recovery.wrap,guest.profileId,guestVault)})
assert.equal((await snapshot(host)).handshake.safety,(await snapshot(guest)).handshake.safety)
assert.equal((await snapshot(guest)).partner,null)
const expiring=await shortInvitation(),expired=await setupShort('Expired host',expiring)
db.prepare('UPDATE tandem_learners SET invite_expires=? WHERE uid=?').run(Date.now()-1,expired.profileId)
await request('',{op:'lookupInvite',code:expiring.code},409)
assert.equal((await snapshot(expired)).hasInvite,false)
console.log('Six-character invitations, one-time lookup, expiration, key exchange, safety verification, and encrypted partner sharing passed.')

const sent=[]
let started,release
const firstStarted=new Promise(resolve=>{started=resolve}),firstReleased=new Promise(resolve=>{release=resolve})
const coalesced=createSaveQueue({prepare:async item=>item.state,send:async value=>{sent.push(value);if(value===1){started();await firstReleased}return {version:value}},delay:1000})
coalesced.enqueue({state:1})
const flushed=coalesced.flush()
await firstStarted
coalesced.enqueue({state:2});coalesced.enqueue({state:3})
release();await flushed
assert.deepEqual(sent,[1,3])
assert.equal(coalesced.status().dirty,false)
let prepared=0,tries=0
const retry=createSaveQueue({prepare:async item=>{prepared++;return item.state},send:async value=>{if(++tries===1)throw Error('network failure');return value},delay:1000,retryDelay:1000})
retry.enqueue({state:4});await assert.rejects(retry.flush());assert.equal(retry.status().dirty,true)
await retry.flush();assert.equal(prepared,1);assert.equal(tries,2);assert.equal(retry.status().dirty,false)
const conflict=createSaveQueue({prepare:async item=>item.state,send:async()=>{const error=Error('conflict');error.status=409;throw error},delay:1000})
conflict.enqueue({state:5});await assert.rejects(conflict.flush());assert.equal(conflict.status().blocked,true)
await assert.rejects(conflict.flush());conflict.discard();assert.equal(conflict.status().dirty,false)
console.log('Single-query saves, conditional sync, coalesced optimistic writes, retry and conflict handling passed.')

const testNow=new Date(2026,11,19,15).getTime(),dayBefore=new Date(2026,11,18,10).getTime(),twoBefore=new Date(2026,11,17,10).getTime()
const personal={1:[{result:'Solo',time:twoBefore,seconds:600},{result:'Stuck',time:dayBefore,seconds:2100,hints:2,due:testNow-1}],2:[{result:'Helped',time:testNow,seconds:1800,hints:1,due:testNow-1}],3:[{result:'Old',time:testNow,seconds:0}]}
const partnerRecords={1:[{result:'Stuck',time:dayBefore,seconds:1200}],2:[{result:'Helped',time:testNow,seconds:900}]}
const activity=activityByDay(personal),partnerActivity=activityByDay(partnerRecords)
assert.equal(streak(activity,localDay(testNow)).current,3)
assert.equal(pairStreak(activity,partnerActivity,localDay(testNow)).current,2)
assert.equal(heatmap(activity,partnerActivity,localDay(testNow)).flat().filter(cell=>cell.own&&cell.peer).length,2)
const weekly=weeklyStats(personal,testNow);assert.equal(weekly.solves,2);assert.equal(weekly.attempts,3);assert.equal(weekly.active,3)
const testTopics={1:'Dynamic programming',2:'Dynamic programming',3:'Arrays & two pointers',4:'Dynamic programming',5:'Graphs'}
const weak=weaknesses(personal,testTopics,testNow);assert.equal(weak[0].topic,'Dynamic programming');assert.ok(weak[0].score>=35)
assert.equal(sharedWeakness(weak,weaknesses(partnerRecords,testTopics,testNow))[0].topic,'Dynamic programming')
const testBank=[[1,'Core',1,'A','DP'],[1,'Core',2,'B','DP'],[1,'Core',3,'C','Arrays'],[1,'Swap',4,'D','DP'],[1,'Core',5,'E','Graphs']]
const plan=adaptivePlan({records:personal,bank:testBank,topics:testTopics,core:[5],target:4,now:testNow})
assert.equal(plan.items.length,4);assert.equal(new Set(plan.items.map(item=>item.id)).size,4);assert.ok(plan.items.some(item=>item.reason==='Due for review'));assert.ok(plan.items.some(item=>item.id===4&&item.reason.startsWith('Focus')))
assert.equal(nextReview([], 'Stuck',5,testNow).gap,1);assert.equal(nextReview([], 'Solo',5,testNow).gap,7);assert.ok(nextReview([{result:'Solo',gap:14}],'Solo',5,testNow).gap>14);assert.ok(nextReview([{result:'Solo',gap:14}],'Solo',1,testNow).gap<nextReview([{result:'Solo',gap:14}],'Solo',5,testNow).gap)
assert.equal(topicFor([1,'Core',1,'','Weighted shortest paths']),'Graphs')
const one=cleanAvailability({timezone:'Asia/Kolkata',slots:[{day:1,start:'18:00',end:'20:00'},{day:9,start:'12:00',end:'19:00'}]}),two=cleanAvailability({timezone:'Asia/Kolkata',slots:[{day:1,start:'19:00',end:'21:00'}]})
assert.deepEqual(overlapSlots(one,two),[{day:1,start:'19:00',end:'20:00'}])
assert.deepEqual(overlapSlots(one,cleanAvailability({timezone:'UTC',slots:[{day:1,start:'13:00',end:'14:00'}]}),testNow),[{day:1,start:'18:30',end:'19:30'}])
let connected=false,offlineRequests=0
const offlineQueue=createSaveQueue({prepare:async item=>item.state,send:async()=>{offlineRequests++},canSend:()=>connected,delay:1000})
offlineQueue.enqueue({state:'encrypted pending'});await assert.rejects(offlineQueue.flush());assert.equal(offlineRequests,0);assert.equal(offlineQueue.status().dirty,true)
connected=true;await offlineQueue.flush();assert.equal(offlineRequests,1);assert.equal(offlineQueue.status().dirty,false)
assert.equal(sameStudyState({notes:{1:'a'},records:{2:[]}}, {records:{2:[]},notes:{1:'a'}}),true)
assert.equal(sameStudyState({notes:{1:'a'}},{notes:{1:'b'}}),false)
console.log('Adaptive plans, reviews, personal and shared insights, heatmaps, streaks, availability, private journal isolation, and offline queue passed.')

const practiceIds=mixedPractice({bank:testBank,topics:testTopics,records:personal,day:1,random:()=>0.5})
assert.equal(practiceIds.length,3);assert.equal(new Set(practiceIds.map(id=>testTopics[id])).size,3)
assert.ok(coldCandidates(personal,testBank,testNow).every(id=>hasSolved(personal[id])))
assert.deepEqual(quickOutcome('Solo','',true),{result:'Helped',confidence:3})
assert.deepEqual(quickOutcome('Stuck',''),{result:'Stuck',confidence:1})
assert.deepEqual(quickOutcome('Solo','5'),{result:'Solo',confidence:5})
const practiceRows=Object.fromEntries(testBank.map(r=>[r[2],r]))
assert.equal(cleanPractice({mode:'cold',ids:[1,2],index:0},practiceRows),null)
assert.equal(cleanPractice({mode:'mixed',ids:practiceIds,index:1,active:true,revealed:true,clock:{ms:1000}},practiceRows).index,1)
console.log('Mixed practice, cold re-solves and quick outcomes passed.')
