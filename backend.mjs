import {randomBytes,timingSafeEqual} from 'node:crypto'
import {api,hash,validProof,validUid,validAccount,validShared,validShort,shortHash,validPublic,inviteLifetime,envelope,snapshotData} from './api.mjs'

const credential=()=>randomBytes(32).toString('hex')
const lifetime=30*24*60*60*1000
const same=(a,b)=>timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'))
const authOps=['create','joinSpace','createShort','joinShortSpace','lookupInvite','recover','recoverLegacy']
let lastAuthCleanup=0
const sessionTicket=req=>req.headers.cookie?.match(/(?:^|;\s*)__Host-tandem=([^;]+)/)?.[1]||''
export const anonymousGet=req=>req.method==='GET'&&!validProof(sessionTicket(req))
export const directRequest=req=>req.method==='GET'||(req.method==='POST'&&['save','lookupInvite'].includes(req.body?.op))
export function adapter(pool){
 return {prepare(query){
 let n=0
 const sql=query.replace(/\blearners\b/g,'tandem_learners').replace(/\?/g,()=>'$'+ ++n)
 return {bind:(...args)=>({first:async()=>(await pool.query(sql,args)).rows[0],run:()=>pool.query(sql,args)})}
 }}
}

export async function serve(req,res,connect,env=process.env){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(status,error)=>res.status(status).json({error})
 if(!env.DATABASE_URL)return fail(503,'Set DATABASE_URL in Vercel settings.')
 const post=req.method==='POST'
 if(!post&&req.method!=='GET')return fail(405,'Method unavailable.')
 const origin='https://'+req.headers.host
 if(post&&(req.headers.origin!==origin||req.headers['x-tandem']!=='1'))return fail(403,'Invalid origin.')
 const body=post?req.body:null
 if(post&&(!body||typeof body!=='object'||Array.isArray(body)))return fail(400,'Invalid request.')
 if(post&&JSON.stringify(body).length>4200000)return fail(413,'Too much encrypted data. Export your progress first.')
 const cookie=value=>res.setHeader('Set-Cookie','__Host-tandem='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(value?lifetime/1000:0))
 const ticket=sessionTicket(req)
 if(anonymousGet(req))return fail(401,'Sign in again to sync.')
 const db=await connect()
 const sql=(query,...args)=>db.prepare(query).bind(...args)
 const now=Date.now()
 const expected=req.headers['x-tandem-profile']
 if(!post){
 const row=await sql('SELECT l.*,p.uid AS peer_uid,p.version AS peer_version,p.seen AS peer_seen,p.pair_tag AS peer_tag,p.pair_public AS peer_public,p.shared AS peer_shared,CASE WHEN p.vault IS NULL THEN 0 ELSE 1 END AS peer_vault FROM tandem_sessions s JOIN learners l ON l.uid=s.uid LEFT JOIN learners p ON p.room=l.room AND p.uid!=l.uid WHERE s.token_hash=? AND s.expires>?',hash(ticket),now).first()
 if(!row)return fail(401,'Sign in again to sync.')
 if(expected&&expected!==row.uid)return fail(403,'Your signed-in profile changed. Reload and try again.')
 if(now-Number(row.seen)>18000)await sql('UPDATE learners SET seen=? WHERE uid=? AND seen<?',now,row.uid,now-18000).run()
 const peer=row.peer_uid?{uid:row.peer_uid,version:row.peer_version,seen:row.peer_seen,pair_tag:row.peer_tag,pair_public:row.peer_public,shared:row.peer_shared,vault:row.peer_vault}:null
 const snapshot=snapshotData(row,peer,now)
 if(snapshot.syncToken&&req.headers['x-tandem-sync']===snapshot.syncToken)return res.json({unchanged:true,syncToken:snapshot.syncToken})
 return res.json(snapshot)
 }
 if(body.op==='save'&&validProof(ticket)&&expected){
 const validTag=body.pairTag===null||validProof(body.pairTag)
 const sharedValid=body.shared===null||validShared(body.shared)
 if(!Number.isInteger(body.version)||body.version<0||!validTag||!envelope(body.state)||!sharedValid||(body.pairTag===null&&body.shared!==null))return fail(400,'Invalid encrypted study data.')
 const saved=await sql("UPDATE learners SET state=?,shared=?,version=version+1,seen=? WHERE uid=? AND version=? AND COALESCE(pair_tag,'')=? AND vault IS NOT NULL AND (?=1 OR pair_public IS NOT NULL OR pair_tag IS NULL) AND EXISTS(SELECT 1 FROM tandem_sessions s WHERE s.uid=learners.uid AND s.token_hash=? AND s.expires>?) RETURNING version",body.state,body.shared?JSON.stringify(body.shared):null,now,expected,body.version,body.pairTag||'',body.shared===null?0:1,hash(ticket),now).first()
 if(saved)return res.json(saved)
 const session=await sql('SELECT uid FROM tandem_sessions WHERE token_hash=? AND expires>?',hash(ticket),now).first()
 if(!session)return fail(401,'Sign in again to sync.')
 if(expected!==session.uid)return fail(403,'Your signed-in profile changed. Reload and try again.')
 const current=await sql('SELECT version,state,shared,pair_tag FROM learners WHERE uid=?',expected).first()
 if(current?.version===body.version+1&&current.state===body.state&&(current.pair_tag||null)===body.pairTag&&current.shared===(body.shared?JSON.stringify(body.shared):null))return res.json({version:current.version})
 return fail(409,'Your progress or space changed. Reload before saving.')
 }
 const session=validProof(ticket)?await sql('SELECT uid FROM tandem_sessions WHERE token_hash=? AND expires>?',hash(ticket),now).first():null
 if(session&&((expected&&expected!==session.uid)||(post&&!authOps.includes(body.op)&&expected!==session.uid)))return fail(403,'Your signed-in profile changed. Reload and try again.')
 if(body?.op==='logout'){
 if(session)await sql('DELETE FROM tandem_sessions WHERE token_hash=?',hash(ticket)).run()
 cookie('');return res.json({ok:true})
 }
 const issue=async uid=>{
 const token=credential()
 await sql('DELETE FROM tandem_sessions WHERE expires<=?',now).run()
 if(session)await sql('DELETE FROM tandem_sessions WHERE token_hash=?',hash(ticket)).run()
 await sql('INSERT INTO tandem_sessions(token_hash,uid,expires) VALUES(?,?,?)',hash(token),uid,now+lifetime).run()
 cookie(token)
 }
 if(authOps.includes(body?.op)){
 const ip=String(req.headers['x-vercel-forwarded-for']||'unknown').split(',')[0].trim().slice(0,100)
 if(now-lastAuthCleanup>=900000){await sql('DELETE FROM tandem_auth_limits WHERE expires<=?',now).run();lastAuthCleanup=now}
 const bucket=await sql('INSERT INTO tandem_auth_limits(client,attempts,expires) VALUES(?,1,?) ON CONFLICT(client) DO UPDATE SET attempts=CASE WHEN tandem_auth_limits.expires<=? THEN 1 ELSE tandem_auth_limits.attempts+1 END, expires=CASE WHEN tandem_auth_limits.expires<=? THEN excluded.expires ELSE tandem_auth_limits.expires END RETURNING attempts',hash(ip),now+900000,now,now).first()
 if(bucket.attempts>30)return fail(429,'Too many attempts. Try again in 15 minutes.')
 if(body.op==='lookupInvite'){
 if(!validShort(body.code))return fail(400,'Enter the six-character invitation code.')
 const offer=await sql('SELECT pair_tag,pair_public FROM learners WHERE invite=? AND seat=1 AND vault IS NOT NULL AND invite_expires>?',shortHash(body.code),now).first()
 if(!offer)return fail(409,'Invitation expired, already used, or invalid.')
 return res.json({tag:offer.pair_tag,publicKey:offer.pair_public})
 }
 if(body.op==='recover'||body.op==='recoverLegacy'){
 let row
 if(body.op==='recover'&&validProof(body.proof))row=await sql('SELECT uid FROM learners WHERE recovery_hash=? AND vault IS NOT NULL',hash(body.proof)).first()
 if(body.op==='recoverLegacy'&&typeof body.code==='string'&&body.code.length<=128){
 const code=body.code.trim()
 if(validProof(code.toLowerCase()))row=await sql('SELECT uid FROM learners WHERE recovery_hash=? AND vault IS NULL',hash(code.toLowerCase())).first()
 if(!row){
 const index=[env.TANDEM_KEY_1,env.TANDEM_KEY_2].findIndex(key=>typeof key==='string'&&key.length>=24&&same(key,code))
 if(index>=0)row=await sql('SELECT uid FROM learners WHERE uid=? AND vault IS NULL AND recovery_hash IS NULL','student-'+(index+1)).first()
 }
 }
 if(!row)return fail(401,'Invalid recovery code.')
 if(session&&session.uid!==row.uid)return fail(409,'Sign out before opening another profile.')
 await issue(row.uid);return res.json({ok:true,profileId:row.uid})
 }
 if(session)return fail(409,'Sign out before opening another profile.')
 if(body.op==='createShort'||body.op==='joinShortSpace'){
 if(!validUid(body.profileId)||!validAccount(body)||!validShort(body.code)||!validProof(body.tag)||!validPublic(body.publicKey))return fail(400,'Invalid encrypted account.')
 const uid=body.profileId,token=shortHash(body.code)
 if(body.op==='createShort'){
 if(!validUid(body.room))return fail(400,'Invalid space.')
 await sql('UPDATE learners SET invite=NULL,invite_expires=NULL WHERE invite_expires<=?',now).run()
 const created=await sql('INSERT INTO learners(uid,name,room,seat,invite,state,seen,recovery_hash,vault,pair_tag,pair_public,invite_expires) VALUES(?,?,?,1,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING uid',uid,'Encrypted learner',body.room,token,body.state,now,hash(body.proof),body.vault,body.tag,body.publicKey,now+inviteLifetime).first()
 if(!created)return fail(409,'That invitation or profile already exists. Return to setup and try again.')
 }else{
 if(!validPublic(body.expectedPeer))return fail(400,'Invalid partner key.')
 const joined=await sql('INSERT INTO learners(uid,name,room,seat,state,seen,recovery_hash,vault,pair_tag,pair_public) SELECT ?,?,room,2,?,?,?,?,?,? FROM learners WHERE invite=? AND seat=1 AND vault IS NOT NULL AND invite_expires>? AND pair_tag=? AND pair_public=? AND NOT EXISTS(SELECT 1 FROM learners AS member WHERE member.room=learners.room AND member.seat=2) ON CONFLICT DO NOTHING RETURNING room',uid,'Encrypted learner',body.state,now,hash(body.proof),body.vault,body.tag,body.publicKey,token,now,body.tag,body.expectedPeer).first()
 if(!joined)return fail(409,'Invitation expired, already used, or invalid.')
 await sql('UPDATE learners SET invite=NULL,invite_expires=NULL WHERE room=? AND seat=1',joined.room).run()
 }
 await issue(uid);return res.json({ok:true,profileId:uid})
 }
 if(!validUid(body.profileId)||!validAccount(body)||!validProof(body.inviteProof)||!validShared(body.shared))return fail(400,'Invalid encrypted account.')
 const uid=body.profileId,tag=hash(body.inviteProof),shared=JSON.stringify(body.shared)
 if(body.op==='create'){
 if(!validUid(body.room))return fail(400,'Invalid space.')
 const created=await sql('INSERT INTO learners(uid,name,room,seat,invite,state,seen,recovery_hash,vault,pair_tag,shared) VALUES(?,?,?,1,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING uid',uid,'Encrypted learner',body.room,tag,body.state,now,hash(body.proof),body.vault,tag,shared).first()
 if(!created)return fail(409,'This profile already exists. Recover using your code.')
 }else{
 const joined=await sql('INSERT INTO learners(uid,name,room,seat,state,seen,recovery_hash,vault,pair_tag,shared) SELECT ?,?,room,2,?,?,?,?,?,? FROM learners WHERE invite=? AND seat=1 AND vault IS NOT NULL AND pair_public IS NULL AND NOT EXISTS(SELECT 1 FROM learners AS member WHERE member.room=learners.room AND member.seat=2) ON CONFLICT DO NOTHING RETURNING room',uid,'Encrypted learner',body.state,now,hash(body.proof),body.vault,tag,shared,tag).first()
 if(!joined)return fail(409,'Invitation invalid, already used, or space full.')
 await sql('UPDATE learners SET invite=NULL WHERE room=? AND seat=1',joined.room).run()
 }
 await issue(uid)
 return res.json({ok:true,profileId:uid})
 }
 if(!session)return fail(401,'Sign in again to sync.')
 const input=post?{...body,sessionHash:hash(ticket)}:null
 const request=new Request(origin+'/api',post?{method:'POST',headers:{origin,'x-tandem':'1'},body:JSON.stringify(input)}:{})
 const result=await api(request,db,session.uid)
 return res.status(result.status).json(await result.json())
}
