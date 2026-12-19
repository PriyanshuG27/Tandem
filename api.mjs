import {createHash,randomUUID} from 'node:crypto'
const send=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
export const hash=value=>createHash('sha256').update(value).digest('hex')
export const validProof=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
export const validShort=value=>typeof value==='string'&&/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(value)
export const shortHash=code=>hash('tandem:short:'+code)
export const validPublic=value=>typeof value==='string'&&/^B[A-Za-z0-9_-]{86}$/.test(value)&&Buffer.from(value,'base64url').length===65
export const inviteLifetime=30*60*1000
export const validUid=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
export const envelope=(value,max=1800000)=>typeof value==='string'&&value.length<=max&&/^e1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$/.test(value)
const map=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
export function validShared(value){
 return map(value)&&Object.keys(value).length===2&&envelope(value.summary)&&map(value.reveals)&&Object.keys(value.reveals).length<=1000&&Object.entries(value.reveals).every(([tag,cipher])=>validProof(tag)&&envelope(cipher))
}
export const validAccount=body=>validProof(body.proof)&&envelope(body.vault,4000)&&envelope(body.state)
const storedShared=value=>value?JSON.parse(value):null

export function snapshotData(row,peer,now){
 const uid=row.uid
 if(!row.vault)return {legacy:true,profileId:uid,name:row.name,state:JSON.parse(row.state),version:row.version,room:row.room}
 let partner=null
 if(peer?.vault&&row.pair_tag&&row.pair_tag===peer.pair_tag&&peer.shared){
 const ownShared=storedShared(row.shared),peerShared=storedShared(peer.shared)
 const reveals=Object.fromEntries(Object.entries(peerShared.reveals).filter(([tag])=>Object.hasOwn(ownShared?.reveals||{},tag)))
 partner={profileId:peer.uid,version:peer.version,online:now-peer.seen<45000,shared:{summary:peerShared.summary,reveals}}
 }
 const result={profileId:uid,room:row.room,version:row.version,state:row.state,vault:row.vault,pairTag:row.pair_tag||null,hasInvite:!!row.invite&&(!row.invite_expires||Number(row.invite_expires)>now),peerPublic:peer?.pair_tag===row.pair_tag?peer?.pair_public||null:null,partner}
 return {...result,syncToken:hash(JSON.stringify(result))}
}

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
 if(partner)await sql('UPDATE learners SET room=?,seat=1,invite=NULL,pair_tag=NULL,shared=NULL,pair_public=NULL,invite_expires=NULL WHERE uid=?',randomUUID(),partner.uid).run()
 await sql('UPDATE learners SET room=?,seat=1,invite=NULL,pair_tag=NULL,shared=NULL,pair_public=NULL,invite_expires=NULL WHERE uid=?',randomUUID(),uid).run()
 }
 if(req.method==='POST'){
 if(req.headers.get('x-tandem')!=='1'||req.headers.get('origin')!==url.origin)return send({error:'Invalid request origin.'},403)
 let body
 try{body=await req.json()}catch{return send({error:'Invalid request.'},400)}
 if(!map(body))return send({error:'Invalid request.'},400)
 const current=()=>body.version===row.version&&body.pairTag===(row.pair_tag||null)
 const validUpdate=()=>envelope(body.state)&&(row.pair_tag?validShared(body.shared)||(!!row.pair_public&&body.shared===null):body.shared===null)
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
 await sql('UPDATE learners SET invite=?,pair_tag=?,vault=?,shared=?,pair_public=NULL,invite_expires=NULL WHERE uid=? AND seat=1',tag,tag,body.vault,JSON.stringify(body.shared),uid).run()
 break}
 case 'join':{
 if(!current()||await other(row))return send({error:'Leave your current space before joining.'},409)
 if(!validProof(body.inviteProof)||!envelope(body.vault,4000)||!validShared(body.shared))return send({error:'Invalid encrypted invitation.'},400)
 const tag=hash(body.inviteProof)
 const target=await sql('SELECT * FROM learners WHERE invite=? AND uid!=? AND seat=1 AND vault IS NOT NULL AND pair_public IS NULL',tag,uid).first()
 if(!target||await sql('SELECT uid FROM learners WHERE room=? AND seat=2',target.room).first())return send({error:'Invitation invalid, already used, or space full.'},409)
 await sql('UPDATE learners SET room=?,seat=2,invite=NULL,pair_tag=?,vault=?,shared=?,pair_public=NULL,invite_expires=NULL WHERE uid=? AND seat=1',target.room,tag,body.vault,JSON.stringify(body.shared),uid).run()
 await sql('UPDATE learners SET invite=NULL WHERE uid=?',target.uid).run()
 break}
 case 'inviteShort':{
 if(!current()||await other(row))return send({error:'Your space changed. Reload and try again.'},409)
 if(!validShort(body.code)||!validProof(body.tag)||!validPublic(body.publicKey)||!envelope(body.vault,4000))return send({error:'Invalid invitation.'},400)
 await sql('UPDATE learners SET invite=NULL,invite_expires=NULL WHERE invite_expires<=?',now).run()
 const token=shortHash(body.code)
 if(await sql('SELECT uid FROM learners WHERE invite=? AND uid!=?',token,uid).first())return send({error:'That code is unavailable. Generate a new code.'},409)
 await sql('UPDATE learners SET invite=?,pair_tag=?,vault=?,shared=NULL,pair_public=?,invite_expires=? WHERE uid=? AND seat=1',token,body.tag,body.vault,body.publicKey,now+inviteLifetime,uid).run()
 break}
 case 'joinShort':{
 if(!current()||await other(row))return send({error:'Leave your current space before joining.'},409)
 if(!validShort(body.code)||!validProof(body.tag)||!validPublic(body.publicKey)||!validPublic(body.expectedPeer)||!envelope(body.vault,4000))return send({error:'Invalid invitation.'},400)
 const target=await sql('SELECT * FROM learners WHERE invite=? AND uid!=? AND seat=1 AND vault IS NOT NULL AND invite_expires>? AND pair_tag=? AND pair_public=?',shortHash(body.code),uid,now,body.tag,body.expectedPeer).first()
 if(!target||await sql('SELECT uid FROM learners WHERE room=? AND seat=2',target.room).first())return send({error:'Invitation expired, already used, or space full.'},409)
 await sql('UPDATE learners SET room=?,seat=2,invite=NULL,pair_tag=?,vault=?,shared=NULL,pair_public=?,invite_expires=NULL WHERE uid=? AND seat=1',target.room,body.tag,body.vault,body.publicKey,uid).run()
 await sql('UPDATE learners SET invite=NULL,invite_expires=NULL WHERE uid=?',target.uid).run()
 break}
 case 'confirmPair':{
 const partner=await other(row)
 if(!current()||!row.pair_public||!partner?.pair_public||partner.pair_public!==body.peerPublic)return send({error:'The partner key changed. Reload and verify again.'},409)
 if(!envelope(body.vault,4000)||!envelope(body.state)||!validShared(body.shared))return send({error:'Invalid encrypted verification.'},400)
 await sql('UPDATE learners SET vault=?,state=?,shared=?,version=version+1,seen=? WHERE uid=?',body.vault,body.state,JSON.stringify(body.shared),now,uid).run()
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
 return send(snapshotData(row,await other(row),now))
}
