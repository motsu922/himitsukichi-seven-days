'use strict'
// Background music: waits, fades in once, holds while paused or muted, skips
// a missing track and keeps the on/off and volume choice. The three tracks
// Serve the repository with byte ranges first: npx http-server -p 8000 -a 127.0.0.1 -c-1
// The night track is withheld to check the fallback (service worker blocked so the route sees it).
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,executablePath:process.env.CHROMIUM_PATH||undefined,
  headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}),errors=[]
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.route('**/assets/bgm-night.mp3',route=>route.fulfill({status:404,body:''}))
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:8000/')
  const tap=sel=>page.locator(sel).tap()
  const state=()=>page.evaluate(()=>CampBGM.state)
  const until=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000})
  // Sound starts on and begins with the first tap.
  assert.equal(await page.evaluate(()=>muted),false)
  assert.equal(await page.locator('#soundToggle').getAttribute('aria-pressed'),'true')
  await tap('.biomes [data-i="0"]')
  await until(()=>forestContext?.state==='running')
  await tap('[data-a=go]')
  await page.locator('#fieldSeed').fill('0')
  await tap('#applySeed')
  await until(()=>Field.seed===0)
  await tap('#easySite')
  await tap('#landHere')
  await page.locator('#watchBar').waitFor()
  await finish(page)
  if(await page.evaluate(()=>muted))await tap('#soundToggle')
  await until(()=>!muted&&forestContext.state==='running'&&document.body.classList.contains('play'))

  let st=await state()
  assert.equal(st.phase,'wait')
  assert(st.due>=150&&st.due<=300,'first entrance '+st.due)
  await tap('#tempoToggle')
  await page.locator('#bgmControls').waitFor()
  assert.equal(await page.locator('[data-bgm=on]').getAttribute('aria-checked'),'true')
  assert.equal(await page.locator('[data-level=music]').inputValue(),'70')
  assert.equal(await page.locator('[data-level=sfx]').inputValue(),'100')
  await page.screenshot({path:'dev/bgm-panel.jpg',quality:85})
  await tap('[data-tempo-close]')

  // Entrance by the clock, the bright tune in the morning, fading in.
  await page.evaluate(()=>{Tempo.set(1);CampBGM.schedule(1)})
  await until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing)
  st=await state()
  assert.equal(st.current,'day')
  await until(()=>CampBGM.state.gain>0)
  await page.waitForTimeout(1500)
  const rising=(await state()).gain
  assert(rising>0&&rising<.42*.7**1.5,'fading in '+rising)

  // A paused game holds the tune silently, and resumes it.
  await page.evaluate(()=>Tempo.set(0))
  await until(()=>CampBGM.state.phase==='held'&&!CampBGM.state.playing)
  await page.evaluate(()=>Tempo.set(1))
  await until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing)

  // Muting the game holds it too.
  await page.evaluate(()=>setCampMuted(true))
  await until(()=>CampBGM.state.phase==='held'&&!CampBGM.state.playing)
  await page.evaluate(()=>setCampMuted(false))
  await until(()=>CampBGM.state.phase==='play')

  // Off fades out and returns to waiting; the choice is kept.
  await tap('#tempoToggle')
  await tap('[data-bgm=on]')
  assert.equal(await page.locator('[data-bgm=on]').getAttribute('aria-checked'),'false')
  await until(()=>CampBGM.state.phase==='wait',null)
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('yaei.bgm'))).on,false)
  await page.evaluate(()=>CampBGM.schedule(0))
  await page.waitForTimeout(2500)
  assert.equal((await state()).phase,'wait','no music while off')
  await page.evaluate(()=>CampBGM.schedule(600))

  // Volume is kept, and Play now starts at once.
  await tap('[data-bgm=on]')
  await page.locator('[data-level=music]').fill('40')
  assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('yaei.bgm'))).volume,.4)
  // The effects level reaches the forest's own sounds, not the music.
  await page.locator('[data-level=sfx]').fill('30')
  assert.equal(await page.evaluate(()=>CampBGM.sfx),.3)
  await until(()=>Math.abs(forestContext.destination.gain.value-.3)<.01)
  await tap('[data-bgm=now]')
  await until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing)
  await until(target=>Math.abs(CampBGM.state.gain-target)<.005,.42*.4**1.5)
  await tap('[data-tempo-close]')

  // At night the mellow tune is chosen; when it is missing, the next one plays.
  await page.evaluate(()=>{CampBGM.press({dataset:{bgm:'on'}});CampBGM.press({dataset:{bgm:'on'}})})
  await until(()=>CampBGM.state.phase==='wait')
  await page.evaluate(()=>{s.turn=Math.floor(s.turn/4)*4+3;CampBGM.schedule(0)})
  await until(()=>CampBGM.state.missing.includes('night'))
  await page.evaluate(()=>CampBGM.schedule(0))
  await until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing)
  assert.equal((await state()).current,'stroll')

  // Near the end the tune fades out and the forest is alone again.
  await page.evaluate(()=>CampBGM.seek(194))
  await until(()=>CampBGM.state.phase==='fade')
  await until(()=>CampBGM.state.phase==='wait',null,)
  st=await state()
  assert(st.due>=420&&st.due<=780,'gap '+st.due)

  // The speaker choice is kept across a reload.
  await page.evaluate(()=>setCampMuted(true))
  await page.reload()
  await page.locator('#soundToggle').waitFor()
  assert.equal(await page.evaluate(()=>muted),true)
  assert.equal(await page.evaluate(()=>CampBGM.sfx),.3)

  assert.deepEqual(errors,[])
  console.log('BGM checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
