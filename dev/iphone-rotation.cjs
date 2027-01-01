// Run after node dev/ios.cjs with Playwright WebKit installed.
'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {webkit}=require('playwright-core')
const root=path.resolve(__dirname,'../ios/YAEI/Game')
const portrait={width:390,height:751},landscape={width:750,height:369}
;(async()=>{
 const browser=await webkit.launch({headless:true})
 try{
  const p=await browser.newPage({viewport:portrait,deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ja-JP'})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [key,val] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(key,val)
  })
  await p.goto('https://yaei.invalid/index.html')
  assert(await p.locator('html[data-native-viewport]').count())
  await p.locator('#playerName').fill('ナツ')
  const probe=async(label,size,ultra=false)=>{
   await p.setViewportSize(size)
   await p.evaluate(()=>window.dispatchEvent(new Event('yaeiviewport')))
   await p.waitForFunction(({width,height,ultra})=>{
    const c=document.getElementById('scene'),d=Math.min(ultra?3:2.25,Math.sqrt((ultra?2800000:1800000)/(width*height)),2560/Math.max(width,height))
    return c.clientWidth===width&&c.clientHeight===height&&Math.abs(c.width-width*d)<1.01&&Math.abs(c.height-height*d)<1.01
   },{...size,ultra},{timeout:20000})
   const sample=await p.evaluate(()=>{
    const c=document.getElementById('scene')
    return {width:c.width,height:c.height,scale:visualViewport.scale,cam:window.rig?.cam.aspect,game:!window.rig||window.sessionState===s}
   })
   assert(Math.abs(sample.scale-1)<.001)
   assert(sample.game,'lost camp on rotation')
   if(sample.cam)assert(Math.abs(sample.cam-size.width/size.height)<.0001)
   console.log(label,sample.width+'x'+sample.height)
   if(process.env.YAEI_CAPTURE)await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:path.join(__dirname,'iphone-'+label+'.png'),scale:'css'})
  }
  await probe('title',portrait)
  await probe('title-wide',landscape)
  await p.locator('#wardrobe [data-a=go]').tap()
  await probe('country',portrait)
  await p.locator('.biomes [data-i="0"]').tap()
  await p.uncheck('#publicStart')
  await p.locator('[data-a=starterFind]').tap()
  await p.locator('#packFind [data-find=radio]').tap()
  await probe('find-wide',landscape)
  await p.locator('#packFind .pfTake').tap()
  await probe('country-return',portrait)
  assert.equal(await p.locator('[data-a=starterFind]').getAttribute('data-choice'),'radio')
  await p.locator('.pack [data-a=go]').tap()
  await p.waitForSelector('.mapView')
  await probe('map',portrait)
  await probe('map-wide',landscape)
  await p.locator('#mapBack').tap()
  await p.waitForSelector('.biomes')
  assert.equal(await p.locator('.editCamper b').textContent(),'ナツ')
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0);closeMenu()
   window.sessionState=s
   const postcard=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=postcard}
  })
  await probe('play',portrait)
  await probe('play-wide',landscape)
  await p.evaluate(()=>world.quality(true))
  await probe('ultra-wide',landscape,true)
  await probe('ultra',{width:430,height:840},true)
  await p.evaluate(()=>world.quality(false))
  await probe('return',portrait)
  await p.locator('#campDock [data-a=planner]').tap()
  await p.locator('#choices [data-plan=plus][data-index="0"]').tap()
  const run=p.locator('#planner [data-plan=run]:enabled')
  await run.waitFor()
  await probe('queue',{width:667,height:375})
  await probe('queue-portrait',portrait)
  await probe('queue-wide',landscape)
  assert(await run.evaluate(el=>{
   const {x,y,width,height}=el.getBoundingClientRect()
   return el.contains(document.elementFromPoint(x+width/2,y+height/2))
  }))
  await p.evaluate(()=>Tempo.set(1))
  await run.tap()
  await p.waitForSelector('#watchBar')
  // Performing an action replaces the state with its updated copy.
  await p.evaluate(()=>{window.sessionState=s;window.job=Journey.current;Tempo.set(0)})
  await probe('working',portrait)
  await probe('working-wide',{width:812,height:410})
  await probe('working-return',portrait)
  assert(await p.evaluate(()=>!!window.job&&window.job===Journey.current))
  for(const id of ['hikeView','speedWatch','echoWatch','pauseWatch']){
   assert(await p.locator('#fieldControls #'+id).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.width>0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }),id+' must stay tappable after rotation')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
