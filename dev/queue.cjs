const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{if(!errors.includes(e.message)){errors.push(e.message);console.log(e)}})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,350));console.log(errors.at(-1))}})
p.setDefaultTimeout(17500)

await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
const snap=async name=>{await p.waitForTimeout(380);await p.screenshot({path:'dev/'+name+'.jpg',quality:91})}
const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
await snap('actor-menu')
await p.setViewportSize({width:390,height:844})
await snap('nomobile')
await p.setViewportSize({width:1280,height:720})
assert.equal(await p.locator('[data-a=pick]').count(),0)
await click('go');await require('./site.cjs')(p)


const op=(name,i)=>p.locator('[data-plan='+name+']'+(i==null?'':'[data-index="'+i+'"]')).first().click()
const skip=()=>p.locator('#skipWatch').click()
await snap('icons')
await click('vitals')
await p.locator('#modal [data-a=close]').click()
assert.equal(await p.locator('#campDock > [data-a=planner]').count(),1)
await click('planner')
await op('plus',0)
await op('plus',1)
await op('tab',3);await op('plus',0)
await op('up',2)
await op('plus',4)
await op('tab',4);await op('plus',1)
await snap('queue')
assert.deepEqual(await p.evaluate(()=>s.queue.map(a=>a[0])),['mixed','gear','wood','build','sleep'])
await op('run')
await p.locator('#watchBar').waitFor()
await snap('autoStory')
await p.locator('#autoStatus button').click()
assert.equal(await p.evaluate(()=>s.turn),1)
assert.equal(await p.evaluate(()=>s.queue.length),4)
await p.reload();await click('resume')
assert.equal(await p.evaluate(()=>s.queue.length),4)
await p.setViewportSize({width:390,height:844})
await snap('iconsMobile')
await click('planner');await snap('queueMobile')
await op('run')
for(let i=0;i<3;i++)await skip()
await p.locator('#autoStatus').waitFor({state:'detached'})
console.log(await p.evaluate(()=>[s.queue,s.bag,s.built,s.wood,s.turn]))
assert.equal(await p.evaluate(()=>s.turn),4)
assert.equal(await p.evaluate(()=>s.queue.length),0)
await click('planner')
await op('tab',4);await op('plus',1)
assert.ok(await p.locator('[data-plan=run]').isDisabled())
await p.locator('#modal [data-a=close]').click()

// Context orders start on selection, while an explicit itinerary stays editable.
await p.setViewportSize({width:1120,height:730})
await p.evaluate(()=>{Tempo.set(1);watchOn=true;begin(false,Field.survey(0,212,0))})
const state=()=>p.evaluate(()=>[s.turn,s.queue.map(([a])=>a),Planner.running,!!$('#watchBar')])
const quick=async(from='.miniBars .bar')=>{
 await p.locator(from).first().click()
 await p.locator('#lifeCard [data-job=rest]').first().click()
}
await quick()
assert.deepEqual(await state(),[1,[],true,true])
await quick('[data-life=add]')
assert.deepEqual(await state(),[1,['rest'],true,true])
assert.equal(await p.evaluate(async()=>{
 $('#skipWatch').click()
 await new Promise(requestAnimationFrame)
 return s.turn
}),2)
await skip()
assert.deepEqual(await state(),[2,[],false,false])
await click('planner');await op('tab',4);await op('plus',0)
await p.locator('#modal [data-a=close]').click()
assert.deepEqual(await state(),[2,['rest'],false,false])
await p.locator('.miniBars .bar').first().click()
await p.locator('#lifeCard [data-job=sleep]').click()
assert.deepEqual(await state(),[2,['rest','sleep'],false,false])

// An explicit pause holds even the first command. Resume wakes it immediately.
await p.evaluate(()=>Tempo.set(0))
await p.locator('[data-life=play]').click()
assert.deepEqual(await state(),[2,['rest','sleep'],true,false])
await p.evaluate(()=>Tempo.set(1))
assert.deepEqual(await state(),[3,['sleep'],true,true])
await p.locator('#autoStatus button').click()
assert.deepEqual(await state(),[3,['sleep'],false,false])
await p.locator('#modal [data-a=close]').click()

// Even without an animation, the first job must yield before the next starts.
assert.deepEqual(await p.evaluate(async()=>{
 watchOn=false
 Planner.change([['rest',0]])
 Planner.run()
 $('#autoStatus button').click()
 await new Promise(requestAnimationFrame)
 return [s.turn,s.queue,Planner.running]
}),[4,[['rest',0]],false])
console.log('Immediate context orders, live additions, explicit reservations, pause, resume and cancellation passed')
assert.deepEqual(errors,[])
}finally{await b.close()}
})()
