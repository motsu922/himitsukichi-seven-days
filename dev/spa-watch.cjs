// Play the entire circuit on the same set, including a rotated bath and chair.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1160,height:760},reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,300))})
  p.setDefaultTimeout(20000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const snap=async label=>{await frames();await p.screenshot({path:'dev/spa-'+label+'.jpg',quality:92})}
  const setup=await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.wood=40;s.raw=9;s.stress=80;s.eventSeed=1;s.woodVersion=2
   const facility=(type,x,z,r,first)=>({type,x,z,r,stoneIds:Array.from({length:Layout.spa[type].stone},(_,j)=>first+j)})
   s.layout=[facility('sauna',-4,-2,0,1),facility('coldBath',4,-1,1,49),{type:'campChair',x:2,z:3,r:3}]
   hud();world.reset()
   const isolated=structuredClone(s)
   isolated.layout.push({type:'wall',x:-4,z:.375,r:0})
   const bare=structuredClone(s);bare.layout.pop()
   const run=SpaAction.plan(s,3,Trail.idle(s))
   const original=Expedition
   Expedition=(w,...args)=>{
    window.rig=w;window.stage=original(w,...args)
    window.advance=stage.frame
    window.fixed=0
    stage.frame=()=>advance(window.fixed)
    return stage
   }
   localStorage.setItem('campMomentEyes','false');Tempo.set(1)
   const playing=perform('spa',3)
   return {playing,stops:run.stops.map(p=>p.where),sealed:SpaAction.canReach(isolated,3),
    noChair:SpaAction.plan(bare,2,Trail.idle(bare)).stops[0].where,
    reachable:[0,1,2,3].map(i=>SpaAction.canReach(s,i))}
  })
  assert.deepEqual(setup,{playing:true,stops:['サウナ','水風呂','椅子'],sealed:false,noChair:'外気浴',reachable:[true,true,true,true]})
  assert.deepEqual(await p.evaluate(()=>[s.wood,s.raw,s.spa?.mask]),[36,3,7])
  await p.locator('#pauseWatch').click()
  const at=async phase=>{
   const result=await p.evaluate(phase=>{
    const root=rig.actor.root,prev=root.position.clone(),steps=[]
    let jump=0,n=0
    while(fixed<stage.duration){
     fixed=Math.min(fixed+.1,stage.duration)
     const name=advance(fixed)
     jump=Math.max(jump,prev.distanceTo(root.position));prev.copy(root.position)
     if(steps.at(-1)!==name)steps.push(name)
     if(name===phase&&++n>33)break
    }
    stage.dirty=true
    return {jump,x:root.position.x,z:root.position.z,steps,shell:rig.geo.saunaShell2.visible,door:rig.geo.saunaDoor2.visible,water:rig.geo.bathWater3.geometry.attributes.surfaceKind.array[0]}
   },phase)
   assert(result.steps.includes(phase),JSON.stringify(result))
   assert(result.jump<.55,'teleport '+JSON.stringify(result))
   return result
  }
  const look=async()=>{await p.locator('#hikeView').click();await frames()}
  const hot=await at('サウナで温まる')
  assert(!hot.shell&&!hot.door&&Math.abs(hot.x+4)<.01&&Math.abs(hot.z+2.76)<.01)
  await snap('hot')
  await look()
  assert(await p.evaluate(()=>stage.throughEyes&&rig.geo.saunaShell2.visible&&!rig.geo.saunaDoor2.visible))
  await snap('inside')
  const q=await p.evaluate(()=>rig.cam.quaternion.toArray())
  await p.mouse.move(530,400);await p.mouse.down();await p.mouse.move(655,435,{steps:4});await p.mouse.up()
  await frames()
  assert(await p.evaluate(q=>rig.cam.quaternion.angleTo(new THREE.Quaternion(...q))>.25,q),'first-person drag')
  await snap('stove')
  await look()
  const bath=await at('水風呂で冷やす')
  assert(bath.shell&&bath.door&&bath.water===1&&Math.abs(bath.x-4)<.01&&Math.abs(bath.z+1)<.01)
  await snap('bath')
  await look();await snap('immersed');await look()
  const air=await at('外気浴で深呼吸')
  assert(!air.water&&Math.abs(air.x-2.18)<.01&&Math.abs(air.z-3)<.01)
  await snap('rest')
  const home=await at('完了')
  assert(home.steps.some(s=>s.includes('基地へ戻る')))
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>rig.actor.root.position.distanceTo(rig.cam.position)>3&&rig.geo.saunaShell2.visible&&rig.geo.saunaDoor2.visible))
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{localStorage.setItem('campMomentEyes','true');watchAction('spa',0,structuredClone(s))})
  await p.locator('#pauseWatch').click()
  await at('サウナで温まる')
  assert(await p.evaluate(()=>stage.throughEyes))
  await snap('mobile')
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>rig.geo.saunaShell2.visible&&rig.geo.saunaDoor2.visible&&!document.querySelector('#watchBar')))
  await p.setViewportSize({width:1160,height:760})
  assert(await p.evaluate(()=>{
   localStorage.setItem('campMomentEyes','false')
   s.layout.push({type:'goemon',x:-4,z:3,r:0,stoneIds:Array.from({length:24},(_,j)=>85+j)},
    {type:'hammock',x:4,z:-4.5,r:2})
   // The steps face a privacy screen. Leave only the right side open.
   for(const r of [0,1,2])for(const n of [-1,1]){
    const [dx,dz]=Layout.rotate(n,1.5,r)
    s.layout.push({type:'wall',x:-4+dx,z:3+dz,r})
   }
   s.raw=8;hud();world.reset()
   return Game.spaPlan(s,4).screened&&SpaAction.canReach(s,4)&&SpaAction.canReach(s,5)&&perform('spa',4)
  }))
  await p.locator('#pauseWatch').click()
  const pot=await at('五右衛門風呂に浸かる')
  assert(Math.abs(pot.x+4)<.01&&Math.abs(pot.z-3)<.01)
  await snap('goemon')
  await look();await snap('steam')
  assert.match(await p.locator('#getUp').innerText(),/出る/)
  await p.evaluate(()=>{stage.frame=advance;document.querySelector('#pauseWatch').click();Journey.current.advance(stage.duration*3)})
  await p.waitForFunction(()=>document.querySelector('#watchTime')?.textContent==='満喫中')
  assert(await p.evaluate(()=>Journey.current.action==='spa'&&stage.rested===1&&stage.soak.extra>0))
  await look();await snap('soaking')
  await p.locator('#getUp').click()
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>perform('spa',5)))
  await p.locator('#pauseWatch').click()
  const nap=await at('ハンモックに揺られる')
  assert(Math.abs(nap.x-4)<.01&&Math.abs(nap.z+4.5)<.081)
  await snap('hammock')
  await look()
  assert(await p.evaluate(()=>rig.cam.getWorldDirection(new THREE.Vector3()).y>.6))
  await snap('sky')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(errors,[])
  console.log('Sauna, plunge, rest, return, blocked entrance, first person, drag, goemon bath, hammock and cleanup passed')
 }finally{await browser.close()}
})()
