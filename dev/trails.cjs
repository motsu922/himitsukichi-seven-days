const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1136,height:730}}),errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.setDefaultTimeout(35000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=async what=>p.locator(what).first().click()
  const action=async a=>{
   await require('./nav.cjs')(p,a)
   await click('[data-a="'+a+'"]:visible')
  }
  const snap=async what=>p.screenshot({path:'dev/'+what+'.jpg',quality:87})
  await p.evaluate(()=>{
   const real=Expedition
   Expedition=(w,...args)=>{
    window.w=w;window.stage=real(w,...args)
    const f=stage.frame
    stage.frame=t=>f(window.clockTime??t)
    return stage
   }
   begin(false,Field.survey(0,210,0));s.eventSeed=1;s.wood=500;s.bag.push(9);s.full=100;hud()
  })
  await action('getMenu')
  await click('[data-a=seasonGuide]');await snap('calendar')
  await click('#modal [data-a=getMenu]')
  await click('[data-a=forage][data-i="7"]')
  const seek=async t=>{
   await p.evaluate(t=>{window.clockTime=t===0?stage.duration/2:t<0?stage.duration+t:t;stage.dirty=true},t)
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   return p.evaluate(()=>[document.querySelector('#phase').textContent,stage.duration,s.hp,s.traffic.forage7,s.food[7]])
  }
  await click('#pauseWatch')
  const out=await seek(4),pick=await seek(0)
  await snap('spring')
  assert.match(out[0],/こごみへ/);assert.match(pick[0],/こごみを採る/)
  assert.match((await seek(-4))[0],/基地へ戻る/)
  assert.equal(out[3],1);assert(out[4]>0)
  await require('./finish-watch.cjs')(p)
  await action('roads')
  await click('[data-level="1"]');await click('[data-level="2"]')
  await snap('roads')
  await click('#roads .circle')
  await require('./finish-watch.cjs').install(p)
  assert(await p.evaluate(()=>w.geo.campRoads?.geometry.attributes.position.count>40))
  const noRail=await p.evaluate(()=>{
   const comparison=structuredClone(s)
   comparison.roads.forage7.level=1
   if(!Game.act(comparison,'forage',7))throw Error('Expected a valid second trip')
   window.clockTime=0;s.queue=[['forage',7]];Planner.open()
   return comparison.hp
  })
  await click('[data-plan=run]');await click('#pauseWatch')
  const fast=await seek(4);await snap('rail')
  assert(fast[1]<out[1]);assert(fast[2]>noRail);assert.equal(fast[3],2)
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>!Planner.running)
  await p.evaluate(()=>{s.turn=0;window.clockTime=0;hud()})
  await action('farmMenu');await click('[data-farm=till]')
  await seek(0);await snap('tilling')
  await require('./finish-watch.cjs')(p)
  const seed=await p.evaluate(()=>s.blessing)
  await action('farmMenu');await click('[data-farm="sow:0:'+seed+'"]')
  assert.match((await seek(0))[0],/植え/)
  await require('./finish-watch.cjs')(p)
  await p.evaluate(()=>{s.raw=5;s.turn=0;hud()})
  await action('farmMenu');await click('[data-farm="water:0"]')
  assert.match((await seek(0))[0],/水やり/)
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(async()=>{
   const link=await Visits.shareLink(s)
   const visitor=await VisitCode.decode(new URL(link).hash)
   return [visitor.layout.find(b=>b.type==='farm').crop,visitor.layout.find(b=>b.type==='farm').wet,s.raw]
  }),[seed,true,4])
  await p.evaluate(()=>{
   // Day one's dry morning gives three worms and a successful second-slot cast.
   s.turn=0;s.eventSeed=8;s.worms=0;hud()
   perform('worms',0);finishWatch();perform('get',2);finishWatch()
  })
  assert(await p.evaluate(()=>s.worms===3-s.lastAttempt.casts.length&&s.lastAttempt.success&&s.fishCount===1&&s.food[4]===s.lastAttempt.caught&&s.food[4]>=1&&s.food[4]<=3))
  await action('journal');await click('#modal [data-a=fishBook]')
  assert.equal(await p.locator('[data-species]').count(),15)
  await snap('fishbook')
  await click('#fishBook [data-water="0"]')
  assert.equal(await p.locator('[data-species]').count(),60)
  await click('#fishBook .circle');await action('map');await p.waitForSelector('#mapMarkers .seasonPin')
  assert.deepEqual(errors,[])
  console.log('Wild food, manual / queued round trips, faster walking, rail mesh, fishing and habitat markers passed',out,fast)
 }finally{await b.close()}
})()
