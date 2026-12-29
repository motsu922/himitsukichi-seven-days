// Explicit integration check against the configured YAEI backend, never a real save.
// Two temporary anonymous sessions. Do not publish an echo into the live game.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 if(process.env.YAEI_TEST_FIREBASE!=='1')throw Error('Set YAEI_TEST_FIREBASE=1 to test the live project')
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 const pages=[],errors=[]
 let link
 try{
  for(let i=0;i<2;i++){
   const p=await b.newPage({viewport:{width:390,height:844}})
   pages.push(p)
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(30000)
   await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('showJourneys','false')})
   await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
   await p.evaluate(async()=>{
    if(firebaseWeb.projectId!=='yaei-wild-camp-922')throw Error('Unexpected project')
    const login=await CloudSave.session()
    if(login.uid)throw Error('Expected signed out')
    const guest=window.testSession=await CampSocial.connect()
    if(!guest.auth.currentUser.isAnonymous)throw Error('Expected a guest')
    const ref=guest.sdk.doc(guest.db,'players',guest.uid)
    try{await guest.sdk.getDocFromServer(ref);throw Error('Unexpected access to save')}
    catch(e){if(e.code!=='permission-denied')throw e}
   })
  }
  const [owner,visitor]=pages
  link=await owner.evaluate(async()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0))
   await Guestbook.enable(s,true)
   window.link=await CampSocial.publish(Guestbook.attach(s,await VisitCode.encode(s)))
   return window.link
  })
  assert.match(link,/^#visit=F_[0-9a-f]{32}$/)
  const id=await visitor.evaluate(async link=>{
   const {room,hash}=Guestbook.split(await CampSocial.resolve(link))
   if(!room||!(await VisitCode.decode(hash)).site)throw Error('Missing site')
   try{await CampSocial.revoke(link);throw Error('Non-owner revoked invitation')}
   catch(e){if(e.code!=='permission-denied')throw e}
   const pass=Guestbook.ticket(room)
   if(await Guestbook.leave(pass,false))throw Error('Missing visitor opt-in')
   if(!await Guestbook.leave(pass,true))throw Error('No delivery')
   if(await Guestbook.leave(pass,true))throw Error('Duplicate sent')
   try{await CampSocial.receive(room);throw Error('Non-owner read history')}
   catch(e){if(e.code!=='permission-denied')throw e}
   return pass.id
  },link)
  assert.deepEqual(await owner.evaluate(async()=>{
   await Guestbook.sync(s)
   const rows=(await Guestbook.receive(s)).entries
   await Guestbook.enable(s,false)
   return rows.map(r=>r.id)
  }),[id])
  await owner.evaluate(()=>CampSocial.revoke(window.link))
  assert.equal(await visitor.evaluate(code=>CampSocial.resolve(code).then(()=>false,()=>true),link),true)
  link=null
  assert.deepEqual(errors,[])
  console.log('Two anonymous players: Firebase visit, consent, owner-only history, disabled book and revoked link passed')
 }finally{
  if(link)await pages[0].evaluate(()=>CampSocial.revoke(window.link)).catch(()=>{})
  for(const p of pages)await p.evaluate(async()=>{
   const t=window.testSession
   if(t?.auth.currentUser?.isAnonymous)await t.sdk.deleteUser(t.auth.currentUser)
  }).catch(()=>{console.error('Test account cleanup failed');process.exitCode=1})
  await b.close()
 }
})().catch(e=>{console.error(e.message.slice(0,550));process.exitCode=1})
