'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(12000)
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  const tap=sel=>p.locator(sel).first().tap()
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0))
   Object.assign(s,{eventSeed:1,shortcuts:['drink','wash','rest','cook:0','wood:0'],hobby:'fish',water:6})
   hud();ShortcutsUI.render()
  })
  await p.evaluate(()=>{Planner.change([['wood',0],['rest',0],['stone',0]]);Planner.run()})
  await p.waitForFunction(()=>Journey.current&&Planner.running)
  await tap('#pauseWatch')
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[375,667]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const button=p.locator('.foldStatus'),first=await button.getAttribute('aria-expanded')
   const states=[]
   for(let n=0;n<3;n++){
    if(n)await button.tap()
    await p.waitForTimeout(245)
    const pos=await p.evaluate(()=>{
     const blocks=['.foldStatus','#autoPanel','.tempoButtons','#fieldControls','.watchDeck','#cutBar','#campSky','#camperWindow']
     const positions=blocks.map(sel=>{const r=document.querySelector(sel)?.getBoundingClientRect();return r&&[r.x,r.y,r.width,r.height].map(Math.round)})
     const invalid=[]
     for(let i=0;i<blocks.length;i++)for(let j=Math.max(1,i+1);j<blocks.length;j++){
      if(i===0&&j>=6)continue
      const a=positions[i],b=positions[j]
      if(a?.[2]&&b?.[2]&&a[0]+a[2]>b[0]+1&&b[0]+b[2]>a[0]+1&&a[1]+a[3]>b[1]+1&&b[1]+b[3]>a[1]+1)invalid.push([blocks[i],blocks[j]])
     }
     return {positions,invalid}
    })
    states.push(pos.positions)
    if(pos.invalid.length)errors.push([width,n,pos.invalid])
    if(n<2&&process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/'+process.env.YAEI_CAPTURE+'-hud-'+width+'-'+n+'.jpg',quality:90})
   }
   for(const i of [0,1,2,3,4,6])for(const other of states.slice(1)){
    if(states[0][i]?.some((v,k)=>Math.abs(v-other[i][k])>2))errors.push([width,i,states[0][i],other[i]])
   }
   assert.equal(await button.getAttribute('aria-expanded'),first)
  }
  console.log('HUD',JSON.stringify(errors))
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
