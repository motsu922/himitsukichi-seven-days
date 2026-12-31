'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const finish=require('./finish-watch.cjs')
const near=(n,expected,what)=>assert(Math.abs(n-expected)<.001,what+' '+n+' vs '+expected)

;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(30000)
  const errors=new Set()
  page.on('pageerror',e=>errors.add(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.add(m.text().slice(0,240))})
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('campMomentEyes','false')
   if(localStorage.getItem('yaei.zoomFree')===null)localStorage.setItem('yaei.zoomFree','0') // these checks start fixed
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  // During pause the camera runs at 15 fps. Browser animation frames
  // can arrive before the new orbit has even been rendered once.
  const frames=async()=>{
   const n=await page.evaluate(()=>window.rig?.renderer.info.render.frame)
   if(n===undefined)return page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   await page.waitForFunction(n=>rig.renderer.info.render.frame>n,n)
  }
  const fixed=()=>page.evaluate(()=>ZoomLock.fixed)
  assert(await fixed())
  const viewport=await page.locator('meta[name=viewport]').getAttribute('content')
  const directives=Object.fromEntries(viewport.split(',').map(v=>v.trim().split('=')))
  for(const rule of ['initial-scale','minimum-scale','maximum-scale'])assert.equal(directives[rule],'1')
  assert.equal(directives['user-scalable'],'no')
  assert.equal(directives.width,'device-width')
  const screenScale=()=>page.evaluate(()=>visualViewport.scale)
  const gestures=()=>page.evaluate(()=>['gesturestart','gesturechange','gestureend'].every(type=>
   !document.querySelector('#scene').dispatchEvent(new Event(type,{cancelable:true,bubbles:true}))))
  assert(await gestures(),'native page zoom gestures should be cancelled')
  assert(await page.evaluate(()=>matchMedia('(any-pointer:coarse)').matches&&
   [document.documentElement,document.body].every(el=>getComputedStyle(el).touchAction==='pan-x pan-y')))
  await page.locator('#ui [data-a=go]').tap()
  const input=page.locator('#fieldSeed')
  await input.tap()
  await frames()
  assert(await input.evaluate(el=>document.activeElement===el&&parseFloat(getComputedStyle(el).fontSize)>=16))
  near(await screenScale(),1,'tap on terrain number must preserve page scale')
  await page.locator('#mapBack').tap()
  await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
   const postcard=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=postcard}
   window.prepare=()=>{
    Object.assign(s,{eventSeed:1,tentAt:-1,hygiene:19,water:6,full:40,ate:false,
     layout:[{type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3}]})
    for(const id in Game.recipes[0][1])s.food[id]=3
    hud()
   }
   prepare()
   world.reset()
   window.wheels=0
   rig.canvas.addEventListener('wheel',()=>window.wheels++)
  })
  await frames()
  const distance=()=>page.evaluate(()=>rig.cam.position.distanceTo(new THREE.Vector3(0,1.32,.43)))
  const wheel=async amount=>{
   const before=await page.evaluate(()=>wheels)
   const [x,y]=await page.evaluate(()=>{
    for(let y=230;y<600;y+=30)for(let x=65;x<340;x+=30)if(document.elementFromPoint(x,y)===rig.canvas)return [x,y]
    throw Error('Cannot reach the 3D canvas')
   })
   await page.mouse.move(x,y)
   await page.mouse.wheel(0,amount)
   await page.waitForFunction(n=>wheels>n,before)
   await frames()
   return distance()
  }
  const toggle=async previous=>{
   await page.locator('#tools [data-group=more]').tap()
   const button=page.locator('#campShelf [data-a=zoomLock]')
   assert.equal(await button.getAttribute('aria-pressed'),String(previous))
   assert.equal(await button.textContent(),'倍率固定 '+(previous?'ON':'OFF'))
   await button.tap()
   await frames()
   assert.equal(await fixed(),!previous)
  }
  const actions=async(locked,d)=>{
   await page.evaluate(()=>prepare())
   await frames()
   for(const op of ['wash','cook','eat','tidy']){
    near(await distance(),d,op+' before')
    const result=await page.evaluate(op=>{
     const cam=rig.cam,fov=cam.fov,look=cam.lookAt,home=cam.position.clone()
     if(!perform(op,0))throw Error('Could not start '+op)
     const stage=Journey.current.stage
     // These frames run in a tight loop. Advance the collision spring on
     // the same clock as the actor instead of the test runner's CPU time.
     const guard=rig.cameraGuard,correct=guard.correct
     guard.correct=(eye,pos,dt,fixed)=>correct(eye,pos,.1,fixed)
     // The target moves with the person. Measure distance to the actual
     // look-at point, independent of terrain, height and seating posture.
     let radius,low=Infinity,high=0,work=0,closest=Infinity,travel=0
     cam.lookAt=function(...args){
      const point=args[0].isVector3?args[0]:new THREE.Vector3(...args)
      radius=this.position.distanceTo(point)
      return look.apply(this,args)
     }
     try{
      const count=Math.ceil(stage.duration/.1)
      for(let j=0;j<=count;j++){
       radius=NaN
       const label=stage.frame(stage.duration*j/count)
       if(!Number.isFinite(radius)||stage.throughEyes||cam.fov!==fov)throw Error('Changed lens while '+op)
       low=Math.min(low,radius);high=Math.max(high,radius)
       travel=Math.max(travel,cam.position.distanceTo(home))
       if(op==='cook'?stage.prepActive:op==='eat'?stage.diningActive:label===(op==='wash'?'手を洗う':'食器を洗う')){
        work++;closest=Math.min(closest,radius)
       }
      }
      return {low,high,closest,work,travel,drift:cam.position.distanceTo(home)}
     }finally{cam.lookAt=look;guard.correct=correct}
    },op)
    assert(result.work>10&&result.travel>.1,op+' did not enter its working view')
    near(result.drift,0,op+' must return to its initial position')
    near(result.high,d,op+' farthest camera radius')
    if(locked)near(result.low,d,op+' unexpectedly zoomed in')
    else assert(result.closest<d*.6,op+' unlocked automatic close-up is missing')
    await finish(page)
    await frames()
    near(await distance(),d,op+' after')
   }
  }
  const initial=await distance()
  near(await wheel(300),initial,'default wheel lock')
  await actions(true,initial)
  await toggle(true)
  assert(await gestures(),'unlocking the camera must not unlock the page')
  const chosen=await wheel(450)
  assert(chosen>initial+1,'unlocking must enable wheel zoom')
  await actions(false,chosen)
  // The same event must have an observable effect when enabled. Otherwise
  // a missing double-click handler could masquerade as a working lock.
  await page.locator('#scene').dispatchEvent('dblclick')
  await frames()
  const reset=await distance()
  assert(Math.abs(reset-chosen)>1,'unlocked double click did not reset the orbit')
  const custom=await wheel(-500)
  assert(custom<reset-1)
  await toggle(false)
  near(await wheel(-450),custom,'locking preserves the selected radius')
  await page.locator('#scene').dispatchEvent('dblclick')
  await frames()
  near(await distance(),custom,'locked double click must not reset the orbit')
  await actions(true,custom)
  near(await screenScale(),1,'3D zoom must not change the viewport scale')
  await toggle(true)
  await page.reload()
  assert.equal(await fixed(),false,'OFF must survive reload')
  await page.locator('body.play #campDock').waitFor()
  await toggle(false)
  await page.reload()
  assert.equal(await fixed(),true,'ON must survive reload')
  assert.deepEqual([...errors],[])
  console.log('Zoom lock: phone viewport, input tap, wheel, double click, washing, meal, dishes, custom radius and both saved settings OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
