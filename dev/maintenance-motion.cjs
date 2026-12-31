// Use the real care panel, world routes and resumable journey clock.
'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1040,height:740},hasTouch:true}),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,200))})
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.zoomFree','1')
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const inspect=()=>page.evaluate(()=>{
   // A paused mobile scene draws less frequently than the display refreshes.
   window.waitForScene=async()=>{
    for(let i=0;i<30;i++){
     await new Promise(requestAnimationFrame)
     if(i>0&&!Journey.current?.stage?.dirty)return
    }
    throw Error('The paused action did not redraw')
   }
   const original=Expedition
   const monitor=(w,stage)=>{
    if(!stage?.maintenance)return stage
    const frame=stage.frame,pose=w.actor.pose
    const trace=window.trace={w,stage,poses:[],history:[],stock:()=>[s.lumber,s.water,s.layout,s.brokenFurniture,s.clockMinutes]}
    stage.frame=t=>{
     w.actor.pose=(clock,q)=>{trace.poses.push(q);pose(clock,q)}
     try{
      const text=frame(t),{x,z}=w.actor.root.position
      trace.history.push({x,z,t,text})
      return text
     }finally{w.actor.pose=pose}
    }
    return stage
   }
   Expedition=(w,...args)=>monitor(w,original(w,...args))
   // After a reload the paused stage is already running. Instrument that
   // same stage and request a redraw without advancing the journey.
   if(Journey.current){
    const old=CampPhotos
    try{
     CampPhotos=w=>w
     monitor(world.postcard(),Journey.current.stage).dirty=true
    }finally{CampPhotos=old}
   }
  })
  await inspect()
  const unreachable=await page.evaluate(()=>{
   const w={geo:{}},site=Field.survey(0,210,0)
   const ground=(x,z)=>Layout.terrain(site,x,z),camp=Game.start(0,site),failed=[]
   const plan=(piece,extra=[])=>{
    camp.layout=[piece,...extra]
    return FurnitureCare.plan(w,camp,Trail.idle(camp),Layout.initial(camp),{piece,mode:'care'},ground)
   }
   for(const type of Layout.options)for(let r=0;r<4;r++){
    const piece={type,r,x:3.5,z:2.5}
    if(type==='custom')Object.assign(piece,{role:'desk',blocks:[[0,0,0,0],[1,0,0,0],[1,1,0,0]]})
    if((WoodCare.eligible(piece)||Layout.assemblyMinutes(piece))&&!plan(piece))failed.push([type,r])
   }
   const surface={type:'table',x:3.5,z:2.5,r:0}
   if(Math.abs(plan(surface,[{...surface,type:'deck'}]).surface-plan(surface).surface-.035)>1e-6)failed.push('deck')
   return failed
  })
  assert.deepEqual(unreachable,[])
  for(const mode of ['care','rebuild']){
   if(mode==='rebuild')await page.setViewportSize({width:390,height:844})
   const expected=await page.evaluate(mode=>{
    Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
    const piece=mode==='care'?{type:'table',x:3.5,z:2.5,r:1,wear:70}:
     {type:'campChair',x:-3,z:2.25,r:3,wear:100}
    Object.assign(s,{layout:mode==='care'?[piece]:[],brokenFurniture:mode==='care'?[]:[piece],
     lumber:16,water:2,eventSeed:1,woodVersion:2})
    save();hud();world.reset()
    const {next,error}=Maintenance.run(s,mode,0)
    if(error)throw Error(error)
    CarePanel.open()
    return [next.lumber,next.water,next.layout,next.brokenFurniture,next.clockMinutes]
   },mode)
   await page.locator('#furnitureCare [data-care='+mode+']').tap()
   await page.locator('#watchBar').waitFor({timeout:5000})
   assert.match(await page.locator('#watchBar header b').innerText(),mode==='care'?/手入れ/:/作り直し/)
   const mid=await page.evaluate(mode=>{
    const run=Journey.current,{stage,w}=trace,{from,to,stop}=stage.maintenance
    const target=from+(to-from)*(mode==='care'?.43:.381)
    const origin=CampTime.now()
    for(let j=0;j<280&&run.progress*stage.duration<target-.07;j++)stage.onFrame(origin+j*60)
    run.advance(target-run.progress*stage.duration)
    document.querySelector('#pauseWatch').click()
    const [a,b]=stop.path[0]
    const moved=trace.history.some(({x,z,t})=>t<from&&Math.hypot(a-x,b-z)>.3&&Math.hypot(stop.x-x,stop.z-z)>.3)
    return {mode:run.snapshot().target.mode,moved,length:to-from,stock:trace.stock(),
     minutes:run.snapshot().target.minutes?.[0]}
   },mode)
   assert.equal(mid.mode,mode)
   assert(mid.moved&&mid.length>=5&&mid.length<=15)
   if(mode==='rebuild'&&mid.minutes)assert(Math.abs(mid.length-(5.5+9*Math.min(1,Math.max(0,(mid.minutes-15)/75))))<.001)
   assert.deepEqual(mid.stock,expected)
   const check=async()=>{
    const work=await page.evaluate(async mode=>{
     await window.waitForScene()
     const {poses,w,stage}=trace,pose=poses.at(-1),{x,z}=w.actor.root.position
     const stop=stage.maintenance.stop,prop=w.scene.getObjectByName(mode==='care'?'CareCloth':'CareJoint')
     return {on:!!prop?.visible,distance:Math.hypot(stop.x-x,stop.z-z),bend:pose.bendDown,
      tool:pose.tool,hand:pose.rightHand?.[3],label:pose.task,paused:Journey.current.paused}
    },mode)
    assert(work.paused&&work.on&&work.distance<.02&&work.bend>.25&&work.hand>.95,JSON.stringify(work))
    if(mode==='care')assert.match(work.label,/拭き/)
    else assert.equal(work.tool,'hammer')
   }
   await check()
   await page.screenshot({path:'dev/maintenance-'+mode+'.jpg',quality:92})
   if(mode==='rebuild'){
    await page.reload()
    await inspect()
    await page.locator('#watchBar').waitFor({timeout:5000})
    await check()
    assert.deepEqual(await page.evaluate(()=>trace.stock()),expected)
   }
   await require('./finish-watch.cjs')(page)
   const result=await page.evaluate(()=>{
    const {stage,w,history}=trace,{to,stop}=stage.maintenance
    const [a,b]=stop.path[0],{x,z}=history.at(-1)
    return {back:history.some(v=>v.t>to&&v.text.includes('戻る')),home:Math.hypot(x-a,z-b),
     clean:!w.scene.getObjectByName('CareCloth')&&!w.scene.getObjectByName('CareJoint'),
     stock:trace.stock(),finished:!Journey.current}
   })
   assert(result.back&&result.home<.08&&result.clean&&result.finished,JSON.stringify(result))
   assert.deepEqual(result.stock,expected)
   console.log(mode,'passed: real arrival, work, return, disposal and single stock debit')
  }
  // Use the old tent's footprint for two pieces. The first furniture mesh
  // must survive a reload during the second job without replaying the tent.
  const batch=await page.evaluate(()=>{
   begin(false,Field.survey(0,210,0));Tempo.set(1)
   s.lumber=50;s.eventSeed=1
   const packTent=Layout.initial(s).find(p=>p.folding)
   const pieces=[{type:'stool',x:-1.25,z:-.75,r:2},
    {type:'goemon',x:.5,z:-.75,r:0,stoneIds:Array.from({length:24},(_,i)=>i+1)}]
   const minutes=pieces.map(Layout.assemblyMinutes)
   s.layout=pieces.map(p=>({...p,woodPaid:Layout.woodFor(p,s)}))
   Object.assign(s,{tentAt:-1,lastPitch:packTent,woodVersion:2})
   hud();world.reset()
   const next=structuredClone(s)
   next.lumber-=next.layout.reduce((sum,p)=>sum+p.woodPaid,0)
   advanceAssembly(next,{pieces:next.layout,minutes,total:minutes[0]+minutes[1]})
   commitAction('maintain',0,next,false,{piece:pieces[0],pieces,mode:'assemble',minutes,packTent})
   const {stage,w}=trace
   document.querySelector('#pauseWatch').click()
   if(!w.scene.getObjectByName('tent-work'))throw Error('Missing tent takedown')
   return {durations:stage.assembly.map(a=>a.to-a.from),visible:stage.assembly.map(a=>a.stop.model.visible),stock:trace.stock()}
  })
  assert.deepEqual(batch.visible,[false,false])
  assert(batch.durations[0]>=5&&batch.durations[0]<=6&&batch.durations[1]>=12&&batch.durations[1]<=16)
  const inspectAssembly=async(j,fraction)=>page.evaluate(async({j,fraction})=>{
   const {w,stage}=trace,run=Journey.current
   if(j!==undefined){
    const {from,to}=stage.assembly[j],target=from+(to-from)*fraction
    const pause=document.querySelector('#pauseWatch')
    if(run.paused)pause.click()
    run.advance(target-run.progress*stage.duration)
    pause.click()
   }
   await window.waitForScene()
   const {x,z}=w.actor.root.position
   const [a,b]=stage.assembly
   return {visible:stage.assembly.map(a=>a.stop.model.visible),
    tent:!!w.scene.getObjectByName('tent-work'),paused:run.paused,stock:trace.stock(),
    distance:Math.hypot(x-b.stop.x,z-b.stop.z),label:document.querySelector('#phase').textContent,
    walked:b.from>a.to&&b.stop.path.length>1&&Math.hypot(b.stop.path[0][0]-a.stop.x,b.stop.path[0][1]-a.stop.z)<.01}
  },{j,fraction})
  assert.deepEqual((await inspectAssembly(0,.33)).visible,[false,false])
  const verifySecond=state=>{
   assert.deepEqual(state.visible,[true,false])
   assert(!state.tent&&state.paused&&state.walked&&state.distance<.025)
   assert.match(state.label,/板を固定する/)
   assert.deepEqual(state.stock,batch.stock)
  }
  verifySecond(await inspectAssembly(1,.38))
  await page.screenshot({path:'dev/maintenance-assemble.jpg',quality:92})
  await page.reload()
  await inspect()
  await page.locator('#watchBar').waitFor({timeout:5000})
  verifySecond(await inspectAssembly())
  assert.deepEqual((await inspectAssembly(1,.98)).visible,[true,true])
  await require('./finish-watch.cjs')(page)
  assert.deepEqual(await page.evaluate(()=>trace.stock()),batch.stock)
  assert(await page.evaluate(()=>!Journey.current&&!trace.w.scene.getObjectByName('CareJoint')&&!trace.w.scene.getObjectByName('tent-work')))
  console.log('Tent takedown, small and large assembly, walking between jobs, individual reveals and resume passed')
  const rock=await page.evaluate(async()=>{
   begin(false,Field.survey(0,210,0));Tempo.set(1)
   const piece={type:'custom',title:'石の椅子',x:3.5,z:2.5,r:3,role:'chair',blocks:[[0,0,0,1,5,1]]}
   s.layout=[piece]
   hud();world.reset()
   const next=structuredClone(s),minutes=[Layout.assemblyMinutes(piece)]
   advanceAssembly(next,{pieces:next.layout,minutes,total:minutes[0]})
   commitAction('maintain',0,next,false,{piece,pieces:[piece],minutes,mode:'assemble'})
   const {stage,w}=trace,{from,to}=stage.maintenance,run=Journey.current
   run.advance((from+to)/2-run.progress*stage.duration)
   document.querySelector('#pauseWatch').click()
   await window.waitForScene()
   return [trace.poses.at(-1).task,w.geo.assemblyStone1?.visible,stage.maintenance.stop.stone.id]
  })
  assert.deepEqual(rock,['石を持ち上げる',true,5])
  await require('./finish-watch.cjs')(page)
  assert(await page.evaluate(()=>!trace.w.geo.assemblyStone1))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
