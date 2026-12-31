'use strict'
// Exercise a real trip, including edits while paused, in an isolated profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {webkit}=require('playwright-core')
;(async()=>{
 const b=await webkit.launch()
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.join(__dirname,'..',u.pathname)
   return u.origin==='https://yaei.invalid'&&/^\/(assets\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  const tap=q=>p.locator(q).tap()
  const count=async n=>{
   assert.equal(await p.locator('#queueNext strong').textContent(),String(n))
   assert.equal(await p.locator('.watchOrder').count(),Math.min(3,n))
  }
  const fit=async(width,height,tag,insets)=>{
   await p.setViewportSize({width,height})
   if(insets)await p.evaluate(([top,right,bottom,left])=>{
    const width=innerWidth-left-right,height=innerHeight-top-bottom
    for(const [key,n] of Object.entries({top,right,bottom,left,width,height}))document.body.style.setProperty('--safe-'+key,n+'px','important')
   },insets)
   if(process.env.YAEI_CAPTURE)await p.waitForTimeout(480) // let the canvas resize after rotation
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
   const bad=await p.evaluate(()=>{
    const issues=[]
    const blocks=Array.from(document.querySelectorAll('#ui .status,#autoPanel,.watchDeck,.tempoButtons,#trailTree:not([hidden]),.watchDeck #cutBar button'))
    for(const [i,node] of blocks.entries()){
     const a=node.getBoundingClientRect()
     for(const other of blocks.slice(i+1)){
      const b=other.getBoundingClientRect()
      if(a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom)issues.push([node.className,other.className])
     }
    }
    for(const el of document.querySelectorAll('.watchDeck,.watchDeck button,#autoPanel button,#tempoToggle,#soundToggle')){
     const r=el.getBoundingClientRect()
     if(!r.width)continue
     if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1||
       (el.tagName==='BUTTON'&&!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))))issues.push(el.id||el.outerHTML.slice(0,100))
    }
    return issues
   })
   assert.deepEqual(bad,[],tag+' '+width+' '+JSON.stringify(bad))
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:path.join(__dirname,'watch-'+tag+'-'+width+'.jpg'),quality:92})
  }
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0));s.eventSeed=1;hud()
   if(!perform('wood',0))throw Error('Wood trip did not begin')
   document.getElementById('pauseWatch').click()
  })
  const start=await p.evaluate(()=>[Journey.current.action,Journey.current.progress,CampClock.minutes(s),s.wood])
  assert.equal(start[0],'wood')
  assert.equal(await p.locator('.watchOrder').count(),0)
  assert.equal(await p.locator('.watchDeck #cutBar').count(),0)
  for(const [w,h] of [[320,568],[568,320],[844,390],[1180,720],[390,844]])await fit(w,h,'single')
  const fullBar=async()=>{
   await p.evaluate(()=>{
    s.shortcuts=['drink','wash','rest','cook:0','wood:0'];s.hobby='fish'
    ShortcutsUI.render()
   })
   assert.equal(await p.locator('.watchDeck #cutBar .cut').count(),6)
   assert.equal(await p.locator('.watchDeck #cutBar .ofHobby').count(),1)
  }
  await fullBar()
  for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]])await fit(w,h,'shortcuts')
  await tap('.watchDeck #cutBar [data-cut="wood:0"]')
  await count(1)
  assert.equal(await p.locator('.watchDeck #cutBar [data-cut="wood:0"] em').textContent(),'1')
  await tap('.watchOrder:first-child button:last-child')
  assert.equal(await p.locator('.watchDeck #cutBar em').count(),0)
  await p.evaluate(()=>{s.shortcuts=[];delete s.hobby;ShortcutsUI.render()})
  assert.equal(await p.locator('.watchDeck #cutBar').count(),0)
  await tap('#queueNext')
  await tap('[data-plan=plus][data-index="0"]')
  await tap('[data-plan=plus][data-index="2"]')
  assert.equal(await p.locator('#choices .job').count(),0)
  await tap('[data-plan=done]')
  await count(2)
  await fit(390,844,'queued')
  await tap('.watchOrder:first-child button:first-child')
  assert.equal(await p.locator('#choices .job').count(),2)
  assert.equal(await p.locator('#choices [data-plan=plus]').count(),0)
  await tap('[data-plan=up][data-index="1"]')
  await tap('[data-plan=done]')
  assert.equal(await p.locator('.watchOrder:first-child svg').first().getAttribute('data-icon'),'stone')
  await tap('.watchOrder:first-child button:last-child')
  await count(1)
  assert.deepEqual(await p.evaluate(()=>[Journey.current.action,Journey.current.progress,CampClock.minutes(s),s.wood]),start)
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>Journey.current?.action==='mixed')
  await p.evaluate(()=>{
   document.getElementById('pauseWatch').click()
   Planner.change([['rest',0],['rest',0],['get',0],['fetch',0]])
  })
  await count(4)
  assert.equal(await p.locator('.watchDeck #cutBar').count(),0)
  assert.deepEqual(await p.locator('.watchOrder button:first-child svg').evaluateAll(list=>list.map(s=>s.dataset.icon)),['chair','chair','berry'])
  for(const [w,h] of [[390,844],[320,568],[568,320],[844,390],[1180,720]])await fit(w,h,'orders')
  await fullBar()
  for(const [w,h] of [[320,568],[568,320],[375,667],[667,375]])await fit(w,h,'shortcuts-orders')
  await fit(390,844,'insets',[49,0,34,0])
  await fit(844,390,'insets',[0,47,21,47])
  await p.evaluate(()=>{
   for(const key of ['top','right','bottom','left','width','height'])document.body.style.removeProperty('--safe-'+key)
  })
  for(const locale of ['en','zh','ko','th','pt','ja']){
   await p.evaluate(l=>YaeiLocale.change(l),locale)
   assert.equal(await p.locator('#queueNext span').textContent()==='次の予約',locale==='ja')
   await fit(375,667,locale)
  }
  await tap('#autoStatus button:not(.echoPlan)')
  assert.equal(await p.evaluate(()=>Planner.running),false)
  await tap('#queueNext')
  await tap('#planner [data-plan=review]')
  assert.equal(await p.locator('#choices .job').count(),4)
  await tap('[data-plan=clear]')
  await tap('[data-plan=done]')
  assert.equal(await p.locator('.watchOrder').count(),0)
  assert.equal(await p.locator('#queueNext').textContent(),'次を予約')
  await require('./finish-watch.cjs')(p)
  assert.equal(await p.locator('#watchBar').count(),0)
  assert.deepEqual(errors,[])
  console.log('WebKit: current trip, live reservation, 5 shortcuts + hobby, reorder, duplicate jobs, interrupt, clear, 6 languages and portrait/landscape controls passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
