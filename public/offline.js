const dbName='tandem-encrypted-offline',storeName='records'
let databasePromise,pendingWrites=Promise.resolve()
const encrypted=value=>typeof value==='string'&&/^e1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(value)
export function sameStudyState(first,second){
 if(first===second)return true
 if(!first||!second||typeof first!=='object'||typeof second!=='object'||Array.isArray(first)!==Array.isArray(second))return false
 const keys=Object.keys(first)
 return keys.length===Object.keys(second).length&&keys.every(key=>Object.hasOwn(second,key)&&sameStudyState(first[key],second[key]))
}
function database(){
 if(!('indexedDB' in globalThis))return Promise.reject(Error('Offline storage unavailable.'))
 return databasePromise??=new Promise((resolve,reject)=>{
 const request=indexedDB.open(dbName,1)
 request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:'key'})
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error)
 })
}
async function transact(mode,action){
 const db=await database()
 return new Promise((resolve,reject)=>{
 const tx=db.transaction(storeName,mode),store=tx.objectStore(storeName)
 let result
 tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Offline storage interrupted.'))
 try{action(store,value=>{result=value})}catch(error){tx.abort();reject(error)}
 })
}
const read=key=>transact('readonly',(store,done)=>{const request=store.get(key);request.onsuccess=()=>done(request.result)})
const all=()=>transact('readonly',(store,done)=>{const request=store.getAll();request.onsuccess=()=>done(request.result)})
function update(key,mutate){
 return transact('readwrite',(store,done)=>{
 const request=store.get(key);request.onsuccess=()=>{
 const current=request.result,next=mutate(current)
 if(next===null)store.delete(key);else if(next)store.put({...next,key});done(next)
 }
 })
}
export function cacheSnapshot(snapshot){
 if(!snapshot||snapshot.legacy||!encrypted(snapshot.state)||!encrypted(snapshot.vault))return Promise.resolve()
 const partner=snapshot.partner
 const shared=partner?.shared
 const safePartner=shared&&encrypted(shared.summary)&&Object.values(shared.reveals||{}).every(encrypted)?{profileId:partner.profileId,version:partner.version,online:false,shared}:null
 const data={profileId:snapshot.profileId,room:snapshot.room,version:snapshot.version,state:snapshot.state,vault:snapshot.vault,pairTag:snapshot.pairTag,hasInvite:snapshot.hasInvite,peerPublic:snapshot.peerPublic,partner:safePartner,syncToken:null}
 return update('snapshot:'+data.profileId,current=>current&&current.data.version>data.version?undefined:{type:'snapshot',data,updated:Date.now()})
}
export async function offlineSnapshots(){return (await all()).filter(row=>row.type==='snapshot').sort((a,b)=>b.updated-a.updated).map(row=>row.data)}
export const removeSnapshot=uid=>update('snapshot:'+uid,()=>null)
function serial(action){const operation=pendingWrites.catch(()=>{}).then(action);pendingWrites=operation;return operation}
const pendingKey=(uid,owner)=>'pending:'+uid+':'+owner
export function writePending(uid,owner,patch){
 if(patch.draft!==undefined&&!encrypted(patch.draft))return Promise.reject(Error('Only encrypted drafts may be stored.'))
 if(patch.flight!==undefined&&!encrypted(patch.flight.state))return Promise.reject(Error('Only encrypted pending requests may be stored.'))
 return serial(()=>update(pendingKey(uid,owner),current=>({...current,...patch,type:'pending',uid,owner,updated:Date.now()})))
}
export function clearPending(uid,owner,expectedUpdated){
 return serial(()=>update(pendingKey(uid,owner),current=>current&&(expectedUpdated===undefined||current.updated===expectedUpdated)?null:undefined))
}
export async function storedPending(uid,owner){
 await pendingWrites.catch(()=>{})
 return (await read(pendingKey(uid,owner)))||null
}
export async function pendingForProfile(uid){
 await pendingWrites.catch(()=>{})
 return (await all()).filter(row=>row.type==='pending'&&row.uid===uid).sort((a,b)=>b.updated-a.updated)
}
