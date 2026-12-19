import {createHash,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto'
import {api,inviteCode,inviteHash,normaliseInvite} from './api.mjs'

const hash=value=>createHash('sha256').update(value).digest('hex')
const credential=()=>randomBytes(32).toString('hex')
const lifetime=30*24*60*60*1000
const valid=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const same=(a,b)=>timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'))
const normaliseRecovery=value=>typeof value==='string'?value.trim().toLowerCase():''
export function adapter(pool){
 return {prepare(query){
 let n=0
 const insert=query.startsWith('INSERT OR IGNORE')
 const sql=query.replace(/\blearners\b/g,'tandem_learners').replace('INSERT OR IGNORE','INSERT').replace(/\?/g,()=>'$'+ ++n)+(insert?' ON CONFLICT DO NOTHING':'')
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
 if(post&&JSON.stringify(body).length>1100000)return fail(413,'Too much data. Export your progress first.')
 const cookie=value=>res.setHeader('Set-Cookie','__Host-tandem='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(value?lifetime/1000:0))
 const ticket=req.headers.cookie?.match(/(?:^|;\s*)__Host-tandem=([^;]+)/)?.[1]||''
 const db=await connect()
 const sql=(query,...args)=>db.prepare(query).bind(...args)
 const now=Date.now()
 const session=valid(ticket)?await sql('SELECT uid FROM tandem_sessions WHERE token_hash=? AND expires>?',hash(ticket),now).first():null
 const expected=req.headers['x-tandem-profile']
 if(session&&((expected&&expected!==session.uid)||(post&& !['create','joinSpace','recover'].includes(body.op)&&expected!==session.uid)))return fail(403,'Your signed-in profile changed. Reload and try again.')
 if(body?.op==='logout'){
 if(session)await sql('DELETE FROM tandem_sessions WHERE token_hash=?',hash(ticket)).run()
 cookie('');return res.json({ok:true})
 }
 const issue=async uid=>{
 const token=credential()
 await sql('DELETE FROM tandem_sessions WHERE expires<=?',now).run()
 await sql('INSERT INTO tandem_sessions(token_hash,uid,expires) VALUES(?,?,?)',hash(token),uid,now+lifetime).run()
 cookie(token)
 }
 if(['create','joinSpace','recover'].includes(body?.op)){
 // Vercel supplies this address; store only a digest and a short-lived counter.
 const ip=String(req.headers['x-vercel-forwarded-for']||'unknown').split(',')[0].trim().slice(0,100)
 await sql('DELETE FROM tandem_auth_limits WHERE expires<=?',now).run()
 const bucket=await sql('INSERT INTO tandem_auth_limits(client,attempts,expires) VALUES(?,1,?) ON CONFLICT(client) DO UPDATE SET attempts=CASE WHEN tandem_auth_limits.expires<=? THEN 1 ELSE tandem_auth_limits.attempts+1 END, expires=CASE WHEN tandem_auth_limits.expires<=? THEN excluded.expires ELSE tandem_auth_limits.expires END RETURNING attempts',hash(ip),now+900000,now,now).first()
 if(bucket.attempts>30)return fail(429,'Too many attempts. Try again in 15 minutes.')
 if(session)return fail(409,'Sign out before opening another profile.')
 if(body.op==='recover'){
 const recovery=normaliseRecovery(body.code)
 let row=valid(recovery)?await sql('SELECT uid FROM learners WHERE recovery_hash=?',hash(recovery)).first():null
 if(row){await issue(row.uid);return res.json({ok:true})}
 // One-time conversion of an existing fixed-key profile, when its old key is still configured.
 const index=[env.TANDEM_KEY_1,env.TANDEM_KEY_2].findIndex(key=>typeof key==='string'&&key.length>=24&&typeof body.code==='string'&&same(key,body.code.trim()))
 if(index>=0){
 const replacement=credential()
 row=await sql('UPDATE learners SET recovery_hash=? WHERE uid=? AND recovery_hash IS NULL RETURNING uid',hash(replacement),'student-'+(index+1)).first()
 if(row){await issue(row.uid);return res.json({ok:true,recovery:replacement})}
 }
 return fail(401,'Invalid recovery code.')
 }
 const name=typeof body.name==='string'?body.name.trim().slice(0,26):''
 if(!name)return fail(400,'Enter your display name.')
 const uid=randomUUID(),recovery=credential()
 let invite=null
 if(body.op==='create'){
 invite=inviteCode()
 await sql('INSERT INTO learners(uid,name,room,seat,invite,state,seen,recovery_hash) VALUES(?,?,?,1,?,?,?,?)',uid,name,randomUUID(),inviteHash(invite),'{}',now,hash(recovery)).run()
 }else{
 const code=normaliseInvite(body.code)
 if(!code)return fail(400,'Enter the full invitation code.')
 const joined=await sql('INSERT INTO learners(uid,name,room,seat,state,seen,recovery_hash) SELECT ?,?,room,2,?,?,? FROM learners WHERE invite=? AND seat=1 AND NOT EXISTS(SELECT 1 FROM learners AS member WHERE member.room=learners.room AND member.seat=2) ON CONFLICT DO NOTHING RETURNING room',uid,name,'{}',now,hash(recovery),inviteHash(code)).first()
 if(!joined)return fail(409,'Invitation invalid, already used, or space full.')
 await sql('UPDATE learners SET invite=NULL WHERE room=? AND seat=1',joined.room).run()
 }
 await issue(uid)
 return res.json({ok:true,recovery,invite})
 }
 if(!session)return fail(401,'Sign in again to sync.')
 if(body?.op==='rotateRecovery'){
 const replacement=credential()
 await sql('UPDATE learners SET recovery_hash=? WHERE uid=?',hash(replacement),session.uid).run()
 await sql('DELETE FROM tandem_sessions WHERE uid=? AND token_hash!=?',session.uid,hash(ticket)).run()
 return res.json({recovery:replacement})
 }
 const request=new Request(origin+'/api',post?{method:'POST',headers:{origin,'x-tandem':'1'},body:JSON.stringify(body)}:{})
 const result=await api(request,db,session.uid)
 return res.status(result.status).json(await result.json())
}
