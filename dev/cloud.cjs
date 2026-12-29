// Explicit opt-in integration smoke test. Only tests its own temporary account.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto')
if(process.env.YAEI_CLOUD_TEST!=='1')throw Error('Set YAEI_CLOUD_TEST=1 to test against the YAEI project.')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 const mail='yaei-'+randomUUID()+'@example.invalid',pass=randomUUID()
 const p=await b.newPage({viewport:{width:1080,height:718}})
 try{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>{if(!r.url().includes('channel'))console.log('network',new URL(r.url()).hostname,r.failure().errorText)})
  p.on('dialog',d=>d.accept())
  p.setDefaultTimeout(28000)
  await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('showJourneys','false')})
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const button=name=>p.locator('#cloudPanel [data-cloud="'+name+'"]')
  const click=async name=>button(name).click()
  const open=async()=>{if(await p.locator('body.play').count())await p.locator('[data-group=more]').click();await p.locator('[data-a=cloudSave]').click()}
  const cred=async()=>{
   await p.locator('#cloudPanel [name=email]').fill(mail)
   await p.locator('#cloudPanel [name=password]').fill(pass)
  }
  await open()
  await click('register')
  await cred();await click('create')
  await button('logout').waitFor()
  await click('close')
  await p.evaluate(()=>{Field.configure(324916);begin(false,Field.survey(0,210,0));s.eventSeed=1;save()})
  await open();await click('upload')
  await button('stop').waitFor()
  await click('close')
  assert(await p.evaluate(()=>perform('wood',0)))
  const written=await p.evaluate(async()=>{
   const {getApp}=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js')
   const {getAuth}=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js')
   const {getFirestore,doc,getDocFromServer}=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js')
   const app=getApp('YAEI'),uid=getAuth(app).currentUser.uid
   for(let attempt=0;attempt<15;attempt++){
    const snap=await getDocFromServer(doc(getFirestore(app),'players',uid))
    if(snap.data()?.revision>=2&&JSON.parse(snap.data().payload).turn===1)return true
    await new Promise(r=>setTimeout(r,1250))
   }
   return false
  })
  assert(written,'autosave was not committed')
  const before=await p.evaluate(()=>[s.turn,s.wood,s.site.seed])
  await open();await click('logout')
  await button('login').waitFor();await click('close')
  await p.evaluate(()=>{localStorage.removeItem(key)})
  await p.reload()
  await p.setViewportSize({width:390,height:754})
  await open();await cred();await click('login')
  await button('restore').waitFor()
  console.log('Remote day and time:',await p.locator('.cloudSlots strong').allTextContents())
  await click('restore')
  await p.locator('#cloudPanel[open]').waitFor({state:'detached'})
  await p.locator('body.play #campDock').waitFor()
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.wood,s.site.seed]),before)
  await open();await click('remove')
  await button('remove').waitFor({state:'detached'})
  await button('upload').waitFor()
  assert.deepEqual(errors,[])
  console.log('Firebase email signup, save, autosave, logout, mobile login, restore and removal passed')
 }catch(e){
  console.log('UI status:',await p.locator('#cloudPanel output').textContent({timeout:1000}).catch(()=>''));throw e
 }finally{
  try{
   const cleaned=await p.evaluate(async ({mail,pass})=>{
    const base='https://www.gstatic.com/firebasejs/13.5.1/firebase-'
    const {getApps}=await import(base+'app.js')
    const app=getApps().find(a=>a.name==='YAEI')
    if(!app)return false
    const {getAuth,signInWithEmailAndPassword,deleteUser}=await import(base+'auth.js')
    const auth=getAuth(app)
    if(!auth.currentUser)await signInWithEmailAndPassword(auth,mail,pass)
    if(auth.currentUser?.email!==mail)return false
    const {getFirestore,doc,deleteDoc}=await import(base+'firestore.js')
    await deleteDoc(doc(getFirestore(app),'players',auth.currentUser.uid))
    await deleteUser(auth.currentUser)
    return true
   },{mail,pass})
   console.log('Temporary account removed',cleaned)
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e.message.slice(0,340));process.exitCode=1})
