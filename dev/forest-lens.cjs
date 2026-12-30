// Run with playwright-core WebKit after node dev/ios.cjs. Fresh, offline page.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {webkit}=require('playwright-core')
const game=path.resolve(__dirname,'../ios/YAEI/Game')
;(async()=>{
 const b=await webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:412,height:805},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(27000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(/WebGL.*(ERROR|INVALID)|program failed|shader error|camera effects unavailable/i.test(m.text()))errors.push(m.text().slice(0,360))})
  await p.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return route.abort()
   const file=path.join(game,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>{
   Field.configure(324916);area=0;begin(false,Field.survey(0,192,10));Tempo.set(0)
   s.turn=0;s.clockMinutes=87;s.eventSeed=1
   const photo=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=photo}
   const {renderer,cam,actor,scene}=rig
   renderer.shadowMap.needsUpdate=true
   const render=renderer.render.bind(renderer)
   window.frameNumber=0
   renderer.render=(sc,c)=>{
    render(sc,c)
    if(renderer.getRenderTarget())return
    const u=sc.children[0]?.material?.uniforms
    if(sc===scene){window.last={direct:true};frameNumber++;return}
    if(!u?.focusZ)return
    const correct=-actor.eyePoint(new THREE.Vector3()).applyMatrix4(cam.matrixWorldInverse).z
    const rt=u.picture.value.image
    window.last={direct:false,error:Math.abs(correct-u.focusZ.value),focus:u.focusZ.value,blur:u.aperture.value,reach:u.reach.value,
     slices:u.slices.value,farBlur:u.farBlur.value.y,portrait:rt.width<rt.height,day:!!u.rays.value,
     colour:rt.width===renderer.domElement.width&&rt.height===renderer.domElement.height,
     depth:u.depthMap.value.isDepthTexture,gl:renderer.getContext().getError()}
    frameNumber++
   }
  })
  async function sample(){
   const n=await p.evaluate(()=>window.frameNumber)
   await p.waitForFunction(n=>window.frameNumber>=n+3,n)
   const r=await p.evaluate(()=>window.last)
   assert.deepEqual(errors,[])
   if(!r.direct){assert(r.depth&&r.colour);assert.equal(r.gl,0)}
   return r
  }
  const start=await sample()
  assert(start.day&&start.portrait&&start.slices<=24&&start.blur>0&&start.reach>0&&start.error<1e-5&&start.farBlur>0)
  await p.setViewportSize({width:805,height:412})
  const rotated=await sample()
  assert(!rotated.portrait&&rotated.blur>0&&rotated.error<1e-5)
  await p.evaluate(()=>world.explore())
  const walk=await sample()
  assert(walk.blur>0&&walk.error<1e-5&&walk.reach>0)
  await p.evaluate(()=>document.querySelector('#pov').click())
  const first=await sample()
  assert.equal(first.blur,0)
  assert(first.farBlur>0)
  await p.evaluate(()=>{s.turn=3;s.clockMinutes=10})
  const night=await sample()
  assert.equal(night.reach,0)
  assert.equal(night.farBlur,0)
  const thermal=level=>p.evaluate(level=>window.dispatchEvent(new CustomEvent('yaeithermal',{detail:level})),level)
  await thermal(2)
  assert.equal((await sample()).direct,true)
  await p.evaluate(()=>{s.turn=0;s.clockMinutes=87})
  await thermal(0)
  assert((await sample()).reach>0)
  console.log('Three.js WebKit: pupil focus, depth, portrait rotation, walking, first person, night and thermal recovery passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
