// Run with the local Firestore emulator, for example via
// firebase emulators:exec --only firestore --project demo-yaei "node dev/private-save.cjs"
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing')
const {collection,doc,documentId,where,query,getDocsFromServer,getDocFromServer,
 setDoc,updateDoc,deleteDoc,serverTimestamp,Timestamp,setLogLevel}=require('firebase/firestore')

async function check(){
 const address=process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8080'
 const endpoint=/^(127\.0\.0\.1|localhost|\[::1\]):([1-9]\d{0,4})$/.exec(address)
 assert(endpoint&&Number(endpoint[2])<=65535,'FIRESTORE_EMULATOR_HOST must point to a local emulator')
 // Use only the explicit loopback endpoint. No hub discovery or live app config.
 delete process.env.FIREBASE_EMULATOR_HUB
 const projectId=/^demo-[a-z0-9-]+$/.test(process.env.GCLOUD_PROJECT||'')?process.env.GCLOUD_PROJECT:'demo-yaei'
 const rules=fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8')
 const env=await initializeTestEnvironment({projectId,firestore:{
  host:endpoint[1]==='[::1]'?'::1':endpoint[1],port:Number(endpoint[2]),rules
 }})
 try{
  setLogLevel('silent') // Permission denials are expected in this test.
  const uid='camper-'+process.pid+'-'+Date.now()
  const signedIn=(id,provider='password')=>env.authenticatedContext(id,{
   firebase:{sign_in_provider:provider,identities:{}}
  }).firestore()
  const owner=signedIn(uid),other=signedIn(uid+'-other'),guest=env.unauthenticatedContext().firestore()
  const outsiders=[other,guest,signedIn(uid,'anonymous'),signedIn(uid,'google.com')]
  const save=db=>doc(db,'players',uid)
  const ref=save(owner)
  const data=(revision,payload='{"turn":1}')=>({schema:1,revision,updatedAt:serverTimestamp(),payload})
  const denied=async(label,request)=>{
   try{await assertFails(request)}
   catch(error){throw new Error('Expected permission denial for '+label,{cause:error})}
  }
  for(const db of outsiders)await denied('non-owner creation',setDoc(save(db),data(1)))
  await denied('starting at revision 2',setDoc(ref,data(2)))
  await denied('extra field at creation',setDoc(ref,{...data(1),email:'private'}))
  await denied('missing payload',setDoc(ref,{schema:1,revision:1,updatedAt:serverTimestamp()}))
  await denied('client timestamp',setDoc(ref,{...data(1),updatedAt:Timestamp.fromMillis(1)}))
  await denied('empty payload',setDoc(ref,data(1,'')))
  await denied('object payload',setDoc(ref,data(1,{turn:1})))
  const limit=JSON.stringify('山'.repeat(249999)+'a')
  assert.equal(Buffer.byteLength(limit,'utf8'),750000)
  await denied('750001 UTF-8 bytes',setDoc(ref,data(1,limit+' ')))
  await assertSucceeds(setDoc(ref,data(1,limit)))
  const first=(await assertSucceeds(getDocFromServer(ref))).data()
  assert.equal(first.revision,1)
  assert.equal(first.payload,limit)
  assert(first.updatedAt instanceof Timestamp)

  for(const db of outsiders){
   const target=save(db)
   await denied('non-owner read',getDocFromServer(target))
   await denied('non-owner overwrite',setDoc(target,data(2)))
   await denied('non-owner deletion',deleteDoc(target))
  }
  for(const db of [owner,other,guest])await denied('players list',getDocsFromServer(collection(db,'players')))
  await denied('list restricted to own UID',getDocsFromServer(query(collection(owner,'players'),where(documentId(),'==',uid))))
  await denied('nested document',setDoc(doc(ref,'backup','copy'),data(1)))
  await denied('changed schema',updateDoc(ref,{...data(2),schema:2}))
  await denied('extra field at update',updateDoc(ref,{...data(2),email:'private'}))
  await denied('unchanged timestamp',updateDoc(ref,{revision:2,payload:'{}'}))
  await denied('oversized update',updateDoc(ref,data(2,'x'.repeat(750001))))
  await denied('skipped revision',setDoc(ref,data(3)))
  await denied('fractional revision',setDoc(ref,data(1.5)))
  await assertSucceeds(updateDoc(ref,data(2,'{"turn":2}')))
  await denied('stale write',setDoc(ref,data(2)))
  await denied('rollback',setDoc(ref,data(1)))
  const second=(await assertSucceeds(getDocFromServer(ref))).data()
  assert.equal(second.revision,2)
  assert.equal(second.payload,'{"turn":2}')
  await assertSucceeds(deleteDoc(ref))
  assert.equal((await assertSucceeds(getDocFromServer(ref))).exists(),false)
  console.log('Private save rules passed for owner access, account isolation, payload limits, revision ordering and list restrictions')
 }finally{await env.cleanup()}
}
check().catch(error=>{console.error(error);process.exitCode=1})
