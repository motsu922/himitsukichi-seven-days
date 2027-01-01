'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const shot=async name=>{if(!process.env.YAEI_CAPTURE)return;await p.waitForTimeout(300);await p.screenshot({path:'dev/160-field-'+name+'.jpg',quality:92})}
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,210,0));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  await p.evaluate(()=>{
   Object.assign(s,{tentAt:-1,hydration:32,stress:52,heat:true})
   s.layout=Layout.initial({...s,layout:[{type:'fire',x:1.25,z:2.5,r:0},{type:'campChair',x:0,z:0,r:0}]})
   s.wallet={yp:18000,gear:[]}
   for(const k of Object.keys(CampScore.prices))if(!CampScore.redeem(s,k))throw Error(k)
   save();hud();world.reset()
   const orig=CampPhotos
   try{CampPhotos=e=>e;window.rig=world.postcard()}finally{CampPhotos=orig}
  })
  const render=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
  await render()
  await shot('kit')
  const cooler=await p.evaluate(()=>!!rig.geo['stock-cooler'])
  for(const op of ['boil','drink','moment','sleep']){
   const info=await p.evaluate(op=>{
    if(op==='sleep'){s.turn=43;s.clockMinutes=50;s.heat=false;s.hp=49}
    if(op==='drink')s.hydration=25
    hud();closeMenu()
    const success=perform(op,0)
    const journey=Journey.current
    if(!success||!journey)throw Error('missing '+op+' '+s.log[0])
    Tempo.set(1);journey.advance(journey.stage.duration*.55)
    return [journey.action,journey.stage.duration]
   },op)
   assert.equal(info[0],op)
   await render()
   await p.evaluate(()=>Tempo.set(0))
   await render()
   await shot(op)
   if(op==='sleep')assert(await p.evaluate(()=>!!rig.geo.sleepMat&&!!rig.geo.bedCover))
   await p.evaluate(()=>{Tempo.set(1);Journey.current?.advance(1e4);Tempo.set(0)})
  }
  assert(cooler,'cooler not placed')
  assert.deepEqual(errors,[])
  console.log('Camp gear, in-world boil / drink / tea / sleep, cooler and bedding OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
