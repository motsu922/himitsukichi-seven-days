const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:840},hasTouch:true}),errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
  })
  await page.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await page.evaluate(()=>{
   Field.configure(8154)
   begin(false,Field.closestSpots(0,Field.survey(0,212,114)))
  })
  const tap=sel=>page.locator(sel).tap()
  const launch=async()=>{await tap('[data-group="collect"]');await tap('#campShelf [data-a="gatherMap"]')}
  const capture=async name=>{
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   assert(await page.locator('#gatherPanel').evaluate(el=>el.hidden||el.clientWidth+1>=el.scrollWidth))
   await page.screenshot({path:'dev/'+name+'.jpg',quality:92})
  }
  await launch()
  assert.equal(await page.locator('#mapMarkers [data-ground]').count(),18)
  assert.equal(await page.locator('#mapMarkers [data-ground]:visible').count(),3)
  for(let k=0;k<6;k++){
   await tap('[data-kind="'+k+'"]')
   assert.equal(await page.locator('[data-ground="'+k+'"]:visible').count(),3)
  }
  await tap('[data-kind="2"]')
  await tap('[data-choice="1"]')
  assert(await page.locator('#goGround').isDisabled())
  assert.equal(await page.locator('#goGround').innerText(),'要ボート')
  await tap('[data-ground="2"][data-spot="2"]')
  assert.equal(await page.locator('[data-choice="2"]').getAttribute('aria-pressed'),'true')
  await capture('gather-map')
  await tap('#setGround')
  assert.deepEqual(await page.evaluate(()=>[s.site.picks[2],s.site.dist[2],s.turn]),[2,359,0])
  await page.reload()
  await page.locator('body.play #campDock').waitFor()
  assert.deepEqual(await page.evaluate(()=>[s.site.picks[2],s.site.dist[2],s.turn]),[2,359,0])
  await page.setViewportSize({width:390,height:844})
  await tap('[data-group="collect"]');await tap('#campShelf [data-a="getMenu"]')
  await tap('#modal [data-a=gatherMap]')
  await capture('gather-map-mobile')
  await tap('#closeGather')
  assert.equal(await page.locator('#mapMarkers [data-ground]:visible').count(),18)
  await capture('gather-overview')
  await tap('#showGather')
  await tap('[data-kind="2"]')
  await tap('[data-choice="0"]')
  await tap('#goGround')
  await page.locator('#watchBar').waitFor()
  await page.waitForFunction(()=>document.querySelector('#phase')?.textContent.includes('木の実の茂み'))
  // This short walk advances the clock within the morning. A new
  // camper gets one portion of berries before gaining gathering skill.
  const result=await page.evaluate(()=>[s.turn,s.site.picks[2],s.food[0],s.traffic.get0,Game.clockText(s)])
  assert.deepEqual(result.slice(0,4),[0,0,1,1])
  assert(result[4]>'06:00'&&result[4]<'12:00',result[4])
  await require('./finish-watch.cjs')(page)
  assert.deepEqual(errors,[])
  console.log('18 markers, six tabs, boat check, saved destination, phone and desktop maps, walking to selected berries OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
