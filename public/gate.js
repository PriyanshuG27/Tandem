const app=document.querySelector('#app')
async function call(body){
 return fetch('/api/study',body?{method:'POST',headers:{'Content-Type':'application/json','X-Tandem':'1'},body:JSON.stringify(body)}:{cache:'no-store'})
}
async function open(){
 const r=await call()
 if(r.ok){
 await import('./app.js')
 return
 }
 if(r.status!==401)throw Error((await r.json()).error)
 app.innerHTML='<form style="margin:14vh auto;width:min(90%,380px);background:white;border:1px solid #ddd;border-radius:22px;padding:32px;display:grid;gap:18px"><strong>Tandem / Study desk</strong><h1>Welcome back</h1><label>Your personal key<input style="width:100%;margin-top:10px;padding:12px" required type="password" autocomplete="current-password"></label><button class="btn" style="background:#171818;color:white;padding:14px">Open study desk →</button><small role="alert">Use your own key. Your partner has a separate one.</small></form>'
 app.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 try{
 const result=await call({op:'login',key:app.querySelector('input').value})
 if(result.ok)return location.reload()
 app.querySelector('small').textContent=(await result.json()).error
 }catch{app.querySelector('small').textContent='Connection lost. Try again.'}
 }
}
open().catch(e=>app.textContent='Unable to load Tandem. '+e.message)
document.addEventListener('click',async e=>{
 if(e.target.closest('#logout')&&confirm('Sign out on this device?')){
 if((await call({op:'logout'})).ok)location.reload()
 }
})
