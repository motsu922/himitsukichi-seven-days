// Only active listeners exchange a one-use signal. Audio always plays locally.
function EchoLink(onReceive,onStatus){
 const topic='himitsukichi-seven-days/echo/v1',cooldown=6000
 let session=null,status='off',lastSent=-Infinity,lastReceived=-Infinity
 const seen=new Set()
 const valid=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value)
 const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 function report(next){
  if(status===next)return
  status=next;onStatus(next)
 }
 function remember(pulse){
  seen.add(pulse)
  if(seen.size>64)seen.delete(seen.values().next().value)
 }
 function receive(run,pulse){
  if(run!==session||!valid(pulse)||seen.has(pulse))return
  remember(pulse)
  const now=performance.now()
  if(now-lastReceived<cooldown)return
  lastReceived=now;onReceive()
 }
 function disconnect(run){
  clearTimeout(run.timeout)
  run.unsubscribe?.()
  run.unsubscribe=null
  run.closed=true
 }
 function local(run){
  if(run!==session)return
  disconnect(run)
  report('local')
 }
 async function connect(run){
  try{
   const {sdk,db}=await CampSocial.connect()
   if(run!==session||run.closed)return
   run.sdk=sdk
   run.ref=sdk.doc(db,'signals','echo')
   run.unsubscribe=sdk.onSnapshot(run.ref,{includeMetadataChanges:true},snap=>{
    if(run!==session||run.closed||snap.metadata.hasPendingWrites)return
    // The latest call remains in the document. Never play it on joining,
    // or replay old cached calls when the network comes back.
    if(snap.metadata.fromCache){
     if(run.live)report('local')
     run.live=false
     return
    }
    clearTimeout(run.timeout)
    const first=!run.live
    run.live=true;report('online')
    const data=snap.data()
    if(!valid(data?.pulse)||typeof data.at?.toMillis!=='function')return
    if(first||Math.abs(Date.now()-data.at.toMillis())>30000)return remember(data.pulse)
    receive(run,data.pulse)
   },()=>local(run))
  }catch{local(run)}
 }
 function start(){
  if(session)return
  const run=session={live:false}
  try{
   run.channel=new BroadcastChannel(topic)
   run.channel.onmessage=event=>receive(run,event.data)
  }catch{run.channel=null}
  window.addEventListener('pagehide',stop)
  report('connecting')
  run.timeout=setTimeout(()=>local(run),11000)
  connect(run)
 }
 function stop(){
  if(!session)return
  const run=session;session=null
  disconnect(run)
  run.channel?.close()
  window.removeEventListener('pagehide',stop)
  report('off')
 }
 function send(){
  const run=session,now=performance.now()
  if(!run||now-lastSent<cooldown)return false
  const remote=status==='online'&&navigator.onLine!==false
  if(!remote&&!run.channel)return false
  const pulse=nonce()
  remember(pulse);lastSent=now
  run.channel?.postMessage(pulse)
  if(remote){
   try{run.sdk.setDoc(run.ref,{pulse,at:run.sdk.serverTimestamp()}).catch(()=>local(run))}
   catch{local(run)}
  }
  return true
 }
 return {start,stop,send}
}
