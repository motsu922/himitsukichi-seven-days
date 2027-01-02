// Firestore is used for introductions only. The host exchanges game data
// with each guest over a distinct ordered WebRTC channel. No media streams.
const ZCoopNet=(()=>{
 'use strict'
 const root='projects/yaei-wild-camp-922/databases/(default)/documents'
 const api='https://firestore.googleapis.com/v1/'+root
 // Activation is a deployment decision. Never read an endpoint from an
 // invitation, a remote peer, or browser storage, and never embed TURN keys.
 const relayEndpoint='https://yaei-z-turn.motsu922.workers.dev/ice'
 const relayEnabled=!!relayEndpoint
 // Reserve a seat and get the host's permission before either peer requests
 // a TURN allocation. These are protocol markers, never ICE descriptions.
 const relayRequest='yaei-turn-request-v1',relayAck='yaei-turn-ready-v1'
 const relayErrors=['relayLimit','relayService','relayPath','relayHandshake','relayVersion','roomBusy']
 const rejected='yaei-turn-error/'
 const allowedTurn=/^(?:turn:turn\.cloudflare\.com:(?:3478(?:\?transport=(?:udp|tcp))?|443\?transport=udp|80\?transport=tcp)|turns:turn\.cloudflare\.com:(?:5349|443)(?:\?transport=tcp)?)$/i
 async function relayServers(room,slot,token,signal){
  if(!relayEnabled||signal?.aborted)fail('relay')
  const url=new URL(relayEndpoint)
  if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/ice'||url.search||url.hash)fail('relay')
  const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,15000)
  signal?.addEventListener('abort',abort,{once:true})
  try{
   const response=await fetch(url.href,{method:'POST',body:JSON.stringify({room,slot}),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:controller.signal,
    redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
   if(!response.ok)fail(response.status===429?'relayLimit':response.status===403?'roomBusy':'relayService')
   const {iceServers}=await response.json()
   if(!Array.isArray(iceServers)||!iceServers.length||iceServers.length>8)fail('relay')
   return iceServers.map(({urls,username,credential})=>{
    if(typeof urls==='string')urls=[urls]
    if(!Array.isArray(urls)||!urls.length||urls.length>12||!urls.every(s=>typeof s==='string'&&allowedTurn.test(s))||
     ![username,credential].every(v=>typeof v==='string'&&v.length>0&&v.length<2048))fail('relay')
    return {urls,username,credential}
   })
  }catch(e){fail(relayErrors.includes(e.message)?e.message:'relayService')}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 }
 const queue='/zMatch/queue',slots=[1,2,3]
 const beacon=id=>'/zDropins/'+id
 const valid=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
 const str=stringValue=>({stringValue})
 const update=(path,fields,currentDocument={exists:false},stamp=false)=>({
  update:{name:root+path,fields},currentDocument,
  ...(stamp?{updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}:{})
 })
 const fail=why=>{throw Error(why)}
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 // No session, ICE, stable identity or client clock is needed to look.
 // A cached invitation is never treated as an available drop-in game.
 async function directory(signal,countOnly,onDropin){
  if(signal?.aborted||typeof RTCPeerConnection==='undefined'||location.protocol==='file:')return null
  const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,4000)
  signal?.addEventListener('abort',cancel,{once:true})
  try{
   const structuredQuery={from:[{collectionId:'zDropins'}],limit:8,
    orderBy:['at','__name__'].map(fieldPath=>({field:{fieldPath},direction:'DESCENDING'}))}
   const seen=new Set(),candidates=[]
   let count=0,readTime
   for(;;){
    const response=await fetch(api+':runQuery',{method:'POST',signal:controller.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery,readTime}),
     credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
    if(!response.ok)return null
    const rows=await response.json()
    if(controller.signal.aborted||!Array.isArray(rows)||rows.some(r=>r.error))return null
    let last,expired=false,n=0
    for(const row of rows){
     const doc=row.document
     if(!doc)continue
     n++;last=doc
     readTime??=row.readTime
     const id=doc.name?.split('/').pop(),fields=doc.fields
     const age=Date.parse(row.readTime)-Date.parse(fields?.at?.timestampValue)
     if(age>40000)expired=true
     if(!(age>=0&&age<=40000)||(!valid(id)&&id!=='queue')||seen.has(id))continue
     // Legacy drop-in listings only advertised the host.
     const size=fields.players===undefined&&id!=='queue'?1:Number(fields.players?.integerValue)
     if(!Number.isInteger(size)||size<1||size>3)continue
     seen.add(id);count+=size
     if(id!=='queue')candidates.push(id)
    }
    if(!countOnly)return candidates[Math.floor(Math.random()*candidates.length)]||null
    if(n<structuredQuery.limit||expired){
     onDropin?.(candidates[Math.floor(Math.random()*candidates.length)]||null)
     return count
    }
    if(!last.fields?.at||last.name===structuredQuery.startAt?.values[1].referenceValue)return null
    structuredQuery.startAt={before:false,values:[last.fields.at,{referenceValue:last.name}]}
   }
  }catch{return null}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 }
 const discover=({signal}={})=>directory(signal,false)
 const waiting=({signal,onDropin}={})=>directory(signal,true,onDropin)
 function description(type,sdp){
  // Only data channels are allowed, even on a malicious invitation.
  if(typeof sdp!=='string'||sdp.length>12000||!/^v=0\r?\n/.test(sdp)||
     !/^m=application /m.test(sdp)||sdp.match(/^m=/gm)?.length!==1)fail('network')
  return {type,sdp}
 }
 async function gather(pc,type,relay=false){
  // We send one SDP. Give delayed mobile TCP/TLS routes a chance
  // alongside UDP, and finish early when both have been collected.
  const protocols=new Set()
  function collect({candidate:c}){if(c?.type==='relay')protocols.add(c.relayProtocol)}
  pc.addEventListener('icecandidate',collect)
  try{
   await pc.setLocalDescription(type==='offer'?await pc.createOffer():await pc.createAnswer())
   let end=Date.now()+(relay?8000:3500)
   while(pc.iceGatheringState!=='complete'&&Date.now()<end&&pc.signalingState!=='closed'){
    if(relay&&/^a=candidate:.* typ relay\b/m.test(pc.localDescription?.sdp)){
     if(protocols.has('udp')&&protocols.has('tls'))break
     // A blocked alternate endpoint must not hold both players for 8 s.
     end=Math.min(end,Date.now()+900)
    }
    await wait(60)
   }
  }finally{pc.removeEventListener('icecandidate',collect)}
  const sdp=description(type,pc.localDescription?.sdp).sdp
  if(relay&&!/^a=candidate:.* typ relay\b/m.test(sdp))fail('relayPath')
  return sdp
 }
 async function open({mode,code,signal,onWait=()=>{},onRelay=()=>{},onPeers=()=>{},onMessage=()=>{},onClose=()=>{}}){
  if(typeof RTCPeerConnection==='undefined'||location.protocol==='file:')fail('unsupported')
  if(!['join','private','public','dropin'].includes(mode)||mode==='join'&&!valid(code))fail('expired')
  const dropin=mode==='dropin'
  const auth=createZScores()
  const peers=new Map(),accepting=new Set()
  let token,uid,room,host=false,slot=0,closed=false,locked=false,ready=false,joining=false
  const live=()=>{if(closed||signal?.aborted)fail('cancelled')}
  async function call(path,data,cleanup=false,retry=0){
   if(!cleanup)live()
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000)
   try{
    const headers={Authorization:'Bearer '+token}
    const opts={headers,signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'}
    if(host&&mode==='private'&&data?.writes?.[0]?.update?.name===root+room)opts.keepalive=true
    if(data){headers['Content-Type']='application/json';opts.method='POST';opts.body=JSON.stringify(data)}
    const r=await fetch(api+path,opts)
    if(!r.ok){
     // Simultaneous seat claims can lose a write conflict. Never remove
     // a precondition on retry, even when two phones joined together.
     if(r.status>=500&&retry<2){
      await wait(140+Math.random()*350)
      return call(path,data,cleanup,retry+1)
     }
     if(r.status===404&&!data)return null
     if(r.status===400){
      const reason=(await r.json().catch(()=>null))?.error?.status
      if(!['ALREADY_EXISTS','FAILED_PRECONDITION','ABORTED'].includes(reason))fail('network')
     }
     if([400,403,404,409,412].includes(r.status))fail('conflict')
     fail('network')
    }
    return await r.json()
   }finally{clearTimeout(timer)}
  }
  const commit=(writes,cleanup=false)=>call(':commit',{writes},cleanup)
  const roomData=()=>({uid:str(uid),public:{booleanValue:mode==='public'},...(dropin?{dropin:{booleanValue:true}}:{})})
  const listing=()=>beacon(dropin?code:'queue')
  const show=(size=1)=>update(listing(),dropin&&size===1?{}:{players:{integerValue:String(size)}},null,true)
  const hide=()=>({delete:root+listing()})
  const offer=i=>room+'/offers/'+i
  const remove=(i,version)=>[
   {delete:root+offer(i),...(version?{currentDocument:{updateTime:version}}:{})},
   {delete:root+room+'/seats/'+i}
  ]
  const discard=p=>{p.dc?.close();p.pc?.close()}
  function release(){
   if(!room||locked)return
   if(host){
    const writes=[update(room,{closed:{booleanValue:true}},{exists:true}),...slots.flatMap(i=>remove(i))]
    if(dropin)writes.push(hide())
    // A full public lobby may already have given up the queue to a new
    // host. Its count belongs to that host; still close our own room.
    if(mode==='public')commit([...writes,hide()],true).catch(()=>commit(writes,true).catch(()=>{}))
    else commit(writes,true).catch(()=>{})
   }else if(joining)commit(remove(slot),true).catch(()=>{})
  }
  function close(reason){
   if(closed)return
   closed=true
   signal?.removeEventListener('abort',cancel)
   stopWatching()
   release()
   for(const p of peers.values())discard(p)
   peers.clear()
   if(reason&&ready)onClose(reason)
  }
  const cancel=()=>close()
  function lock(){
   if(closed||locked)return
   if(host)release()
   locked=true
   stopWatching()
   for(const [i,p] of peers)if(!p.up){peers.delete(i);discard(p)}
  }
  // Keep individual messages small even when the first world map is
  // much larger than the tiny start command. One reliable ordered data
  // channel per peer lets us reassemble without clocks or interleaving.
  const chunkSize=900,maxPacket=60000
  function wire(i,packet){
   const dc=peers.get(i)?.dc
   // Avoid queuing stale world frames ahead of current controls/results.
   const state=packet[0]===1&&packet[1]?.type==='state'&&!packet[1].result
   if(dc?.readyState!=='open'||dc.bufferedAmount>(state?8192:128*1024))return false
   try{
    const raw=JSON.stringify(packet).replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
    if(raw.length>maxPacket)return false
    if(raw.length<=chunkSize)dc.send(raw)
    else for(let j=0;j<raw.length;j+=chunkSize){
     const tag=j===0?'+':j+chunkSize>=raw.length?'.':':'
     dc.send(tag+raw.slice(j,j+chunkSize))
    }
    return true
   }catch{return false}
  }
  function roster(){
   const ids=[0,...slots.filter(i=>peers.get(i)?.up)]
   for(const i of ids.slice(1))wire(i,[0,ids])
   onPeers(ids)
  }
  function drop(p,replaced=false){
   if(closed||peers.get(p.i)!==p)return
   p.failed=true
   peers.delete(p.i)
   discard(p)
   if(!host){
    if(ready)close('disconnected')
    return
   }
   if(!locked&&!replaced&&p.version)commit(remove(p.i,p.version),true).catch(()=>{})
   if(p.up)roster()
  }
  function hello(p){
   if(p.up||p.dc?.readyState!=='open'||Date.now()<(p.nextHello||0))return
   p.nextHello=Date.now()+650
   wire(0,[2,'ready'])
  }
  function bind(p,dc){
   p.dc=dc
   // A locally open channel alone isn't proof the other browser can
   // send controls. Admit the guest only after receiving its hello.
   dc.onopen=()=>{
    if(closed||locked||peers.get(p.i)!==p)return
    if(!host)hello(p)
    else if(p.greeted)admit()
   }
   function admit(){
    if(locked)return
    p.greeted=true
    const ids=[0,...slots.filter(i=>p.i===i||peers.get(i)?.up)]
    if(!wire(p.i,[0,ids])||p.up)return
    p.up=true
    for(const i of ids.slice(1))if(i!==p.i)wire(i,[0,ids])
    onPeers(ids)
    // Strip ICE addresses as soon as the data channel works. The seat
    // stays reserved until the guest leaves or the host starts the game.
    commit([update(offer(p.i),{ticket:str(p.ticket),at:p.at},{updateTime:p.version})])
     .then(r=>{p.version=r.writeResults[0].updateTime}).catch(()=>{})
   }
   let partial=''
   dc.onmessage=e=>{
    if(closed||p.failed||peers.get(p.i)!==p)return
    let raw=e.data
    if(typeof raw!=='string'||!raw.length||raw.length>chunkSize+1){partial='';return}
    const tag=raw[0]
    if(tag==='+'){partial=raw.slice(1);return}
    if(tag===':'||tag==='.'){
     if(!partial||partial.length+raw.length-1>maxPacket){partial='';return}
     partial+=raw.slice(1)
     if(tag===':')return
     raw=partial
    }
    partial=''
    let packet
    try{packet=JSON.parse(raw)}catch{return}
    if(!Array.isArray(packet)||packet.length!==2)return
    const [kind,data]=packet
    if(kind===2&&host&&data==='ready'){admit();return}
    if(kind===0&&!host&&Array.isArray(data)&&data.length<=4&&data[0]===0&&
       data.includes(slot)&&data.every((s,i)=>[0,1,2,3].includes(s)&&data.indexOf(s)===i)){
     p.up=true;p.ids=data
     if(ready&&p.delivered)onPeers(data)
    }else if(kind===1&&p.up&&data&&typeof data==='object'&&!Array.isArray(data)){
     if(ready&&(host||p.delivered))onMessage(p.i,data)
     else if(p.early.length<16)p.early.push(data)
    }
   }
   dc.onerror=dc.onclose=()=>drop(p)
  }
  function peer(i,servers){
   if(relayEnabled&&!servers)fail('relay')
   const pc=new RTCPeerConnection(servers?{iceServers:servers,iceTransportPolicy:'relay'}:
    {iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
   const p={i,pc,up:false,born:Date.now(),early:[],relay:!!servers}
   peers.set(i,p)
   pc.onconnectionstatechange=()=>{
    if(pc.connectionState==='failed')drop(p)
    if(pc.connectionState==='disconnected')setTimeout(()=>{
     if(pc.connectionState==='disconnected')drop(p)
    },mode==='private'||mode==='join'?45000:7000)
   }
   return p
  }
  // A seat-scoped error avoids reissuing a credential every poll and
  // lets the guest distinguish a relay problem from an expired invite.
  async function decline(i,doc,why){
   if(closed||locked)return
   const reason=relayErrors.includes(why)?why:'relayHandshake'
   const p={i,ticket:doc.fields.ticket.stringValue,version:doc.updateTime,declined:true,born:Date.now()}
   peers.set(i,p)
   const fields={...doc.fields,answer:str(rejected+reason)}
   try{
    const r=await commit([update(offer(i),fields,{updateTime:doc.updateTime})])
    p.version=r.writeResults[0].updateTime
   }catch{drop(p)}
  }
  async function accept(i,doc){
   if(accepting.has(i))return
   const relay=doc.fields.relay?.booleanValue===true
   if(relayEnabled&&!relay){
    if(doc.fields.offer?.stringValue!==relayRequest)return decline(i,doc,'relayVersion')
    const pending={i,ticket:doc.fields.ticket.stringValue,version:doc.updateTime,pendingRelay:true,born:Date.now()}
    peers.set(i,pending)
    // The existing access rule uses "fallback" for this one-time grant.
    const fields={...doc.fields,answer:str(relayAck),fallback:{booleanValue:true}}
    try{
     const result=await commit([update(offer(i),fields,{updateTime:pending.version})])
     pending.version=result.writeResults[0].updateTime
    }catch{drop(pending)}
    return
   }
   let servers
   if(relay){
    accepting.add(i)
    try{servers=await relayServers(code,i,token,signal)}
    catch(e){return decline(i,doc,e.message)}
    finally{accepting.delete(i)}
    if(locked||closed||peers.has(i))return
   }
   let p
   try{p=peer(i,servers)}catch{return decline(i,doc,'relayPath')}
   p.at=doc.fields.at;p.ticket=doc.fields.ticket.stringValue;p.version=doc.updateTime
   p.pc.ondatachannel=e=>{
    if(!p.dc&&e.channel.label==='z1')bind(p,e.channel)
    else e.channel.close()
   }
   try{
    await p.pc.setRemoteDescription(description('offer',doc.fields.offer?.stringValue))
    const answer=await gather(p.pc,'answer',p.relay)
    if(locked||closed||peers.get(i)!==p)return
    const fields={...doc.fields,answer:str(answer)}
    const write=update(offer(i),fields,{updateTime:p.version})
    const r=await commit([write])
    p.version=r.writeResults[0].updateTime
   }catch(e){
    if(relay&&peers.get(i)===p&&!p.up&&!locked&&!closed){
     peers.delete(i);discard(p)
     return decline(i,doc,e.message)
    }
    drop(p)
   }
  }
  // Refresh on copy and app switching, independent of the poll timer
  // which can stop entirely when a phone backgrounds the host browser.
  let pulse=0,updating,wake
  function heartbeat(){
   if(!updating)updating=commit([update(room,roomData(),{exists:true},true)])
    .then(()=>{pulse=Date.now()}).finally(()=>{updating=null})
   return updating
  }
  function refresh(){
   if(!host||mode!=='private'||locked||closed)return
   heartbeat().catch(()=>{}) // The watch loop handles failures and expiration.
   if(!document.hidden)wake?.()
  }
  function stopWatching(){
   document.removeEventListener('visibilitychange',refresh)
   wake?.()
  }
  async function watch(){
   pulse=Date.now()
   if(mode==='private')document.addEventListener('visibilitychange',refresh)
   let listed=dropin?1:0,errors=0
   while(!closed&&!locked){
    await new Promise(resolve=>{
     const pending=slots.some(i=>peers.get(i)?.pendingRelay&&Date.now()-peers.get(i).born<10000)
     const timer=setTimeout(done,pending?400:dropin?2400:1600)
     function done(){clearTimeout(timer);wake=null;resolve()}
     wake=done
    })
    if(closed||locked)return
    try{
     const beat=Date.now()-pulse>=23000
     if(beat)await heartbeat()
     if(closed||locked)return
     // A full drop-in game runs directly on its channels. Their close
     // events free a seat and resume introductions without ending play.
     if(dropin&&!listed&&slots.every(i=>peers.get(i)?.up))continue
     const r=await call(room+'/offers?pageSize=3')
     if(locked||closed)return
     const docs=r?.documents||[]
     if(dropin||mode==='public'){
      // A seat is pending until its host strips the signaling payload.
      const size=docs.length<3?1+docs.filter(d=>!d.fields.offer).length:0
      if(size!==listed||size&&beat){
       try{
        await commit([size?show(size):hide()])
        listed=size
       }catch(e){
        // Seat changes can race a count update. Never break a working
        // connection on a rejected count; the next poll reads fresh seats.
        if(e.message!=='conflict')throw e
        if(!size)listed=0
       }
       if(locked||closed)return
      }
     }
     errors=0
     for(const [i,p] of peers){
      if((p.pendingRelay||p.declined)&&!docs.some(doc=>doc.name.endsWith('/'+i)))peers.delete(i)
     }
     for(const doc of docs){
      const i=Number(doc.name.split('/').pop())
      if(!slots.includes(i))continue
      const p=peers.get(i)
      if(p&&p.ticket===doc.fields.ticket.stringValue){
       if(p.pendingRelay&&doc.fields.relay?.booleanValue===true){
        peers.delete(i);discard(p)
       }else{
        if(!p.up&&Date.now()-p.born>(p.pendingRelay?60000:p.declined?20000:p.relay?45000:24000))drop(p)
        continue
       }
      }else if(p){
       // The seat is already owned by a new ticket. A stale removal
       // races its answer and can abort a legitimate quick retry.
       drop(p,true)
      }
      if(doc.fields.answer||!doc.fields.offer)commit(remove(i,doc.updateTime)).catch(()=>{})
      else accept(i,doc)
     }
    }catch(e){
     if(locked||closed)return
     if(++errors>=3||e.message==='conflict'){
      if(dropin&&slots.some(i=>peers.get(i)?.up))lock()
      else close(e.message==='conflict'?'expired':'network')
      return
     }
    }
   }
  }
  async function create(pointer){
   code=auth.newId()
   const path='/zRooms/'+code
   const writes=[update(path,roomData(),undefined,true)]
   if(dropin)writes.push(show())
   if(mode==='public')writes.push(update(queue,{id:str(code)},pointer?{updateTime:pointer.updateTime}:undefined))
   await commit(writes)
   host=true;room=path;slot=0
   if(closed)release()
   live()
  }
  async function reserve(id,p){
   if(!valid(id))return false
   code=id;room='/zRooms/'+code
   for(const i of slots){
    slot=i
    try{
     await commit([
      update(room+'/seats/'+i,{uid:str(uid)}),
      update(offer(i),{ticket:str(p.ticket),offer:str(p.sdp)},undefined,true)
     ])
     joining=true
     if(closed)release()
     live()
     return true
    }catch(e){if(e.message!=='conflict')throw e}
   }
   return false
  }
  // Firestore rejects an unavailable seat, an expired invitation and a
  // duplicate join in much the same way. Never infer capacity from that.
  async function explainRefusal(){
   if(!room)fail('network')
   for(const flag of ['expired','duplicate','full','busy']){
    const path=room+'/status/'+flag
    try{
     const rows=await call(':batchGet',{documents:[root+path]})
     // A permitted read of a rule-only flag has a positive "missing"
     // response. Permission failures and transport errors prove nothing.
     if(Array.isArray(rows)&&rows.some(r=>r.missing?.endsWith('/documents'+path)))fail(flag)
    }catch(e){if(e.message!=='conflict')throw e}
   }
   fail('network')
  }
  async function connectRelay(ticket,version){
   live()
   const servers=await relayServers(code,slot,token,signal)
   live()
   let next
   try{next=peer(0,servers)}catch{fail('relayPath')}
   next.ticket=ticket
   bind(next,next.pc.createDataChannel('z1',{ordered:true}))
   const sdp=await gather(next.pc,'offer',true)
   live()
   await commit([update(offer(slot),{ticket:str(next.ticket),offer:str(sdp),relay:{booleanValue:true}},
    {updateTime:version},true)])
   return connect(next)
  }
  async function connect(p){
   const start=Date.now()
   if(p.pendingRelay)onRelay()
   let end=start+(mode==='join'?55000:35000),hint=false
   while(!p.up&&!p.failed&&Date.now()<end){
    live()
    if(!p.answered){
     const doc=await call(offer(slot))
     if(doc?.fields?.ticket?.stringValue!==p.ticket)fail('expired')
     if(doc.fields.answer){
      const value=doc.fields.answer.stringValue
      if(value?.startsWith(rejected)){
       const why=value.slice(rejected.length)
       fail(relayErrors.includes(why)?why:'relayHandshake')
      }
      if(p.pendingRelay){
       if(value!==relayAck||doc.fields.fallback?.booleanValue!==true)fail('relayVersion')
       return connectRelay(p.ticket,doc.updateTime)
      }
      const answer=description('answer',doc.fields.answer.stringValue)
      p.answered=true
      await p.pc.setRemoteDescription(answer)
      end=Date.now()+25000
     }else if(!p.relay&&!hint&&Date.now()-start>=4000){
      hint=true;onWait()
     }
    }
    if(p.answered)hello(p)
    await wait(p.answered?40:relayEnabled&&Date.now()-start<6000?350:1100)
   }
   live()
   if(p.up&&!p.failed&&peers.get(0)===p)return
   if(p.relay)fail(p.answered?'relayHandshake':'roomBusy')
   if(!p.answered)fail('noAnswer')
   fail(p.failed?'p2p':'timeout')
  }
  try{
   live();signal?.addEventListener('abort',cancel,{once:true})
   try{({uid,token}=await auth.session({play:true,signal}))}
   catch(e){
    if(e.status===429||e.code==='TOO_MANY_ATTEMPTS_TRY_LATER')fail('authLimit')
    if(e.name==='AbortError'||e.name==='TypeError'||e.status>=500)fail('authNetwork')
    fail('authFailed')
   }
   live()
   if(mode==='private'||dropin)await create()
   else{
    let p
    for(let attempt=0;attempt<3;attempt++){
     const pointer=mode==='public'?await call(queue):null
     const id=mode==='public'?pointer?.fields?.id?.stringValue:code
     if(id){
      if(!p&&relayEnabled)p={ticket:auth.newId(),sdp:relayRequest,pendingRelay:true}
      if(!p){
       p=peer(0)
       bind(p,p.pc.createDataChannel('z1',{ordered:true}))
       p.ticket=auth.newId();p.sdp=await gather(p.pc,'offer')
      }
      if(await reserve(id,p)){await connect(p);break}
      if(mode==='join')await explainRefusal()
     }
     // Compare-and-set one pointer. Simultaneous searches cannot both
     // strand themselves in different empty rooms.
     try{
      await create(pointer)
      if(p){peers.delete(0);discard(p)}
      break
     }catch(e){if(e.message!=='conflict')throw e}
    }
    if(!host&&!joining)await explainRefusal()
   }
   live()
   if(!host&&!peers.get(0)?.up)fail('disconnected')
   ready=true
   if(host)watch()
   setTimeout(()=>{
    if(closed)return
    if(host){roster();return}
    const p=peers.get(0)
    if(!p)return
    p.delivered=true
    onPeers(p.ids)
    for(const obj of p.early)onMessage(0,obj)
    p.early.length=0
   },0)
   function disconnect(i){
    if(host&&peers.get(i)?.up)drop(peers.get(i))
   }
   return {slot,code,refresh,disconnect,send:(i,obj)=>wire(i,[1,obj]),close:cancel,lock}
  }catch(e){
   const why=signal?.aborted?'cancelled':closed?'disconnected':e.message
   close()
   fail([...relayErrors,'authFailed','authLimit','authNetwork','expired','cancelled','disconnected','timeout','full','duplicate','busy','noAnswer','p2p','relay'].includes(why)?why:why==='conflict'?'expired':'network')
  }
 }
 return {open,discover,waiting,relayEnabled}
})()
