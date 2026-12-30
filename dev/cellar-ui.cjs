'use strict'
// Run live multi-step batches against the same camp and journey code used in production.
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
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/cellar-'+name+'.jpg',quality:94})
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
   Object.assign(s,{hp:90,stress:55,water:9,wood:13,coffeeCherry:6,staves:1,eventSeed:1,pit:[1,2],heat:true,
    layout:[{type:'fire',x:2.75,z:2.25,r:0}],serial:3,queue:[]})
   Object.assign(s.food,{1:4,4:1,5:1,10:2,16:2})
   hud();save();world.reset()
  })
  const tab=t=>'#modal [data-a=cellarMenu][data-i="'+t+'"]'
  const button=c=>'#modal [data-a=cellar][data-i="'+c+'"]'
  async function open(t){
   await live('cookMenu')
   await tap('#modal [data-a=cellarMenu]')
   await tap(tab(t));await fits('.cellarPane')
  }
  async function act(code){
   await tap(button(code))
   await p.waitForSelector('#watchBar')
   const step=await p.evaluate(()=>{
    const {action,i,stage,before}=Journey.current
    return [action,i,stage.inWorld,stage.duration,Game.estimate(before,action,i).minutes]
   })
   assert.deepEqual(step.slice(0,3),['cellar',code,true])
   assert(step[3]>8&&step[4]>0)
   if(process.env.YAEI_CAPTURE){
    await p.evaluate(()=>{
     const {stage,i}=Journey.current
     Tempo.set(3)
     const f={coffeeBrew:.41,smokeFire:.76,coffeeRoast:.54,coffeeDry:.45,wineStart:.31,smokeEat:.6,wineDrink:.53}[i]||.48
     Journey.current.advance(stage.duration*f)
     stage.onFrame(CampTime.now())
     Tempo.set(0);stage.dirty=true
    })
    await capture(code)
   }
   await finish(p,true)
   await p.waitForSelector('#watchBar',{state:'detached'})
  }
  async function later(turn){
   await p.evaluate(turn=>{
    s.turn=turn;s.heat=true;s.ate=false;s.clockMinutes=135
    s.stress=60;hud();save();world.reset()
   },turn)
  }
  await open('wine')
  await tap('[data-a=chooseFruit][data-i="10"]')
  await capture('wine')
  await act('wineStart')
  assert.deepEqual(await p.evaluate(()=>[s.cellar.wine.fruit,s.food[10],s.food[16],s.staves,s.cellarFruit]),[10,0,2,0,undefined])
  await open('wine');await count('.cellarWait',1);await capture('ferment')
  await tap(tab('coffee'));await capture('coffee')
  await act('coffeeDry')
  await open('smoke');await capture('smoke')
  await act('smokeFish')
  await open('smoke');await count('.cellarWait',1)
  await tap('#modal [data-a=close]')
  await later(2)
  await open('smoke');await act('smokeFire')
  await open('smoke');await act('smokeEat')
  assert.equal(await p.evaluate(()=>s.cellar.smoke.servings),1)
  await later(8)
  await open('wine');await act('wineBottle')
  await open('coffee');await act('coffeeRoast')
  await open('coffee');await capture('beans');await act('coffeeBrew')
  await open('coffee');await count(button('coffeeBrew')+':disabled',1)
  await tap('#modal [data-a=close]')
  await later(24)
  await open('wine')
  await count('.cellarBonus',1)
  await act('wineDrink')
  assert.deepEqual(await p.evaluate(()=>[s.cellar.wine.servings,s.cellar.coffee.servings,s.water,s.wood,Game.dirty(s),s.scraps]),[1,1,7,10,3,1])
  await tap('#campDock [data-a=planner]')
  await tap('#planner [data-plan=tab][data-index="1"]')
  await tap('#choices [data-plan=plus][title="豆を挽いてコーヒーを淹れるを予約"]')
  assert.deepEqual(await p.evaluate(()=>s.queue),[['cellar','coffeeBrew']])
  assert.equal(await p.evaluate(()=>Planner.simulate().p.cellar.coffee),undefined)
  await p.evaluate(()=>Tempo.set(1))
  await tap('#planner [data-plan=run]')
  await finish(p)
  await p.waitForFunction(()=>!Planner.running&&!Journey.current)
  assert.deepEqual(await p.evaluate(()=>[s.water,s.queue.length,s.cellar.coffee]),[6,0,undefined])
  await p.evaluate(()=>Tempo.set(0))
  await open('wine')
  await count('.cellarShelf',1)
  await tap('.cellarNext summary')
  await tap('[data-a=chooseFruit][data-i="16"]')
  await count('.cellarNext[open]',1)
  await act('wineStart')
  assert.deepEqual(await p.evaluate(()=>[s.cellar.wine.fruit,s.cellar.wineReserve[0].servings,s.food[16]]),[16,1,0])
  await later(25)
  await open('wine')
  await count('.cellarWait',1)
  await count(button('wineDrink')+':enabled',1)
  await tap(tab('smoke'))
  await tap('.cellarNext summary')
  await act('smokeMeat')
  await open('smoke')
  await count('.cellarShelf',1)
  await count('.cellarWait',1)
  await count(button('smokeEat')+':enabled',1)
  await act('smokeEat')
  assert.deepEqual(await p.evaluate(()=>[s.cellar.smoke.stage,s.cellar.smoke.food,s.meals.at(-1)]),['cure',5,'smoke:4'])
  await open('wine')
  await act('wineDrink')
  assert.deepEqual(await p.evaluate(()=>[s.cellar.wine.stage,s.cellar.wine.fruit,s.cellar.wineReserve]),['ferment',16,undefined])
  const languages=await p.evaluate(async()=>{
   const problems=[]
   for(const lang of ['en','ko','pt','th','zh','ja']){
    YaeiLocale.change(lang)
    for(const tab of Cellar.tabs)for(const phase of ['ready','empty','waiting','stored','active']){
     const old=s.cellar
     if(phase==='empty')s.cellar={}
     if(phase==='waiting')s.cellar={wine:{stage:'ferment',fruit:16,ready:CampClock.minutes(s)+2499},coffee:{stage:'dry',ready:CampClock.minutes(s)+487},smoke:{stage:'cure',ready:CampClock.minutes(s)+82,food:5}}
     if(phase==='stored'||phase==='active'){
      const wine={stage:'bottle',fruit:16,ready:1,servings:1},smoke={stage:'smoked',food:4,servings:1}
      s.cellar={wineReserve:[wine],smokeReserve:[smoke],barrel:true,
       wine:phase==='stored'?{...wine,fruit:10,servings:2}:old.wine,
       smoke:phase==='stored'?{...smoke,food:5,servings:2}:old.smoke}
     }
     show('cellarMenu',tab)
     await new Promise(requestAnimationFrame)
     const el=document.querySelector('.cellarPane')
     if(!el||el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().right>innerWidth)problems.push([lang,tab,phase,'width'])
     if(el&&lang!=='ja'&&/[ぁ-んァ-ン]/.test(el.innerText))problems.push([lang,tab,phase,el.innerText.split('\n').filter(k=>/[ぁ-んァ-ン]/.test(k))])
     if(el?.querySelector('path[d="undefined"]'))problems.push([lang,tab,'icon'])
     s.cellar=old
    }
   }
   return problems
  })
  assert.deepEqual(languages,[])
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','Three batches, 3D consumption, timing, ingredients, queue and translations OK.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
