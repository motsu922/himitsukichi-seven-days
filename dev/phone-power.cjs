// Run after node dev/ios.cjs with Playwright WebKit installed.
// Exercise the game's frame scheduling, not the host's GPU speed or temperature.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {webkit}=require('playwright-core')
const root=path.resolve(__dirname,'../ios/YAEI/Game')
;(async()=>{
 const browser=await webkit.launch({headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:751},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ja-JP'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [key,value] of Object.entries({campQuality:'standard',campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(key,value)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('html[data-native-viewport] [data-a=go]')
  const {samples,idle,paused,inactive,resumed}=await p.evaluate(async()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0))
   const postcard=CampPhotos
   let rig
   try{CampPhotos=env=>env;rig=world.postcard()}finally{CampPhotos=postcard}
   const {canvas,renderer,cam,scene,sun}=rig
   // Let WebKit draw a real frame. Take over the next refresh callbacks,
   // then count only draws to the main camera, excluding reflection passes.
   let serial=0,frames=0
   const pending=new Map(),raf=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>{pending.set(--serial,fn);return serial}
   window.cancelAnimationFrame=id=>id<0?pending.delete(id):cancel(id)
   await new Promise(raf)
   // The lens pass draws the main scene to a color target. Low power
   // draws it to the canvas. Count the camera once in either path.
   renderer.render=(view,lens)=>{if(view===scene&&lens===cam)frames++}
   let now=Math.ceil(performance.now())
   Object.defineProperty(performance,'now',{value:()=>now})
   function step(time){
    now=time
    const batch=[...pending.values()]
    pending.clear()
    for(const callback of batch)callback(now)
   }
   function second(){
    const start=now
    frames=0
    for(let i=1;i<=120;i++)step(start+i*1000/120)
    return frames
   }
   const samples=[]
   function sample(mode,level,speed=1){
    Tempo.set(speed)
    document.dispatchEvent(new Event('wheel'))
    window.dispatchEvent(new CustomEvent('yaeithermal',{detail:level}))
    step(now+100)
    CampClock.tick()
    const simulation=CampTime.now(),minute=CampClock.minutes(s)
    second()
    CampClock.tick()
    samples.push({mode,level,speed,frames,width:canvas.width,height:canvas.height,shadow:sun.shadow.mapSize.x,
     elapsed:CampTime.now()-simulation,minutes:CampClock.minutes(s)-minute,
     quality:localStorage.getItem('campQuality'),ultra:world.ultra})
   }
   for(const mode of ['standard','ultra']){
    world.quality(mode==='ultra')
    sample(mode,0)
    sample(mode,1)
    sample(mode,2,3)
    sample(mode,3)
    sample(mode,0)
   }
   step(now+5100)
   const idle=second()
   Tempo.set(0)
   const paused=second()
   window.yaeiInactive=true
   window.dispatchEvent(new CustomEvent('yaeithermal',{detail:0}))
   const inactive=second()
   window.yaeiInactive=false
   Tempo.set(1)
   document.dispatchEvent(new Event('wheel'))
   window.dispatchEvent(new Event('yaeiviewport'))
   return {samples,idle,paused,inactive,resumed:second()}
  })
  assert.deepEqual(errors,[])
  for(const mode of ['standard','ultra']){
   const group=samples.filter(x=>x.mode===mode)
   for(const row of group){
    const {level,frames,speed,width,height}=row
    const label=mode+' thermal '+level+' at '+speed+'x'
    console.log(label,width+'x'+height,frames+' fps',row.minutes+' game min')
    assert.equal(row.quality,mode,label+' changed stored quality')
    assert(Math.abs(row.elapsed-speed*1000)<.01,label+' changed simulation speed')
    assert.equal(row.minutes,speed,label+' changed game clock')
    assert.equal(frames,[30,24,15,12][level],label+' frame count')
    assert.equal(row.ultra,mode==='ultra',label+' changed selected quality')
    assert.equal(row.shadow,[2048,1024,768,512][level],label+' shadow map')
    if(level){
     const previous=group[level-1]
     assert(width<previous.width&&height<previous.height,label+' did not reduce resolution')
     assert(width*height<=[0,1200000,800000,450000][level],label+' exceeded pixel budget')
    }
   }
   const before=group[0],after=group.at(-1)
   assert.deepEqual([after.width,after.height],[before.width,before.height],mode+' did not recover after cooling')
  }
  assert(samples[5].width>samples[0].width,'Ultra was not exercised')
  console.log({idle,paused,inactive,resumed})
  assert.deepEqual({idle,paused,inactive,resumed},{idle:20,paused:15,inactive:0,resumed:30})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
