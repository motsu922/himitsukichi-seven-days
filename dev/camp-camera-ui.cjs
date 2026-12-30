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
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','wall between fire and camera',before.blocked,'→',after.blocked,'manual orbit and first person intact')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
