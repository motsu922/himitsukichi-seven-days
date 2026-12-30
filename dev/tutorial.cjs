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
  assert(await p.evaluate(()=>!Journey.current&&Game.hasTent(s)&&s.turn===0&&s.wood===0&&s.water===0))
  await shot('first-camp')
  const progress=()=>p.evaluate(()=>[s.turn,s.wood,s.stone,s.pit,s.heat,s.water,s.raw,s.meals,s.guide,s.built,s.bag,s.worms,s.lastAttempt,s.quickDay])
  const reload=async()=>{
   const before=await progress(),next=await title()
   await p.reload()
   await click('[data-a=resume]')
   await checkGuide()
   assert.deepEqual(await progress(),before)
   assert.equal(await title(),next)
  }
  const done='キャンプ入門クリア！'
  const actions=[]
  for(let i=0;i<52;i++){
   await checkGuide()
   const heading=await title()
   if(heading===done)break
   assert.equal(await p.locator('#campDock button.lessonTarget').count(),1,heading)
   await press(lesson)
   const target=p.locator('#modal[open] button.lessonTarget, #campShelf button.lessonTarget')
   assert.equal(await target.count(),1,'Missing highlighted action for '+heading)
   assert(await target.isEnabled(),heading)
   const action=await target.getAttribute('data-a')
   const id=Number(await target.getAttribute('data-i'))
   const key=['get','gear','build','quick'].includes(action)?action+id:action
   if(!actions.length)await shot('guide-action')
   if(key==='heat')await shot('guide-fire')
   if(key==='boil')await shot('guide-boil')
   if(key==='build0')await shot('guide-build')
   if(key==='gear7')await shot('guide-rod')
   if(key==='quick6')await shot('guide-bait')
   if(key==='get2'){
    assert.match(await p.locator('#modal .lessonRow').innerText(),/成功\s*100%/)
    await shot('guide-fish')
   }
   const before=await p.evaluate(()=>({turn:s.turn,worms:s.worms,wood:s.wood,quickDay:s.quickDay,
    stone:s.stone,pit:s.pit,cost:Game.hearth(s).cost,water:s.water,raw:s.raw}))
   await press(target)
   await require('./finish-watch.cjs')(p,true)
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
    if(!actions.includes('sleep'))await reload()
   }else if(action==='cook'&&actions.indexOf('cook')===i)await p.setViewportSize(desktop)
   else if(action==='sleep'&&actions.indexOf('sleep')===i){
    assert(await p.evaluate(()=>s.turn===4&&!s.end&&!s.scraps&&s.meals.length===1&&s.guide.night&&!s.guide.finished))
    assert.notEqual(await title(),done)
   }else if(key==='build0'){
    assert(await p.evaluate(()=>s.built.includes(0)&&!Game.hasTent(s)&&s.guide.roof))
    await shot('guide-shelter')
    await reload()
    await p.setViewportSize(phone)
   }else if(key==='gear7'){
    assert(await p.evaluate(()=>s.bag.includes(7)&&s.guide.rod))
   }else if(key==='quick6'){
    assert(await p.evaluate(worms=>s.worms>worms&&s.guide.bait&&!s.guide.fish,before.worms))
    await p.setViewportSize(desktop)
   }else if(key==='get2'){
    assert(await p.evaluate(({turn,worms})=>s.lastAttempt?.turn===turn&&s.lastAttempt.i===2&&
     s.turn===turn+1&&s.worms===worms-1&&s.guide.fish&&s.tutorialCatch&&s.lastAttempt.tutorial===true&&
     s.lastAttempt.success===true&&s.lastAttempt.chance===100&&s.food[4]>0,before))
    assert.equal(await title(),done)
   }
  }
  assert.equal(await title(),done)
  assert.deepEqual(actions.slice(0,actions.indexOf('sleep')+1).filter(a=>a!=='rest'),['quick2','fetch','heat','boil','get0','cook','tidy','wood','sleep'])
  // A rainy day can put indoor rod crafting before outdoor construction.
  assert.deepEqual(actions.filter(a=>a==='build0'||a==='gear7').sort(),['build0','gear7'])
  assert.deepEqual(actions.filter(a=>a==='quick6'||a==='get2'),['quick6','get2'])
  assert(await p.evaluate(()=>!s.end&&s.full>0&&FirstCamp.next(s).count===12))
  console.log('Tutorial completion',await p.evaluate(()=>({turn:s.turn,full:s.full,hp:s.hp})))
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
  await p.reload()
  await click('[data-a=resume]')
  assert(await p.evaluate(turn=>s.turn===turn&&s.guide.finished&&!s.guide.open&&s.guide.fish&&
   s.tutorialCatch&&Skills.chance(s,2)<100,finalTurn))
  assert.equal(await p.locator('#firstCamp').count(),0)
  assert.deepEqual(errors,[])
  console.log('Tutorial OK: recommended camp, desktop and touch, pause/resume, short jobs, first night, shelter, rod, bait and fishing')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
