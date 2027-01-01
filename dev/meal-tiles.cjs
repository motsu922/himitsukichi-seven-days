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
   s.prepared=[62,56,27,1,5].map(id=>({id,gain:34,cookedAt:CampClock.minutes(s)}))
   s.full=38;hud();show('cookMenu')
  })
  await tap('#modal [data-tab=eat]')
  for(const [width,height] of [[390,844],[320,600],[568,320],[844,390]]){
   await p.setViewportSize({width,height})
   await shot('eat'+width)
  }
  await p.setViewportSize({width:390,height:844});await close()
  await p.evaluate(()=>Planner.open({tab:1}))
  await shot('eatPlan')
  await close()

  await p.evaluate(()=>{
   const pick=world.buildView.pick
   world.buildView.pick=()=>Layout.initial(s).findIndex(piece=>piece.type==='table')
   try{
    for(const type of ['pointerdown','pointerup'])document.querySelector('#scene').dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerId:1,pointerType:'touch',clientX:186,clientY:395,button:0}))
   }finally{world.buildView.pick=pick}
  })
  await p.waitForSelector('#lifeCard .touchTile[data-job=eat]')
  for(const [width,height] of [[390,844],[320,640],[568,320]]){
   await p.setViewportSize({width,height})
   await shot('table'+width)
   const gaps=await p.locator('#lifeCard .touchTile[data-job=eat]').evaluateAll(tiles=>tiles.map(tile=>{
    const pic=tile.querySelector('.mealPhoto,svg'),label=tile.querySelector('b')
    return label.getBoundingClientRect().top-pic.getBoundingClientRect().bottom
   }))
   assert(gaps.length>3&&gaps.every(v=>v>=4),width+'px: '+gaps.join(', '))
   assert(await p.locator('#lifeCard .touchTile[data-job=eat] b').evaluateAll(els=>els.every(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)))
  }
  await p.evaluate(()=>Life.close())
  assert.deepEqual(errors,[])
  console.log('Meal names fit below each dish on the table in portrait and landscape.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
