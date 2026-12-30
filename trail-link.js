// A trail has two private seat records and two public-to-the-pair camp
// snapshots. Neither player ever downloads the other Firebase identity.
const TrailLink=(()=>{
 const hosts='trailHosts',guests='trailGuests'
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
  // Remove both seats and snapshots atomically, including unused invitations.
  for(const kind of [hosts,guests]){
   for(;;){
    const page=await owned(session,kind)
    if(!page.length)break
    for(const {id} of page){
     try{await close(session,id)}
     catch(e){
      // A peer may have closed the trail since this page was fetched.
      if(e.code!=='permission-denied'||(await owned(session,kind,id)).length)throw e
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
  const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  const {db,sdk,uid}=session,batch=sdk.writeBatch(db)
  batch.set(seat(session,hosts,code),{uid,code})
  batch.set(camp(session,code,true),packet(session,data))
  await batch.commit()
  return open(session,code,true)
 }
 async function join(session,code,reconnectOnly=false){
  if(typeof code!=='string'||!/^[0-9a-f]{32}$/.test(code))throw Error('invalid code')
  const [mine,joined]=await Promise.all([owned(session,hosts,code),owned(session,guests,code)])
  if(!mine.length&&!joined.length){
   // Automatic resume must never take a free seat under a different account.
   if(reconnectOnly)throw Object.assign(Error('not on this trail'),{code:'permission-denied'})
   check(session)
   // Only a create is permitted. Two simultaneous claims cannot both win.
   await session.sdk.setDoc(seat(session,guests,code),{uid:session.uid,code})
  }
  return open(session,code,!!mine.length)
 }
 return {host,join,erase}
})()
