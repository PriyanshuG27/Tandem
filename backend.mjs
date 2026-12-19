import {randomBytes,timingSafeEqual} from 'node:crypto'
import {api,hash,validProof,validUid,validAccount,validShared,validShort,shortHash,validPublic,inviteLifetime} from './api.mjs'

const credential=()=>randomBytes(32).toString('hex')
const lifetime=30*24*60*60*1000
const same=(a,b)=>timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'))
const authOps=['create','joinSpace','createShort','joinShortSpace','lookupInvite','recover','recoverLegacy']
const sessionTicket=req=>req.headers.cookie?.match(/(?:^|;\s*)__Host-tandem=([^;]+)/)?.[1]||''
export const anonymousGet=req=>req.method==='GET'&&!validProof(sessionTicket(req))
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
 const session=validProof(ticket)?await sql('SELECT uid FROM tandem_sessions WHERE token_hash=? AND expires>?',hash(ticket),now).first():null
 const expected=req.headers['x-tandem-profile']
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
 await sql('DELETE FROM tandem_auth_limits WHERE expires<=?',now).run()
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
