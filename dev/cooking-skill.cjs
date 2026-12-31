const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const desktop={width:1280,height:920},phone={width:390,height:844}
  const p=await browser.newPage({viewport:desktop,hasTouch:true}),errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
  })
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.viewportSize().width===phone.width?p.locator(sel).tap():p.locator(sel).click()
  async function live(action){
   await click('[data-group=live]')
   await click('#campShelf [data-a="'+action+'"]')
   if(action==='tidy'||action==='rest')await require('./finish-watch.cjs')(p)
  }
  async function shot(name,dialog='#modal'){
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('#toast')).opacity==='0')
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   assert(await p.locator(dialog).evaluate(el=>el.scrollWidth<=el.clientWidth+1),name+' overflows horizontally')
   await p.screenshot({path:'dev/'+name+'.jpg',quality:94})
  }
  const xp=()=>p.evaluate(()=>[Skills.level(s,6),Skills.xp(s,6)])
  const recipe='#modal [data-a=cook][data-i="63"]'
  const name=await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,202,-76))
   // Bring the player within one BBQ, meal, ration and lesson of level two.
   Object.assign(s,{turn:4,eventSeed:1,wood:15,stones:[1,2],stone:2,serial:3,full:48,stress:85,water:2,skills:{6:40}})
   s.layout=[...Layout.initial(s),{type:'slatCounter',x:-4,z:3,r:0}]
   s.food[0]=8;s.food[1]=4;s.food[2]=2
   hud()
   return Game.recipes[63][0]
  })
  assert(await p.evaluate(()=>Game.recipeLevel(63)===2&&Game.recipes.slice(0,90).every((_,i)=>i<63?Game.recipeLevel(i)===1:Game.recipeLevel(i)>=2)&&[90,94,98].every(i=>Game.recipeLevel(i)===1)))
  assert.deepEqual(await xp(),[1,40])
  assert(await p.evaluate(()=>!!Game.dish(s,63).err&&!perform('cook',63)&&s.food[0]===8))
  await live('cookMenu')
  await p.locator('#cookingSkill').waitFor()
  assert.equal(await p.locator(recipe+':enabled').count(),0)
  const book=p.locator('details#recipeBook')
  assert.equal(await book.evaluate(el=>el.open),false)
  await shot('cooking-skill')
  await click('#recipeBook summary')
  assert((await book.innerText()).includes(name))
  assert.match(await book.innerText(),/Lv\.?\s*2/)
  await shot('recipe-book')
  await click('#modal [data-a=fireMenu]')
  await click('#modal [data-a=heat]')
  await require('./finish-watch.cjs')(p)
  await p.evaluate(()=>Tempo.set(2))
  await live('cookMenu')
  await click('#modal [data-a=barbecue]')
  await click('#bbq [data-ingredient="2"]')
  await click('#bbq [data-start]')
  await p.waitForFunction(()=>parseFloat(document.querySelector('.grillGauge i')?.style.left)>51)
  await click('[data-grill=turn]')
  await click('[data-grill=eat]:enabled')
  await p.evaluate(()=>{
   const now=Date.now
   try{
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    Date.now=()=>now()+1800000
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
   }finally{Date.now=now}
  })
  await p.waitForSelector('[data-grill=exit]:enabled')
  await click('.bbqBar.served [data-grill=exit]')
  await p.evaluate(()=>Tempo.set(1))
  assert.deepEqual(await xp(),[1,60])
  await live('tidy')
  // A rest crosses into the rainy afternoon only if it reaches noon.
  await p.evaluate(()=>{s.clockMinutes=CampClock.span(s)-5})
  await live('rest')
  assert(await p.evaluate(()=>s.turn===5&&Skills.raining(s)))
  await live('cookMenu')
  await click('#modal [data-a=cook][data-i="0"]')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await xp(),[1,80])
  await live('cookMenu')
  await click('#modal [data-a=eat][data-i="0"]')
  await require('./finish-watch.cjs')(p)
  await live('tidy')
  await live('cookMenu')
  await click('#modal [data-a=rationMenu]')
  await click('#modal [data-a=pack][data-i="0"]')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await xp(),[1,90])
  assert(await p.evaluate(()=>Game.portions(s,0)===1))
  await live('tablet')
  const lesson='#tablet [data-lesson="6"]'
  await click(lesson)
  assert.match(await p.locator(lesson).getAttribute('aria-label'),/料理/)
  assert(await p.locator('#tablet [data-study-now]').isEnabled())
  await shot('cooking-study','#tablet')
  await p.setViewportSize(phone)
  await shot('cooking-study-mobile','#tablet')
  // Let the study session end in the next mealtime.
  await p.evaluate(()=>{s.clockMinutes=CampClock.span(s)-5})
  await click('#tablet [data-study-now]')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await xp(),[2,0])
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  assert.deepEqual(await xp(),[2,0])
  assert.deepEqual(await p.evaluate(()=>[Kitchen.skill(s,0).xp,Kitchen.skill(s,0,true).xp,Kitchen.skill(s,'bbq:2').xp,Kitchen.skill(s,63).xp]),[1,1,1,0])
  const before=await p.evaluate(()=>{
   const dish=Game.dish({...s,pit:null,heat:false},63)
   return {food:s.food[0],stress:s.stress,base:Game.recipes[63][3],change:dish.stress,err:dish.err}
  })
  assert.equal(before.err,'')
  assert.equal(before.change,-before.base-1)
  await live('cookMenu')
  assert(await p.locator(recipe).isEnabled())
  assert.match(await p.locator('.dish:has([data-a=cook][data-i="0"]) .recipeMastery').innerText(),/熟練度\s*1\/10\s*−4%/)
  assert((await p.locator(recipe).locator('xpath=ancestor::article').innerText()).includes(name))
  await shot('cooking-skill-mobile')
  await p.locator(recipe).scrollIntoViewIfNeeded()
  await shot('cooking-unlocked-mobile')
  await click(recipe)
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await xp(),[2,20])
  assert.equal(await p.evaluate(()=>s.prepared.at(-1).id),63)
  await live('cookMenu')
  await click('#modal [data-a=eat][data-i="63"]')
  await require('./finish-watch.cjs')(p)
  const afterMeal=require('../game.js').settle(before.stress,before.change)
  assert.deepEqual(await p.evaluate(()=>[s.meals.at(-1),s.food[0],s.stress]),[63,before.food-2,afterMeal])
  assert.deepEqual(errors,[])
  console.log('Cooking XP OK: barbecue 20, meal 20, packed food 10, rainy study 10, saved Lv.2, cooked '+name)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
