'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('留守中'))errors.push(m.text())})
  await p.addInitScript(()=>{
   localStorage.setItem('yaei.intro','done')
   // Auto-resume reads the time during boot. Freeze the foreground clock
   // before the first frame so the measured fraction is only time away.
   const at=Number(sessionStorage.getItem('testReturnAt'))
   window.ms=at||Date.now()
   Date.now=()=>window.ms
   if(at)window.requestAnimationFrame=()=>0
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0)
   Tempo.set(1)
   window.fresh=()=>{
    begin(false,Field.survey(0,210,0))
    Object.assign(s,{eventSeed:1,hydration:30,water:4,full:70})
    save();hud()
   }
   window.hide=()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
   }
   window.back=()=>{
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
    Object.defineProperty(document,'hidden',{configurable:true,value:false})
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
    document.dispatchEvent(new Event('visibilitychange'))
   }
   window.absent=seconds=>{hide();ms+=seconds*1000;back()}
   window.report=()=>!!document.querySelector('#awayReport[open]')
   fresh()
  })
  const close=async()=>{
   await p.locator('#awayReport [data-away-close]').click()
   await p.locator('#awayReport').waitFor({state:'detached'})
  }
  assert.deepEqual(await p.evaluate(()=>{
   absent(1799)
   const first=[report(),s.water]
   absent(1)
   return [...first,report(),s.water,s.hydration>30,JSON.parse(localStorage.getItem(key)).water]
  }),[false,4,true,3,true,3])
  await close()
  const stopped=await p.evaluate(()=>{
   const test=()=>{
    const before=JSON.stringify(s);absent(7200)
    return !report()&&before===JSON.stringify(s)
   }
   const results=[]
   Tempo.toggleAuto();results.push(test());Tempo.toggleAuto()
   Tempo.set(0);results.push(test());Tempo.set(1)
   s.queue=[['wood',0]];results.push(test());s.queue=[]
   s.guide={open:true};results.push(test());delete s.guide
   document.body.classList.add('editing');results.push(test());document.body.classList.remove('editing')
   absent(-100);results.push(s.water===3&&!report())
   return results
  })
  assert(stopped.every(Boolean),JSON.stringify(stopped))
  assert.deepEqual(await p.evaluate(()=>{
   fresh();s.hydration=55
   if(!perform('rest',0)||!document.querySelector('#watchBar'))throw Error('Expected an in-progress journey')
   const turn=s.turn
   const t=Journey.current
   const progress=()=>t.snapshot().elapsed/t.stage.duration
   Tempo.set(3);absent(900)
   if(Math.abs(progress()-.5)>1e-4)throw Error('15 minutes away should advance a task halfway')
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
   if(!Journey.current||document.getElementById('skipWatch'))throw Error('A task can be skipped')
   document.querySelector('#pauseWatch').click()
   absent(3600)
   if(!Journey.current||Math.abs(progress()-.5)>1e-4)throw Error('The paused task advanced')
   document.querySelector('#pauseWatch').click()
   absent(2700)
   Tempo.set(1)
   return [report(),s.water,turn===s.turn,!!document.querySelector('#watchBar')]
  }),[true,3,true,false])
  await close()
  const trip=await p.evaluate(()=>{
   fresh()
   Tempo.set(3)
   absent(60*60*24*3)
   Tempo.set(1)
   const savedTrip=JSON.parse(localStorage.getItem(key))
   return {ended:s.end,count:document.querySelectorAll('.awayJob').length,log:s.log.length,
    safe:s.hp>0,stored:savedTrip.water===s.water&&savedTrip.turn===s.turn,report:report()}
  })
  assert(trip.report&&trip.count>0&&trip.count<=12&&!trip.ended&&trip.safe&&trip.stored,JSON.stringify(trip))
  for(const [width,height] of [[390,844],[320,568],[844,390],[1180,760]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const fit=await p.evaluate(()=>{
    const box=document.getElementById('awayReport'),r=box.getBoundingClientRect()
    const button=box.querySelector('[data-away-close]').getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&button.bottom<=innerHeight+1&&
     box.scrollWidth<=box.clientWidth+1&&box.querySelector('.awayBody').scrollWidth<=box.querySelector('.awayBody').clientWidth+1
   })
   await p.screenshot({path:'dev/away-'+width+'.jpg',quality:90})
   assert(fit,'Dialog overflow at '+width)
  }
  await close()
  assert.deepEqual(await p.evaluate(()=>{
   fresh();hide();ms+=90000
   const other=JSON.parse(localStorage.getItem(key))
   other.water=17
   localStorage.setItem(key,JSON.stringify(other))
   back()
   return [JSON.parse(localStorage.getItem(key)).water,report()]
  }),[17,false])
  // Reopen a real queued action twice. The visible journey uses the saved
  // result of exactly one roll, and the plan only spends time left over.
  await p.evaluate(()=>{
   fresh();Tempo.toggleAuto();Tempo.set(3)
   s.queue=[['drink',0],['rest',0],['rest',0]]
   save();Planner.run();hide()
   if(!Planner.running||s.water!==3||s.turn!==0)throw Error('Queue setup')
  })
  const reloadAfter=async seconds=>{
   await p.evaluate(seconds=>{
    const stamp=JSON.parse(localStorage.getItem(key+'.away'))
    sessionStorage.setItem('testReturnAt',stamp.at+seconds*1000)
   },seconds)
   await p.reload()
   return p.evaluate(()=>{
    const current=Journey.current
    const result=[current?.action||'',!!Planner.running,s.queue?.length||0,s.water,s.turn,s.clockMinutes,
     current?Math.round(current.snapshot().elapsed/current.stage.duration*100):null]
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    return result
   })
  }
  assert.deepEqual(await reloadAfter(900),['drink',true,2,3,0,2,50])
  assert.deepEqual(await reloadAfter(1800),['rest',true,1,3,0,47,50])
  assert.deepEqual(await reloadAfter(2701),['',false,0,3,0,92,null])
  assert.deepEqual(errors,[])
  console.log('Return, fractional minutes, repeat events, pause, tutorial, queue, clock reversal, journey, cap, mobile and newer save passed',JSON.stringify(trip))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
