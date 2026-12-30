// Exercise the production social client against isolated test identities.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing')
const sdk=require('firebase/firestore')
;(async()=>{
 const target=/^(?:localhost|127\.0\.0\.1):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8080')
 assert(target)
 const env=await initializeTestEnvironment({projectId:'demo-yaei',firestore:{
  host:'127.0.0.1',port:+target[1],rules:fs.readFileSync('firestore.rules','utf8')}})
 try{
  sdk.setLogLevel('silent')
  const context=(uid,provider='anonymous')=>{
   const db=env.authenticatedContext(uid,{firebase:{sign_in_provider:provider,identities:{}}}).firestore()
   const session=async()=>({db,sdk,uid})
   const social=new Function('navigator','CloudSave',fs.readFileSync('camp-social.js','utf8')+';return CampSocial')({onLine:true},{session})
   return {db,social,sdk,uid,auth:{currentUser:{uid}}}
  }
  const owner=context('owner','password'),other=context('guest'),offline=env.unauthenticatedContext().firestore()
  const {doc,getDoc,getDocs,collection,setDoc,updateDoc,serverTimestamp}=sdk
  const s={map:0,site:{seed:19,x:-270,z:113}}
  const {room}=await owner.social.settings(s,true)
  assert.equal((await owner.social.settings(s)).room,room)
  assert.equal((await other.social.settings(s)).room,null)
  const hash='#visit=ABC-_123&book='+room
  const key=await owner.social.publish(hash),code=key.split('_')[1]
  assert.equal(await other.social.resolve(key),hash)
  assert.equal(Object.keys((await getDoc(doc(other.db,'campInvites',code))).data()).length,2)
  await assertFails(getDocs(collection(other.db,'campInvites')))
  await assertFails(getDoc(doc(other.db,'campOwners',code)))
  await assertFails(getDoc(doc(offline,'campInvites',code)))
  await assertFails(other.social.revoke(key))
  await assertFails(updateDoc(doc(owner.db,'campInvites',code),{hash:'#visit=edit'}))
  await owner.social.revoke(key)
  await assert.rejects(other.social.resolve(key))
  await assertFails(setDoc(doc(owner.db,'campInvites',code),{hash,createdAt:serverTimestamp()}))
  await assertFails(getDoc(doc(other.db,'campBooks',room)))
  await assertFails(getDoc(doc(other.db,'campMembers','owner','sites','0_19_-270_113')))
  await assertFails(setDoc(doc(other.db,'campBooks',room),{uid:'guest',enabled:false}))
  await assertFails(owner.social.leave(room,17))
  await assertFails(other.social.leave(room,120000))
  await assertFails(other.social.leave(room,'untrusted'))
  await other.social.leave(room,374)
  await assertFails(other.social.receive(room))
  const steps=await owner.social.receive(room)
  assert.equal(steps.length,1);assert.equal(steps[0].id,374)
  await owner.social.settings(s,false)
  await assertFails(other.social.leave(room,32))
  assert.equal((await owner.social.receive(room)).length,1)
  const signal=doc(other.db,'signals','echo')
  await assertFails(setDoc(signal,{pulse:'secret',at:serverTimestamp()}))
  await assertFails(setDoc(signal,{pulse:room,at:serverTimestamp(),email:'private'}))
  await setDoc(signal,{pulse:room,at:serverTimestamp()})
  assert.equal((await getDoc(doc(owner.db,'signals','echo'))).data().pulse,room)
  await assertFails(getDoc(doc(offline,'signals','echo')))
  await assertFails(getDoc(doc(other.db,'players','guest')))
  // Both identity providers can retire their own social data. The deletion
  // path is the production helper, with this test's isolated Firestore only.
  const CloudSave=new Function('localStorage',fs.readFileSync('cloud-save.js','utf8')+';return CloudSave')(null)
  const stranger=context('visitor','password')
  const own=(db,kind,uid,n)=>sdk.query(collection(db,kind),sdk.where('uid','==',uid),sdk.limit(n))
  const reservation=(db,id)=>doc(db,'campOwners',id)
  const book=(db,id)=>doc(db,'campBooks',id)
  const sites=(db,uid)=>collection(db,'campMembers',uid,'sites')
  const step=(await getDocs(sdk.query(collection(book(owner.db,room),'steps'),sdk.limit(1)))).docs[0]
  const marker={closed:true},guestLink=await other.social.publish('#visit=guest')
  const guestRoom=(await other.social.settings(s,true)).room
  await owner.social.leave(guestRoom,145)
  for(const kind of ['campOwners','campBooks']){
   await assertFails(getDocs(collection(owner.db,kind)))
   await assertFails(getDocs(own(owner.db,kind,'owner',21)))
   await assertFails(getDocs(own(stranger.db,kind,'owner',10)))
   await assertFails(getDocs(own(other.db,kind,'owner',10)))
  }
  for(const db of [stranger.db,other.db,offline]){
   await assertFails(setDoc(reservation(db,code),marker))
   await assertFails(setDoc(book(db,room),marker))
   await assertFails(getDocs(sdk.query(sites(db,'owner'),sdk.limit(10))))
   await assertFails(sdk.deleteDoc(doc(sites(db,'owner'),'0_19_-270_113')))
   await assertFails(sdk.deleteDoc(doc(book(db,room),'steps',step.id)))
  }
  await assertFails(getDocs(sdk.query(sites(owner.db,'owner'),sdk.limit(21))))
  await assertFails(setDoc(reservation(owner.db,code),{...marker,uid:'owner'}))
  await assertFails(setDoc(book(owner.db,room),{...marker,uid:'owner'}))
  await owner.social.settings(s,true)
  await assertFails(setDoc(book(owner.db,room),marker))
  await assertFails(sdk.deleteDoc(step.ref))
  const links=await Promise.all(Array.from({length:11},()=>owner.social.publish(hash)))
  await assertFails(setDoc(reservation(owner.db,links[0].slice(9)),marker))
  await Promise.all(Array.from({length:12},(_,i)=>other.social.leave(room,i)))
  assert.equal((await owner.social.receive(room)).length,13)
  await assert.rejects(CloudSave.eraseSocial({...owner,uid:'guest'}))
  await CloudSave.eraseSocial(owner)
  await CloudSave.eraseSocial(owner)
  assert.equal((await owner.social.settings(s)).room,null)
  for(const link of links)await assert.rejects(other.social.resolve(link))
  await assertFails(owner.social.receive(room))
  await assertFails(other.social.leave(room,39))
  await assertFails(setDoc(book(owner.db,room),{uid:'owner',enabled:true}))
  await assertFails(setDoc(doc(owner.db,'campInvites',code),{hash,createdAt:serverTimestamp()}))
  assert.equal(await owner.social.resolve(guestLink),'#visit=guest')
  assert.equal((await other.social.receive(guestRoom)).length,1)
  await CloudSave.eraseSocial(other)
  await assert.rejects(owner.social.resolve(guestLink))
  await env.withSecurityRulesDisabled(async ctx=>{
   const db=ctx.firestore()
   for(const id of [room,guestRoom]){
    assert.deepEqual((await getDoc(book(db,id))).data(),marker)
    assert.equal((await getDocs(collection(book(db,id),'steps'))).size,0)
   }
   for(const id of [code,...links.concat(guestLink).map(link=>link.slice(9))]){
    assert.deepEqual((await getDoc(reservation(db,id))).data(),marker)
    assert(!(await getDoc(doc(db,'campInvites',id))).exists())
   }
  })
  console.log('Account cleanup OK for signed-in and anonymous owners, isolation, pagination, UID removal and retry')
  console.log('Firestore OK: immutable invitations, revocation, private opt-in footprints, anonymous echo and isolated saves')
 }finally{await env.cleanup()}
})().catch(e=>{console.error(e);process.exitCode=1})
