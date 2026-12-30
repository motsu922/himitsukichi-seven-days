const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.setDefaultTimeout(25000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).first().click()
  await p.evaluate(()=>{
   const play=Expedition
   Expedition=(w,terrain,s,kind,i,start,target,...rest)=>{
    const stage=play(w,terrain,s,kind,i,start,target,...rest)
    window.trip={stage,w,target}
    return stage
   }
  })
  async function camp(seed,x,z){
   await p.evaluate(async ([seed,x,z])=>{
    Field.configure(seed);begin(false,Field.survey(0,x,z))
    s.eventSeed=1;hud()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   },[seed,x,z])
   await p.waitForFunction(()=>world.fieldNotes.visible().some(o=>o.item.key==='trail0:-1_50'))
  }
  async function inspect(k){
   const row=await p.evaluate(k=>{
    const scene=o=>document.elementFromPoint(o.x,o.y)?.id==='scene'
    const rows=world.fieldNotes.visible().filter(scene)
    const o=rows.find(o=>k==='fungus'?o.item.foodId>=27&&o.item.id.startsWith('fungus-')&&Math.hypot(o.point.x+.65,o.point.z-4.08)>2.75:o.item.key==='trail0:-1_50'&&o.item.k===k)
    return o&&{x:o.x,y:o.y,key:o.item.key,id:o.item.foodId,name:o.item.name}
   },k)
   console.log(k,row);assert(row)
   await p.touchscreen.tap(row.x,row.y)
   await p.waitForSelector('#observation [data-lens=take]:enabled')
   assert((await p.locator('#observation header').innerText()).includes(row.name))
   return row
  }
  const choose='[data-lens=pick]'
  async function harvest(touch=false){
   const label=await p.locator('#observation .notesPicking .actionImpact').getAttribute('aria-label')
   if(touch)await p.locator(choose).tap()
   else await click(choose)
   await p.waitForSelector('#watchBar')
   const actual=await p.evaluate(()=>{
    const {before,action,i}=Journey.current
    return {...Game.timing(before,action,i,true,trip.target.path),
     elapsed:CampClock.minutes(s)-CampClock.minutes(before),cost:Game.sign(Game.hygiene(s)-Game.hygiene(before))}
   })
   assert.equal(actual.elapsed,actual.work+actual.travel)
   assert(label.includes('所要時間 '+actual.time)&&label.includes('清潔 '+actual.cost),label)
   if(actual.travel)assert(label.includes('徒歩'+actual.travel+'分')&&label.includes('往復'+actual.meters+'m'),label)
  }
  await camp(1,187,-54)
  const patch=await inspect('forage')
  assert.equal(patch.id,8)
  await harvest(true)
  const outcome=await p.evaluate(()=>{
   const {target,stage,w}=trip
   const {x,z,key}=target.fungus
   const phase=stage.frame(stage.duration/2)
   const feet=w.actor.root.position
   const distance=Math.hypot(feet.x-x,feet.z-z)
   stage.frame(stage.duration-.1)
   const returned=Math.hypot(feet.x-target.start[0],feet.z-target.start[1])
   return [s.turn,s.food[8],s.fresh[8].length,s.picked[key],phase,distance<.8,returned<.01,target.path.length>2]
  })
  assert.deepEqual(outcome,[0,1,1,16,'タラの芽を採る',true,true,true])
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>world.fieldNotes.visible().length>0)
  assert(!await p.evaluate(key=>world.fieldNotes.visible().some(o=>o.item.key===key),patch.key))
  async function atTurn(turn,key){
   return p.evaluate(async ([turn,key])=>{
    s.turn=turn;hud()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return world.fieldNotes.visible().some(o=>o.item.key===key)
   },[turn,key])
  }
  // Spring buds don't reappear in summer, even after the timer expires.
  assert.equal(await atTurn(15,patch.key),false)
  assert.equal(await atTurn(16,patch.key),false)
  assert.equal(await atTurn(64,patch.key),true)
  for(const [seed,x,z,k,index] of [[1,147,-29,'berry',0],[2,147,31,'roots',1]]){
   await camp(seed,x,z)
   const row=await inspect(k)
   const ids=index===0?[0,1]:[2,3]
   const before=await p.evaluate(ids=>ids.map(id=>s.food[id]),ids)
   if(index===0){
    await click('[data-lens=take]');await p.waitForSelector('.notesResult button')
    assert.equal(await p.evaluate(()=>s.turn),0)
   }
   await harvest()
   await require('./finish-watch.cjs')(p)
   await p.waitForSelector('#observation',{state:'detached'})
   assert.deepEqual(await p.evaluate(([key,ids])=>[s.turn,s.picked[key],...ids.map(id=>s.food[id])],[row.key,ids]),[0,16,...before.map(n=>n+1)])
   assert.equal(await atTurn(15,row.key),false)
   assert.equal(await atTurn(16,row.key),true)
  }
  await p.evaluate(()=>{s.turn=19;hud()})
  await p.waitForFunction(()=>world.fieldNotes.visible().some(o=>o.item.key==='trail0:-1_50'))
  await inspect('roots')
  assert.equal(await p.locator(choose).count(),0)
  assert.match(await p.locator('.notesPicking').innerText(),/夜間/)
  await click('[data-notes-close]')
  await p.waitForSelector('#observation',{state:'detached'})
  await camp(1,147,-29)
  await p.evaluate(async()=>{world.explore();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  await p.waitForFunction(()=>world.fieldNotes.visible().some(o=>o.item.foodId>=27&&o.item.id.startsWith('fungus-')))
  const fungus=await inspect('fungus')
  await harvest()
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(({key,id})=>[s.turn,s.food[id],s.picked[key],s.fresh[id].length],fungus),[0,1,16,1])
  assert.deepEqual(errors,[])
  console.log('Touch harvest, detour, return, regrowth, food yields, photo then harvest, night restriction and distant mushroom passed')
 }finally{await b.close()}
})()
