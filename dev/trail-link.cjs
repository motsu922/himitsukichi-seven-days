// firebase emulators:exec --only firestore --project demo-yaei "node dev/trail-link.cjs"
const fs=require('node:fs'),assert=require('node:assert/strict')
const {initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing')
const sdk=require('firebase/firestore')
const TrailLink=new Function(fs.readFileSync('trail-link.js','utf8')+';return TrailLink')()
async function check(){
 const target=/^(?:localhost|127\.0\.0\.1):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8080')
 assert(target)
 const env=await initializeTestEnvironment({projectId:'demo-yaei',firestore:{
  host:'127.0.0.1',port:+target[1],rules:fs.readFileSync('firestore.rules','utf8')}})
 const session=(uid,provider='anonymous')=>({
  uid,sdk,auth:{currentUser:{uid}},
  db:env.authenticatedContext(uid,{firebase:{sign_in_provider:provider,identities:{}}}).firestore()
 })
 const {doc,setDoc,updateDoc,deleteDoc,collection,getDocsFromServer:getAll,getDocFromServer:get,serverTimestamp}=sdk
 const {host,join,erase}=TrailLink
 const owner=session('test-host','password'),visitor=session('test-guest'),stranger=session('test-other')
 const anonymous={db:env.unauthenticatedContext().firestore()}
 const data={map:0,seed:124,hash:'#visit=test_',x:-105.5,z:140.8,yaw:0.42,live:true}
 const packet=()=>({...data,at:serverTimestamp()})
 const camp=({db},code,role='host')=>doc(db,'trails',code,'camps',role)
 const seat=({db},code,kind='trailHosts')=>doc(db,kind,code)
 async function observed(link,test,act){
  let off,timer
  try{
   const changed=new Promise((resolve,reject)=>{
    off=link.watch(d=>{if(test(d))resolve(d)},reject)
    timer=setTimeout(()=>reject(Error('missing real-time update')),8000)
   })
   return (await Promise.all([changed,act()]))[0]
  }finally{off?.();clearTimeout(timer)}
 }
 async function peerClosed(link,peer){
  let off,timer
  try{
   const closed=new Promise((resolve,reject)=>{
    let started=false
    off=link.watch(()=>{
     if(!started){started=true;peer.close().catch(reject)}
    },resolve)
    timer=setTimeout(()=>reject(Error('missing revocation notice')),8000)
   })
   assert.equal((await closed).code,'permission-denied')
  }finally{off?.();clearTimeout(timer)}
 }
 try{
  sdk.setLogLevel('silent')
  const h=await host(owner,{...data,uid:'never publish',name:'private',payload:'private'})
  const {code}=h
  assert.match(code,/^[a-f0-9]{32}$/)
  assert(h.host&&!h.peer&&h.mine.at.toMillis()>0)
  const {at,...shown}=h.mine
  assert.deepEqual(shown,data)
  assert((await join(owner,code)).host)
  assert((await join(owner,code,true)).host)
  await assertFails(join(stranger,code,true))
  await assert.rejects(join(visitor,'bad/path'))
  await assertFails(join(visitor,'0'.repeat(32)))
  await assertFails(setDoc(seat(owner,code,'trailGuests'),{uid:owner.uid,code}))
  await assertFails(get(camp(visitor,code)))
  await assertFails(setDoc(seat(visitor,code,'trailGuests'),{uid:stranger.uid,code}))
  const g=await join(visitor,code)
  assert(!g.host&&!g.mine)
  assert.deepEqual(g.peer,h.mine)
  assert(!((await join(visitor,code)).host))
  assert(!((await join(visitor,code,true)).host))
  await assertFails(join(stranger,code))
  for(const user of [stranger,anonymous,session('test-guest','google.com')]){
   await assertFails(get(camp(user,code)))
   await assertFails(get(camp(user,code,'guest')))
   await assertFails(setDoc(camp(user,code,'guest'),packet()))
   await assertFails(setDoc(seat(user,code),{closed:true}))
  }
  for(const user of [owner,visitor,stranger,anonymous]){
   for(const kind of ['trailHosts','trailGuests']){
    await assertFails(get(seat(user,code,kind)))
    await assertFails(getAll(collection(user.db,kind)))
   }
   await assertFails(getAll(collection(user.db,'trails',code,'camps')))
   await assertFails(deleteDoc(seat(user,code)))
   await assertFails(deleteDoc(seat(user,code,'trailGuests')))
   await assertFails(deleteDoc(camp(user,code)))
  }
  await assertFails(getAll(sdk.query(collection(visitor.db,'trailHosts'),
   sdk.where('uid','==',owner.uid),sdk.limit(1))))
  await assertFails(setDoc(seat(owner,code),{closed:true}))
  await assertFails(setDoc(camp(owner,code,'guest'),packet()))
  await assertFails(g.send({...data,map:1}))
  await assertFails(g.send({...data,seed:999}))
  const reply={...data,hash:'#visit=guest-',x:51,z:-20}
  const seen=await observed(h,d=>d?.hash===reply.hash,()=>g.send(reply))
  assert.equal(seen.x,51)
  assert(seen.at.toMillis()>=at.toMillis())
  assert.equal((await join(visitor,code)).mine.hash,reply.hash)
  await observed(g,d=>d?.live===false,()=>h.send({...data,live:false}))
  await assertFails(updateDoc(camp(visitor,code),packet()))
  await assertFails(updateDoc(camp(owner,code,'guest'),packet()))
  for(const bad of [
   {map:1},{seed:321},{hash:'#visit=bad&book='+'0'.repeat(32)},
   {hash:'#visit=F_'+'0'.repeat(32)},{hash:'#visit='+'A'.repeat(7994)},
   {x:511},{x:NaN},{z:-511},{yaw:6.5},{live:1},{name:'private'},{at:sdk.Timestamp.now()}
  ])await assertFails(setDoc(camp(owner,code),{...packet(),...bad}))
  for(const bad of [{map:4},{seed:2147483648},{map:-1},{seed:-1},{seed:5.5}]){
   await assertFails(host(owner,{...data,...bad}))
  }
  await peerClosed(h,g)
  await assertFails(h.send(data))
  await assertFails(join(visitor,code))
  await assertFails(get(camp(owner,code)))
  await assertFails(setDoc(seat(owner,code),{uid:owner.uid,code}))
  const vacant=await host(owner,data)
  await vacant.close()
  await assertFails(join(visitor,vacant.code))
  const invited=await host(owner,data)
  const claims=await Promise.allSettled([join(stranger,invited.code),join(visitor,invited.code)])
  assert.equal(claims.filter(c=>c.status==='fulfilled').length,1)
  await invited.close()
  const others=await host(stranger,data)
  const myTrails=await Promise.all(Array.from({length:11},()=>host(owner,data)))
  await join(visitor,myTrails[0].code)
  const theirs=await host(visitor,data)
  await join(owner,theirs.code)
  await assert.rejects(erase({...owner,uid:visitor.uid}))
  await erase(owner)
  await erase(owner)
  assert((await join(stranger,others.code)).host)
  await erase(stranger)
  await env.withSecurityRulesDisabled(async admin=>{
   const db=admin.firestore()
   for(const kind of ['trailGuests','trailHosts']){
    const {docs}=await getAll(collection(db,kind))
    if(kind==='trailGuests')assert(!docs.length)
    else for(const record of docs)assert.deepEqual(record.data(),{closed:true})
   }
   assert((await getAll(sdk.collectionGroup(db,'camps'))).empty)
  })
  console.log('Pair trails passed: private invitations, simultaneous claims, live movement, field isolation, revocation and deletion')
 }finally{await env.cleanup()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
