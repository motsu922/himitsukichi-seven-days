const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(40000)
  await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('yaei.zoomFree','1')})
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.eventSeed=1;Tempo.set(1)
   const photos=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=photos}
   const {cam,scene,renderer}=rig,watch=world.watch,render=renderer.render
   world.watch=(kind,...args)=>{
    const stage=watch(kind,...args)
    window.playback={kind,stage,draws:0,switched:false}
    return stage
   }
   renderer.render=function(view,lens,...args){
    if(window.playback&&document.body.classList.contains('watching')&&!this.getRenderTarget()){
     playback.draws++
     if(view!==scene||lens!==cam)playback.switched=true
    }
    return render.call(this,view,lens,...args)
   }
  })
  await frames()
  // Set a non-default orbit. Resetting to the default view must fail this test.
  const distance=()=>p.evaluate(()=>rig.cam.position.distanceTo(new THREE.Vector3(0,1.32,.43)))
  const initial=await distance()
  await p.mouse.move(540,360);await p.mouse.down()
  await p.mouse.move(580,384,{steps:5});await p.mouse.up()
  await p.mouse.wheel(0,300);await frames()
  assert((await distance())>initial+1,'wheel zoom did not reach the camp')
  await p.evaluate(()=>{
   const {cam}=rig,centre=new THREE.Vector3(0,1.32,.43)
   window.orbit={centre,pos:cam.position.clone(),q:cam.quaternion.clone(),fov:cam.fov,d:cam.position.distanceTo(centre)}
  })
  const atCamp=async label=>{
   const delta=await p.evaluate(()=>{
    const {cam}=rig,{pos,q,fov}=orbit
    return Math.max(cam.position.distanceTo(pos),cam.quaternion.angleTo(q),Math.abs(cam.fov-fov))
   })
   assert(delta<.001,label+' changed the camp viewpoint by '+delta)
  }
  for(const kind of ['rest','wood','packTent','pitchTent']){
   await atCamp('before '+kind)
   if(kind.endsWith('Tent')){
    await require('./nav.cjs')(p,'toggleTent')
    await p.locator('[data-a=toggleTent]').click()
   }else{
    const elapsed=await p.evaluate(k=>{
     const before=CampClock.minutes(s),expected=Game.workMinutes(s,k,0)
     if(!perform(k,0))throw Error(k+' unavailable')
     return {expected,actual:CampClock.minutes(s)-before}
    },kind)
    assert(elapsed.expected>0)
    assert.equal(elapsed.actual,elapsed.expected,kind+' must use the displayed minutes')
   }
   await frames()
   await p.locator('#pauseWatch').click()
   const sample=await p.evaluate(()=>{
    const {stage,kind,draws,switched}=playback
    if(!stage.inWorld)throw Error(kind+' used a separate stage')
    const {cam,actor,scene,focus}=rig,{pos,q,centre,d,fov}=orbit
    const prev=pos.clone(),dir=new THREE.Vector3()
    const stats={kind,draws,switched,rotation:0,zoom:0,fov:0,step:0,offset:0,travel:0}
    const count=Math.ceil(stage.duration/.04)
    let start
    // Sample the whole trip, including the work itself and the last frame before disposal.
    for(let j=0;j<=count;j++){
     stage.frame(stage.duration*j/count)
     if(scene.getObjectById(actor.root.id)!==actor.root||stage.throughEyes)throw Error(kind+' left the camp scene or switched to first person')
     start??=actor.root.position.clone()
     stats.travel=Math.max(stats.travel,start.distanceTo(actor.root.position))
     stats.rotation=Math.max(stats.rotation,cam.quaternion.angleTo(q))
     stats.fov=Math.max(stats.fov,Math.abs(cam.fov-fov))
     stats.step=Math.max(stats.step,prev.distanceTo(cam.position))
     prev.copy(cam.position)
     stats.offset=Math.max(stats.offset,cam.position.distanceTo(pos))
     // During travel the focus moves with the camper. Infer the orbit radius
     // from its horizontal projection independently of terrain height.
     cam.getWorldDirection(dir)
     const radius=kind==='wood'?Math.hypot(cam.position.x-focus.value.x,cam.position.z-focus.value.y)/Math.hypot(dir.x,dir.z):cam.position.distanceTo(centre)
     stats.zoom=Math.max(stats.zoom,Math.abs(radius-d))
    }
    stats.end=cam.position.distanceTo(pos)
    return stats
   })
   console.log(sample)
   assert.equal(sample.kind,kind)
   assert(sample.draws>0&&!sample.switched,kind+' changed the renderer scene or camera')
   assert.equal(sample.fov,0)
   const trip=kind==='wood'
   assert(sample.rotation<(trip?.015:.001),kind+' changed camera orientation')
   assert(sample.zoom<(trip?.2:.001),kind+' changed zoom')
   assert(sample.step<.5&&sample.end<.01,kind+' jumped or did not return to camp')
   if(trip)assert(sample.travel>2,'wood did not reach the tree')
   else assert(sample.offset<.001,kind+' moved the camp camera')
   await require('./finish-watch.cjs')(p)
   await frames();await atCamp('after '+kind)
  }
  assert.deepEqual(await p.evaluate(()=>[s.turn,Game.hasTent(s)]),[0,true])
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
