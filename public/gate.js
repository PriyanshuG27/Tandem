import {recoveryMaterial,inviteMaterial,shortInvitation,shortJoin,normaliseShort,downloadRecovery,newVault,lockVault,unlockVault,encryptPrivate,encryptShared,rememberWrap,rememberedWrap,forgetWrap} from './crypto.js'
import {cacheSnapshot,offlineSnapshots,removeSnapshot} from './offline.js'
const app=document.querySelector('#app')
export let initialSnapshot=null
export let initialData=null
export let initialOffline=false,offlineAuthProof=null
const preloadData=()=>fetch('/data.json').then(response=>response.ok?response.json():null).catch(()=>null)
let beforeLogout=async()=>{}
export function waitBeforeLogout(callback){beforeLogout=callback}
async function call(body,profile){
 const headers={'Content-Type':'application/json','X-Tandem':'1'}
 if(profile)headers['X-Tandem-Profile']=profile
 const response=await fetch('/api/study',body?{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)}:{cache:'no-store',signal:AbortSignal.timeout(20000)})
 const result=await response.json()
 if(!response.ok){const error=Error(result.error||'Unable to connect.');error.status=response.status;throw error}
 return result
}
function credentials(recovery,invitation,commit){
 app.innerHTML='<section class="auth-card"><strong>Tandem / Study desk</strong><h1>Save your recovery code</h1><p>This personal code unlocks your encrypted data. Save it somewhere private before continuing. It cannot be retrieved from the server.</p><label>Recovery code<textarea readonly rows="3" spellcheck="false"></textarea></label><div class="recovery-actions"><button class="btn" id="copy-recovery">Copy code</button><button class="btn" id="download-recovery">Download .txt</button></div><div id="invitation"></div><label class="auth-check"><input type="checkbox"> I have saved my recovery code securely.</label><button class="primary" id="continue" disabled>Secure and open study space →</button><small role="alert"></small></section>'
 const field=app.querySelector('textarea')
 field.value=recovery.code
 app.querySelector('#copy-recovery').onclick=async()=>{try{await navigator.clipboard.writeText(field.value);app.querySelector('#copy-recovery').textContent='Copied'}catch{field.select()}}
 app.querySelector('#download-recovery').onclick=()=>downloadRecovery(recovery.code)
 if(invitation){
 const container=app.querySelector('#invitation')
 container.innerHTML='<p>Share this one-time invitation with your partner after completing setup. It expires after 30 minutes.</p><label>Invitation code<input class="short-code" readonly spellcheck="false"></label><button class="btn">Copy invitation</button>'
 container.querySelector('input').value=invitation.code
 container.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(invitation.code);container.querySelector('button').textContent='Copied'}catch{container.querySelector('input').select()}}
 }
 const confirm=app.querySelector('input[type=checkbox]'),button=app.querySelector('#continue'),alert=app.querySelector('small')
 confirm.onchange=()=>button.disabled=!confirm.checked
 button.onclick=async()=>{
 button.disabled=true;confirm.disabled=true
 try{await commit();location.reload()}catch(error){alert.textContent=error.message;confirm.disabled=false;button.disabled=!confirm.checked}
 }
}
async function enrol(mode,data){
 const name=data.name.trim().slice(0,26)
 if(!name)throw Error('Enter your display name.')
 const recovery=await recoveryMaterial()
 let invitation
 if(mode==='create')invitation=await shortInvitation()
 else if(/^TI2-/i.test(data.code.trim()))invitation=await inviteMaterial(data.code)
 else {
 const code=normaliseShort(data.code)
 invitation=await shortJoin(code,await call({op:'lookupInvite',code}))
 }
 const uid=crypto.randomUUID(),room=crypto.randomUUID(),vault=newVault(invitation.pairing)
 const state={},pair=invitation.pairing,payload={profileId:uid,room,proof:recovery.proof,vault:await lockVault(recovery.wrap,uid,vault),state:await encryptPrivate(vault,uid,0,name,state)}
 if(pair.mode==='short')Object.assign(payload,{op:mode==='create'?'createShort':'joinShortSpace',code:invitation.code,tag:pair.tag,publicKey:pair.publicKey,expectedPeer:pair.expectedPeer})
 else Object.assign(payload,{op:mode,inviteProof:invitation.proof,shared:await encryptShared(pair,uid,0,name,state,room)})
 credentials(recovery,mode==='create'?invitation:null,async()=>{
 rememberWrap(uid,recovery.wrap)
 await call(payload)
 })
}
function login(mode='create',locked=null){
 const previous=app.querySelector('.auth-options [aria-pressed=true]'),previousMode=previous?.dataset.mode,previousBounds=previous?.getBoundingClientRect()
 const name=mode==='create'||mode==='joinSpace',code=mode!=='create'
 app.innerHTML='<div class="auth-shell"><section class="auth-intro"><div class="auth-brand"><img class="tandem-mark" src="/tandem.png" width="34" height="34" alt="">Tandem</div><div class="auth-illustration" aria-hidden="true"><div class="auth-orbit"></div><div class="auth-orbit second-orbit"></div><div class="auth-code auth-logo-art"><img src="/tandem.png" width="190" height="190" alt=""></div><div class="auth-accent"></div></div><div class="auth-intro-copy"><h2>Practice with purpose.</h2><p>Build your coding skills, study with a partner, and keep your progress private.</p></div></section><section class="auth-card"><strong>Tandem / Study desk</strong><h1>'+({create:'Create a study space',joinSpace:'Join a study space',recover:'Unlock your study desk',legacy:'Upgrade an older profile'}[mode])+'</h1>'+(locked?'':'<div class="auth-options"><button type="button" class="btn" data-mode="create">Create space</button><button type="button" class="btn" data-mode="joinSpace">Join space</button><button type="button" class="btn" data-mode="recover">Recover</button></div>')+'<form>'+(name?'<label>Display name<input name="name" required maxlength="26" autocomplete="nickname"></label>':'')+(code?'<label>'+(name?'Invitation code':mode==='legacy'?'Previous recovery code':'T2 personal recovery code')+'<input name="code" required maxlength="128" type="password" autocomplete="off" spellcheck="false"></label>':'')+'<button class="primary">'+({create:'Create encrypted space',joinSpace:'Join encrypted space',recover:'Unlock study desk',legacy:'Unlock for upgrade'}[mode])+' →</button><small role="alert"></small></form><p class="muted">'+({create:'Study data is encrypted on your device.',joinSpace:'Ask your partner for their one-time invitation code.',recover:'Enter the personal recovery code you saved. Only your device can derive the encryption key.',legacy:'Use this option only for a profile created before end-to-end encryption.'}[mode])+'</p>'+(locked?'<button type="button" class="btn" id="logout">Sign out and switch profile</button>':mode==='recover'?'<button type="button" class="btn" data-mode="legacy">Upgrade a previous code</button>':'')+'</section></div>'
 if(locked)app.dataset.profile=locked.profileId
 for(const button of app.querySelectorAll('[data-mode]')){
 button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
 button.onclick=()=>{if(button.dataset.mode!==mode)login(button.dataset.mode)}
 }
 const active=app.querySelector('.auth-options [aria-pressed=true]'),motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.motion==='full'
 if(active&&previousBounds&&previousMode!==mode&&motion){
  const next=active.getBoundingClientRect()
  const marker=document.createElement('i');marker.className='auth-mode-indicator';marker.setAttribute('aria-hidden','true');active.prepend(marker)
  marker.animate([{transform:'translateX('+(previousBounds.x-next.x)+'px) scaleX('+previousBounds.width/next.width+')'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})
  const direction=next.x<previousBounds.x?-1:1
  ;[...app.querySelectorAll('.auth-card h1,.auth-card form,.auth-card > p')].forEach((el,i)=>el.animate([{opacity:.45,transform:'translateY('+direction*7+'px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*20,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))
 }
 app.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const button=e.target.querySelector('button'),alert=e.target.querySelector('small')
 button.disabled=true
 try{
 const data=Object.fromEntries(new FormData(e.target))
 if(name){await enrol(mode,data);return}
 if(mode==='recover'){
 const material=await recoveryMaterial(data.code)
 const result=await call({op:'recover',proof:material.proof})
 rememberWrap(result.profileId,material.wrap)
 }else{
 if(/^T2-/i.test(data.code.trim()))throw Error('Use Recover for a T2 code.')
 await call({op:'recoverLegacy',code:data.code})
 }
 location.reload()
 }catch(error){alert.textContent=error.message}
 finally{button.disabled=false}
 }
}
async function upgrade(snapshot){
 app.dataset.profile=snapshot.profileId
 app.innerHTML='<section class="auth-card"><strong>Tandem / Study desk</strong><h1>Encrypt your existing profile</h1><p>Your device will encrypt your existing progress, notes, code and chat, and replace your recovery code. Existing partners will need to pair again using a new encrypted invitation.</p><button class="primary" id="upgrade">Upgrade private storage</button><button class="btn" id="logout">Sign out</button><small role="alert"></small></section>'
 app.querySelector('#upgrade').onclick=async e=>{
 e.target.disabled=true
 try{
 const recovery=await recoveryMaterial(),vault=newVault(),uid=snapshot.profileId
 const payload={op:'upgrade',version:snapshot.version,proof:recovery.proof,vault:await lockVault(recovery.wrap,uid,vault),state:await encryptPrivate(vault,uid,snapshot.version+1,snapshot.name,snapshot.state)}
 credentials(recovery,null,async()=>{
 rememberWrap(uid,recovery.wrap)
 await call(payload,uid)
 })
 }catch(error){app.querySelector('small').textContent=error.message;e.target.disabled=false}
 }
}
async function launch(result,offline=false){
 initialOffline=offline;initialSnapshot=result;initialData??=preloadData()
 await import('./app.js')
 initialSnapshot=null;initialData=null
}
async function openOffline(){
 let snapshots=[]
 try{snapshots=await offlineSnapshots()}catch{}
 if(!snapshots.length){
 app.innerHTML='<section class="auth-card"><strong>Tandem / Offline</strong><h1>Connect once to get started</h1><p>Your encrypted study desk is available offline after you open it online on this device.</p><button class="primary" id="reloadOffline">Try again</button></section>'
 app.querySelector('#reloadOffline').onclick=()=>location.reload();return
 }
 for(const snapshot of snapshots){const wrap=rememberedWrap(snapshot.profileId);if(wrap)try{await unlockVault(wrap,snapshot.profileId,snapshot.vault);return launch(snapshot,true)}catch{}}
 app.innerHTML='<section class="auth-card"><strong>Tandem / Offline</strong><h1>Unlock offline</h1><p>Enter your personal recovery code to unlock the encrypted study data saved on this device.</p><form><label>T2 recovery code<input name="code" required type="password" autocomplete="off" spellcheck="false"></label><button class="primary">Unlock offline →</button><small role="alert"></small></form><button class="btn" id="reloadOffline">Try online</button></section>'
 app.querySelector('#reloadOffline').onclick=()=>location.reload()
 app.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button'),alert=e.target.querySelector('small');button.disabled=true
 try{
 const material=await recoveryMaterial(new FormData(e.target).get('code'))
 for(const snapshot of snapshots)try{await unlockVault(material.wrap,snapshot.profileId,snapshot.vault);rememberWrap(snapshot.profileId,material.wrap);offlineAuthProof=material.proof;await launch(snapshot,true);return}catch{}
 alert.textContent='That code could not unlock a locally saved profile.'
 }catch(error){alert.textContent=error.message}finally{button.disabled=false}
 }
}
async function open(){
 let result
 if(!navigator.onLine)return openOffline()
 if(Object.keys(sessionStorage).some(key=>key.startsWith('tandem:wrap:'))){
  initialData=preloadData()
  const preload=document.createElement('link')
  preload.rel='modulepreload';preload.href='/app.js'
  document.head.append(preload)
 }
 try{result=await call()}catch(error){if(error.status===401){login();return}if(!error.status||error.status>=500)return openOffline();throw error}
 if(result.legacy){await upgrade(result);return}
 cacheSnapshot(result).catch(()=>{})
 if(!rememberedWrap(result.profileId)){login('recover',result);return}
 return launch(result)
}
open().catch(e=>app.textContent='Unable to load Tandem. '+e.message).finally(()=>{
 if(!('serviceWorker' in navigator)||!app.querySelector('.layout'))return
 const register=()=>navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{})
 setTimeout(()=>window.requestIdleCallback?requestIdleCallback(register,{timeout:2000}):register(),1000)
})
document.addEventListener('click',async e=>{
 if(e.target.closest('#logout')&&confirm('Sign out on this device?')){
 try{if(!navigator.onLine)throw Error('Reconnect to sign out. Closing this tab locks your study data.');await beforeLogout();await call({op:'logout'},app.dataset.profile);await removeSnapshot(app.dataset.profile).catch(()=>{});forgetWrap(app.dataset.profile);location.reload()}
 catch(error){const message=app.querySelector('small[role=alert]');if(message)message.textContent=error.message;else alert(error.message)}
 }
})
