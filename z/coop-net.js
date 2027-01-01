// Firestore is used for introductions only. The host exchanges game data
// with each guest over a distinct ordered WebRTC channel. No media streams.
const ZCoopNet=(()=>{
 'use strict'
 const root='projects/yaei-wild-camp-922/databases/(default)/documents'
 const api='https://firestore.googleapis.com/v1/'+root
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
 async function discover({signal}={}){
  if(signal?.aborted||typeof RTCPeerConnection==='undefined'||location.protocol==='file:')return null
  const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,4000)
  signal?.addEventListener('abort',cancel,{once:true})
  try{
   const structuredQuery={from:[{collectionId:'zDropins'}],limit:8,
    orderBy:[{field:{fieldPath:'at'},direction:'DESCENDING'}]}
   const response=await fetch(api+':runQuery',{method:'POST',signal:controller.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery}),
    credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
   if(!response.ok)return null
   const rows=await response.json()
   if(controller.signal.aborted||!Array.isArray(rows))return null
   const candidates=[]
   for(const row of rows){
    const doc=row.document,id=doc?.name?.split('/').pop()
    const age=Date.parse(row.readTime)-Date.parse(doc?.fields?.at?.timestampValue)
    if(valid(id)&&age>=0&&age<=40000)candidates.push(id)
   }
   return candidates[Math.floor(Math.random()*candidates.length)]||null
  }catch{return null}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 }
 function description(type,sdp){
  // Only data channels are allowed, even on a malicious invitation.
  if(typeof sdp!=='string'||sdp.length>12000||!/^v=0\r?\n/.test(sdp)||
     !/^m=application /m.test(sdp)||sdp.match(/^m=/gm)?.length!==1)fail('network')
  return {type,sdp}
 }
 async function gather(pc,type){
  await pc.setLocalDescription(type==='offer'?await pc.createOffer():await pc.createAnswer())
  // Send one non-trickle SDP. A filtered STUN endpoint must not prevent
  // connection to another device on the same local network.
  const end=Date.now()+3500
  while(pc.iceGatheringState!=='complete'&&Date.now()<end&&pc.signalingState!=='closed')await wait(80)
  return description(type,pc.localDescription?.sdp).sdp
 }
 async function open({mode,code,signal,onWait=()=>{},onPeers=()=>{},onMessage=()=>{},onClose=()=>{}}){
  if(typeof RTCPeerConnection==='undefined'||location.protocol==='file:')fail('unsupported')
  if(!['join','private','public','dropin'].includes(mode)||mode==='join'&&!valid(code))fail('expired')
  const dropin=mode==='dropin'
  const auth=createZScores()
  const peers=new Map()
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
  const show=()=>update(beacon(code),{},null,true)
  const hide=()=>({delete:root+beacon(code)})
  const offer=i=>room+'/offers/'+i
  const remove=(i,version)=>[
   {delete:root+offer(i),...(version?{currentDocument:{updateTime:version}}:{})},
   {delete:root+room+'/seats/'+i}
  ]
  const discard=p=>{p.dc?.close();p.pc.close()}
  function release(){
   if(!room||locked)return
   if(host){
    const writes=[update(room,{closed:{booleanValue:true}},{exists:true}),...slots.flatMap(i=>remove(i))]
    if(dropin)writes.push(hide())
    commit(writes,true).catch(()=>{})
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
  function wire(i,packet){
   const dc=peers.get(i)?.dc
   if(dc?.readyState!=='open'||dc.bufferedAmount>128*1024)return false
   try{
    const raw=JSON.stringify(packet)
    if(raw.length>60000)return false
    dc.send(raw)
    return true
   }catch{return false}
  }
  function roster(){
   const ids=[0,...slots.filter(i=>peers.get(i)?.up)]
   for(const i of ids.slice(1))wire(i,[0,ids])
   onPeers(ids)
  }
  function drop(p){
   if(closed||peers.get(p.i)!==p)return
   peers.delete(p.i)
   discard(p)
   if(!host){close('disconnected');return}
   if(!locked&&p.version)commit(remove(p.i,p.version),true).catch(()=>{})
   if(p.up)roster()
  }
  function bind(p,dc){
   p.dc=dc
   dc.onopen=()=>{
    if(!host||closed||locked||peers.get(p.i)!==p)return
    p.up=true
    roster()
    // Strip ICE addresses as soon as the data channel works. The seat
    // stays reserved until the guest leaves or the host starts the game.
    commit([update(offer(p.i),{ticket:str(p.ticket),at:p.at},{updateTime:p.version})])
     .then(r=>{p.version=r.writeResults[0].updateTime}).catch(()=>{})
   }
   dc.onmessage=e=>{
    if(closed||peers.get(p.i)!==p||typeof e.data!=='string'||e.data.length>60000)return
    let packet
    try{packet=JSON.parse(e.data)}catch{return}
    if(!Array.isArray(packet)||packet.length!==2)return
    const [kind,data]=packet
    if(kind===0&&!host&&Array.isArray(data)&&data.length<=4&&data[0]===0&&
       data.includes(slot)&&data.every((s,i)=>[0,1,2,3].includes(s)&&data.indexOf(s)===i)){
     p.up=true;p.ids=data
     if(ready)onPeers(data)
    }else if(kind===1&&p.up&&data&&typeof data==='object'&&!Array.isArray(data)){
     if(ready)onMessage(p.i,data)
     else if(p.early.length<16)p.early.push(data)
    }
   }
   dc.onerror=dc.onclose=()=>drop(p)
  }
  function peer(i){
   const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
   const p={i,pc,up:false,born:Date.now(),early:[]}
   peers.set(i,p)
   pc.onconnectionstatechange=()=>{
    if(pc.connectionState==='failed')drop(p)
    if(pc.connectionState==='disconnected')setTimeout(()=>{
     if(pc.connectionState==='disconnected')drop(p)
    },7000)
   }
   return p
  }
  async function accept(i,doc){
   const p=peer(i)
   p.at=doc.fields.at;p.ticket=doc.fields.ticket.stringValue;p.version=doc.updateTime
   p.pc.ondatachannel=e=>{
    if(!p.dc&&e.channel.label==='z1')bind(p,e.channel)
    else e.channel.close()
   }
   try{
    await p.pc.setRemoteDescription(description('offer',doc.fields.offer?.stringValue))
    const answer=await gather(p.pc,'answer')
    if(locked||closed||peers.get(i)!==p)return
    const write=update(offer(i),{...doc.fields,answer:str(answer)},{updateTime:p.version})
    const r=await commit([write])
    p.version=r.writeResults[0].updateTime
   }catch{drop(p)}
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
   let listed=dropin,errors=0
   while(!closed&&!locked){
    await new Promise(resolve=>{
     const timer=setTimeout(done,dropin?2400:1600)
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
     if(dropin){
      const available=docs.length<3
      if(available!==listed||available&&beat){
       try{
        await commit([available?show():hide()])
        listed=available
       }catch(e){
        // A seat can be claimed between the poll and the listing write.
        if(e.message!=='conflict'||!available)throw e
       }
       if(locked||closed)return
      }
     }
     errors=0
     for(const doc of docs){
      const i=Number(doc.name.split('/').pop())
      if(!slots.includes(i))continue
      const p=peers.get(i)
      if(p&&p.ticket===doc.fields.ticket.stringValue){
       if(!p.up&&Date.now()-p.born>24000)drop(p)
       continue
      }
      if(p)drop(p)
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
  async function connect(p){
   const start=Date.now()
   let end=start+(mode==='join'?55000:25000),hint=false
   while(!p.up&&Date.now()<end){
    live()
    if(!p.pc.remoteDescription){
     const doc=await call(offer(slot))
     if(doc?.fields?.ticket?.stringValue!==p.ticket)fail('expired')
     if(doc.fields.answer){
      await p.pc.setRemoteDescription(description('answer',doc.fields.answer.stringValue))
      end=Date.now()+24000
     }else if(!hint&&Date.now()-start>=4000){
      hint=true;onWait()
     }
    }
    await wait(p.pc.remoteDescription?60:1100)
   }
   live()
   if(!p.up)fail(p.pc.remoteDescription?'timeout':'noAnswer')
  }
  try{
   live();signal?.addEventListener('abort',cancel,{once:true})
   ;({uid,token}=await auth.session())
   live()
   if(mode==='private'||dropin)await create()
   else{
    let p
    for(let attempt=0;attempt<3;attempt++){
     const pointer=mode==='public'?await call(queue):null
     const id=mode==='public'?pointer?.fields?.id?.stringValue:code
     if(id){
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
   live();ready=true
   if(host)watch()
   setTimeout(()=>{
    if(closed)return
    if(host){roster();return}
    const p=peers.get(0)
    if(!p)return
    onPeers(p.ids)
    for(const obj of p.early)onMessage(0,obj)
    p.early.length=0
   },0)
   return {slot,code,refresh,send:(i,obj)=>wire(i,[1,obj]),close:cancel,lock}
  }catch(e){
   const why=signal?.aborted?'cancelled':closed?'disconnected':e.message
   close()
   fail(['expired','cancelled','disconnected','timeout','full','duplicate','busy','noAnswer'].includes(why)?why:why==='conflict'?'expired':'network')
  }
 }
 return {open,discover}
})()
