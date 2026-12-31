'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(16000)
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);begin(false,Field.survey(0,210,0))
   s.playerName='名前は秘密';s.seedOffer={id:22,token:13}
   window.pub=null
   CampSocial.connect=async()=>({})
   CampSocial.listing=async()=>pub
   CampSocial.shareCamp=async(_,hash)=>window.pub=hash
   window.sent=[]
   CampSocial.settings=async()=>({room:'a'.repeat(32),uid:'test',enabled:true})
   CampSocial.leave=async(room,id,name)=>window.sent.push({id,name,time:Math.floor(Date.now()/1000)})
   CampSocial.receive=async()=>window.sent
   CampSocial.randomCamp=async()=>null
   Visits.open()
  })
  const tap=id=>p.locator('[data-visit="'+id+'"]').tap()
  await tap('random')
  assert.match(await p.textContent('#visits .visitMessage'),/ありません/)
  await p.locator('.randomVisits summary').tap()
  await p.waitForSelector('.randomVisits [data-visit=publish]')
  await p.screenshot({path:'dev/random-visit.jpg'})
  assert.equal(await p.evaluate(()=>pub),null)
  await tap('publish')
  await p.waitForSelector('[data-visit=withdraw]')
  assert.equal(await p.evaluate(async()=>{const g=await VisitCode.decode(pub);return !!(g.hostName||g.seedOffer||pub.includes('&'))}),false)
  await tap('publicName')
  await tap('publicBook')
  await tap('publish')
  await p.waitForFunction(async()=>!!(await VisitCode.decode(pub)).hostName)
  await tap('withdraw')
  await p.waitForSelector('[data-visit=withdraw]',{state:'detached'})
  assert.equal(await p.evaluate(()=>pub),null)
  await p.evaluate(()=>{CampSocial.randomCamp=async()=>{throw Error('offline')}})
  await tap('random')
  await p.waitForSelector('#visits .visitError')
  await p.evaluate(()=>{CampSocial.randomCamp=()=>new Promise(r=>window.complete=r)})
  await tap('random');await tap('close')
  await p.evaluate(async()=>{
   const host=Game.start(0,Field.survey(0,320,-36))
   const hash=await VisitCode.encode(host)
   window.complete({guest:host})
   CampSocial.randomCamp=async decode=>({guest:await decode(hash),room:'a'.repeat(32)})
   Visits.open()
  })
  assert.equal(await p.locator('body.visiting').count(),0)
  await tap('random')
  await p.waitForSelector('[data-visit=signature]')
  assert.equal(await p.inputValue('[data-visit=signature]'),'')
  await p.selectOption('[data-visit=signature]','named')
  assert.equal(await p.evaluate(()=>sent.length),0)
  await tap('visit')
  await p.waitForSelector('body.visiting #back')
  await p.locator('#back').tap()
  await p.waitForSelector('body.play:not(.visiting) #campDock')
  assert.deepEqual(await p.evaluate(()=>[s.site.x,s.playerName]),[210,'名前は秘密'])
  assert.equal(await p.evaluate(()=>sent[0]?.name),'名前は秘密')
  await p.evaluate(()=>Visits.open())
  await tap('book')
  await p.waitForSelector('#visits .visitList b')
  assert.equal(await p.textContent('#visits .visitList b'),'名前は秘密')
  assert.deepEqual(errors,[])
  console.log('Random visit UI, empty, publish, anonymous snapshot, withdraw, offline, cancel, 3D and return passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
