const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const desktop={width:1280,height:760},phone={width:390,height:844}
  const p=await browser.newPage({viewport:desktop,hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(45000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const shot=async name=>{
   await p.locator('#toast.on').waitFor({state:'detached'})
   await p.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
   await p.screenshot({path:'dev/'+name+'.jpg',quality:94})
  }
  const lesson=p.locator('#firstCamp .lesson')
  const title=()=>lesson.locator('b').innerText()
  const press=el=>p.viewportSize().width===phone.width?el.tap():el.click()
  const click=sel=>press(p.locator(sel))
  const checkGuide=async()=>{
   await lesson.waitFor()
   assert.equal(await p.locator('#firstCamp').count(),1)
   assert(await p.locator('#firstCamp').evaluate(el=>{
    const r=el.getBoundingClientRect(),dock=document.querySelector('#campDock').getBoundingClientRect()
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=dock.top+1&&el.scrollWidth<=el.clientWidth+1
   }),'Guide must fit the viewport above the dock')
   assert.equal(await p.locator('#watchBar').count(),0)
  }
  await p.locator('body.menu .brand h1').waitFor()
  // Background streams can keep an online game connected indefinitely.
  await p.waitForFunction(()=>typeof world!=='undefined'&&world&&document.fonts.status==='loaded'&&document.querySelector('[data-a=go]:enabled'))
  await shot('intro-title')
  await click('#wardrobe [data-save]')
  await p.uncheck('#publicStart')
  await click('[data-a=go]')
  // Use the survey's seed control so the suggested site and camera are repeatable.
  await p.locator('#fieldSeed').fill('0')
  await click('#applySeed')
  await p.waitForFunction(()=>Field.seed===0)
  await click('#easySite')
  assert(await p.locator('#landHere').isEnabled())
  await click('#landHere')
  await require('./finish-watch.cjs')(p)
  await checkGuide()
  // Injury and recovery are exercised with fixed event seeds in first-day.cjs.
  await p.evaluate(()=>{s.eventSeed=1})
  assert(await p.evaluate(()=>!Journey.current&&Game.hasTent(s)&&s.turn===0&&s.wood===0&&s.water===0))
  await shot('first-camp')
  const progress=()=>p.evaluate(()=>({wood:s.wood,lumber:s.lumber,layout:s.layout,
   state:[s.turn,s.stone,s.pit,s.heat,s.water,s.raw,s.meals,s.prepared,s.guide,s.built,s.bag,s.worms,s.lastAttempt,s.quickDay]}))
  const reload=async()=>{
   const before=await progress(),next=await title()
   await p.reload()
   await p.locator('body.play #campDock').waitFor()
   await checkGuide()
   assert.deepEqual(await progress(),before)
   assert.equal(await title(),next)
  }
  const dining=async()=>{
   const before=await progress()
   const reachable=async selector=>{
    const button=p.locator(selector)
    await button.waitFor()
    assert(await button.isEnabled())
    assert(await button.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }),selector+' must be visible and tappable')
    return button
   }
   const kit=await reachable('#modal [data-make=lesson]')
   await shot('guide-dining')
   await press(kit)
   const save=await reachable('#designer [data-edit=save]')
   assert(await save.evaluate(el=>el.classList.contains('lessonReady')))
   assert.match(await save.locator('small').innerText(),/50分/)
   assert.deepEqual(await progress(),before,'preview must not spend planks')
   await shot('guide-dining-save')
   await press(save)
   await p.locator('#designer').waitFor({state:'detached'})
   assert.deepEqual(await p.evaluate(()=>[Journey.current?.action,CampClock.minutes(s)-CampClock.minutes(Journey.current.before)]),['maintain',50])
   await require('./finish-watch.cjs')(p)
   await checkGuide()
   const after=await progress()
   assert.equal(after.wood,before.wood,'raw log count must not change')
   assert.equal(before.lumber-after.lumber,8,'dining set costs 8 planks')
   assert(await p.evaluate(()=>s.guide.chair&&s.guide.table&&!s.built.includes(0)&&Game.hasTent(s)&&
    ['campChair','table'].every(type=>s.layout.filter(item=>item.type===type).length===1)&&
    s.layout.every(item=>!Layout.check(s.layout,item))))
   await reload()
  }
  const firstBite=async()=>{
   const seated=await p.evaluate(async()=>{
    const run=Journey.current,{stage}=run,{meal,dining}=stage
    const chair=s.layout.find(p=>p.type==='campChair')
    if(dining?.stop.seat?.type!=='campChair')throw Error('The tutorial meal needs the new chair')
    const target=dining.from+(dining.to-dining.from)*meal.biteAt(0)
    const pose=meal.pose
    let posture
    meal.pose=(...args)=>posture=pose(...args)
    try{
     run.advance(target-run.progress*stage.duration)
     document.querySelector('#pauseWatch').click()
     // Sample the exact bite even when a throttled render loop has not
     // yet drawn the newly paused frame.
     stage.frame(target)
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    }finally{meal.pose=pose}
    const dish=meal.dish,{position}=dish.parent.parent
    return {chair:posture.chair,mouth:posture.mouth,plate:dish.visible&&dish.parent.visible,
     distance:Math.hypot(chair.x-position.x,chair.z-position.z)}
   })
   assert(seated.chair>.9&&seated.mouth>.8&&seated.plate&&seated.distance<.3,JSON.stringify(seated))
   await shot('guide-meal')
  }
  const done='キャンプ入門クリア！'
  const actions=[]
  for(let i=0;i<52;i++){
   await checkGuide()
   const heading=await title()
   if(heading===done)break
   assert.equal(await lesson.locator('.lessonStep small').textContent(),'/13')
   assert.equal(await p.locator('#campDock button.lessonTarget').count(),1,heading)
   const suggested=await p.evaluate(()=>FirstCamp.next(s).action)
   await press(lesson)
   if(suggested==='layout'){
    await dining()
    actions.push('layout')
    console.log(heading,'layout →',await title())
    continue
   }
   const target=p.locator('#modal[open] button.lessonTarget, #campShelf button.lessonTarget')
   assert.equal(await target.count(),1,'Missing highlighted action for '+heading)
   assert(await target.isEnabled(),heading)
   const action=await target.getAttribute('data-a')
   assert.equal(action,suggested)
   const id=Number(await target.getAttribute('data-i'))
   const key=['get','gear','build','quick'].includes(action)?action+id:action
   if(!actions.length)await shot('guide-action')
   if(key==='heat')await shot('guide-fire')
   if(key==='boil')await shot('guide-boil')
   if(key==='process'&&!actions.includes('process'))await shot('guide-lumber')
   if(key==='gear7')await shot('guide-rod')
   if(key==='quick6'||key==='worms')await shot('guide-bait')
   if(key==='get2'){
    assert.match(await p.locator('#modal .lessonRow').innerText(),/初投\s*100%/)
    await shot('guide-fish')
   }
   const before=await p.evaluate(()=>({turn:s.turn,worms:s.worms,wood:s.wood,lumber:s.lumber||0,quickDay:s.quickDay,
    stone:s.stone,pit:s.pit,cost:Game.hearth(s).cost,water:s.water,raw:s.raw}))
   await press(target)
   if(action==='eat'&&!actions.includes('eat'))await firstBite()
   await require('./finish-watch.cjs')(p,true)
   if(key==='rest')assert.match(heading,/ケガ|体調/)
   actions.push(key)
   await checkGuide()
   console.log(heading,key,'→',await title())
   if(action==='quick'){
    const day=Math.floor(before.turn/4)
    assert.notEqual(before.quickDay,day)
    assert.deepEqual(await p.evaluate(()=>[s.turn,s.quickDay]),[before.turn,day])
    if(id===0)assert(await p.evaluate(wood=>s.wood>wood&&s.guide.logs,before.wood))
    if(id===2)assert(await p.evaluate(()=>s.stone>=2&&s.wood>=Game.hearth(s).cost&&s.guide.logs))
   }
   if(actions.length===1){
    const before=await progress()
    await click('#firstCamp .hideGuide')
    await lesson.waitFor({state:'detached'})
    assert.equal(await p.locator('#campDock .lessonTarget').count(),0)
    await p.setViewportSize(phone)
    await click('[data-group=more]')
    await click('#campShelf [data-a=tutorial]')
    await checkGuide()
    assert.deepEqual(await progress(),before)
    await p.mouse.move(phone.width/2,phone.height/2)
    await p.mouse.wheel(0,-1050)
    await shot('guide-mobile')
   }else if(action==='fetch'&&actions.indexOf('fetch')===i){
    assert(await p.evaluate(()=>s.raw>0&&Game.boilReason(s)==='火床が必要'))
    await shot('guide-fire-mobile')
   }else if(action==='heat'){
    assert(await p.evaluate(({stone,wood,cost,pit})=>s.heat&&s.guide.fire&&s.pit.length===2&&
     s.stone===stone-(pit?0:2)&&s.wood===wood-cost&&!Game.boilReason(s),before))
   }else if(action==='boil'){
    assert(await p.evaluate(({wood,water,raw})=>s.guide.water&&s.wood===wood&&s.water>water&&s.raw<raw,before))
    await reload()
   }else if(action==='process'){
    assert(await p.evaluate(({id,before})=>{
     const recipe=Game.processes[id]
     return recipe.key==='lumber'&&s.wood===before.wood-recipe.amount&&s.lumber===before.lumber+recipe.yield
    },{id,before}))
   }else if(action==='cook'&&actions.indexOf('cook')===i){
    assert(await p.evaluate(id=>s.guide.cooked&&!s.guide.meal&&!Game.dirty(s)&&Game.prepared(s)[0]?.id===id&&FirstCamp.next(s).action==='eat',id))
    await reload()
   }else if(action==='eat'&&actions.indexOf('eat')===i)await p.setViewportSize(desktop)
   else if(action==='tidy'){
    assert(await p.evaluate(()=>!s.end&&!Game.dirty(s)&&s.meals.length===1&&s.guide.tidy&&!s.guide.finished))
    await p.setViewportSize(phone)
   }else if(key==='gear7'){
    assert(await p.evaluate(()=>s.bag.includes(7)&&s.guide.rod))
   }else if(key==='quick6'||key==='worms'){
    assert(await p.evaluate(worms=>s.worms>worms&&s.guide.bait&&!s.guide.fish,before.worms))
    await p.setViewportSize(desktop)
   }else if(key==='get2'){
    assert(await p.evaluate(({turn,worms})=>s.lastAttempt?.turn===turn&&s.lastAttempt.i===2&&
     s.worms===worms-1&&s.guide.fish&&s.tutorialCatch&&s.lastAttempt.tutorial===true&&
     s.lastAttempt.success===true&&s.lastAttempt.chance===100&&s.food[4]>0,before))
    assert.equal(await title(),done)
   }
  }
  assert.equal(await title(),done)
  assert.deepEqual(actions.slice(0,5),['quick2','fetch','heat','boil','wood'])
  const layout=actions.indexOf('layout')
  assert(layout>actions.indexOf('process')&&actions.indexOf('process')>4)
  assert(actions.slice(4,layout).every(a=>a==='wood'||a==='process'))
  assert.deepEqual(actions.slice(layout).filter(a=>a!=='wood'&&a!=='rest'),['layout','get0','cook','eat','tidy','gear7','worms','get2'])
  assert(await p.evaluate(()=>!s.end&&s.full>0&&FirstCamp.next(s).count===13&&CampClock.minutes(s)<17*60))
  assert.match(await lesson.innerText(),/自分だけの秘密基地.*ひととき/)
  console.log('Tutorial completion',await p.evaluate(()=>({time:CampClock.format(CampClock.minutes(s)),full:s.full,hp:s.hp})))
  const finalTurn=await p.evaluate(()=>s.turn)
  assert.equal(await p.locator('#campDock .lessonTarget').count(),0)
  const gallery=p.locator('.campExamples button')
  assert.equal(await gallery.count(),3)
  await p.waitForFunction(()=>[...document.querySelectorAll('.campExamples img')].every(img=>img.naturalWidth===1440))
  await shot('guide-done')
  await p.setViewportSize(phone)
  await checkGuide()
  await shot('guide-done-mobile')
  await press(gallery.first())
  for(const title of ['雪のコテージ','川辺の食卓','森の音楽室']){
   assert.equal(await p.locator('#campAlbum b').textContent(),title)
   await p.waitForFunction(()=>document.querySelector('#campAlbum img')?.naturalWidth===1440)
   await click('#campAlbum button[aria-label="次の写真"]')
  }
  await click('#campAlbum .albumClose')
  assert.equal(await p.evaluate(()=>s.turn),finalTurn)
  await press(lesson)
  await lesson.waitFor({state:'detached'})
  await p.locator('#modal .dreamBook').waitFor()
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  assert(await p.evaluate(turn=>s.turn===turn&&s.guide.finished&&!s.guide.open&&s.guide.fish&&
   s.tutorialCatch&&Skills.chance(s,2)<100,finalTurn))
  assert.equal(await p.locator('#firstCamp').count(),0)
  assert.deepEqual(errors,[])
  console.log('Tutorial OK: recommended camp, desktop and touch, pause/resume, lumber, dining set, rod, bait and guaranteed first-day fishing')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
