// Legacy pairs and four-seat groups have separate invitation namespaces.
// Players never download one another's Firebase identities.
const TrailLink=(()=>{
 const hosts='trailHosts',guests='trailGuests'
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 const denied=()=>Object.assign(Error('not on this trail'),{code:'permission-denied'})
 const seat=({db,sdk},kind,code)=>sdk.doc(db,kind,code)
 const camp=({db,sdk},code,host)=>sdk.doc(db,'trails',code,'camps',host?'host':'guest')
 function check({uid,auth}){
  if(!uid||auth&&auth.currentUser?.uid!==uid)throw Error('session changed')
 }
 // Explicitly select the wire fields, even when called with a larger object.
 function packet({sdk},{map,seed,hash,x,z,yaw,live}){
  return {map,seed,hash,x,z,yaw,live,at:sdk.serverTimestamp()}
 }
 async function owned(session,kind,code){
  check(session)
  const {db,sdk,uid}=session,filters=[sdk.where('uid','==',uid)]
  if(code)filters.push(sdk.where('code','==',code))
  const query=sdk.query(sdk.collection(db,kind),...filters,sdk.limit(code?1:10))
  const page=await sdk.getDocsFromServer(query)
  check(session)
  return page.docs
 }
 async function close(session,code){
  check(session)
  const {db,sdk}=session,batch=sdk.writeBatch(db)
  batch.set(seat(session,hosts,code),{closed:true})
  batch.delete(seat(session,guests,code))
  batch.delete(camp(session,code,true))
  batch.delete(camp(session,code,false))
  await batch.commit()
 }
 async function erase(session){
  // A group guest removes only their own slot. A host removes the group.
  for(const kind of [hosts,guests,'trailSeats']){
   for(;;){
    const page=await owned(session,kind)
    if(!page.length)break
    for(const record of page){
     const {code,id}=record.data()
     try{
      if(kind==='trailSeats')await closeGroup(session,code,id)
      else await close(session,code)
     }
     catch(e){
      // A peer may have closed the trail since this page was fetched.
      if(!['permission-denied','not-found'].includes(e.code)||(await owned(session,kind,code)).length)throw e
     }
    }
   }
  }
 }
 async function open(session,code,host){
  check(session)
  const {sdk}=session,self=camp(session,code,host),other=camp(session,code,!host)
  const [mine,peer]=await Promise.all([self,other].map(ref=>sdk.getDocFromServer(ref)))
  check(session)
  const link={
   code,host,mine:mine.data()??null,peer:peer.data()??null,
   watch(next,error){
    check(session)
    return sdk.onSnapshot(other,{includeMetadataChanges:true},snapshot=>{
     // Never surface cached data after a change of account or revocation.
     if(snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return
     try{check(session)}catch(e){error(e);return}
     link.peer=snapshot.data()??null
     next(link.peer)
    },error)
   },
   async send(data){
    check(session)
    await sdk.setDoc(self,packet(session,data))
   },
   close:()=>close(session,code)
  }
  return link
 }
 async function host(session,data){
  check(session)
  const code=random()
  const {db,sdk,uid}=session,batch=sdk.writeBatch(db)
  batch.set(seat(session,hosts,code),{uid,code})
  batch.set(camp(session,code,true),packet(session,data))
  await batch.commit()
  return open(session,code,true)
 }
 async function join(session,code,reconnectOnly=false){
  if(typeof code==='string'&&/^G_[0-9a-f]{32}$/.test(code))return joinGroup(session,code,reconnectOnly)
  if(typeof code!=='string'||!/^[0-9a-f]{32}$/.test(code))throw Error('invalid code')
  const [mine,joined]=await Promise.all([owned(session,hosts,code),owned(session,guests,code)])
  if(!mine.length&&!joined.length){
   // Automatic resume must never take a free seat under a different account.
   if(reconnectOnly)throw denied()
   check(session)
   // Only a create is permitted. Two simultaneous claims cannot both win.
   await session.sdk.setDoc(seat(session,guests,code),{uid:session.uid,code})
  }
  return open(session,code,!!mine.length)
 }
 const slots=['0','1','2','3']
 const group=(session,code)=>seat(session,'trailGroups',code)
 const lobby=(session,code)=>seat(session,'trailLobbies',code)
 const index=(session,code,id)=>seat(session,'trailSeats',code+'-'+id)
 const plot=({db,sdk},code,id)=>sdk.doc(db,'trailGroups',code,'camps',id)
 async function closeGroup(session,code,id){
  check(session)
  const {db,sdk}=session,batch=sdk.writeBatch(db)
  if(id==='0'){
   batch.set(group(session,code),{closed:true})
   batch.delete(lobby(session,code))
  }else{
   batch.update(group(session,code),'seats.'+id,null)
   batch.update(lobby(session,code),id,null)
  }
  for(const slot of id==='0'?slots:[id]){
   batch.delete(index(session,code,slot))
   batch.delete(plot(session,code,slot))
  }
  await batch.commit()
 }
 async function openGroup(session,code,id){
  check(session)
  const {db,sdk}=session,self=plot(session,code,id)
  const others=slots.filter(slot=>slot!==id),peers={}
  const read=async slot=>(await sdk.getDocFromServer(plot(session,code,slot))).data()??null
  const link={
   code,id,host:id==='0',peers,mine:null,
   async refresh(){
    check(session)
    const snapshots=await Promise.all(others.map(read))
    check(session)
    others.forEach((slot,i)=>{peers[slot]=snapshots[i]})
    return peers
   },
   watch(next,error){
    check(session)
    let active=true
    function stop(){active=false;stops.forEach(off=>off())}
    function fail(e){if(active){stop();error(e)}}
    const stops=others.map(slot=>sdk.onSnapshot(plot(session,code,slot),{includeMetadataChanges:true},snap=>{
     if(!active||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
     try{check(session)}catch(e){fail(e);return}
     peers[slot]=snap.data()??null
     next(slot,peers[slot])
    },fail))
    return stop
   },
   async send(data){
    check(session)
    const batch=sdk.writeBatch(db)
    batch.set(self,packet(session,data))
    if(pending)batch.update(lobby(session,code),id,true)
    await batch.commit()
    pending=false
   },
   close:()=>closeGroup(session,code,id)
  }
  ;[link.mine]=await Promise.all([read(id),link.refresh()])
  let pending=!link.host&&!link.mine
  return link
 }
 async function createGroup(session,data){
  check(session)
  const code='G_'+random(),{uid,db,sdk}=session,batch=sdk.writeBatch(db)
  batch.set(group(session,code),{map:data.map,seed:data.seed,seats:{0:uid,1:null,2:null,3:null}})
  batch.set(lobby(session,code),{1:null,2:null,3:null})
  batch.set(index(session,code,'0'),{uid,code,id:'0'})
  batch.set(plot(session,code,'0'),packet(session,data))
  await batch.commit()
  return openGroup(session,code,'0')
 }
 async function joinGroup(session,code,reconnectOnly){
  const {uid,db,sdk}=session
  const find=async()=>(await owned(session,'trailSeats',code))[0]?.data().id
  let id=await find()
  if(!id){
   if(reconnectOnly)throw denied()
   const missed=new Set()
   while(!id){
    let tried
    try{
     id=await sdk.runTransaction(db,async tx=>{
      const state=(await tx.get(lobby(session,code))).data()
      check(session)
      if(!state)throw denied()
      // Prefer an empty seat. Only abandon a provisional reservation after
      // fifteen minutes. The server independently enforces the same timeout.
      const slot=slots.find(n=>!missed.has(n)&&state[n]===null)||
       slots.find(n=>!missed.has(n)&&state[n]?.toMillis?.()<=Date.now()-900000)
      if(!slot)throw Object.assign(Error('group full'),{code:'full'})
      tried=slot
      tx.update(group(session,code),'seats.'+slot,uid)
      tx.set(index(session,code,slot),{uid,code,id:slot})
      tx.update(lobby(session,code),slot,sdk.serverTimestamp())
      return slot
     })
    }catch(e){
     // A lost race may be reported by rules before the transaction can
     // retry. Recheck this account, then try at most the two other seats.
     if(!['permission-denied','full'].includes(e.code))throw e
     id=await find()
     if(!id){
      if(!tried||e.code!=='permission-denied')throw e
      missed.add(tried)
     }
    }
   }
  }
  return openGroup(session,code,id)
 }
 return {host,join,erase,createGroup}
})()
