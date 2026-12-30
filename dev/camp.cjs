const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1180,height:744}}),errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.setDefaultTimeout(35000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=async what=>{
   const a=what.match(/^\[data-a=([A-Za-z]+)\]/)?.[1]
   if(a)await require('./nav.cjs')(p,a)
   await p.locator(what).first().click()
  }
  const snap=async what=>p.screenshot({path:'dev/'+what+'.jpg',quality:86})
  await click('[data-a=wardrobe]')
  await click('#wardrobe [data-gender="female"]')
  await click('#wardrobe [data-color="#315280"]');await snap('outfit')
  await click('#wardrobe [data-save]')
  assert.equal(await p.evaluate(()=>Wardrobe.load().gender),'female')
  assert.equal(await p.evaluate(()=>Wardrobe.load().jacket),'#315280')
  await p.evaluate(()=>{
   const real=Expedition
   Expedition=(w,...args)=>{
    window.w=w;window.stage=real(w,...args)
    const f=stage.frame
    stage.frame=t=>f(window.clockTime??t)
    return stage
   }
   begin(false,Field.survey(0,202,-76));s.wood=12;s.stone=2;s.stones=[1,2];s.serial=3
   s.built=[0,2];s.turn=3;s.water=2;hud()
   perform('heat',0)
  })
  await require('./finish-watch.cjs')(p)
  await click('[data-a=forecast],.forecast')
  assert.equal(await p.locator('.weatherStrip>div').count(),5)
  await click('#modal [data-a=close]')
  const before=await p.evaluate(()=>JSON.stringify(s))
  await click('[data-a=fireMenu]');await click('[data-a=fireside]')
  await p.waitForTimeout(2500);await click('[data-fire=cup]')
  await p.waitForTimeout(900);await snap('fireside')
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!document.body.classList.contains('fireside'))
  assert.equal(await p.evaluate(()=>JSON.stringify(s)),before)
  await p.evaluate(()=>{s.turn=0;s.eventSeed=1;s.heat=false;hud();perform('wood')})
  await click('#pauseWatch');await click('#hikeView')
  const seek=async t=>p.evaluate(async t=>{
   window.clockTime=t;stage.dirty=true
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   return [stage.throughEyes,w.actor.root.visible,w.cam.fov]
  },t)
  assert.deepEqual(await seek(2),[true,false,70]);await snap('hike')
  assert.deepEqual(await seek(9),[true,false,70])
  await click('#hikeView');assert.deepEqual(await seek(9),[false,true,44])
  await require('./finish-watch.cjs')(p)
  await p.setViewportSize({width:390,height:844})
  await click('[data-a=explore]')
  await click('#compass');await snap('directions')
  await click('#compassPanel [data-destination=worms]')
  await p.waitForSelector('#compass[data-destination=worms]')
  await snap('pointer')
  await click('#back')
  assert.deepEqual(errors,[])
  console.log('Outfit, weather, unhurried fireside, hiker camera, compass and return passed')
 }finally{await b.close()}
})()
