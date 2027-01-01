'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/155-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })
  const frame=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  async function controls(){
   await frame()
   return p.evaluate(()=>['[data-group=more]','.campFind','#campDock','#campControls','.status','#fieldControls','#cutBar','#tempoToggle','#soundToggle'].map(q=>{
    const el=document.querySelector(q),r=el.getBoundingClientRect()
    if(!r.width||!r.height||getComputedStyle(el).visibility!=='visible')throw Error('hidden '+q)
    return [q,Math.round(r.x),Math.round(r.y),Math.round(r.width)]
   }))
  }
  // The dropdown must not displace the clock, tools or field controls.
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(360)
   const anchors=()=>p.evaluate(()=>['#tempoToggle','#soundToggle','#campDock','[data-group=more]','.campFind','#fieldControls'].map(q=>{
    const r=document.querySelector(q).getBoundingClientRect()
    return [q,Math.round(r.left),Math.round(r.top),Math.round(r.width)]
   }))
   const old=await anchors()
   await tap('[data-group=more]');await p.waitForTimeout(280)
   assert.deepEqual(await anchors(),old,'dropdown at '+width)
   assert.deepEqual(await p.evaluate(()=>{
    const problem=[],shelf=document.getElementById('campShelf'),r=shelf.getBoundingClientRect()
    if(shelf.scrollWidth>shelf.clientWidth+1||r.top<0||r.bottom>innerHeight)problem.push('outside')
    for(const q of ['#tempoToggle','#soundToggle','#campDock','[data-group=more]','.campFind','#fieldControls']){
     const b=document.querySelector(q).getBoundingClientRect()
     if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)problem.push(q)
    }
    shelf.scrollTop=shelf.scrollHeight
    const h=shelf.querySelector('header').getBoundingClientRect()
    if(h.top<r.top-1||h.bottom>r.bottom)problem.push('header')
    return problem
   }),[],String(width))
   await tap('[data-group=more]')
  }
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(380)
  const idle=await controls()
  await p.evaluate(()=>{perform('rest',0);window.originalStage=Journey.current.stage})
  assert.deepEqual(await controls(),idle)
  await tap('[data-group=more]')
  await tap('#campShelf [data-a=journal]')
  await p.locator('#modal[open]').waitFor()
  await close()
  await tap('[data-group=build]')
  assert(await p.locator('#campShelf [data-a=layout]').isDisabled())
  await tap('[data-group=live]')
  await tap('#campShelf [data-a=rest]')
  await p.waitForFunction(()=>s.queue?.length===1)
  assert.equal(await p.evaluate(()=>s.queue[0][0]),'rest')
  await tap('[data-group=collect]')
  await tap('#campShelf [data-a=materialsMenu]')
  await tap('#modal [data-a=wood]:not(:disabled)')
  await p.waitForFunction(()=>s.queue?.length===2)
  assert.equal(await p.evaluate(()=>Journey.current.stage===originalStage&&s.queue[1][0]==='wood'),true)
  assert.deepEqual(await controls(),idle)
  await require('./finish-watch.cjs')(p)
  await p.evaluate(()=>Tempo.set(1))
  await p.waitForFunction(()=>Journey.current&&Journey.current.stage!==originalStage)
  await p.evaluate(()=>Tempo.set(0))
  assert.deepEqual(await controls(),idle)
  await tap('[data-group=more]')
  assert(await p.locator('#campShelf [data-a=journal]').isEnabled())
  await tap('[data-group=more]')
  assert.deepEqual(errors,[])
  console.log('Standing, manual action, browsing, adding reservations and queued action keep the same controls.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
