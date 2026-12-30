'use strict'
// Exercise a real sloping forest trip. Set YAEI_CAPTURE to a short name to
// export matched screenshots from the same in-game observer position.
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const tag=process.env.YAEI_CAPTURE
if(tag)assert(/^[a-z0-9-]+$/i.test(tag))
;(async()=>{
 const browser=await(mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const page=await browser.newPage({locale:'ja-JP',viewport:{width:880,height:568},serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await page.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  await page.goto('https://yaei.invalid/index.html')
  await page.waitForSelector('[data-a=go]')
  const report=await page.evaluate(()=>{
   const original=Logging
   Logging=(w,state,stop)=>{
    const before=performance.now(),job=original(w,state,stop),elapsed=performance.now()-before
    const group=w.scene.children.find(p=>p.userData.tree)
    const pose=job.pose
    const sample={w,stop,group,elapsed,progress:0}
    job.pose=(u,t)=>{sample.progress=u;return pose(u,t)}
    window.timber=sample
    return job
   }
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,220,-80))
   s.eventSeed=1;s.lastIncident=0;s.bag.push(3);hud()
   if(!perform('wood',0))throw Error('Wood action did not start')
   const {w,stop,group,elapsed}=timber,stage=Journey.current.stage,draw=stage.frame
   for(let t=0;t<stage.duration;t+=.075){
    draw(t)
    if(timber.progress>.014){
     timber.start=t-timber.progress*14
     break
    }
   }
   if(!Number.isFinite(timber.start))throw Error('No felling stage')
   stage.frame=()=>draw(timber.start+.1)
   window.snap=(u,capture)=>{
    const label=draw(timber.start+u*14)
    if(Math.abs(timber.progress-u)>.0001)throw Error('Mismatched time: '+timber.progress+' / '+u)
    const at=(x,y,z)=>group.localToWorld(new THREE.Vector3(x,y,z))
    const camera=w.cam.clone()
    camera.position.copy(at(3.08,2.36,4.36))
    camera.lookAt(at(1.28,.44,.76))
    let jpg
    if(capture){
     w.renderer.shadowMap.needsUpdate=true
     w.renderer.render(w.scene,camera)
     jpg=w.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
    }
    const pieces=group.children.slice(2,6).map(m=>[...m.position,...m.quaternion,m.scale.y])
    return {label,pieces,jpg}
   }
   return {tree:group.userData.tree,wood:s.wood,elapsed,start:timber.start,angle:stop.angle}
  })
  const frames=new Map()
  for(const u of [.27,.404,.456,.475,.743,.906,.942,.475,.906]){
   const {pieces,label,jpg}=await page.evaluate(([u,c])=>snap(u,c),[u,!!tag&&!frames.has(u)])
   assert(pieces.flat().every(Number.isFinite))
   if(frames.has(u))assert.deepEqual(pieces,frames.get(u),'Seeking must reproduce all log transforms')
   frames.set(u,pieces)
   if(jpg)fs.writeFileSync(path.join(__dirname,'timber-'+tag+'-'+Math.round(u*1000)+'.jpg'),Buffer.from(jpg,'base64'))
   assert(label)
  }
  assert.equal(await page.evaluate(()=>s.wood),report.wood)
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium',report,'saved reward unchanged, frame replay matched')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
