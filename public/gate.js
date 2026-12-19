const app=document.querySelector('#app')
async function call(body,profile){
 const headers={'Content-Type':'application/json','X-Tandem':'1'}
 if(profile)headers['X-Tandem-Profile']=profile
 return fetch('/api/study',body?{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'}:{cache:'no-store'})
}
function credentials(result){
 app.innerHTML='<section class="auth-card"><strong>Tandem / Study desk</strong><h1>Save your recovery code</h1><p>Use this personal code to access your profile on any device. Keep it private, including from your partner.</p><label>Recovery code<textarea readonly rows="3" spellcheck="false"></textarea></label><button class="btn" id="copy-recovery">Copy recovery code</button><div id="invitation"></div><label class="auth-check"><input type="checkbox"> I have saved my recovery code securely.</label><button class="primary" id="continue" disabled>Open study desk →</button></section>'
 const field=app.querySelector('textarea')
 field.value=result.recovery
 app.querySelector('#copy-recovery').onclick=async()=>{try{await navigator.clipboard.writeText(field.value);app.querySelector('#copy-recovery').textContent='Copied'}catch{field.select()}}
 if(result.invite){
 const container=app.querySelector('#invitation')
 container.innerHTML='<p>Share this one-time invitation with your partner.</p><label>Invitation code<input readonly spellcheck="false"></label><button class="btn">Copy invitation</button>'
 container.querySelector('input').value=result.invite
 container.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(result.invite);container.querySelector('button').textContent='Copied'}catch{container.querySelector('input').select()}}
 }
 app.querySelector('input[type=checkbox]').onchange=e=>app.querySelector('#continue').disabled=!e.target.checked
 app.querySelector('#continue').onclick=()=>location.reload()
}
function login(mode='create'){
 const name=mode!=='recover'
 const code=mode!=='create'
 app.innerHTML='<section class="auth-card"><strong>Tandem / Study desk</strong><h1>'+({create:'Create a study space',joinSpace:'Join a study space',recover:'Welcome back'}[mode])+'</h1><div class="auth-options"><button type="button" class="btn" data-mode="create">Create space</button><button type="button" class="btn" data-mode="joinSpace">Join space</button><button type="button" class="btn" data-mode="recover">Recover</button></div><form>'+(name?'<label>Display name<input name="name" required maxlength="26" autocomplete="nickname"></label>':'')+(code?'<label>'+(name?'Invitation code':'Personal recovery code')+'<input name="code" required maxlength="128" type="password" autocomplete="off" spellcheck="false"></label>':'')+'<button class="primary">'+({create:'Create private space',joinSpace:'Join private space',recover:'Open study desk'}[mode])+' →</button><small role="alert"></small></form><p class="muted">'+({create:'Create a space for two study partners.',joinSpace:'Ask your partner for their one-time invitation code.',recover:'Use the personal recovery code you saved when creating or joining.'}[mode])+'</p></section>'
 for(const button of app.querySelectorAll('[data-mode]')){
 button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
 button.onclick=()=>login(button.dataset.mode)
 }
 app.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const button=e.target.querySelector('button'),alert=e.target.querySelector('small')
 button.disabled=true
 try{
 const data=Object.fromEntries(new FormData(e.target))
 const response=await call({op:mode,...data})
 const result=await response.json()
 if(!response.ok){alert.textContent=result.error;return}
 if(result.recovery)return credentials(result)
 location.reload()
 }catch{alert.textContent='Connection lost. Try again.'}
 finally{button.disabled=false}
 }
}
async function open(){
 const r=await call()
 if(r.ok){await import('./app.js');return}
 if(r.status!==401)throw Error((await r.json()).error)
 login()
}
open().catch(e=>app.textContent='Unable to load Tandem. '+e.message)
document.addEventListener('click',async e=>{
 if(e.target.closest('#logout')&&confirm('Sign out on this device?')){
 if((await call({op:'logout'},app.dataset.profile)).ok)location.reload()
 }
})
