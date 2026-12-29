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
   return {db,social}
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
  console.log('Firestore OK: immutable invitations, revocation, private opt-in footprints, anonymous echo and isolated saves')
 }finally{await env.cleanup()}
})().catch(e=>{console.error(e);process.exitCode=1})
