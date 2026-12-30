'use strict'
// The action is paid at departure. Follow its real renderer, save on the
// first break, reload and finish the hike on the original game clock.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:mobile,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  const tap=selector=>p.locator(selector).tap()
  const capture=async name=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/hike-'+name+'.jpg',quality:94})
  }
  const read=()=>p.evaluate(()=>{
   const bar=document.querySelector('#ui .miniBars .bar'),saved=JSON.parse(localStorage.getItem(key))
   const job=Journey.current?.snapshot()
   return {hp:s.hp,wood:s.wood,time:CampClock.minutes(s),saved:[saved.hp,saved.wood,CampClock.minutes(saved)],
    bar:+bar.querySelector('b').textContent,width:parseFloat(bar.querySelector('i').style.width),
    compact:+document.querySelector('[data-live-hp]').textContent,low:!document.querySelector('[data-low-hp]').hidden,
    phase:document.querySelector('#phase')?.textContent,paused:job?.paused,elapsed:job?.elapsed}
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  const expected=await p.evaluate(()=>{
   Tempo.set(0);Field.configure(8154)
   const site=Field.closestSpots(0,Field.survey(0,212,114))
   Field.choose(0,site,0,0)
   area=0;begin(false,site)
   Object.assign(s,{eventSeed:1,hp:36,lastIncident:0});hud();save()
   const plan=Game.estimate(s,'wood',1)
   return {initial:s.hp,hp:s.hp+plan.hp,wood:s.wood+Game.harvest(s,'wood',1).wood,time:CampClock.minutes(s)+plan.minutes,
    walk:plan.walkHp,trail:plan.trailBreaks,work:plan.workBreaks,meters:plan.meters}
  })
  assert(expected.walk>=4&&expected.trail>=1&&expected.work>=1,JSON.stringify(expected))
  await tap('[data-group=collect]')
  await tap('#campShelf [data-a=gatherMap]')
  await tap('[data-choice="0"]')
  await tap('[data-load="1"]')
  await tap('#goGround')
  await p.waitForSelector('#watchBar')
  const verify=(v,shown)=>{
   assert.deepEqual([v.hp,v.wood,v.time],[expected.hp,expected.wood,expected.time],'Charge once at departure')
   assert.deepEqual(v.saved,[v.hp,v.wood,v.time],'Saved outcome')
   assert.deepEqual([v.bar,v.width,v.compact,v.low],[shown,shown,shown,shown<35],'Live gauge, folded HP and warning')
  }
  verify(await read(),expected.initial)
  // Drive the same stage callbacks as finish-watch.cjs, recording each
  // threshold and checking that a stationary breather never costs more HP.
  function drive(stopAtRest){
   const current=Journey.current,stage=current.stage,origin=CampTime.now()
   const {walkHp}=current.snapshot().schedule
   const bar=document.querySelector('#ui .miniBars .bar'),compact=document.querySelector('[data-live-hp]')
   const numbers=[],rests=[]
   let resting=false
   if(current.paused)document.querySelector('#pauseWatch').click()
   Tempo.set(3)
   for(let n=0;n<12000&&Journey.current===current;n++){
    stage.onFrame(origin+540*n)
    if(Journey.current!==current)break
    const hp=+bar.querySelector('b').textContent
    if(hp!==+compact.textContent||hp!==parseFloat(bar.querySelector('i').style.width))throw Error('HP gauges diverged')
    if(hp!==numbers.at(-1))numbers.push(hp)
    if(stage.workProgress===0&&hp<current.before.hp-Math.ceil(walkHp*stage.walkProgress))throw Error('Work charged on the outward walk')
    if(stage.resting){
     if(document.querySelector('#phase').textContent!=='ひと休み')throw Error('Wrong phase during break')
     if(!resting)rests.push({hp,at:stage.walkProgress,work:stage.workProgress,frames:0})
     const r=rests.at(-1)
     r.frames++
     if(r.hp!==hp||r.at!==stage.walkProgress||r.work!==stage.workProgress)throw Error('Break moved the camper or charged effort')
     if(stopAtRest&&r.frames>=4){
      document.querySelector('#pauseWatch').click()
      // The manual steps ran outside the renderer. Refresh the canvas at
      // this precise pose before saving the screenshot of the paused view.
      stage.dirty=true
      break
     }
    }
    resting=stage.resting
   }
   return {numbers,rests,finished:!Journey.current}
  }
  const outward=await p.evaluate(drive,true)
  assert(!outward.finished&&outward.rests.length===1)
  assert(outward.rests[0].at>0&&outward.rests[0].work===0)
  await p.waitForFunction(()=>Journey.current?.stage.resting&&!Journey.current.stage.dirty)
  await p.waitForFunction(()=>document.querySelector('#campClock').textContent===CampClock.format(CampClock.visible(s,Journey.current)))
  const stopped=await read()
  verify(stopped,outward.rests[0].hp)
  assert(stopped.bar<expected.initial&&stopped.bar>expected.hp)
  assert(stopped.paused&&stopped.phase==='ひと休み')
  await capture('break')
  await p.reload()
  await p.waitForFunction(()=>Journey.current?.stage.resting)
  const restored=await read()
  verify(restored,stopped.bar)
  assert(restored.paused&&restored.phase===stopped.phase&&Math.abs(restored.elapsed-stopped.elapsed)<.001)
  await p.locator('.foldStatus').evaluate(el=>el.click())
  assert(await p.locator('[data-live-hp]').isVisible())
  await capture('restored')
  const back=await p.evaluate(drive,false)
  assert(back.finished)
  assert.equal(back.rests.filter(r=>r.work===0||r.work===1).length,expected.trail)
  assert.equal(back.rests.filter(r=>r.work>0&&r.work<1).length,expected.work)
  const numbers=[...outward.numbers,...back.numbers].filter((v,i,all)=>!i||v!==all[i-1])
  assert.deepEqual(numbers,Array.from({length:expected.initial-expected.hp+1},(_,i)=>expected.initial-i))
  verify(await read(),expected.hp)
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium',expected.meters+' m',numbers,'HP',back.rests.length,'breaks. Paused reload and payment passed.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
