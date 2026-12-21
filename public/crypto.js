import {cleanTeam,cleanAvailability} from './study-tools.js'
const encoder=new TextEncoder(),decoder=new TextDecoder()
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
const unhex=value=>Uint8Array.from(value.match(/../g)||[],n=>parseInt(n,16))
const b64=bytes=>{
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(binary).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
const unb64=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
export const randomKey=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const isKey=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const hash=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))))
async function derive(secret,label){
 if(!isKey(secret))throw Error('Invalid secret code.')
 const key=await crypto.subtle.importKey('raw',unhex(secret),'HKDF',false,['deriveBits'])
 return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:encoder.encode('Tandem E2EE v1'),info:encoder.encode(label)},key,256)))
}
export async function recoveryMaterial(code='T2-'+randomKey()){
 const match=/^T2-([a-f0-9]{64})$/i.exec(code.trim())
 if(!match)throw Error('Enter the complete T2 recovery code.')
 const secret=match[1].toLowerCase()
 return {code:'T2-'+secret,proof:await derive(secret,'authentication'),wrap:await derive(secret,'vault encryption')}
}
export async function inviteMaterial(code='TI2-'+randomKey()){
 const match=/^TI2-([a-f0-9]{64})$/i.exec(code.trim())
 if(!match)throw Error('Enter the complete TI2 invitation code.')
 const secret=match[1].toLowerCase(),proof=await derive(secret,'invite authentication')
 return {code:'TI2-'+secret,proof,pairing:{tag:await hash(proof),key:await derive(secret,'room encryption')}}
}
const inviteAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function normaliseShort(code){
 const value=String(code??'').trim().toUpperCase()
 if(!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(value))throw Error('Enter the six-character invitation code.')
 return value
}
async function exchangeKey(){
 const keys=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
 return {publicKey:b64(new Uint8Array(await crypto.subtle.exportKey('raw',keys.publicKey))),privateKey:await crypto.subtle.exportKey('jwk',keys.privateKey)}
}
export async function shortInvitation(){
 const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>inviteAlphabet[n&31]).join('')
 return {code,pairing:{mode:'short',tag:randomKey(),code,...await exchangeKey()}}
}
export async function shortJoin(code,offer){
 return {code:normaliseShort(code),pairing:{mode:'short',tag:offer.tag,expectedPeer:offer.publicKey,...await exchangeKey()}}
}
export async function pairingHandshake(pair,peerPublic){
 if(!pair||pair.mode!=='short'||!peerPublic)return null
 if((pair.expectedPeer&&pair.expectedPeer!==peerPublic)||(pair.confirmed&&pair.peerPublic!==peerPublic))throw Error('Partner encryption key changed. Leave and pair again.')
 const privateKey=await crypto.subtle.importKey('jwk',pair.privateKey,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits'])
 const publicKey=await crypto.subtle.importKey('raw',unb64(peerPublic),{name:'ECDH',namedCurve:'P-256'},false,[])
 const secret=hex(new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:publicKey},privateKey,256)))
 const transcript=pair.tag+':'+[pair.publicKey,peerPublic].sort().join(':')
 const key=await derive(secret,'short invitation encryption:'+transcript)
 const safety=(await derive(secret,'short invitation verification:'+transcript)).slice(0,16).toUpperCase().match(/.{4}/g).join('-')
 return {key,safety,peerPublic,confirmed:!!pair.confirmed}
}
export function downloadRecovery(code){
 const blob=new Blob(['Tandem personal recovery code\n\n'+code+'\n\nKeep this file private. Anyone with this code can unlock your profile.\n'],{type:'text/plain;charset=utf-8'})
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.href=url;link.download='tandem-recovery-code.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
const aesKeys=new Map(),tagKeys=new Map(),tagCache=new Map()
function bounded(cache,key,make,limit){
 if(cache.has(key))return cache.get(key)
 if(cache.size>=limit)cache.delete(cache.keys().next().value)
 const result=make();cache.set(key,result);return result
}
async function aes(key){
 if(!isKey(key))throw Error('Encryption key unavailable.')
 return bounded(aesKeys,key,()=>crypto.subtle.importKey('raw',unhex(key),'AES-GCM',false,['encrypt','decrypt']),8)
}
export async function seal(key,value,context){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(context)},await aes(key),encoder.encode(JSON.stringify(value)))
 return 'e1.'+b64(iv)+'.'+b64(new Uint8Array(cipher))
}
export async function unseal(key,value,context){
 if(typeof value!=='string'||!/^e1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(value))throw Error('Invalid encrypted data.')
 const [,iv,cipher]=value.split('.')
 try{
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:encoder.encode(context)},await aes(key),unb64(cipher))
 return JSON.parse(decoder.decode(clear))
 }catch{throw Error('Unable to decrypt your data. Check your recovery code.')}
}
export const newVault=pairing=>({dataKey:randomKey(),pairing:pairing||null})
const vaultContext=uid=>'tandem:vault:'+uid
const stateContext=(uid,version)=>'tandem:private:'+uid+':'+version
const sharedContext=(pair,uid,version,part)=>'tandem:shared:'+pair.tag+':'+uid+':'+version+':'+part
export const lockVault=(wrap,uid,vault)=>seal(wrap,vault,vaultContext(uid))
export const unlockVault=(wrap,uid,value)=>unseal(wrap,value,vaultContext(uid))
export const encryptPrivate=(vault,uid,version,name,state)=>seal(vault.dataKey,{name,state},stateContext(uid,version))
export const decryptPrivate=(vault,uid,version,value)=>unseal(vault.dataKey,value,stateContext(uid,version))
export const activePair=(vault,tag)=>vault.pairing?.tag===tag&&vault.pairing?.key&&(vault.pairing.mode!=='short'||vault.pairing.confirmed)?vault.pairing:null
async function problemTag(pair,id){
 const tags=bounded(tagCache,pair.key,()=>new Map(),4)
 return bounded(tags,id,async()=>{
 const key=await bounded(tagKeys,pair.key,()=>crypto.subtle.importKey('raw',unhex(pair.key),{name:'HMAC',hash:'SHA-256'},false,['sign']),4)
 return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('Tandem problem:'+id))))
 },1000)
}
const validId=id=>/^\d{1,5}$/.test(id)
const validRecord=item=>item&&['Solo','Helped','Stuck','Old'].includes(item.result)&&Number.isFinite(item.time)&&Number.isFinite(item.seconds)&&item.seconds>=0
const text=(value,max)=>typeof value==='string'?value.slice(0,max):''
export async function encryptShared(pair,uid,version,name,state,room){
 if(!pair)return null
 const records={},mocks={},reveals={},jobs=[]
 for(const [id,attempts] of Object.entries(state.records||{})){
 if(!validId(id)||!Array.isArray(attempts)||!attempts.length)continue
 const filtered=attempts.filter(validRecord)
 if(!filtered.length)continue
 records[id]=filtered.map(({time,result,seconds,hints})=>({time,result,seconds,hints:Number.isFinite(hints)?hints:0}))
 jobs.push((async()=>{const tag=await problemTag(pair,id);return [tag,await seal(pair.key,filtered.map(item=>({approach:text(item.approach,60000),cpp:text(item.cpp,60000),strategy:text(item.strategy,40),timeComplexity:text(item.timeComplexity,100),spaceComplexity:text(item.spaceComplexity,100),timeBasis:text(item.timeBasis,20)})),sharedContext(pair,uid,version,tag))]})())
 }
 for(const [id,mock] of Object.entries(state.mocks||{}))if(validId(id)&&Number.isInteger(mock?.score))mocks[id]={score:mock.score}
 const chat=(state.chat||[]).filter(m=>m.room===room&&typeof m.text==='string'&&Number.isFinite(m.t)).map(({text,t})=>({text,t}))
 const team=cleanTeam(state.team,room)
 const [summary,pairs]=await Promise.all([seal(pair.key,{name,records,mocks,chat,team},sharedContext(pair,uid,version,'summary')),Promise.all(jobs)])
 for(const [tag,value] of pairs)reveals[tag]=value
 return {summary,reveals}
}
export async function decryptPartner(pair,peer){
 if(!peer||!pair||!peer.shared)return null
 const {profileId:uid,version,shared}=peer
 const data=await unseal(pair.key,shared.summary,sharedContext(pair,uid,version,'summary'))
 const records={},jobs=[],hasReveals=Object.keys(shared.reveals||{}).length>0
 for(const [id,attempts] of Object.entries(data.records||{})){
 if(!validId(id)||!Array.isArray(attempts))continue
 records[id]=attempts.filter(validRecord).map(({time,result,seconds,hints})=>({time,result,seconds,hints:Number.isFinite(hints)?hints:0}))
 if(hasReveals)jobs.push((async()=>{
 const tag=await problemTag(pair,id)
 if(!shared.reveals?.[tag])return
 const details=await unseal(pair.key,shared.reveals[tag],sharedContext(pair,uid,version,tag))
 if(Array.isArray(details))records[id].forEach((item,index)=>{item.approach=text(details[index]?.approach,60000);item.cpp=text(details[index]?.cpp,60000);item.strategy=text(details[index]?.strategy,40);item.timeComplexity=text(details[index]?.timeComplexity,100);item.spaceComplexity=text(details[index]?.spaceComplexity,100);item.timeBasis=text(details[index]?.timeBasis,20)})
 })())
 }
 await Promise.all(jobs)
 const mocks=Object.fromEntries(Object.entries(data.mocks||{}).filter(([id,m])=>validId(id)&&Number.isInteger(m?.score)).map(([id,m])=>[id,{score:m.score}]))
 const chat=Array.isArray(data.chat)?data.chat.filter(m=>m&&typeof m.text==='string'&&Number.isFinite(m.t)).map(({text,t})=>({text,t})):[]
 const team={goal:Number.isInteger(data.team?.goal)&&data.team.goal>=1&&data.team.goal<=100?data.team.goal:null,availability:cleanAvailability(data.team?.availability)}
 return {name:text(data.name,26)||'Partner',online:peer.online,records,mocks,chat,team}
}
export async function decryptSnapshot(wrap,snapshot,previous){
 const prior=previous?.encryptedSnapshot
 const sameVault=prior?.profileId===snapshot.profileId&&prior.vault===snapshot.vault
 const vault=sameVault?previous.vault:await unlockVault(wrap,snapshot.profileId,snapshot.vault)
 const sameState=sameVault&&prior.version===snapshot.version&&prior.state===snapshot.state
 const {name,state}=sameState?previous:await decryptPrivate(vault,snapshot.profileId,snapshot.version,snapshot.state)
 let handshake=null,pairError=null,partner=null
 try{
 const samePair=sameVault&&prior.pairTag===snapshot.pairTag&&prior.peerPublic===snapshot.peerPublic&&!previous.pairError
 if(vault.pairing?.tag===snapshot.pairTag)handshake=samePair?previous.handshake:await pairingHandshake(vault.pairing,snapshot.peerPublic)
 const samePeer=samePair&&snapshot.partner&&prior.partner?.profileId===snapshot.partner.profileId&&prior.partner?.version===snapshot.partner.version&&JSON.stringify(prior.partner.shared)===JSON.stringify(snapshot.partner.shared)
 partner=samePeer&&previous.partner?{...previous.partner,online:snapshot.partner.online}:await decryptPartner(activePair(vault,snapshot.pairTag),snapshot.partner)
 }catch(error){pairError=error.message}
 return {...snapshot,name,state,partner,vault,handshake,pairError,encryptedSnapshot:snapshot}
}
export function rememberWrap(uid,wrap){sessionStorage.setItem('tandem:wrap:'+uid,wrap)}
export function rememberedWrap(uid){return sessionStorage.getItem('tandem:wrap:'+uid)}
export function forgetWrap(uid){sessionStorage.removeItem('tandem:wrap:'+uid)}
