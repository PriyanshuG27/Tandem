import {createHash,randomUUID} from 'node:crypto'
const send=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
export const hash=value=>createHash('sha256').update(value).digest('hex')
export const validProof=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
export const validUid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
export const envelope=(value,max=1800000)=>typeof value==='string'&&value.length<=max&&/^e1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$/.test(value)
const map=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
export function validShared(value){
 return map(value)&&Object.keys(value).length===2&&envelope(value.summary)&&map(value.reveals)&&Object.keys(value.reveals).length<=1000&&Object.entries(value.reveals).every(([tag,cipher])=>validProof(tag)&&envelope(cipher))
}
export const validAccount=body=>validProof(body.proof)&&envelope(body.vault,4000)&&envelope(body.state)
const storedShared=value=>value?JSON.parse(value):null

export async function api(req,db,uid){
 if(!uid)return send({error:'Please sign in to use Tandem.'},401)
 const url=new URL(req.url),now=Date.now()
 const sql=(s,...args)=>db.prepare(s).bind(...args)
 const own=()=>sql('SELECT * FROM learners WHERE uid=?',uid).first()
 const other=row=>sql('SELECT * FROM learners WHERE room=? AND uid!=?',row.room,uid).first()
 let row=await own()
 if(!row)return send({error:'Profile unavailable.'},401)
 const clearRoom=async()=>{
 const partner=await other(row)
 if(partner)await sql('UPDATE learners SET room=?,seat=1,invite=NULL,pair_tag=NULL,shared=NULL WHERE uid=?',randomUUID(),partner.uid).run()
 await sql('UPDATE learners SET room=?,seat=1,invite=NULL,pair_tag=NULL,shared=NULL WHERE uid=?',randomUUID(),uid).run()
 }
 if(req.method==='POST'){
 if(req.headers.get('x-tandem')!=='1'||req.headers.get('origin')!==url.origin)return send({error:'Invalid request origin.'},403)
 let body
 try{body=await req.json()}catch{return send({error:'Invalid request.'},400)}
 if(!map(body))return send({error:'Invalid request.'},400)
 const current=()=>body.version===row.version&&body.pairTag===(row.pair_tag||null)
 const validUpdate=()=>envelope(body.state)&&(row.pair_tag?validShared(body.shared):body.shared===null)
 if(!row.vault&&body.op!=='upgrade')return send({error:'Upgrade this profile to encrypted storage first.'},409)
 switch(body.op){
 case 'upgrade':
 if(row.vault||body.version!==row.version)return send({error:'Profile changed. Reload before upgrading.'},409)
 if(!validAccount(body))return send({error:'Invalid encrypted profile.'},400)
 await clearRoom()
 await sql('UPDATE learners SET name=?,state=?,vault=?,recovery_hash=?,version=version+1,seen=? WHERE uid=?', 'Encrypted learner',body.state,body.vault,hash(body.proof),now,uid).run()
 await sql('DELETE FROM tandem_sessions WHERE uid=? AND token_hash!=?',uid,body.sessionHash).run()
 break
 case 'save':
 if(!current())return send({error:'Your progress or space changed. Reload before saving.'},409)
 if(!validUpdate())return send({error:'Invalid encrypted study data.'},400)
 await sql('UPDATE learners SET state=?,shared=?,version=version+1,seen=? WHERE uid=?',body.state,body.shared?JSON.stringify(body.shared):null,now,uid).run()
 return send({version:row.version+1})
 case 'invite':{
 if(!current())return send({error:'Your space changed. Reload and try again.'},409)
 if(await other(row))return send({error:'Space already full.'},409)
 if(!validProof(body.inviteProof)||!envelope(body.vault,4000)||!validShared(body.shared))return send({error:'Invalid encrypted invitation.'},400)
 const tag=hash(body.inviteProof)
 await sql('UPDATE learners SET invite=?,pair_tag=?,vault=?,shared=? WHERE uid=? AND seat=1',tag,tag,body.vault,JSON.stringify(body.shared),uid).run()
 break}
 case 'join':{
 if(!current()||await other(row))return send({error:'Leave your current space before joining.'},409)
 if(!validProof(body.inviteProof)||!envelope(body.vault,4000)||!validShared(body.shared))return send({error:'Invalid encrypted invitation.'},400)
 const tag=hash(body.inviteProof)
 const target=await sql('SELECT * FROM learners WHERE invite=? AND uid!=? AND seat=1 AND vault IS NOT NULL',tag,uid).first()
 if(!target||await sql('SELECT uid FROM learners WHERE room=? AND seat=2',target.room).first())return send({error:'Invitation invalid, already used, or space full.'},409)
 await sql('UPDATE learners SET room=?,seat=2,invite=NULL,pair_tag=?,vault=?,shared=? WHERE uid=? AND seat=1',target.room,tag,body.vault,JSON.stringify(body.shared),uid).run()
 await sql('UPDATE learners SET invite=NULL WHERE uid=?',target.uid).run()
 break}
 case 'leave':
 if(!current())return send({error:'Your space changed. Reload and try again.'},409)
 await clearRoom()
 break
 case 'rotateRecovery':
 if(!current())return send({error:'Your profile changed. Reload and try again.'},409)
 if(!validAccount(body)||!validUpdate())return send({error:'Invalid encrypted recovery update.'},400)
 await sql('UPDATE learners SET recovery_hash=?,vault=?,state=?,shared=?,version=version+1 WHERE uid=?',hash(body.proof),body.vault,body.state,body.shared?JSON.stringify(body.shared):null,uid).run()
 await sql('DELETE FROM tandem_sessions WHERE uid=? AND token_hash!=?',uid,body.sessionHash).run()
 return send({version:row.version+1})
 default:return send({error:'Unknown action.'},400)
 }
 row=await own()
 }else if(now-row.seen>18000)await sql('UPDATE learners SET seen=? WHERE uid=?',now,uid).run()
 if(!row.vault)return send({legacy:true,profileId:uid,name:row.name,state:JSON.parse(row.state),version:row.version,room:row.room})
 let partner=null
 const peer=await other(row)
 if(peer?.vault&&row.pair_tag&&row.pair_tag===peer.pair_tag&&peer.shared){
 const ownShared=storedShared(row.shared),peerShared=storedShared(peer.shared)
 const reveals=Object.fromEntries(Object.entries(peerShared.reveals).filter(([tag])=>Object.hasOwn(ownShared?.reveals||{},tag)))
 partner={profileId:peer.uid,version:peer.version,online:now-peer.seen<45000,shared:{summary:peerShared.summary,reveals}}
 }
 return send({profileId:uid,room:row.room,version:row.version,state:row.state,vault:row.vault,pairTag:row.pair_tag||null,hasInvite:!!row.invite,partner})
}
