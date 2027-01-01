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
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/157-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  await p.evaluate(()=>{
   s.turn=0;s.clockMinutes=0;s.eventSeed=1;s.weave=2;s.cloth=0;s.layout=Layout.initial({...s,layout:[{type:'table',x:2,z:3,r:0}]})
   hud();world.reset()
   const run=Expedition
   Expedition=(w,...args)=>{
    const stage=run(w,...args),draw=stage.frame
    window.loomTest={stage,draw,seek:0}
    stage.frame=()=>draw(loomTest.seek)
    return stage
   }
   MakeMenu.open({tab:'stuff'})
  })
  const work='.clothProject button[data-a=process]'
  await p.waitForSelector(work)
  await shot('cloth')
  await tap(work)
  await p.waitForSelector('#watchBar.following')
  const data=await p.evaluate(()=>{
   const {draw,stage}=loomTest,labels=[]
   for(let t=0;t<stage.duration;t+=.28){
    const name=draw(t)
    if(name?.includes?.('縦糸'))loomTest.seek=t-.5
    if(labels.at(-1)!==name)labels.push(name)
   }
   return [s.weaving,s.weave,s.cloth,labels]
  })
  console.log(data)
  assert.equal(data[0].done,1);assert.equal(data[1],0);assert.equal(data[2],0)
  assert.match(data[3].join(''),/縦糸を張る/)
  assert.doesNotMatch(data[3].join(''),/が完成/)
  await shot('loom')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
