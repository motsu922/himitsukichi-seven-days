// Run after dev/ios.cjs. Replay the same foreground and interruption signals
// as GameController, using the real bundled WAV and MP3, without networking.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../ios/YAEI/Game')
;(async()=>{
 const browser=await chromium.launch({
  channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[],requests=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   if(/\.(wav|mp3)$/.test(file))requests.push(u.pathname)
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.echoShare','0')
   window.nativeAudio=(inactive,interrupted,resume)=>{
    window.yaeiInactive=inactive;window.yaeiAudioInterrupted=interrupted
    dispatchEvent(new CustomEvent('yaeiaudiochange',{detail:{resume}}))
   }
   window.loops=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop&&this.buffer.duration>6)loops.push(this.buffer.duration)
    return start.apply(this,args)
   }
  })
  await page.goto('https://yaei.invalid/index.html')
  await page.waitForSelector('html[data-native-viewport] [data-a=go]')
  await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   Object.assign(s,{heat:true,eventSeed:1,water:3,hydration:50})
   save()
  })
  await page.reload()
  await page.waitForSelector('body.play #soundToggle')
  const tap=()=>page.locator('#tempoToggle').tap()
  await tap()
  await page.waitForFunction(()=>forestContext?.state==='running')
  assert(await page.evaluate(()=>!CampBGM.entered&&CampBGM.state.ambience===0&&!CampBGM.state.playing))
  assert(!requests.some(v=>/fire\.wav|\.mp3/.test(v)),'Cold restore triggered sound')
  await page.locator('[data-tempo-close]').tap()
  await page.evaluate(()=>{
   s.heat=true;s.water=3;s.hydration=50
   Planner.change([['drink',0]]);Planner.run()
  })
  const ready=()=>page.waitForFunction(()=>CampBGM.state.playing&&CampBGM.state.gain>0&&CampBGM.state.ambience>0)
  await ready()
  await page.waitForFunction(()=>loops.length>0)
  assert(requests.some(v=>v.endsWith('fire.wav')))
  const pause=()=>page.waitForFunction(()=>forestContext.state==='suspended'&&!CampBGM.state.playing)
  const signal=(...args)=>page.evaluate(a=>nativeAudio(...a),args)
  const soft=async()=>{
   await ready()
   assert(await page.evaluate(()=>CampBGM.state.gain<.05&&CampBGM.state.ambience<.6),'Abrupt restart')
  }
  await signal(true,false,true);await pause()
  await signal(false,false,true);await soft()
  await signal(false,true,true);await pause()
  await signal(false,false,true);await soft()
  await signal(false,false,false);await pause()
  await signal(false,false,true)
  await page.waitForTimeout(1200)
  assert(await page.evaluate(()=>CampBGM.blocked()&&!CampBGM.state.playing))
  await page.touchscreen.tap(200,330)
  await soft()
  assert.equal(requests.filter(v=>v.endsWith('.mp3')).length,1)
  await page.evaluate(()=>setCampMuted(true))
  await signal(true,false,true);await signal(false,false,true)
  await pause()
  assert(await page.evaluate(()=>muted&&localStorage.getItem('yaei.muted')==='true'))
  assert.deepEqual(errors,[])
  console.log('Cold save, queued action, fire loop, soft foreground, interruption, tap to resume, mute passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
