'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/156-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })
  await p.evaluate(()=>{
   Object.assign(s,{turn:40,clockMinutes:0,wood:20,water:0,raw:0,heat:false,hydration:71})
   s.fetched=true;hud()
   window.baseCamp=structuredClone(s)
  })
  await tap('[data-group=collect]');await tap('#campShelf [data-a=waterMenu]')
  await shot('water')
  assert.deepEqual(await p.locator('.waterStocks b').allTextContents(),['0 / 20 L','0 / 20 L'])
  await tap('[data-a=fillTank]')
  assert.deepEqual(await p.evaluate(()=>s.queue.map(x=>x[0])),Array(4).fill('fetch'))
  await p.evaluate(()=>{document.querySelector('#autoStatus button:last-child').click();closeMenu();s=structuredClone(baseCamp);s.queue=[];hud()})
  await tap('#campDock [data-a=planner]');await tap('#planner [data-plan=tab][data-index="2"]')
  await shot('waterPlan');await close()
  await p.evaluate(()=>{s.raw=15;s.water=7;show('waterMenu')})
  assert.deepEqual(await p.locator('.waterStocks em').evaluateAll(b=>b.map(e=>e.style.width)),['75%','35%'])
  await shot('stocks');await close()
  const plans=await p.evaluate(()=>{
   const res={}
   for(const [name,queue,extra] of [
    ['manual',[['boil',0],['fetch',0],['heat',0]]],
    ['auto',[['drink',0]]],
    ['fuel',[['drink',0]],{wood:0}],
    ['soup',[['cook',3]],{food:Game.foods.map(()=>2)}],
    ['unavailable',[['cook',3],['rest',0]]],
    ['unlit',[['drink',0]],{pit:null}],
    ['pending',[['sleep',0],['drink',0],['wood',0]]],
    ['full',Array.from({length:5},()=>['fetch',0])],
    ['partial',[['fetch',0]],{raw:18}],
    ['night',[['fetch',0],['wood',0]],{turn:43}],
    ['dark',[['fetch',0],['wood',0]],{turn:43,bag:[]}],
   ]){
    s=Object.assign(structuredClone(baseCamp),extra,{queue})
    const j=JSON.stringify(s),{plan,p,blocked}=Planner.simulate(['auto','fuel','unlit','soup','unavailable'].includes(name))
    if(j!==JSON.stringify(s))throw Error('mutated preview')
    res[name]=[plan.map(x=>x[0]),p.water,p.raw,blocked]
   }
   s=structuredClone(baseCamp);hud()
   return res
  })
  console.log(JSON.stringify(plans))
  assert.deepEqual(plans.auto,[['fetch','heat','boil','drink'],4,0,false])
  assert.deepEqual(plans.manual,[['fetch','heat','boil'],5,0,false])
  assert(plans.fuel[0].includes('wood'))
  assert(plans.unlit[3])
  assert.deepEqual(plans.soup,[['fetch','heat','boil','cook'],4,0,false])
  assert.deepEqual(plans.unavailable,[['rest'],0,0,true])
  assert.deepEqual(plans.pending[0],['wood'])
  assert.deepEqual(plans.full,[Array(4).fill('fetch'),0,20,true])
  assert.deepEqual(plans.partial,[['fetch'],0,20,false])
  assert.deepEqual(plans.night[0],['fetch','wood'])
  assert.deepEqual(plans.dark[0],[])
  await p.evaluate(()=>{s.queue=[['sleep',0],['boil',0],['fetch',0],['heat',0]];Planner.open()})
  assert(await p.locator('#planner [data-plan=run]').isEnabled())
  await p.evaluate(()=>{closeMenu();Tempo.set(1);Planner.run()})
  const finish=require('./finish-watch.cjs')
  for(const job of ['fetch','heat','boil']){
   await p.waitForFunction(a=>Journey.current?.action===a,job)
   await finish(p)
  }
  await p.waitForFunction(()=>!Planner.running)
  assert.deepEqual(await p.evaluate(()=>[s.raw,s.water,s.queue,!!document.querySelector('dialog[open]')]),[0,5,[['sleep',0]],false])
  await p.evaluate(()=>{s=structuredClone(baseCamp);s.queue=[['drink',0]];Tempo.set(0);hud()})
  await tap('[data-a=autopilot]')
  await shot('repair')
  await tap('#lifeCard .startDay')
  await p.evaluate(()=>Tempo.set(1))
  for(const job of ['fetch','heat','boil','drink']){
   await p.waitForFunction(a=>Journey.current?.action===a,job)
   if(job==='drink')break
   await finish(p)
  }
  assert.equal(await p.evaluate(()=>s.water),4)
  assert.deepEqual(errors,[])
  console.log('Trips, stocks, lantern, pending orders and real automatic preparation OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
