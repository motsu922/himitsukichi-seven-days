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
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/157-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   Object.assign(s,{woodVersion:2,lumber:176,plantRope:30,weave:16,cloth:5,staves:3,iron:5,tentAt:-1,layout:[]})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  await p.evaluate(()=>MakeMenu.open({tab:'furniture',pick:''}))
  await p.waitForSelector('.makeSeries')
  const ids=await p.evaluate(()=>Array.from(document.querySelectorAll('.makeCard[data-set]'),b=>b.dataset.kind))
  assert.equal(new Set(ids).size,9)
  for(const key of ['lodge','lake','astro']){
   await tap('[data-make=series][data-kind='+key+']')
   const order=await p.evaluate(()=>Array.from(document.querySelectorAll('.makeCard'),b=>Layout.materialCost(b.dataset.kind,s)))
   assert.equal(order.length,3)
   assert.deepEqual(order,[...order].sort((a,b)=>a-b))
   const [,...parts]=await p.evaluate(k=>Layout.themes[k],key)
   const apply=async (n,far=false)=>p.evaluate(({key,n,far})=>{
    const positions=[[-1,0],[-1,1.75],[far?6:1.25,1]]
    s.layout=Layout.initial({...s,layout:Layout.themes[key].slice(1,n+1).map((type,j)=>({type,x:positions[j][0],z:positions[j][1],r:0}))})
    show('makeMenu',true)
    return Game.furnitureSet(s,key).count
   },{key,n,far})
   assert.equal(await apply(2),2)
   assert.equal(await apply(3,true),2)
   assert.equal(await apply(3),3)
   assert.match(await p.locator('.setGuide').innerText(),/3\/3/)
   await tap('.makeCard[data-kind='+parts[0]+']')
   assert.match(await p.locator('.makeFoot').innerText(),/体力＋.*満足度＋/)
   await shot(key)
   for(const type of parts.slice(1)){
    await tap('.makeCard[data-kind='+type+']')
    assert.match(await p.locator('.makeFoot p').first().innerText(),/[＋−]\d|\d時間帯/)
   }
  }
  await tap('[data-make=series][data-kind=lake]')
  await tap('.makeCard[data-kind=lakeChair]')
  await p.setViewportSize({width:844,height:390})
  await shot('horizontal')
  await p.setViewportSize({width:390,height:844})
  await close()
  await p.evaluate(()=>{
   Object.assign(s,{layout:[],turn:40,clockMinutes:0,stress:75,hp:35,heat:true,full:100,hydration:99})
   s.layout=Layout.initial({...s,layout:[{type:'stool',x:2,z:-2,r:0},{type:'lodgeSettle',x:-2,z:2,r:0}]})
   hud()
  })
  const game=await p.evaluate(()=>{
   const seat=t=>s.layout.findIndex(p=>p.type===t)
   const checks=['stool','lodgeSettle'].map(t=>{
    const k=seat(t),p=s.layout[k],bonus=Game.restBenefit(s,'rest',k)
    const ent=TouchMenu.sections(s,p,k,false).parts.flatMap(t=>t.list||[]).find(e=>e.jobs?.[0][0]==='rest')
    const tile=TouchMenu.tile(ent,s,{target:k}),delta=Game.estimate(s,'rest',0,false,k)
    return [k,bonus.piece?.type,delta.hp,tile.textContent]
   })
   return checks
  })
  assert.deepEqual(game.map(c=>c[1]),['stool','lodgeSettle'])
  assert.equal(game[1][2]-game[0][2],11)
  assert.notEqual(game[1][3],game[0][3])
  const ok=await p.evaluate(k=>perform('rest',0,false,k),game[0][0])
  assert(ok)
  await p.waitForSelector('#watchBar.following')
  const name=await p.evaluate(()=>s.log[0])
  assert.match(name,/丸椅子/)
  assert.deepEqual(errors,[])
  console.log('Three themed catalogues, placement, previews and selected chair OK',game)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
