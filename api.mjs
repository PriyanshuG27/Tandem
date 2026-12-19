const send=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
export async function api(req,db,uid){
 if(!uid)return send({error:'Please sign in to use Tandem.'},401)
 const url=new URL(req.url), now=Date.now()
 const sql=(s,...args)=>db.prepare(s).bind(...args)
 const own=()=>sql('SELECT * FROM learners WHERE uid=?',uid).first()
 const other=r=>sql('SELECT * FROM learners WHERE room=? AND uid!=?',r.room,r.uid).first()
 let row=await own()
 if(!row){
 await sql('INSERT OR IGNORE INTO learners(uid,name,room,seat,state,seen) VALUES(?,?,?,1,?,?)',uid,'Learner',crypto.randomUUID(),'{}',now).run()
 row=await own()
 }
 if(req.method==='POST'){
 if(req.headers.get('x-tandem')!=='1'||(req.headers.get('origin')&&req.headers.get('origin')!==url.origin))return send({error:'Invalid request origin.'},403)
 let input=await req.text()
 if(input.length>1100000)return send({error:'Too much data. Export your progress first.'},413)
 let body
 try{body=JSON.parse(input)}catch{return send({error:'Invalid request.'},400)}
 if(!body||typeof body!=='object')return send({error:'Invalid request.'},400)
 switch(body.op){
 case 'save':{
 if(!body.state||typeof body.state!=='object'||typeof body.name!=='string'||!body.name.trim())return send({error:'Add a display name.'},400)
 const data=body.state
 if(Array.isArray(data)||Object.entries(data.records||{}).some(([id,arr])=>!/^\d{1,5}$/.test(id)||!Array.isArray(arr)||arr.some(item=>!item||!Number.isFinite(item.seconds)||!Number.isFinite(item.time)||!['Solo','Helped','Stuck','Old'].includes(item.result)))||
 (data.chat!==undefined&&(!Array.isArray(data.chat)||data.chat.some(m=>!m||typeof m.text!=='string'||m.text.length>500||!Number.isFinite(m.t)))))return send({error:'Invalid study records.'},400)
 let saved=await sql('UPDATE learners SET state=?,name=?,version=version+1,seen=? WHERE uid=? AND version=? RETURNING version',JSON.stringify(body.state),body.name.trim().slice(0,26),now,uid,body.version).first()
 if(!saved)return send({error:'Your progress changed in another tab. Reload before saving.'},409)
 return send(saved)}
 case 'invite':
 if(await other(row))return send({error:'Room already full.'},409)
 await sql('UPDATE learners SET invite=? WHERE uid=? AND seat=1',code(),uid).run();break
 case 'join':{
 let token=String(body.code).replace(/[ -]/g,'').toUpperCase()
 if(!/^[0-9A-F]{16}$/.test(token))return send({error:'Enter all 16 invite characters.'},400)
 let target=await sql('SELECT * FROM learners WHERE invite=? AND uid!=? AND seat=1',token,uid).first()
 if(!target||await other(row)||await other(target))return send({error:'Code invalid, already used, or room full.'},409)
 try{
 let ok=await sql('UPDATE learners SET room=?,seat=2,invite=NULL WHERE uid=? AND seat=1 AND EXISTS(SELECT 1 FROM learners WHERE room=? AND invite=? AND seat=1) AND NOT EXISTS(SELECT 1 FROM learners WHERE room=? AND seat=2) RETURNING seat',target.room,uid,target.room,token,row.room).first()
 if(!ok)throw Error()
 }catch{return send({error:'This room is no longer available.'},409)}
 await sql('UPDATE learners SET invite=NULL WHERE uid=?',target.uid).run();break}
 case 'leave':{
 await sql('UPDATE learners SET room=?,seat=1,invite=NULL WHERE room=? AND uid!=?',crypto.randomUUID(),row.room,uid).run()
 await sql('UPDATE learners SET room=?,seat=1,invite=NULL WHERE uid=?',crypto.randomUUID(),uid).run();break}
 default:return send({error:'Unknown action'},400)
 }
 row=await own()
 }else if(now-row.seen>18000)await sql('UPDATE learners SET seen=? WHERE uid=?',now,uid).run()
 let state=JSON.parse(row.state), peer=await other(row),partner=null
 if(peer){
 let data=JSON.parse(peer.state),records={}
 for(let [id,a] of Object.entries(data.records||{})){
 if(!/^\d{1,5}$/.test(id)||!Array.isArray(a))continue
 records[id]=a.map(({time,result,seconds,hints,approach,cpp})=>({time,result,seconds,hints,...(state.records?.[id]?.length?{approach,cpp}:{})}))
 }
 partner={name:peer.name,online:now-peer.seen<45000,records,chat:(data.chat||[]).filter(m=>m.room===row.room).map(({text,t})=>({text,t})),mocks:Object.fromEntries(Object.entries(data.mocks||{}).filter(([k,m])=>/^\d+$/.test(k)&&Number.isInteger(m?.score)).map(([k,m])=>[k,{score:m.score}]))}
 }
 return send({room:row.room,name:row.name,version:row.version,state,invite:partner?null:row.invite,partner})
}
