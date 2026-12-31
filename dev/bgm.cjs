'use strict'
// Background music starts on an action, fades in, holds while paused or muted,
// skips a missing track and keeps the on/off and volume choice.
// Serve the repository first: npx http-server -p 8000 -a 127.0.0.1 -c-1
// The night track is withheld to check the fallback (service worker blocked so the route sees it).
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,executablePath:process.env.CHROMIUM_PATH||undefined,
  headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'}),errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.route('**/assets/bgm-night.mp3',route=>route.fulfill({status:404,body:''}))
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.echoShare','0')
   // A busy scene can delay the next animation frame well after the source
   // has started. Measure from the audio clock, not from the next UI poll.
   const play=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    if(!this.loop&&this.buffer?.duration>60)window.songStart=args[0]??this.context.currentTime
    return play.apply(this,args)
   }
   // Passively sample the actual output to the speakers, after each gain.
   // Keep the native graph, decoder and audio clock intact.
   const meters=new Map(),connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(to,...args){
    const result=connect.call(this,to,...args)
    if(to instanceof AudioDestinationNode){
     // A meter per voice would retain the last click when it disconnects.
     if(!meters.has(this.context)){
      const meter=this.context.createAnalyser()
      meter.fftSize=8192
      meters.set(this.context,[meter,new Float32Array(meter.fftSize)])
     }
     const [meter]=meters.get(this.context)
     connect.call(this,meter)
    }
    return result
   }
   window.outputPeak=()=>{
    let peak=0
    for(const [meter,buf] of meters.values()){
     if(meter.context!==forestContext)continue
     meter.getFloatTimeDomainData(buf)
     for(const sample of buf)peak=Math.max(peak,Math.abs(sample))
    }
    return peak
   }
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:8000/')
  const tap=sel=>page.locator(sel).tap()
  const state=()=>page.evaluate(()=>CampBGM.state)
  const until=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000,polling:70})
  // Before the first render quantum, gain.value can still report the node's
  // default value. Wait for actual audio processing before sampling the ramp.
  const audibleStart=()=>until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing&&forestContext.currentTime-songStart>=.05)
  // A tap unlocks audio, but selecting a country must leave the forest silent.
  assert.equal(await page.evaluate(()=>muted),false)
  assert.equal(await page.locator('#soundToggle').getAttribute('aria-pressed'),'true')
  await tap('#wardrobe [data-save]')
  await page.uncheck('#publicStart')
  await tap('.biomes [data-i="0"]')
  await until(()=>forestContext?.state==='running')
  await page.waitForTimeout(800)
  assert(await page.evaluate(()=>outputPeak()<1e-5),'Unexpected sound on the title screen')
  assert.equal((await state()).phase,'wait')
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

  // Pitching the first tent brings up the forest only.
  await until(()=>outputPeak()>1e-5)
  let st=await state()
  assert.equal(st.phase,'wait')
  assert.equal(st.due,0)
  await tap('#tempoToggle')
  await page.locator('#bgmControls').waitFor()
  assert.equal(await page.locator('[data-bgm=on]').getAttribute('aria-checked'),'true')
  assert.equal(await page.locator('[data-level=music]').inputValue(),'70')
  assert.equal(await page.locator('[data-level=sfx]').inputValue(),'100')
  await page.screenshot({path:'dev/bgm-panel.jpg',quality:85})
  await tap('[data-tempo-close]')

  // Silence the effects so only real, decoded music can reach the meters.
  // A ready timer alone must never start the music.
  await page.evaluate(()=>{Tempo.set(1);CampBGM.setEffects(0);CampBGM.schedule(0)})
  await page.waitForTimeout(2200)
  assert.equal((await state()).phase,'wait','idle time started the first track')
  assert(await page.evaluate(()=>outputPeak()<1e-5),'The effects slider did not silence the forest')
  assert(await page.evaluate(()=>{s.eventSeed=1;return perform('fetch',0)}),'Water collection failed')
  await audibleStart()
  st=await state()
  assert.equal(st.current,'day')
  const peak=.42*.7**1.5
  assert(st.gain<peak*.15,'music started too loud '+st.gain)
  await page.waitForTimeout(1500)
  const rising=(await state()).gain
  assert(rising>st.gain&&rising<peak*.35,'fading in '+rising)
  await until(()=>outputPeak()>1e-5)
  await finish(page,true)

  // A paused game holds the tune silently, and resumes it.
  await page.evaluate(()=>Tempo.set(0))
  await until(()=>CampBGM.state.phase==='held'&&!CampBGM.state.playing)
  await until(()=>outputPeak()<1e-5)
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
  await until(()=>Math.abs(CampBGM.output(forestContext).gain.value-.3)<.01)
  await tap('[data-bgm=now]')
  await audibleStart()
  const started=await page.evaluate(()=>window.songStart)
  await until(target=>Math.abs(CampBGM.state.gain-target)<.005,.42*.4**1.5)
  const seconds=await page.evaluate(()=>forestContext.currentTime)-started
  assert(seconds>13,'The 15-second fade finished after '+seconds+'s')
  console.log('Music reached within 0.005 of target after '+seconds.toFixed(2)+' s')
  await tap('[data-tempo-close]')

  // During the gap, an action alone is not enough. Once ready, the next
  // action tries the night tune and falls back within that same action.
  await page.evaluate(()=>{CampBGM.press({dataset:{bgm:'on'}});CampBGM.press({dataset:{bgm:'on'}})})
  await until(()=>CampBGM.state.phase==='wait')
  assert(await page.evaluate(()=>perform('rest',0)))
  await finish(page,true)
  assert.equal((await state()).phase,'wait','action ignored the quiet interval')
  await page.evaluate(()=>{s.turn=Math.floor(s.turn/4)*4+3;s.water=1;s.hydration=45;CampBGM.schedule(0)})
  await page.waitForTimeout(2200)
  assert.equal((await state()).phase,'wait','idle time started the next track')
  assert(await page.evaluate(()=>perform('drink',0)))
  await until(()=>CampBGM.state.missing.includes('night'))
  await until(()=>CampBGM.state.phase==='play'&&CampBGM.state.playing)
  assert.equal((await state()).current,'stroll')
  await finish(page,true)

  // Near the end the tune fades out and the forest is alone again.
  await page.evaluate(()=>CampBGM.seek(194))
  await until(()=>CampBGM.state.phase==='fade')
  await until(()=>CampBGM.state.phase==='wait')
  st=await state()
  assert(st.due>=420&&st.due<=780,'gap '+st.due)

  // The speaker choice is kept across a reload.
  await page.evaluate(()=>setCampMuted(true))
  await page.reload()
  await page.locator('#soundToggle').waitFor()
  assert.equal(await page.evaluate(()=>muted),true)
  assert.equal(await page.evaluate(()=>CampBGM.sfx),.3)

  assert.deepEqual(errors,[])
  console.log('Silent title, forest, action-triggered BGM, audio samples, pause, mute, volume, cooldown and fallback passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
