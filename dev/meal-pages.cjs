'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(15000)
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  const url=new URL(process.argv[2])
  await p.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===url.origin?r.continue():r.abort())
  await p.goto(url.href)
  await require('./finish-watch.cjs').install(p)
  const tap=sel=>p.locator(sel).first().tap()
  const open=async()=>{await tap('[data-group=live]');await tap('#campShelf [data-a=cookMenu]')}
  const active=()=>p.locator('.mealSwitch [aria-pressed=true]').getAttribute('data-tab')
  const shot=async tag=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/meal-pages-'+tag+'.jpg',quality:94})
  }
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.layout=[...Layout.initial(s),{type:'table',x:-3,z:2.25,r:0}]
   Object.assign(s,{wood:18,heat:true,pit:[1,2],water:8,full:14,stress:50,eventSeed:1})
   s.food.fill(0);hud()
  })
  await open()
  assert.equal(await active(),'cook')
  assert.equal(await p.locator('.mealSwitch [data-tab=cook] strong').innerText(),'0')
  assert(await p.locator('.needIngredient').first().isVisible())
  await shot('hungry')
  const top=async()=>Math.round((await p.locator('.mealSwitch').boundingBox()).y)
  const y=await top()
  await tap('.mealSwitch [data-tab=eat]')
  assert(await p.locator('.noPlates').isVisible())
  assert.equal(await top(),y)
  await tap('.noPlates button')
  assert.equal(await active(),'cook')
  await p.evaluate(()=>{s.food[0]=6;s.food[1]=6;s.food[2]=6;s.food[4]=6;show('cookMenu')})
  await shot('cook')
  await tap('.pantry>summary')
  assert(await p.locator('#cookingSkill').isVisible())
  await tap('.pantry>summary')
  await tap('[data-a=slow]')
  assert(await p.locator('[data-a=savor]:enabled').first().isVisible())
  await tap('[data-a=slow]')
  const cook=async id=>{
   await tap('#modal [data-a=cook][data-i="'+id+'"]')
   await p.evaluate(()=>finishWatch())
  }
  await cook(0)
  await open()
  assert.equal(await active(),'eat')
  assert.equal(await p.locator('.mealSwitch [data-tab=eat] strong').innerText(),'1')
  await tap('.mealSwitch [data-tab=cook]')
  await cook(1)
  await p.evaluate(()=>CampDashboard.reveal('cookMenu','[data-a=goal][data-i="2"]'))
  assert.equal(await active(),'cook')
  assert(await p.locator('.dish.foundChoice').isVisible())
  await cook(2)
  await open()
  assert.equal(await active(),'eat')
  assert.equal(await p.locator('.mealSwitch [data-tab=eat] strong').innerText(),'3')
  assert.equal(await p.locator('.readyMeals [data-a=eat]').count(),4)
  await shot('eat')
  for(const [width,height] of [[320,568],[844,390],[390,844]]){
   await p.setViewportSize({width,height})
   for(const lang of ['en','pt','zh','ko','th','ja']){
    await p.evaluate(l=>{YaeiLocale.change(l);show('cookMenu','cook')},lang)
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const issue=await p.evaluate(()=>{
     const m=document.querySelector('#modal'),errors=[]
     for(const tab of ['cook','eat']){
      mealPage(tab)
      if(m.scrollWidth>m.clientWidth+2)errors.push([tab,m.scrollWidth,m.clientWidth])
      for(const b of m.querySelectorAll('.mealSwitch button,.mealLinks button,.dish aside button,.readyMeals button')){
       if(b.clientWidth&&b.scrollWidth>b.clientWidth+2)errors.push(b.textContent)
      }
     }
     mealPage('cook')
     return errors
    })
    if(lang==='ja'||issue.length)await shot(width+'-'+lang)
    assert.deepEqual(issue,[],width+' '+lang+' '+JSON.stringify(issue))
   }
  }
  await tap('.mealSwitch [data-tab=eat]')
  await tap('.readyMeals [data-a=eat][data-i="-1"]')
  await p.evaluate(()=>finishWatch())
  assert(await p.evaluate(()=>s.full>14&&Game.dirty(s)>0&&!Game.prepared(s).length))
  await open()
  assert(await p.locator('.readyMeals [data-a=tidy]').isVisible())
  await tap('.readyMeals [data-a=tidy]')
  await p.evaluate(()=>finishWatch())
  assert.equal(await p.evaluate(()=>Game.dirty(s)),0)
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','Cooking, eating, washing, recipe search, six languages, three screen sizes passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
