// Only active listeners exchange a one-use signal. Audio always plays locally.
// A signal may also carry the caller's player name (12 characters at most) and,
// when they allow it, the code of a short invitation to their camp.
function EchoLink(onReceive,onStatus){
 const topic='himitsukichi-seven-days/echo/v1',cooldown=6000
 let session=null,status='off',lastSent=-Infinity,lastReceived=-Infinity
 const seen=new Set()
 const valid=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value)
 const cleanName=value=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff<>]/gu,'').trim()).slice(0,12).join(''):''
 const extras=data=>{
  const out={}
  const name=cleanName(data?.name)
  if(name)out.name=name
  if(valid(data?.visit))out.visit=data.visit
  if(valid(data?.visited))out.visited=data.visited
  return out
 }
 let plainOnly=false
 const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 function report(next){
  if(status===next)return
  status=next;onStatus(next)
 }
 function remember(pulse){
  seen.add(pulse)
  if(seen.size>64)seen.delete(seen.values().next().value)
 }
 function receive(run,pulse,data){
  if(run!==session||!valid(pulse)||seen.has(pulse))return
  remember(pulse)
  const now=performance.now()
  if(now-lastReceived<cooldown)return
  lastReceived=now;onReceive(extras(data))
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
    receive(run,data.pulse,data)
   },()=>local(run))
  }catch{local(run)}
 }
 function start(){
  if(session)return
  const run=session={live:false}
  try{
   run.channel=new BroadcastChannel(topic)
   run.channel.onmessage=event=>{
    const d=event.data
    if(typeof d==='string')receive(run,d)
    else if(d&&typeof d==='object')receive(run,d.pulse,d)
   }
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
 function send(details,quiet=false){
  const run=session,now=performance.now()
  if(!run||!quiet&&now-lastSent<cooldown)return false
  const remote=status==='online'&&navigator.onLine!==false
  if(!remote&&!run.channel)return false
  const pulse=nonce(),extra=extras(details)
  remember(pulse);lastSent=now
  run.channel?.postMessage({pulse,...extra})
  if(remote){
   const plain={pulse,at:run.sdk.serverTimestamp()}
   // Rules that predate names and invitations refuse the extra fields.
   // Fall back to the bare signal so the call still reaches others.
   const write=data=>run.sdk.setDoc(run.ref,data)
   try{
    const full=plainOnly||!Object.keys(extra).length?plain:{...plain,...extra}
    write(full).catch(()=>{
     if(full===plain)return local(run)
     plainOnly=true
     return write(plain).catch(()=>local(run))
    })
   }catch{local(run)}
  }
  return true
 }
 return {start,stop,send}
}
