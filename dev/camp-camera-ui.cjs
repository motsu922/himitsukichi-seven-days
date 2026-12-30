'use strict'
// Same seed, wall, orbit, pose and game clock. Bypass only the new camera
// adjustment in the reference shot. YAEI_CAPTURE=1 keeps the two photos.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await(mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await browser.newPage({viewport:{width:430,height:844},locale:'ja-JP',isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const url=new URL(r.request().url())
   if(url.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(url.pathname))return r.abort()
   const file=path.join(__dirname,'..',url.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   localStorage.setItem('yaei.intro','done');localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.muted','true');localStorage.setItem('campMomentEyes','false')
  })
  await p.goto('https://yaei.invalid/index.html');await p.waitForSelector('[data-a=go]')
  const orbit=await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,210,114))
   Object.assign(s,{pit:[1,2],wood:15,heat:true,tentAt:-1,layout:[
    {type:'fire',x:0,z:3,r:0},{type:'wall',x:1,z:4.25,r:0}
   ],cellar:{coffee:{stage:'dry',ready:0,servings:3}}})
   hud();save();world.reset()
   const list=Layout.initial(s)
   if(Layout.check(list,list.find(p=>p.type==='wall'),s.site))throw Error('Invalid wall')
   const orig=CampPhotos
   try{CampPhotos=e=>e;window.rig=world.postcard()}finally{CampPhotos=orig}
   window.adjust=rig.cameraGuard.correct
   document.querySelectorAll('body > *:not(canvas)').forEach(el=>{
    if(!el.querySelector('canvas'))el.style.setProperty('display','none','important')
   })
   return world.cameraState()
  })
  const frame=async (enabled,first=false)=>{
   const result=await p.evaluate(({enabled,first})=>{
    rig.cameraGuard.reset()
    let calls=0
    rig.cameraGuard.correct=(...args)=>{calls++;if(enabled)adjust(...args)}
    const stage=world.watch('cellar','coffeeRoast',structuredClone(s))
    stage.first=first
    const label=stage.frame(9)
    stage.dirty=true;stage.onFrame=()=>{stage.render=true}
    const camera=rig.cam.position.clone()
    const target=rig.actor.root.position.clone()
    const pan=rig.actor.root.getObjectByName('Cellar-coffeeRoast')
    if(!pan?.visible)throw Error('Roasting pan missing')
    // A physical ray to the pan, independent of the proxy bounds.
    pan.updateWorldMatrix(true,true)
    const to=pan.children[0].getWorldPosition(new THREE.Vector3())
    to.y+=.082
    const wall=rig.geo['extra'+Layout.initial(s).findIndex(p=>p.type==='wall')]
    wall.updateWorldMatrix(true,true)
    const ray=new THREE.Raycaster(camera,to.clone().sub(camera).normalize(),.01,camera.distanceTo(to))
    const blocked=!!ray.intersectObject(wall).length
    return {calls,label,blocked,h:camera.y,position:target.toArray(),orbit:world.cameraState()}
   },{enabled,first})
   if(!first&&process.env.YAEI_CAPTURE){
    await p.waitForTimeout(380)
    await p.screenshot({path:'dev/camera-'+(enabled?'after':'before')+'.jpg',quality:94})
   }
   await p.evaluate(()=>world.endWatch())
   return result
  }
  const before=await frame(false),after=await frame(true),eyes=await frame(true,true)
  assert.equal(before.blocked,true)
  assert.equal(after.blocked,false)
  assert(after.h>before.h)
  assert.equal(eyes.calls,0,'First person must not use the orbit guard')
  assert.deepEqual(before.position,after.position)
  assert.equal(before.label,after.label)
  assert.deepEqual(after.orbit,orbit)
  // This shelter covers the camp target. A roof collision used to force
  // an 82-degree view even as the stored orbit followed the player's drag.
  await p.evaluate(()=>{
   Object.assign(s,{built:[0],tentAt:-1,layout:[],heat:false,embers:false,pit:null})
   hud();world.reset()
   document.getElementById('viewHome').style.removeProperty('display')
   if(!rig.geo.shelterRoof?.visible)throw Error('Wooden shelter missing')
   window.framesSeen=0
   rig.cameraGuard.reset()
   rig.cameraGuard.correct=(...args)=>{adjust(...args);framesSeen++}
  })
  const home=p.locator('#viewHome'),canvas=p.locator('#scene')
  const readView=async()=>{
   const start=await p.evaluate(()=>framesSeen)
   await p.waitForFunction(n=>framesSeen>=n+2&&!rig.cameraGuard.moving,start,{timeout:6000})
   return p.evaluate(()=>{
    const {x,y,z}=rig.cam.position
    return {...world.cameraState(),pitch:Math.atan2(y-1.32,Math.hypot(x,z-.43)),
     radius:Math.hypot(x,y-1.32,z-.43)}
   })
  }
  const drag=async dy=>{
   await p.mouse.move(210,330);await p.mouse.down()
   await p.mouse.move(210,330+dy,{steps:4});await p.mouse.up()
   return readView()
  }
  const initial=await readView()
  assert(initial.pitch<.7,'Wooden shelter forced a top-down view')
  assert(await home.isHidden())
  const high=await drag(120),low=await drag(-170)
  assert(high.pitch>initial.pitch+.25&&low.pitch<high.pitch-.45,'Shelter blocked manual tilt')
  assert(await home.isHidden())
  await canvas.dispatchEvent('wheel',{deltaY:-400})
  await p.evaluate(()=>{if(!ZoomLock.fixed)ZoomLock.toggle()})
  const chosen=await readView()
  assert(chosen.dist<initial.dist,'Expected a custom zoom before locking')
  const resetAngle=async()=>{
   const view=await readView()
   assert.equal(view.el,initial.el)
   assert(Math.abs(view.pitch-initial.pitch)<.01,'Rendered angle did not reset')
   assert.equal(view.dist,chosen.dist)
   assert(Math.abs(view.radius-chosen.radius)<.01,'Locked radius changed on reset')
   assert(await home.isHidden())
  }
  assert((await drag(210)).pitch>1,'High manual angle should remain available')
  assert(await home.isVisible())
  await canvas.dispatchEvent('dblclick')
  await resetAngle()
  await drag(170)
  await home.tap({timeout:4000})
  await resetAngle()
  // The exploration camera has its own orbit. Check its button with the
  // actual touch controls present, then leave without changing camp tilt.
  await p.evaluate(()=>{
   document.querySelectorAll('body > *:not(canvas)').forEach(el=>el.style.removeProperty('display'))
   world.explore()
  })
  await p.waitForSelector('#roam')
  const follow=await p.evaluate(()=>rig.orbit())
  await p.mouse.move(210,330);await p.mouse.down()
  await p.mouse.move(210,510,{steps:4});await p.mouse.up()
  await home.tap({timeout:5000})
  await p.waitForFunction(()=>document.querySelector('#viewHome').hidden)
  assert.deepEqual(await p.evaluate(()=>rig.orbit()),follow)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#roam',{state:'detached'})
  await resetAngle()
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','wall between fire and camera',before.blocked,'→',after.blocked,'shelter tilt, first person and fixed zoom resets OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
