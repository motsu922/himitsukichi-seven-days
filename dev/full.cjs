const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
 await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForTimeout(500)
 assert(await p.evaluate(()=>!!world))
 await p.screenshot({path:'dev/final.jpg',quality:92})
 const click=async(a,i)=>{
  await require('./nav.cjs')(p,a)
  await p.locator('[data-a="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')+':visible').first().click({timeout:16000})
 }
 await click('sound')
 await click('go')
 await p.locator('#field').waitFor()
 await require('./site.cjs')(p)
 assert.deepEqual(await p.evaluate(()=>s.bag),[11,5,12,13])
 await click('getMenu');await click('get',0)
 await require('./finish-watch.cjs')(p)
 const expected=await p.evaluate(()=>CampClock.offset(s)+Game.workMinutes(s,'cook',0))
 await click('cookMenu');await click('cook',0)
 await require('./finish-watch.cjs')(p)
 assert(await p.evaluate(()=>Game.dirty(s)===1&&!!Game.tidyReason(s)))
 await p.reload();await p.locator('body.play #campDock').waitFor()
 await require('./finish-watch.cjs').install(p)
 const resumed=await p.evaluate(()=>[s.turn,CampClock.offset(s),s.meals[0],s.scraps,Game.dirty(s)])
 assert.deepEqual([resumed[0],...resumed.slice(2)],[0,0,1,1])
 assert(resumed[1]>=expected,JSON.stringify({expected,resumed}))
 const result=await p.evaluate(week=>{
   Field.configure(0)
   begin(false,Field.survey(0,-391,-244))
   s.eventSeed=8
   // The simulated week contains two study periods. Start two lessons
   // short of Lv.2 so the week still exercises a hunting level-up.
   s.skills={3:100-2*Skills.studyXP}
   s.layout=[...Layout.initial(s),{type:'table',x:-3,z:3,r:0}]
   for(const [op,i] of week.flat()){
    if(!perform(op,i))throw Error(`turn ${s.turn}: ${op} ${i} failed`)
    finishWatch(true)
   }
   return [s.end,s.turn,s.hp,s.built.includes(0),s.meals.some(id=>Game.recipes[id][4])]
 },require('./simulation.cjs')[0])
 console.log(result)
 assert.equal(result[0],'')
 assert.equal(result[1],28)
 assert(result[2]>0&&result[3]&&result[4])
 assert.equal(await p.evaluate(()=>Skills.level(s,3)),2)
 const loss=await p.evaluate(()=>{
   const start=CampClock.offset(s)
   perform('rest',0);finishWatch()
   const morning=[s.turn,CampClock.offset(s)-start,s.end]
   // Day eight is rainy. Reach the next dry morning before leaving camp.
   for(const op of ['idle','rest','idle','rest','idle','sleep']){
    if(!perform(op,0))throw Error('Could not complete '+op)
    finishWatch(true)
   }
   Object.assign(s,{hp:1,stress:100,full:0,hydration:0,water:0})
   perform('wood',0);finishWatch(true)
   const {day,period,causes}=s.loss||{}
   return {morning,hp:s.hp,end:s.end,day,period:Game.periods[period]??period,causes,
    fallen:document.body.classList.contains('fallen')}
 })
 assert.deepEqual(loss.morning,[28,45,''])
 assert.equal(loss.hp,0)
 assert.equal(loss.end,'lost')
 assert.equal(loss.day,9)
 assert.equal(loss.period,'朝')
 assert(Array.isArray(loss.causes)&&loss.causes.length>0)
 assert(loss.fallen,'the collapse should begin when the journey ends')
 await p.locator('#modal[open] .lossTitle').waitFor()
 assert.equal((await p.locator('#modal .lossTitle').textContent()).trim(),'GAME OVER')
 assert.equal(await p.locator('#modal [data-a=afterGame]').count(),0)
 assert.doesNotMatch(await p.locator('#modal').innerText(),/自由建築/)
 await p.screenshot({path:'dev/clear.jpg',quality:90})
 await p.locator('#modal [data-a=home]').click()
 const endedMenu=async()=>{
  await p.locator('body.menu [data-a=go]').waitFor()
  assert.equal(await p.locator('#modal[open], [data-a=resume]').count(),0)
  assert.doesNotMatch(await p.locator('#ui').innerText(),/自由建築/)
 }
 await endedMenu()
 await p.reload()
 await endedMenu()
 console.log(errors)
 assert.equal(errors.length,0)
}finally{await b.close()}
})()
