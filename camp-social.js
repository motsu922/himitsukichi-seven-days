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
    if(!saved)tx.set(index,{room})
    tx.set(ref,{uid,enabled:change})
   }
   return {uid,room,enabled:tx?change:prior?.enabled===true}
  }
  return change===undefined?inspect():sdk.runTransaction(db,inspect)
 }
 async function leave(room,alias){
  const {db,sdk}=await connect()
  await sdk.addDoc(sdk.collection(db,'campBooks',room,'steps'),{id:alias,at:sdk.serverTimestamp()})
 }
 async function receive(room){
  const {db,sdk}=await connect()
  const q=sdk.query(sdk.collection(db,'campBooks',room,'steps'),sdk.orderBy('at','desc'),sdk.limit(50))
  const docs=await sdk.getDocsFromServer(q)
  return docs.docs.map(d=>({id:d.data().id,time:d.data().at.seconds}))
 }
 return {connect,publish,revoke,resolve,settings,leave,receive,existingGuest,eraseGuest}
})()
