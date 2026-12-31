const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {finishTent}=require('./site.cjs')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(33000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).first().click()
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:88})
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.wood=35;s.stone=4;s.stones=[1,2,3,4];s.serial=5
   s.layout=[{type:'table',x:6,z:0,r:0}];s.woodVersion=1;s.bag.push(9);s.food[1]=2
   s.raw=6;s.queue=[['rest',0]];save();hud()
  })
  const book=async()=>{await click('[data-group=build]');await click('[data-a=spots]')}
  const toggleTent=async()=>{await require('./nav.cjs')(p,'toggleTent');await click('[data-a=toggleTent]');await finishTent(p)}
  await toggleTent()
  assert(await p.evaluate(()=>s.tentAt===-1&&!Game.hasTent(s)))
  await book()
  assert((await p.locator('.spotRow').innerText()).includes('メインスポット'))
  await click('[data-add-spot]')
  assert.equal(await p.locator('#fieldSeed').count(),0)
  await snap('main-marker')
  const a=await p.locator('#loftZone').boundingBox()
  await p.mouse.click(a.x+a.width*.42,a.y+a.height*.49)
  await click('#landHere')
  await p.waitForSelector('#watchBar')
  await p.waitForFunction(()=>document.querySelector('#phase').textContent.includes('サブスポット'))
  await snap('walking-to-spot')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.spotId,s.spots.length,s.site.seed,s.layout?.length||0,s.built.length,s.raw,s.wood,s.food[1],s.queue.length]),[1,2,324916,0,0,0,35,2,0])
  await toggleTent()
  assert(await p.evaluate(()=>s.tentAt===1&&Game.hasTent(s)))
  await p.evaluate(()=>{
   s.layout=[{type:'plant',x:-1,z:2,r:1}]
   s.woodVersion=1;s.wood-=1;s.stone=2;s.stones=[1,2];s.pit=[3,4]
   save();hud()
  })
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  await p.setViewportSize({width:390,height:844})
  assert.deepEqual(await p.evaluate(()=>[s.spotId,s.site.seed,Game.hasTent(s),s.layout[0].type,s.pit]),[1,324916,true,'plant',[3,4]])
  await click('.spotStatus');await snap('spot-book')
  assert.equal(await p.locator('.spotRow').count(),2)
  assert.equal(await p.locator('.spotRow[aria-current] b').innerText(),'サブスポット 1')
  await click('[data-travel="0"]')
  await p.waitForSelector('#watchBar')
  // Crossing to a nearby site can take less than a full weather period.
  const trip=await p.evaluate(()=>{
   const from=Journey.current.before
   const distance=Spots.distance(from,s.site)
   return [CampClock.minutes(s)-CampClock.minutes(from),Game.workMinutes(from,'relocate',distance,true)]
  })
  assert(trip[0]>0&&trip[0]===trip[1],JSON.stringify(trip))
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>!Game.hasTent(s)&&s.tentAt===1&&Layout.toggleTent(s).includes('先に')))
  const state=await p.evaluate(()=>[s.spotId,s.site.x,s.layout.find(f=>f.type==='table')?.type,s.wood,s.raw,s.spots[1].layout[0].type,s.spots[1].pit,s.queue[0][0]])
  assert.deepEqual(state,[0,210,'table',34,6,'plant',[3,4],'rest'])
  assert(await p.evaluate(()=>Spots.error({...s,bag:[]},Field.survey(0,-400,0),true).includes('ボート')))
  await click('[data-a=map]');await snap('two-spots')
  assert.equal(await p.locator('#mapMarkers .spotMarker').count(),2)
  await click('#manageSpots')
  await p.waitForSelector('#spotBook')
  assert.deepEqual(errors,[])
  console.log('Main, sub, inventory, station isolation, boat rule, map, trip and save restoration passed')
 }finally{await b.close()}
})()
