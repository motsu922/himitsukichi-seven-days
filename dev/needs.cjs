const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(40000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.eventSeed=1;watchOn=true;Tempo.set(1)
   const photos=CampPhotos
   let rig
   try{CampPhotos=env=>env;rig=world.postcard()}finally{CampPhotos=photos}
   const {actor,cam}=rig,pose=actor.pose
   window.setVitals=(full,hydration,phase)=>{
    window.sample={phase,frames:0,belly:false,wave:false,movement:0,held:false}
    Object.assign(s,{hp:90,stress:15,water:4,full,hydration})
    hud();world.region(null)
   }
   actor.pose=(t,o={})=>{
    pose(t,o)
    const a=window.sample
    if(!a)return
    a.frames++
    a.need=o.need||'';a.plead=!!o.plead
    if(!o.need)return
    if(o.need==='eat'&&o.leftHand){
     const [x,y,z,weight=1]=o.leftHand
     if(Math.abs(x)<.23&&y>.82&&y<1.34&&z>.08&&weight>.45)a.belly=true
    }
    // Measure the rendered hand in body coordinates, not just the animation flag.
    const hand=actor.right.position
    if(hand.y>1.38)a.wave=true
    if(!o.plead||o.need!=='eat'||a.phase!=='hungry')return
    a.start??=t
    if(hand.y>1.38){
     a.first??=hand.clone()
     a.movement=Math.max(a.movement,hand.distanceTo(a.first))
    }
    const {x,z}=actor.root.position
    a.facing=Math.cos(actor.root.rotation.y-Math.atan2(cam.position.x-x,cam.position.z-z))
    // Keep this frame while capturing the screenshot, even on slow software GPUs.
    if(t-a.start>1.35&&a.belly&&hand.y>1.38&&a.movement>.015&&a.facing>.9){
     a.held=true;world.region(()=>{})
    }
   }
   setVitals(30,90,'mild')
  })
  await p.mouse.move(570,360);await p.mouse.wheel(0,-650)
  const marker=p.locator('#thought')
  await p.waitForFunction(()=>sample.belly&&sample.need==='eat')
  await p.locator('#thought[data-condition=tired][data-need=eat]:not([data-plead])').waitFor()
  assert(await p.evaluate(()=>!sample.plead&&!sample.wave))
  await p.evaluate(()=>setVitals(10,90,'hungry'))
  await p.waitForFunction(()=>sample.held)
  const hunger=await p.evaluate(()=>sample)
  assert.equal(hunger.need,'eat')
  assert(hunger.belly&&hunger.plead&&hunger.wave&&hunger.facing>.9)
  assert(hunger.movement>.015,'the raised hand stayed still')
  await p.locator('#thought[data-condition=critical][data-need=eat][data-plead]').waitFor()
  await p.screenshot({path:'dev/plea.jpg',quality:94})
  await marker.click()
  await p.locator('#lifeCard').waitFor()
  assert(await p.locator('#lifeCard :is([data-job=get],[data-job=cook],[data-job=pack])').count()>0)
  await p.locator('#lifeCard .lifeClose').click()
  // An even stronger need takes priority while hunger is still critical.
  await p.evaluate(()=>setVitals(10,4,'thirsty'))
  await p.waitForFunction(()=>sample.need==='drink'&&sample.plead)
  await p.locator('#thought[data-condition=critical][data-need=drink][data-plead]').click()
  await p.locator('#lifeCard [data-job=drink]:enabled').waitFor()
  await p.locator('#lifeCard .lifeClose').click()
  await p.evaluate(()=>setVitals(90,90,'recovered'))
  await p.locator('#thought[data-condition=good]:not([data-plead])').waitFor()
  await p.waitForFunction(()=>sample.frames>2&&!sample.plead&&!['eat','drink'].includes(sample.need))
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.water,s.full,s.hydration]),[0,4,90,90])
  assert.deepEqual(errors,[])
  console.log('Needs OK: belly gesture, wave facing viewer, food and drink choices, recovery')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
