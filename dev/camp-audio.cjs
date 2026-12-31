'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:860,height:620}})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   if(localStorage.getItem('yaei.muted')===null)localStorage.setItem('yaei.muted','true') // start from a muted game
   localStorage.setItem('yaei.intro','done')
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  assert(await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   const probe=window.probe={calls:[],started:[],stopped:0,peak:0}
   // Tap only the camp effects bus. Wind, birds and fireplace ambience
   // must not count as evidence that a walk or a meal produced audio.
   const init=CampAudio.init
   CampAudio.init=ctx=>{
    const gain=ctx.createGain,analyser=ctx.createAnalyser()
    analyser.fftSize=16384
    ctx.createGain=function(){
     const bus=gain.call(this)
     bus.connect(analyser)
     return bus
    }
    const ready=init(ctx)
    ctx.createGain=gain
    const buffer=new Float32Array(analyser.fftSize)
    setInterval(()=>{
     analyser.getFloatTimeDomainData(buffer)
     for(let i=0;i<buffer.length;i+=8)probe.peak=Math.max(probe.peak,Math.abs(buffer[i]))
    },30)
    return ready
   }
   // Observe the native sources without replacing the mixer or its clock.
   let event
   for(const method of ['foot','cue','bed']){
    const fn=CampAudio[method]
    CampAudio[method]=(...args)=>{
     event=method==='foot'?'foot':args[0]
     probe.calls.push(event)
     try{return fn(...args)}finally{event=null}
    }
   }
   const proto=AudioBufferSourceNode.prototype,{start,stop}=proto,sources=new WeakSet()
   proto.start=function(...args){
    start.apply(this,args)
    if(!event)return
    sources.add(this)
    probe.started.push({event,offset:args[1],duration:this.buffer.duration,loop:this.loop})
   }
   proto.stop=function(...args){
    stop.apply(this,args)
    if(sources.has(this)&&!args[0])probe.stopped++
   }
   return muted&&!CampAudio.ready
  }),'Effects should load on first unmute')
  const sound=page.locator('#soundToggle')
  await sound.click()
  assert(await page.evaluate(()=>CampAudio.ready),'The recording bank did not decode')
  await page.waitForFunction(()=>forestContext.state==='running')
  await page.evaluate(()=>{
   Object.assign(s,{heat:true,wood:10,water:4,full:52,tentAt:-1,pit:[1,2],eventSeed:1,
    layout:[{type:'fire',x:2.75,z:2.25,r:0},{type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3}]})
   s.food[4]=1;s.fresh[4]=[8]
   hud()
   if(!perform('cook',2))throw Error('Cannot start the grilled fish fixture')
   const {stage}=Journey.current,draw=stage.frame
   let clock=0
   stage.frame=()=>draw(clock)
   probe.advance=to=>{
    while(clock<to){
     clock=Math.min(clock+.078,to)
     draw(clock)
    }
   }
   probe.advance(stage.preparation.from)
  })
  await page.waitForFunction(()=>probe.peak>.0001)
  const steps=await page.evaluate(()=>probe.started.filter(v=>v.event==='foot'))
  assert(steps.length>=2&&steps.some(v=>v.offset<3),'Foot contacts should start recorded boot sounds')
  assert(steps.every(v=>v.duration>18&&v.offset<v.duration),'Expected the decoded camp bank')
  const cooking=await page.evaluate(()=>{
   CampAudio.quiet()
   const first=probe.started.length
   probe.advance(Journey.current.stage.preparation.to-.06)
   return probe.started.slice(first)
  })
  assert.equal(cooking.filter(v=>v.event==='sizzle'&&v.loop).length,1)
  // The fish is washed, cleaned with a knife, grilled and turned, never stirred.
  const contacts=cooking.map(v=>v.event).filter(e=>['water','chop','sizzle','clink','stir'].includes(e))
  assert.deepEqual([...new Set(contacts)],['water','chop','sizzle','clink'])
  const paused=await page.evaluate(()=>{
   const stops=probe.stopped
   CampAudio.cue('water')
   document.querySelector('#pauseWatch').click()
   const n=probe.started.length
   CampAudio.cue('bite');CampAudio.bed('simmer');CampAudio.foot(1,0,1,.75)
   const silent=Journey.current.paused&&probe.started.length===n&&probe.stopped>stops
   document.querySelector('#pauseWatch').click()
   Tempo.set(0);CampAudio.cue('water')
   const paused=silent&&probe.started.length===n
   Tempo.set(1)
   return paused
  })
  assert(paused,'Both journey pause and speed zero must suppress effects')
  // A prepared dish waits for a separate dining action.
  await require('./finish-watch.cjs')(page)
  const meal=await page.evaluate(()=>{
   if(!perform('eat',2))throw Error('Eating grilled fish did not start')
   let clock=0
   const stage=Journey.current.stage,draw=stage.frame
   stage.frame=()=>draw(clock)
   probe.advance=to=>{while(clock<to){clock=Math.min(clock+.078,to);draw(clock)}}
   const {dining,meal}=Journey.current.stage
   probe.advance(dining.from)
   probe.calls.length=0
   const first=probe.started.length
   for(let k=0;k<meal.bites;k++){
    // Advance the real rig one bite at a time, releasing previous voices
    // between bursts of test frames rather than saturating the voice cap.
    CampAudio.quiet()
    probe.advance(dining.from+meal.biteAt(k)*meal.duration+1.05)
   }
   const calls=probe.calls.filter(v=>v==='bite').length
   const started=probe.started.slice(first).map(v=>v.event)
   return {calls,started,peak:probe.peak}
  })
  assert.equal(meal.calls,6)
  assert(meal.started.filter(e=>e==='bite').length>=6&&meal.started.includes('chew'))
  const finish=require('./finish-watch.cjs')
  await finish(page)
  // Mixing belongs to the cold salad. It should not start a cooking loop.
  const salad=await page.evaluate(()=>{
   s.ate=false;s.food[0]=s.food[1]=1;s.fresh[0]=[8];s.fresh[1]=[8]
   if(!perform('cook',0))throw Error('Cannot start the salad fixture')
   const {stage}=Journey.current
   CampAudio.quiet()
   const first=probe.started.length
   for(let t=stage.preparation.from;t<stage.preparation.to;t+=.078)stage.frame(t)
   return probe.started.slice(first).map(v=>v.event)
  })
  assert(salad.includes('stir')&&!salad.includes('sizzle')&&!salad.includes('simmer'))
  await finish(page)
  await sound.click()
  assert(await page.evaluate(()=>{
   const n=probe.started.length
   CampAudio.cue('water');CampAudio.bed('sizzle');CampAudio.foot(-1,0,1,.8)
   return muted&&probe.started.length===n
  }),'Muted effects should not start audio sources')
  assert.deepEqual(errors,[])
  console.log('Camp audio OK: decoded WAV, foot contacts, grilled fish, six bites, chewing, cold salad, pause and mute.',{peak:meal.peak})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
