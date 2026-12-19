export function createSaveQueue({prepare,send,onDraft,onFlight,onCommit,onIdle,onStatus,canSend=()=>true,delay=100,retryDelay=2000}){
 let pending=null,flight=null,running=null,timer=null,sequence=0,error=null,blocked=false,failures=0
 const status=()=>({dirty:!!(pending||flight),saving:!!running,error,blocked})
 const notify=()=>onStatus?.(status())
 function schedule(ms=delay){
 if(timer!==null||running||blocked||!status().dirty||!canSend())return
 timer=setTimeout(()=>{timer=null;flush().catch(()=>{})},ms)
 }
 function enqueue(value){
 pending={...value,sequence:++sequence}
 onDraft?.(pending)
 if(!blocked)error=null
 notify();schedule()
 return pending.sequence
 }
 function flush(){
 if(blocked)return Promise.reject(error)
 if(running)return running
 clearTimeout(timer);timer=null
 if(!status().dirty)return Promise.resolve()
 if(!canSend())return Promise.reject(Error('You are offline. Changes will sync when you reconnect.'))
 running=Promise.resolve().then(async()=>{
 while(flight||pending){
 if(!flight){flight=pending;pending=null}
 if(!flight.payload){flight.payload=await prepare(flight);await onFlight?.(flight)}
 const result=await send(flight.payload)
 await onCommit?.(result,flight)
 flight=null;error=null;failures=0
 }
 onIdle?.()
 }).catch(failure=>{
 error=failure;blocked=[400,401,403,409,413].includes(failure.status)
 failures++
 throw failure
 }).finally(()=>{
 running=null;notify()
 if(!blocked&&status().dirty)schedule(failures?Math.min(retryDelay*2**Math.min(failures-1,4),30000):delay)
 })
 notify()
 return running
 }
 function block(failure){blocked=true;error=failure;clearTimeout(timer);timer=null;notify()}
 function discard(){if(running)throw Error('A save is still running.');clearTimeout(timer);timer=null;pending=null;flight=null;blocked=false;error=null;failures=0;onIdle?.();notify()}
 const resumeSequence=value=>{sequence=Math.max(sequence,Number(value)||0)}
 return {enqueue,flush,status,block,discard,resumeSequence}
}
