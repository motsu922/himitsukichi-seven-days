const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{if(!errors.includes(e.message)){errors.push(e.message);console.log(e)}})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,350));console.log(errors.at(-1))}})
p.setDefaultTimeout(17500)

// Advance only the real journeys below. Waiting for a click or screenshot
// must not add idle minutes or start an autonomous job between assertions.
await p.addInitScript(()=>{
 localStorage.setItem('campAutonomy','false')
 localStorage.setItem('yaei.intro','done')
 document.addEventListener('DOMContentLoaded',()=>CampTime.observe(true),{once:true})
})
await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
const snap=async name=>{await p.waitForTimeout(380);await p.screenshot({path:'dev/'+name+'.jpg',quality:91})}
const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
await snap('actor-menu')
await p.setViewportSize({width:390,height:844})
await snap('nomobile')
await p.setViewportSize({width:1280,height:720})
assert.equal(await p.locator('[data-a=pick]').count(),0)
await click('go');await require('./site.cjs')(p)

// Start at 18:30. Gathering and crafting finish before dark, and the roof
// takes long enough that sleep is valid immediately after it is built.
await p.evaluate(()=>{
 Object.assign(s,{eventSeed:1,turn:2,clockMinutes:90,layout:Layout.initial(s),wood:2})
 save();hud();world.reset()
})

const op=(name,i)=>p.locator('[data-plan='+name+']'+(i==null?'':'[data-index="'+i+'"]')).first().click()
const addCraft=kind=>p.evaluate(kind=>Planner.list(s)[3].findIndex(([op])=>op===kind),kind).then(index=>op('plus',index))
const finish=()=>require('./finish-watch.cjs')(p)
await snap('icons')
await click('vitals')
await p.locator('#modal [data-a=close]').click()
assert.equal(await p.locator('#campDock > [data-a=planner]').count(),1)
await click('planner')
await op('plus',0)
await op('plus',1)
await op('tab',3);await addCraft('gear')
assert.equal(await p.locator('#planner .job,#planner [data-plan=up],#planner [data-plan=clear]').count(),0)
await op('review')
assert.equal(await p.locator('#choices .job').count(),3)
assert.equal(await p.locator('#choices [data-plan=plus]').count(),0)
await op('up',2)
await op('back')
await addCraft('build')
await op('tab',4);await op('plus',1)
await snap('queue')
const plan=[['mixed',0],['gear',3],['wood',0],['build',0],['sleep',0]]
const expected=await p.evaluate(()=>{
 const {rows,p,blocked}=Planner.simulate()
 return {jobs:s.queue,blocked,problems:rows.map(r=>r.error),firstEnd:CampClock.minutes(s)+rows[0].minutes,
  stock:[p.wood,p.stone,p.built,p.bag,p.tentAt],end:CampClock.minutes(p)}
})
assert.deepEqual(expected.jobs,plan)
assert.equal(expected.blocked,false,JSON.stringify(expected.problems))
assert.equal(expected.end,1800)
await op('run')
await p.locator('#watchBar').waitFor()
await snap('autoStory')
await p.locator('#autoStatus button:not(.echoPlan)').click()
await finish()
const pending=()=>p.evaluate(()=>[CampClock.minutes(s),s.queue,Planner.running,!!Journey.current,s.wood,s.stones])
const stopped=await pending()
assert.deepEqual(stopped.slice(0,4),[expected.firstEnd,plan.slice(1),false,false])
await p.reload();await p.locator('body.play #campDock').waitFor()
assert.deepEqual(await pending(),stopped)
await p.setViewportSize({width:390,height:844})
await snap('iconsMobile')
await click('planner');await snap('queueMobile')
await op('run')
for(const [action] of plan.slice(1)){
 await p.locator('#watchBar').waitFor()
 assert.equal(await p.evaluate(()=>Journey.current.action),action)
 await finish()
}
await p.locator('#autoStatus').waitFor({state:'detached'})
assert.equal(await p.evaluate(()=>CampClock.minutes(s)),expected.end)
assert.deepEqual(await p.evaluate(()=>[s.wood,s.stone,s.built,s.bag,s.tentAt]),expected.stock)
assert.equal(await p.evaluate(()=>s.queue.length),0)
await click('planner')
await op('tab',4);await op('plus',1)
assert.ok(await p.locator('[data-plan=run]').isDisabled())
await p.locator('#modal [data-a=close]').click()

// Context orders start on selection, while existing reservations stay editable.
await p.setViewportSize({width:1120,height:730})
// Three 45-minute rests starting at 20:10 cross the 22:00 boundary.
await p.evaluate(()=>{
 Tempo.set(1);begin(false,Field.survey(0,212,0))
 Object.assign(s,{turn:2,clockMinutes:190,eventSeed:1})
 save();hud()
})
const state=()=>p.evaluate(()=>[CampClock.minutes(s),s.queue.map(([a])=>a),Planner.running,!!$('#watchBar')])
const quick=async(from='.miniBars .bar')=>{
 await p.locator(from).first().click()
 await p.locator('#lifeCard [data-job=rest]').first().click()
}
await quick()
assert.deepEqual(await state(),[1255,[],true,true])
await quick('[data-life=add]')
assert.deepEqual(await state(),[1255,['rest'],true,true])
await require('./finish-watch.cjs').install(p)
assert.equal(await p.evaluate(async()=>{
 finishWatch()
 await new Promise(requestAnimationFrame)
 return CampClock.minutes(s)
}),1300)
await finish()
assert.deepEqual(await state(),[1300,[],false,false])
await click('planner');await op('tab',4);await op('plus',0)
await p.locator('#modal [data-a=close]').click()
assert.deepEqual(await state(),[1300,['rest'],false,false])
await p.locator('.miniBars .bar').first().click()
await p.locator('#lifeCard [data-job=sleep]').click()
assert.deepEqual(await state(),[1300,['rest','sleep'],false,false])

// An explicit pause holds even the first command. Resume wakes it immediately.
await p.evaluate(()=>Tempo.set(0))
await p.locator('[data-life=play]').click()
assert.deepEqual(await state(),[1300,['rest','sleep'],true,false])
await p.evaluate(()=>Tempo.set(1))
assert.deepEqual(await state(),[1345,['sleep'],true,true])
await p.locator('#autoStatus button:not(.echoPlan)').click()
assert.deepEqual(await state(),[1345,['sleep'],false,true])
await finish()
assert.deepEqual(await state(),[1345,['sleep'],false,false])

// Stopping the queue still plays the current action to completion.
assert.deepEqual(await p.evaluate(async()=>{
 Planner.change([['rest',0]])
 Planner.run()
 $('#autoStatus button:not(.echoPlan)').click()
 finishWatch()
 await new Promise(requestAnimationFrame)
 return [CampClock.minutes(s),s.queue,Planner.running]
}),[1800,[['rest',0]],false])
console.log('Immediate context orders, live additions, explicit reservations, pause, resume and cancellation passed')
assert.deepEqual(errors,[])
}finally{await b.close()}
})()
