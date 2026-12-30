const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1100,height:716}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(36000)
  // Only the two lessons should advance the clock. Time spent waiting
  // for a screenshot must not change the weather or the next skill roll.
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.language','ja')
   document.addEventListener('DOMContentLoaded',()=>CampTime.observe(true),{once:true})
  })
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=async sel=>{
   const a=sel.match(/^\[data-a=([A-Za-z]+)\]/)?.[1]
   if(a)await require('./nav.cjs')(p,a)
   await p.locator(sel).first().click()
  }
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:89})
  await p.evaluate(()=>{
   const orig=Expedition
   Expedition=(...args)=>{
    window.stage=orig(...args)
    const f=stage.frame
    stage.frame=t=>f(window.clockTime??t)
    return stage
   }
   begin(false,Field.survey(0,202,-76))
   // Day two keeps its rainy afternoon. Two 10 XP lessons cross level 2.
   s.turn=5;s.eventSeed=1;s.skills={2:80};hud();window.clockTime=5
  })
  await click('[data-a=materialsMenu]')
  assert(await p.locator('[data-a=wood]').first().isDisabled())
  await click('#modal [data-a=close]')
  await click('[data-a=tablet]')
  for(const [index,name] of [[4,'DIY'],[5,'採集']]){
   const course=p.locator('#tablet [data-lesson="'+index+'"]')
   await course.click()
   assert((await course.getAttribute('aria-label')).includes(name))
   await snap('lesson-'+index)
  }
  await click('#tablet [data-lesson="2"]');await snap('learn')
  await click('#tablet [data-study-now]')
  await click('#pauseWatch');await snap('studying')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.clockMinutes,s.skills[2],s.wood]),[5,60,90,0])
  await click('[data-a=tablet]');await click('#tablet [data-lesson="2"]')
  await click('#tablet [data-study-queue]')
  assert.deepEqual(await p.evaluate(()=>s.queue),[['study',2]])
  await click('[data-a=planner]')
  await click('[data-plan=run]')
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>!Planner.running)
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.clockMinutes,s.skills[2],Skills.level(s,2),Skills.chance(s,2),s.queue.length]),[5,120,100,2,64,0])
  await p.evaluate(()=>{s.turn=8;s.clockMinutes=0;hud()})
  await click('[data-a=getMenu]')
  await click('#modal [data-a=tablet]')
  assert(await p.locator('#tablet [data-study-now]').isDisabled())
  await click('#tablet [data-close]')
  for(const id of [2,3]){
   await p.evaluate(id=>{
    begin(false,Field.survey(0,202,-76))
    window.clockTime=0;s.eventSeed=13;s.worms=1;hud()
    perform('get',id)
   },id)
   await click('#pauseWatch')
   const status=await p.evaluate(()=>{
    // The return walk can differ in length from the outward journey.
    for(window.clockTime=0;clockTime<stage.duration;window.clockTime+=.16){
     if(stage.frame(clockTime)?.includes('XP'))break
    }
    if(clockTime>=stage.duration)throw Error('Skill feedback was never shown')
    stage.dirty=true
    return [s.lastAttempt.success,s.lastAttempt.gained,s.food[4],s.food[5],s.worms]
   })
   assert.deepEqual(status,[false,30,0,0,id===2?0:1])
   await p.waitForFunction(()=>document.querySelector('#phase')?.textContent.includes('XP'))
   await snap('miss-'+id);await require('./finish-watch.cjs')(p)
  }
  assert.deepEqual(errors,[])
  console.log('Rain lockout, tablet, queued practice and unsuccessful fishing and hunting passed')
 }finally{await b.close()}
})()
