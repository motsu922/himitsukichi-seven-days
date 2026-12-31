'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(12000)
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  const tap=sel=>p.locator(sel).first().tap()
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0))
   Object.assign(s,{eventSeed:1,shortcuts:['drink','wash','rest','cook:0','wood:0'],hobby:'fish',water:6})
   hud();ShortcutsUI.render()
  })
  const sizes=[[320,568],[568,320],[844,390],[1180,720],[390,844]]
  async function fit(phase){
   const positions=[]
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
    const [x,y,issues]=await p.evaluate(()=>{
     const bar=document.querySelector('#fieldControls'),rect=bar.getBoundingClientRect(),issues=[]
     const cut=document.querySelector('#cutBar'),rail=cut.getBoundingClientRect()
     const blocks=['#ui .status','#autoPanel','.watchDeck','.tempoButtons','#trailTree:not([hidden])','#campDock','#campControls','#cutBar','#fieldControls']
     const overlap=(a,b)=>a.width&&b.width&&a.right>b.left+.5&&a.left<b.right-.5&&a.bottom>b.top+.5&&a.top<b.bottom-.5
     for(const [i,sel] of blocks.entries()){
      const a=document.querySelector(sel)?.getBoundingClientRect()
      if(!a)continue
      for(const other of blocks.slice(i+1)){
       const b=document.querySelector(other)?.getBoundingClientRect()
       if(b&&overlap(a,b)&&['#cutBar','#fieldControls'].includes(other))issues.push(sel+' + '+other)
      }
     }
     if(bar.closest('#watchBar')||rect.right<innerWidth-20||rect.bottom<innerHeight-20||getComputedStyle(bar).flexDirection!=='column')issues.push('position')
     for(const id of ['hikeView','pauseWatch','speedWatch','echoWatch']){
      const el=document.getElementById(id),a=el.getBoundingClientRect()
      if(!a.width||!el.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)))issues.push(id)
     }
     if(rail.left>14||rail.width>68||!rail.width||getComputedStyle(cut).flexDirection!=='column'||cut.querySelectorAll('.cut').length!==6)issues.push('shortcuts')
     const rate=document.querySelector('#tempoToggle:not(.stopped) strong')
     if(rate?.getBoundingClientRect().width)issues.push('duplicate speed')
     for(const el of document.querySelectorAll('#cutItems .cutLabel,#nextIdea b')){
      if(el.clientWidth&&el.clientHeight&&(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1))issues.push('clipped '+el.textContent)
     }
     return [rect.x,rect.y,issues]
    })
    if(issues.length)errors.push([phase,width,issues])
    positions.push([x,y])
    if(process.env.YAEI_CAPTURE||issues.length)await p.screenshot({path:'dev/146-'+phase+'-'+width+'.jpg',quality:86})
   }
   return positions
  }
  await tap('#pauseWatch')
  assert(await p.evaluate(()=>Tempo.paused))
  await tap('#pauseWatch');await tap('#speedWatch')
  assert.equal(await p.evaluate(()=>Tempo.rate),2)
  await tap('#echoWatch');await tap('#echoPanel [data-echo=close]')
  await tap('#hikeView');assert(await p.evaluate(()=>world.campEyes));await tap('#hikeView')
  const before=await fit('idle')
  await tap('#cutFold')
  assert.equal(await p.getAttribute('#cutFold','aria-expanded'),'false')
  assert(!(await p.locator('#cutItems').isVisible()))
  await p.evaluate(()=>{if(!perform('wood',0))throw Error('no trip');document.querySelector('#pauseWatch').click()})
  assert.equal(await p.getAttribute('#cutFold','aria-expanded'),'false')
  await tap('#cutFold')
  assert(await p.locator('#cutItems').isVisible())
  assert(await p.evaluate(()=>Journey.current.paused))
  await tap('#hikeView')
  assert(await p.evaluate(()=>Journey.current.stage.first))
  await tap('#hikeView')
  const during=await fit('busy')
  await tap('#echoWatch');await tap('#echoPanel [data-echo=close]')
  await tap('#speedWatch')
  assert.equal(await p.evaluate(()=>Tempo.rate),3)
  await require('./finish-watch.cjs')(p)
  await tap('#pauseWatch');assert(await p.evaluate(()=>Tempo.paused))
  await tap('#cutFold')
  await p.reload()
  await p.locator('#cutFold').waitFor()
  assert.equal(await p.getAttribute('#cutFold','aria-expanded'),'false')
  await tap('#cutFold')
  assert.equal(await p.locator('#cutItems .cut').count(),6)
  console.log('issues',JSON.stringify(errors))
  assert.deepEqual(during,before)
  assert.deepEqual(errors,[])
  console.log('Camp and trip controls, speed, view, pause, echo, six shortcuts and five viewports passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
