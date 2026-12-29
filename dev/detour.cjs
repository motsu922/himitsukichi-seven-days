const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  // Scrub the real expedition, keeping the observation UI, pathfinder,
  // actor, resource meshes, save and watch controls in the loop.
  await p.evaluate(()=>{
   const play=Expedition
   Expedition=(w,terrain,...args)=>{
    const stage=play(w,terrain,...args),draw=stage.frame,pose=w.actor.pose
    window.trip={w,terrain,stage,draw,seek:.6,frames:0,duration:stage.duration}
    stage.frame=()=>{trip.frames++;return draw(trip.seek)}
    w.actor.pose=(t,o)=>{trip.pose=o;pose(t,o)}
    return stage
   }
   Field.configure(1);begin(false,Field.survey(0,147,-29));s.eventSeed=1;watchOn=true
   s.queue=[['rest',0]];hud()
   if(!perform('get',0))throw Error('No outing')
  })
  const choose=p.locator('#observation [data-lens=pick]')
  await p.locator('#trailFood').waitFor()
  await p.locator('#trailFood').tap()
  await choose.waitFor()
  assert.match(await choose.innerText(),/収穫予約/)
  assert.match(await p.locator('.notesPicking').innerText(),/寄り道/)
  const initial=await p.evaluate(()=>{
   const {stage,w}=trip
   const row=world.fieldNotes.visible().find(o=>o.item.key==='fungus:1:0:46:-9')
   const {foodId,key,name}=row.item
   return {foodId,key,name,food:s.food[foodId],turn:s.turn,queue:s.queue,
    source:[row.point.x,row.point.z],start:w.actor.root.position.toArray(),frames:trip.frames,
    duration:stage.duration,progress:stage.routeProgress}
  })
  assert((await p.locator('#observation header').innerText()).includes(initial.name))
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.equal(await p.evaluate(()=>trip.frames),initial.frames)
  await choose.tap()
  await p.waitForSelector('#observation',{state:'detached'})
  const result=await p.evaluate(({source,foodId,key,start,progress,food})=>{
   const {stage,w,draw,seek}=trip,extra=stage.duration-trip.duration
   const at=w.actor.root.position
   let left=false,bent=false,receipt=false,returned=false,frozen=true
   const unchanged=s.food[foodId]===food&&!s.picked?.[key]
   for(let dt=0;dt<extra;dt+=.09){
    const label=draw(seek+dt)
    if(label.includes('寄り道')&&trip.pose.walk>.3)left=true
    if(label.includes('採る')&&trip.pose.bendDown>.6&&Math.hypot(at.x-source[0],at.z-source[1])<.8)bent=true
    if(label.includes('＋1'))receipt=true
    if(label.includes('元の道へ戻る'))returned=true
    if(Math.abs(stage.routeProgress-progress)>1e-6)frozen=false
   }
   trip.seek=seek+extra+.0001
   draw(trip.seek)
   return {extra,unchanged,left,bent,receipt,returned,frozen,distance:Math.hypot(at.x-start[0],at.z-start[2]),
    turn:s.turn,food:s.food[foodId],picked:s.picked?.[key],queue:s.queue,again:stage.canDetour}
  },initial)
  console.log(result)
  assert(result.extra>4&&result.unchanged&&result.left&&result.bent&&result.receipt&&result.returned)
  assert(result.frozen&&result.distance<.01&&result.again)
  assert.equal(result.turn,initial.turn)
  assert.equal(result.food,initial.food+1)
  assert.equal(result.picked,initial.turn+9)
  assert.deepEqual(result.queue,initial.queue)
  await p.waitForFunction(key=>!world.fieldNotes.visible().some(o=>o.item.key===key),initial.key)
  // Tap the real berry mesh, then skip the rest of the outing. Only the
  // confirmed second harvest is fast-forwarded, without repeating the first.
  const berry=await p.evaluate(()=>{
   const r=world.fieldNotes.visible().find(o=>o.item.key==='trail0:-1_50')
   return {x:r.x,y:r.y,key:r.item.key,food:s.food[0]}
  })
  await p.touchscreen.tap(berry.x,berry.y)
  await choose.waitFor()
  assert.match(await p.locator('#observation header').innerText(),/木の実/)
  await choose.tap()
  await p.waitForSelector('#observation',{state:'detached'})
  await p.locator('#skipWatch').tap()
  const after=()=>p.evaluate(([id,key])=>[s.turn,s.food[id],s.food[0],s.picked[key]],[initial.foodId,berry.key])
  const expected=[initial.turn,initial.food+1,berry.food+1,initial.turn+9]
  assert.deepEqual(await after(),expected)
  await p.reload()
  await p.locator('[data-a=resume]').click()
  assert.deepEqual(await after(),expected)
  assert.deepEqual(errors,[])
  console.log('Touch detours, observation pause, collection timing, exact return, queue, skip and persistence passed')
 }finally{await b.close()}
})()
