// Invitations contain an immutable, already-filtered VisitCode. Neither a
// player document nor a Firebase uid is ever returned to a visiting player.
const CampSocial=(()=>{
 let anonymous
 const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 const short=/^#visit=F_([a-f0-9]{32})$/
 const valid=hash=>typeof hash==='string'&&/^#visit=[A-Za-z0-9_-]{1,7993}(&book=[a-f0-9]{32})?$/.test(hash)&&!short.test(hash)
 async function guest(sdk,create=true){
  const app=sdk.getApps().find(a=>a.name==='YAEI-guest')||sdk.initializeApp(firebaseWeb,'YAEI-guest')
  const auth=sdk.initializeAuth(app,{persistence:[sdk.indexedDBLocalPersistence,sdk.browserLocalPersistence]})
  await auth.authStateReady()
  if(!auth.currentUser&&create)await sdk.signInAnonymously(auth)
  if(!auth.currentUser?.isAnonymous)return null
  return {auth,sdk,db:sdk.getFirestore(app),uid:auth.currentUser.uid}
 }
 // Checking the deletion option must never register a new anonymous user.
 async function existingGuest(){
  const {sdk}=await CloudSave.session()
  return guest(sdk,false)
 }
 async function eraseGuest(uid){
  const active=await existingGuest(),user=active?.auth.currentUser
  if(!uid||!user?.isAnonymous||user.uid!==uid)throw Error('guest session changed')
  await CloudSave.eraseSocial(active)
  if(active.auth.currentUser?.uid!==uid)throw Error('guest session changed')
  await active.sdk.deleteUser(user)
  anonymous=null
 }
 async function connect(create=true){
  if(navigator.onLine===false)throw Error('オフラインです')
  const login=await CloudSave.session()
  if(login.uid)return login
  if(!create)return guest(login.sdk,false)
  // Deduplicate simultaneous requests, but re-read auth on a later tap:
  // Safari can restore this page after a session has changed in another tab.
  const pending=anonymous??=guest(login.sdk)
  try{
   const active=await pending
   if(!active||active.auth.currentUser?.uid!==active.uid)throw Error('session changed')
   return active
  }finally{if(anonymous===pending)anonymous=null}
 }
 function invite(code){
  const found=short.exec(code)
  if(!found)throw Error('招待リンクを確認してください。')
  return found[1]
 }
 async function publish(hash){
  if(!valid(hash))throw Error('通常の招待リンクを用意してください。')
  const {db,sdk,uid}=await connect(),code=id()
  const batch=sdk.writeBatch(db)
  batch.set(sdk.doc(db,'campOwners',code),{uid})
  batch.set(sdk.doc(db,'campInvites',code),{hash,createdAt:sdk.serverTimestamp()})
  await batch.commit()
  return '#visit=F_'+code
 }
 async function revoke(link){
  const code=invite(link),{db,sdk}=await connect()
  await sdk.deleteDoc(sdk.doc(db,'campInvites',code))
 }
 async function resolve(link){
  const code=invite(link),{db,sdk}=await connect()
  const data=(await sdk.getDocFromServer(sdk.doc(db,'campInvites',code))).data()
  if(!valid(data?.hash))throw Error('この招待は終了しています。')
  return data.hash
 }
 // Only the owner knows the mapping from this site to its guest book.
 const siteKey=s=>[s.map,s.site?.seed||0,s.site?.x??210,s.site?.z??0].join('_')
 async function settings(s,change){
  const {db,sdk,uid}=await connect()
  const index=sdk.doc(db,'campMembers',uid,'sites',siteKey(s))
  const inspect=async tx=>{
   const read=ref=>tx?tx.get(ref):sdk.getDocFromServer(ref)
   const saved=(await read(index)).data()
   if(!saved&&!change)return {uid,room:null,enabled:false}
   const room=saved?.room||id(),ref=sdk.doc(db,'campBooks',room)
   const prior=saved?(await read(ref)).data():null
   if(tx){
    if(!change&&saved){
     const code=(await read(slot({db,sdk,uid}))).data()?.id
     if(code){
      const card=sdk.doc(db,'publicCamps',code)
      if((await read(card)).data()?.room===room)tx.update(card,{room:sdk.deleteField()})
     }
    }
    if(!saved)tx.set(index,{room})
    tx.set(ref,{uid,enabled:change})
   }
   return {uid,room,enabled:tx?change:prior?.enabled===true}
  }
  return change===undefined?inspect():sdk.runTransaction(db,inspect)
 }
 async function leave(room,alias,name){
  const {db,sdk}=await connect()
  await sdk.addDoc(sdk.collection(db,'campBooks',room,'steps'),{id:alias,at:sdk.serverTimestamp(),...(name?{name}:{})})
 }
 async function receive(room){
  const {db,sdk}=await connect()
  const q=sdk.query(sdk.collection(db,'campBooks',room,'steps'),sdk.orderBy('at','desc'),sdk.limit(50))
  const docs=await sdk.getDocsFromServer(q)
  return docs.docs.map(d=>({id:d.data().id,time:d.data().at.seconds,...(d.data().name?{name:d.data().name}:{})}))
 }
 const slot=({db,sdk,uid})=>sdk.doc(db,'campMembers',uid,'random','slot')
 const publicCode=hash=>valid(hash)&&!hash.includes('&')&&hash.length<=8000
 async function listing(session){
  return (await session.sdk.getDocFromServer(slot(session))).data()?.id||null
 }
 async function shareCamp(session,hash,room){
  if(hash!==null&&!publicCode(hash))throw Error('Invalid snapshot')
  const {db,sdk,auth,uid}=session,ref=slot(session)
  return sdk.runTransaction(db,async tx=>{
   if(auth&&auth.currentUser?.uid!==uid)throw Error('Session changed')
   const before=(await tx.get(ref)).data()?.id
   if(!before&&!hash)return null
   const code=before||id(),card=sdk.doc(db,'publicCamps',code)
   if(!hash){tx.delete(card);tx.delete(ref);return null}
   if(!before)tx.set(ref,{id:code})
   tx.set(card,room?{hash,room}:{hash})
   return code
  })
 }
 // Start at a random point in the ID index and wrap once. Reads stay
 // bounded even when many campers publish. Prefer a different last host.
 let lastCamp
 async function randomCamp(decode,blocked=new Set()){
  const session=await connect(),{db,sdk}=session,own=await listing(session)
  const camps=sdk.collection(db,'publicCamps'),byId=sdk.orderBy(sdk.documentId()),pivot=id()
  const page=(...args)=>sdk.getDocsFromServer(sdk.query(camps,byId,...args))
  const {docs}=await page(sdk.startAt(pivot),sdk.limit(8))
  if(docs.length<8)docs.push(...(await page(sdk.endBefore(pivot),sdk.limit(8-docs.length))).docs)
  const candidates=docs.filter(d=>d.id!==own&&!blocked.has(d.id)&&publicCode(d.data().hash))
  for(let i=candidates.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[candidates[i],candidates[j]]=[candidates[j],candidates[i]]
  }
  candidates.sort((a,b)=>Number(a.id===lastCamp)-Number(b.id===lastCamp))
  for(const card of candidates){
   try{
    const guest=await decode(card.data().hash)
    if(guest.seedOffer)continue
    lastCamp=card.id
    return {guest,room:card.data().room,cardId:card.id}
   }catch{/* Skip invalid or newer snapshots. */}
  }
  return null
 }
 // A delayed autosave must never recreate a withdrawn listing, overwrite
 // another device's replacement, or change the owner's guestbook choice.
 async function refreshCamp(code,previous,hash){
  if(!publicCode(hash))throw Error('Invalid snapshot')
  const session=await connect(false)
  if(!session)return false
  const {db,sdk}=session
  return sdk.runTransaction(db,async tx=>{
   if((await tx.get(slot(session))).data()?.id!==code)return false
   const ref=sdk.doc(db,'publicCamps',code)
   const data=(await tx.get(ref)).data()
   if(data?.hash!==previous)return false
   tx.update(ref,{hash})
   return true
  })
 }
 return {connect,publish,revoke,resolve,settings,leave,receive,existingGuest,eraseGuest,listing,shareCamp,randomCamp,refreshCamp}
})()
