import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {api} from './api.mjs'
const digest=s=>createHash('sha256').update(s).digest()
const same=(a,b)=>timingSafeEqual(digest(a),digest(b))
const token=(key,expiry)=>expiry+'.'+createHmac('sha256',key).update('study:'+expiry).digest('hex')
export function adapter(pool){
 return {prepare(query){
 let n=0
 const insert=query.startsWith('INSERT OR IGNORE')
 const sql=query.replaceAll('learners','tandem_learners').replace('INSERT OR IGNORE','INSERT').replace(/\?/g,()=>'$'+ ++n)+(insert?' ON CONFLICT DO NOTHING':'')
 return {bind:(...args)=>({first:async()=>(await pool.query(sql,args)).rows[0],run:()=>pool.query(sql,args)})}
 }}
}
export async function serve(req,res,connect,env=process.env){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(status,error)=>res.status(status).json({error})
 const keys=[env.TANDEM_KEY_1,env.TANDEM_KEY_2]
 if(!env.DATABASE_URL||keys.some(k=>!k||k.length<24)||keys[0]===keys[1])return fail(503,'Check the database and two distinct private keys in Vercel settings.')
 const post=req.method==='POST'
 if(!post&&req.method!=='GET')return fail(405,'Method unavailable.')
 const origin='https://'+req.headers.host
 if(post&&(req.headers.origin!==origin||req.headers['x-tandem']!=='1'))return fail(403,'Invalid origin.')
 const body=post?req.body:null
 const cookie=value=>res.setHeader('Set-Cookie','__Host-tandem='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(value?2592000:0))
 if(body?.op==='logout'){cookie('');return res.json({ok:true})}
 if(body?.op==='login'){
 const i=keys.findIndex(k=>same(k,String(body.key)))
 if(i<0)return fail(401,'Invalid personal key.')
 cookie(token(keys[i],Date.now()+2592000000))
 return res.json({ok:true})
 }
 const ticket=req.headers.cookie?.match(/(?:^|;\s*)__Host-tandem=([^;]+)/)?.[1]||''
 const exp=Number(ticket.split('.')[0])
 const i=keys.findIndex(k=>same(ticket,token(k,exp)))
 if(i<0||!(exp>Date.now()))return fail(401,'Sign in again to sync.')
 const request=new Request(origin+'/api',post?{method:'POST',headers:{origin,'x-tandem':'1'},body:JSON.stringify(body)}:{})
 const result=await api(request,await connect(),'student-'+(i+1))
 return res.status(result.status).json(await result.json())
}
