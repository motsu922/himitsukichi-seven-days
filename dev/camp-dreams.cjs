'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
const nav=require('./nav.cjs')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(12500)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>p.screenshot({path:'dev/152-'+name+'.jpg',quality:89})
  const open=async()=>{await nav(p,'dreamBook');await tap('#campShelf [data-a=dreamBook]');await p.locator('.dreamBook').waitFor()}
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await shot('intro')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130))
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,tentAt:-1,water:4,raw:8,wood:40,stress:40,pit:[1,2],serial:3,built:[],layout:[],spotId:0})
   s.food[1]=2;s.layout=Layout.initial(s);save();hud()
  })
  await open()
  assert.equal(await p.locator('.dreamTiles button').count(),8)
  await shot('dreams')
  const keys=[]
  for(const i of [1,2,3,4,5,6,7,8,9,0]){
   await tap('.dreamGroups [data-i="'+i+'"]')
   keys.push(...await p.locator('.dreamTiles button').evaluateAll(items=>items.map(b=>b.dataset.dream)))
   if(i===1)await shot('design')
   if(i===5)await shot('local')
  }
  assert.equal(new Set(keys).size,91)
  assert(await p.evaluate(keys=>keys.every(id=>CampDreams.plan(s,id).steps.length),keys))
  const localKeys=await p.evaluate(()=>{
   const tests=[]
   for(let map=0;map<4;map++){
    const region={...s,map}
    const el=document.createElement('div')
    el.innerHTML=CampDreams.book(region,5)
    const ids=[...el.querySelectorAll('[data-dream]')].map(b=>b.dataset.dream)
    if(ids.length!==(map===2?6:5)||!ids.every(k=>CampDreams.plan(region,k).steps.length))throw Error('Bad region '+map)
    tests.push(...ids)
   }
   return tests
  })
  assert.equal(new Set(localKeys).size,21)
  const failures=await p.evaluate(()=>{
   const missing=[]
   for(const d of DreamList.defs)for(const key of d.card.slice(2,5)){
    if(YaeiLocale.terms(key).some(v=>!v||/[ぁ-んァ-ヺ]/.test(v)))missing.push(key)
   }
   return missing
  })
  assert.deepEqual(failures,[])
  await tap('[data-a=dreamInspire]');await tap('#campAlbum .albumClose')
  await tap('[data-dream=morning]')
  await shot('steps')
  await tap('.dreamGo')
  await p.locator('.makeCard.own').waitFor()
  await tap('#modal [data-a=close]')
  await p.reload()
  await p.waitForSelector('body.play #campDock')
  assert(await p.evaluate(()=>s.campDream==='morning'&&!TrailDiary.count(s)))
  await p.evaluate(()=>{
   Tempo.set(0)
   s.layout=Layout.initial({...s,layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}]})
   hud()
  })
  await open()
  assert.equal(await p.locator('.dreamSteps .ready').count(),6)
  await shot('ready')
  await tap('.dreamGo')
  await tap('[data-memory-now]')
  await p.evaluate(()=>Tempo.set(2))
  await p.waitForSelector('#dreamPrint canvas',{timeout:65000})
  await p.waitForTimeout(1450)
  await shot('print')
  assert.match(await p.locator('#dreamPrint').innerText(),/朝の指定席/)
  await p.evaluate(()=>Journey.current?.advance(10000))
  await p.waitForFunction(()=>s.firstMoments?.morning)
  await p.evaluate(()=>Tempo.set(0))
  await open()
  await p.waitForSelector('.dreamMemory')
  await p.locator('.dreamPhoto img').waitFor()
  await p.reload()
  await p.waitForSelector('body.play #campDock')
  await open()
  await p.locator('.dreamPhoto img').waitFor()
  await tap('.dreamPhoto')
  await p.locator('#dreamViewer img').evaluate(el=>el.decode())
  await shot('photo')
  await tap('#dreamViewer button')
  await shot('done')
  assert(await p.evaluate(()=>s.dreamCorners.morning.some(([k])=>k==='desk')))
  await tap('[data-dream=meal]')
  await tap('.dreamFilter')
  await p.waitForTimeout(800)
  await shot('checked')
  assert.equal(await p.locator('.dreamTiles button').count(),1)
  await tap('[data-dream=morning]')
  assert.equal(await p.evaluate(()=>s.campDream),'meal')
  await tap('.dreamSwitch [data-a=dreamBook]')
  await tap('.dreamGo')
  assert(await p.evaluate(()=>popup==='cookMenu'&&slowPlate))
  await tap('#modal [data-a=close]')
  await open()
  for(const key of ['rain','night','garden','twine','bath','sauna']){
   await tap('[data-dream='+key+']')
   assert(await p.evaluate(id=>s.campDream===id&&document.querySelector('.dreamGo'),key))
  }
  await tap('.dreamGroups [data-i="4"]')
  await tap('[data-dream=forestSoup]')
  await tap('.dreamGo')
  await p.waitForSelector('article.dreamDish')
  await tap('#modal [data-a=close]')
  await open()
  await tap('.dreamGroups [data-i="1"]')
  await tap('[data-dream=myTable]')
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(500)
  await shot('landscape')
  await tap('[data-dream=""]')
  assert(await p.evaluate(()=>!s.campDream&&TrailDiary.count(s)===1))
  assert.deepEqual(errors,[])
  console.log('Dreams: free building, saved selection, guided action, real memory, slow meal and switching OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
