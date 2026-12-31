'use strict'
// Touch the real mobile menus, then follow each journey through its first bite.
// Set YAEI_WEBKIT=1 for WebKit and YAEI_CAPTURE=1 for screenshots in dev/.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  const tap=selector=>p.locator(selector).tap()
  const capture=async name=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/savor-'+name+'.jpg',quality:94})
  }
  const finish=require('./finish-watch.cjs')
  const count=async(q,n)=>assert.equal(await p.locator(q).count(),n,q)
  const fits=async q=>assert(await p.locator(q).evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),q+' overflows')
  async function live(a){
   await tap('#campDock [data-group=live]')
   await tap('#campShelf [data-a='+a+']')
  }
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,210,0))
   window.mealBalance=q=>[q.water,q.wood,q.food,q.meals,q.full,q.stress,q.skills?.[6],q.diary,q.firstMoments,CampClock.minutes(q)]
  })
  // Reuse one camper's journal while restoring fuel, food and morning light.
  async function prepare(i,short=false,clockMinutes=0){
   return p.evaluate(({i,short,clockMinutes})=>{
    Tempo.set(0)
    const {diary,firstMoments}=s,recipe=Game.recipes[i],hot=!!recipe[4]
    s=Game.start(0,Field.survey(0,210,0))
    Object.assign(s,{hp:90,full:35,stress:58,eventSeed:1,wood:13,water:7,layout:[],serial:3,queue:[],diary,firstMoments,clockMinutes})
    if(hot){
     s.heat=true;s.pit=[1,2]
     s.layout.push({type:'fire',x:2.75,z:2.25,r:0},{type:'table',x:-3,z:3,r:0})
    }
    for(const k in recipe[1])s.food[k]=3
    s.fresh[5]=s.food[5]?[8,8,8]:[]
    if(short){if(hot)s.wood=0;else s.water=0}
    hud();save();world.reset()
    return {name:recipe[0],hot,balance:mealBalance(s)}
   },{i,short,clockMinutes})
  }
  async function toggle(i,on){
   await live('cookMenu')
   await count('#modal [data-a=slow][aria-pressed=false]',1)
   await count('#modal [data-a=cook][data-i="'+i+'"]',1)
   if(on){
    await tap('#modal [data-a=slow]')
    await count('#modal [data-a=slow][aria-pressed=true]',1)
    await count('#modal [data-a=cook]',0)
    assert.match(await p.locator('#modal .slowHint').innerText(),/飲み水1L.*薪.*1本/)
   }
   await fits('#modal')
   return '#modal [data-a='+(on?'savor':'cook')+'][data-i="'+i+'"]'
  }
  // Use normal journey callbacks for all phases, including disposal and queue advancement.
  async function watch(op,scene,name){
   await p.waitForSelector('#watchBar')
   const data=await p.evaluate(()=>{
    const job=Journey.current,stage=job.stage,origin=CampTime.now(),labels=new Set()
    const result={action:job.action,key:stage.keepsake||'',duration:stage.duration,
     dining:stage.meal?.duration,prep:stage.preparation?stage.preparation.to-stage.preparation.from:0}
    Tempo.set(3)
    for(let n=0;n<2000&&Journey.current===job;n++){
     stage.onFrame(origin+250*n)
     if(Journey.current!==job)break
     const phase=document.querySelector('#phase').textContent
     labels.add(phase)
     if(stage.savoring){
      result.phase=phase
      result.active=document.body.classList.contains('savoring')
      result.caption=document.querySelector('.momentCaption:has(svg[data-icon=ai])')?.textContent.trim()
      Tempo.set(1);stage.dirty=true
      break
     }
    }
    if(!Journey.current)Tempo.set(0)
    return {...result,labels:[...labels]}
   })
   assert.equal(data.action,op)
   assert.equal(data.key,scene)
   if(scene){
    assert.equal(data.active,true)
    assert.equal(data.caption,await p.evaluate(k=>TrailDiary.scenes[k][1],scene))
    if(op==='eat')assert(data.labels.includes('ひと口を味わう'),JSON.stringify(data))
    if(process.env.YAEI_CAPTURE){
     await p.waitForFunction(()=>Journey.current?.stage.savoring&&!Journey.current.stage.dirty&&
      Number(getComputedStyle(document.querySelector('.momentCaption')).opacity)>.96&&
      Number(getComputedStyle(document.querySelector('#watchBar header')).opacity)<.3)
     await capture(name)
    }
    await finish(p)
   }else assert.equal(data.phase,undefined)
   await p.evaluate(()=>Tempo.set(0))
   await count('body.savoring,#watchBar,.momentCaption',0)
   return data
  }
  for(const i of [0,6]){
   const {hot}=await prepare(i,true)
   const blocked=p.locator(await toggle(i,true))
   assert(await blocked.isDisabled())
   assert.equal(await blocked.innerText(),hot?'薪不足':'飲み水不足')
   await tap('#modal [data-a=close]')
   const meals=[]
   for(const on of [false,true]){
    await prepare(i)
    const op=on?'savor':'cook',button=await toggle(i,on)
    assert.equal(await p.locator(button).innerText(),on?'丁寧に作る':'作る')
    await p.locator(button).scrollIntoViewIfNeeded()
    if(on)await capture(hot?'hot-menu':'cold-menu')
    const expected=await p.evaluate(({op,i})=>{
     const clone=structuredClone(s)
     if(!Game.act(clone,op,i))throw Error('Meal blocked')
     const prepared=mealBalance(structuredClone(clone))
     // Savoring grants eight points before the diminishing returns at high satisfaction.
     const change=Game.eating(clone,i).stress,stress=Game.settle(clone.stress,change)
     if(!Game.act(clone,'eat',i))throw Error('Eating blocked')
     return {prepared,balance:mealBalance(clone),stress}
    },{op,i})
    await tap(button)
    const kitchen=await watch(op,'')
    const steps=require('../kitchen').recipe(i).slice(1)
    const numbered=steps.map(([, ,label],i)=>(i+1)+'/'+steps.length+'　'+label)
    assert.deepEqual(kitchen.labels.filter(s=>/^\d+\/\d+/.test(s)),numbered)
    assert.deepEqual(await p.evaluate(()=>mealBalance(s)),expected.prepared)
    await live('cookMenu')
    await tap('#modal [data-a=eat][data-i="'+i+'"]')
    const data=await watch('eat',on?(hot?'feast':'meal'):'',hot?'hot':'cold')
    assert(!data.prep&&!kitchen.dining)
    const actual=await p.evaluate(()=>mealBalance(s))
    assert.deepEqual(actual,expected.balance)
    assert.equal(actual[5],expected.stress)
    meals.push({...data,prep:kitchen.prep,water:actual[0],wood:actual[1],stress:actual[5],clock:actual.at(-1)})
   }
   const [usual,slow]=meals
   assert(slow.prep>usual.prep&&slow.dining>usual.dining&&slow.duration>usual.duration&&slow.clock>usual.clock)
   assert.equal(usual.water-slow.water,1)
   assert.equal(usual.wood-slow.wood,+hot)
   assert(slow.stress<usual.stress)
   console.log(hot?'hot':'cold',usual.duration,slow.duration,slow.key)
  }
  const ready=await prepare(0,false,8)
  await tap('#campDock [data-a=planner]')
  await tap('#planner [data-plan=tab][data-index="1"]')
  await count('#choices [data-plan=plus][title="作る ・ '+ready.name+'を予約"]',1)
  await tap('#planner [data-plan=slow]')
  await count('#choices [data-plan=slow][aria-pressed=true]',1)
  await tap('#choices [data-plan=plus][title="✦ 作る ・ '+ready.name+'を予約"]')
  assert.deepEqual(await p.evaluate(()=>s.queue),[['savor',0]])
  assert.deepEqual(await p.evaluate(()=>mealBalance(s)),ready.balance)
  const nextDish=p.locator('#choices [data-plan=plus][title="✦ 作る ・ '+ready.name+'を予約"]')
  assert.match(await nextDish.locator('.recipeMastery').innerText(),/1\/10\s*−4%/)
  assert.match(await nextDish.locator('.actionImpact').innerText(),/35分/)
  assert.equal(await p.evaluate(()=>Kitchen.skill(s,0).xp),0)
  await tap('#planner [data-plan=review]')
  assert.match(await p.locator('#choices .job:has(svg[data-icon=ai])').innerText(),/木の実のサラダ/)
  assert.match(await p.locator('#choices .job .actionImpact').innerText(),/36分/)
  await count('#planner :is(#projection,.planWhen)',0)
  const planned=await p.evaluate(()=>{
   const {p,minutes}=Planner.simulate()
   return [Game.clockText(p),minutes]
  })
  assert.deepEqual(planned,['06:44',36])
  await tap('#planner [data-plan=back]')
  await count('#choices [data-plan=slow][aria-pressed=true]',1)
  await count('#planner :is(#projection,.planWhen)',0)
  await capture('planner')
  // A generic glass button rule used to leave pale text on a pale toggle.
  const contrast=await p.locator('#choices .slowPlate').evaluate(el=>{
   const luminance=color=>color.match(/\d+/g).slice(0,3).reduce((sum,channel,i)=>{
    const v=channel/255
    return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
   },0)
   const style=getComputedStyle(el),a=luminance(style.color),b=luminance(style.backgroundColor)
   return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
  })
  assert(contrast>=4.5,'Reservation toggle contrast '+contrast)
  await fits('#modal')
  await fits('#choices')
  await tap('#planner [data-plan=run]')
  await p.evaluate(()=>Tempo.set(1))
  await watch('savor','')
  assert.deepEqual(await p.evaluate(()=>s.queue),[])
  assert.equal(await p.evaluate(()=>Game.clockText(s)),planned[0])
  await live('cookMenu')
  await tap('#modal [data-a=eat][data-i="0"]')
  await watch('eat','meal','queued')
  assert.deepEqual(await p.evaluate(()=>[s.diary[0].at,s.firstMoments.meal.at]),[planned[0],'06:36'])
  await prepare(0)
  await live('momentMenu')
  await tap('#memoryBook [data-memory="0"]')
  assert.match(await p.locator('#memoryBook .momentHint').innerText(),/一日の一杯目/)
  await fits('#memoryBook')
  await capture('moment-menu')
  await tap('#memoryBook [data-memory-now]')
  await watch('moment','firstLight','tea')
  assert.deepEqual(await p.evaluate(()=>s.diary.map(c=>c.key)),['firstLight','meal','feast','meal'])
  // New campers no longer have the retired waterwheel scene in the album.
  const scenes=49
  async function album(){
   assert((await p.locator('#modal .souvenirIntro').innerText()).startsWith('3 / '+scenes+'　'))
   await count('#modal .souvenirGroup',6)
   await count('#modal .souvenirItem',scenes)
   await count('#modal .souvenirItem i svg:has(path[d]):not([data-icon="help"])',scenes)
   await count('#modal .souvenirItem i svg path[d="undefined"]',0)
   await count('#modal .souvenirItem.experienced',3)
   await count('#modal .souvenirItem p',3)
   const starts=await p.locator('.souvenirGroup[open] .souvenirItem>div').evaluateAll(rows=>rows.map(el=>el.getBoundingClientRect().left))
   assert(Math.max(...starts)-Math.min(...starts)<1,'Album titles do not line up')
   await fits('#modal')
  }
  await live('momentMenu')
  await tap('#memoryBook [data-diary]')
  await album()
  await capture('album')
  await tap('#modal [data-a=close]')
  await tap('#tools [data-group=more]')
  await tap('#campShelf [data-a=journal]')
  await count('#modal .souvenirCard',4)
  await count('#modal .souvenirCard .mealPhoto',3)
  assert.deepEqual(await p.locator('#modal .souvenirCard b').allTextContents(),['一日の一杯目',ready.name,'山の幸のシチュー',ready.name])
  await p.locator('#modal [data-a=album]').scrollIntoViewIfNeeded()
  await fits('#modal')
  await capture('journal')
  await p.locator('.souvenirCard.feast').evaluate(el=>el.scrollIntoView({inline:'start',block:'nearest'}))
  await capture('journal-dish')
  await tap('#modal [data-a=album]')
  await album()
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','savor UI OK, 4 journal entries, 3 / '+scenes+' moments')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
