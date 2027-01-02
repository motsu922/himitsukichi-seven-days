'use strict'
// Exercise the real device, meal buttons, queue forecast and 3D meal journey
// against an isolated local save. No live account, hosting or remote assets.
// Run node dev/bundle.cjs first, then node dev/qa82-meal.cjs.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright'),finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'ja-JP'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.setDefaultTimeout(19000)
  page.setDefaultNavigationTimeout(90000)
  await page.route(/^https?:/,r=>r.abort())
  await page.addInitScript(()=>{
   for(const [k,v] of Object.entries({campQuality:'low',campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  await page.goto(pathToFileURL(path.resolve(__dirname,'../秘密基地シミュレーター.html')).href)
  await page.addScriptTag({path:path.resolve(__dirname,'find-lab-fixture.js')})
  await finish.install(page)
  for(const [key,id,bonus,water] of [['iceShaver',16,17,26],['nutMill',63,21,0]]){
   for(const mode of ['tap','queue'])for(const applianceFirst of [false,true]){
    const test=await page.evaluate(({key,id,applianceFirst})=>{
     prepareDiscovery(key,true)
     document.querySelector('#devicePanel .deviceButtons button:enabled').click()
     finishWatch()
     // Simulate reloading a save, in both inventory orders.
     s.prepared=JSON.parse(JSON.stringify(s.prepared))
     if(applianceFirst)s.prepared.reverse()
     const choice=Game.mealChoice(s.prepared.find(d=>d.key===key))
     const job=['eat',applianceFirst?id:choice]
     const pin=Shortcuts.parse(Shortcuts.keyOf(['eat',choice]))
     const planner=Planner.list(s)[1].filter(([a])=>a==='eat')
     const names=planner.map(row=>row[2])
     const legacy=structuredClone(s)
     legacy.prepared=legacy.prepared.filter(d=>d.key===key)
     const old=Game.act(legacy,'eat',id)&&legacy.meals.at(-1)
     const platter=Game.eating(s,-1).plates.length
     const fresh=structuredClone(s)
     fresh.prepared=fresh.prepared.filter(d=>!d.key)
     const stale=Game.act(fresh,'eat',choice)
     Planner.change([job])
     const forecast=Planner.simulate()
     const [queued]=s.queue
     const missing=structuredClone(s)
     missing.prepared=missing.prepared.filter(d=>applianceFirst?d.key:!d.key)
     if(Game.act(missing,...queued))throw Error('A queued order substituted a different meal')
     if(Game.mealName(queued[1])!==Game.eatingName(s,job[1]))throw Error('Incorrect label')
     const only=structuredClone(s)
     only.prepared=only.prepared.filter(d=>!d.key)
     if(Game.mealChoices(only).join()!==String(id)||!Game.act(only,'eat',id))throw Error('Regular dish not selectable')
     const terms=YaeiLocale.terms(Game.mealName(choice))
     if(terms.some((v,i)=>!v||v===YaeiLocale.terms(Game.mealName(id))[i]||/[ぁ-んァ-ヺ]/.test(v)))throw Error(terms.join())
     s.queue=[]
     const shortcut=Shortcuts.meal(s)[0][1],pinCode=pin.jobs(s)[0][1]
     show('cookMenu','eat')
     for(const [j,lang] of ['en','zh','ko','th','pt'].entries()){
      YaeiLocale.change(lang)
      const heading=document.querySelector('.readyMeals [data-i="'+choice+'"]').closest('article').querySelector('b').textContent
      if(heading!==terms[j])throw Error(lang+' '+heading+' / '+terms[j])
     }
     YaeiLocale.change('ja')
     const stock=Game.eating(s,job[1])
     return {choice,job,queued,bonus:stock.gain,old,platter,stale,names,pinCode,shortcut,forecast:forecast.p.meals.at(-1),full:s.full,hydration:s.hydration}
    },{key,id,applianceFirst})
    assert.equal(test.old,key)
    assert.equal(test.stale,false)
    assert.equal(new Set(test.names).size,3)
    assert.equal(test.platter,2)
    assert.equal(test.pinCode,test.choice)
    assert.equal(test.shortcut,applianceFirst?test.choice:id)
    assert.equal(test.forecast,applianceFirst?id:key)
    if(!applianceFirst)assert.equal(test.bonus,bonus)
    const meals=page.locator('.readyMeals')
    assert.equal(await meals.locator('[data-a=eat]').count(),3)
    assert.equal(await meals.locator('[data-icon='+key+']').count(),2)
    assert(!(await meals.textContent()).includes('×2'))
    if(mode==='tap')await meals.locator('[data-a=eat][data-i="'+test.job[1]+'"]').tap()
    else await page.evaluate(job=>{Planner.change([job]);Planner.run()},test.job)
    const actual=await page.evaluate(()=>{
     const code=Journey.current?.i
     finishWatch()
     return {code,full:s.full,hydration:s.hydration,left:s.prepared.map(d=>d.key??d.id),ate:s.meals.at(-1)}
    })
    assert.deepEqual(actual,{code:(mode==='tap'?test.job:test.queued)[1],full:test.full+test.bonus,hydration:test.hydration+(applianceFirst?0:water),left:[applianceFirst?key:id],ate:test.forecast})
    console.log(mode,key,'→',actual)
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
