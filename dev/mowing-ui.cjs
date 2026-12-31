'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(11000)
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  const shot=async name=>{if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/148-'+name+'.jpg',quality:93})}
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0))
   s.eventSeed=1;save();hud();Tempo.set(0)
  })
  const inspect=async()=>p.evaluate(()=>{
   const old=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=old}
   window.grassStats=()=>{
    const obj=rig.geo.grass,a=obj.geometry.attributes.position
    const list=obj.userData.tufts.filter(([x,y,z])=>Math.max(Math.abs(x),Math.abs(z))<=Layout.extent(s.site))
    if(obj.userData.tufts.some(([x,y,z,i])=>Math.max(Math.abs(x),Math.abs(z))>Layout.extent(s.site)&&a.getY(i+2)-y<.05))throw Error('Grass outside the plot was cut')
    if(!list.some(([x,y,z])=>Math.min(Math.abs(x),Math.abs(z))>5.5))throw Error('No corner grass to test')
    return [list.length,list.filter(([x,y,z,i])=>a.getY(i+2)-y<.05).length]
   }
   return grassStats()
  })
  const [tufts,short]=await inspect()
  console.log('standing grass',tufts,short)
  assert(tufts>10&&short===0)
  await shot('before')
  await p.evaluate(()=>{
   const home=Layout.initial(s).find(f=>f.folding)
   if(!TouchMenu.sections(s,home,0,false).parts.some(section=>section.list?.some(e=>e.jobs?.[0]?.[0]==='mow')))throw Error('Missing tent action')
   if(!world.canMow())throw Error('No clear path')
   MakeMenu.open({tab:'house'})
  })
  await shot('menu')
  await p.evaluate(()=>Tempo.set(1))
  await p.locator('button[data-a=mow]').first().tap()
  await p.waitForFunction(()=>Journey.current?.action==='mow')
  await p.evaluate(()=>Tempo.set(0))
  const phases=await p.evaluate(()=>{
   const moves=[],labels=new Set(),spots=new Set()
   const t=CampTime.now()
   Tempo.set(1)
   for(let j=0;j<480&&Journey.current;j++){
    Journey.current.stage.onFrame(t+j*140)
    const label=document.getElementById('phase')?.textContent
    if(label?.includes('鎌')){
     const pos=rig.actor.root.position
     spots.add([pos.x.toFixed(1),pos.z.toFixed(1)].join(','))
     labels.add(label)
    }
    const n=grassStats()[1]
    if(moves.at(-1)!==n)moves.push(n)
    if(moves.length===4)break
   }
   Tempo.set(0)
   return [moves,[...labels],spots.size]
  })
  console.log('cutting',JSON.stringify(phases))
  assert(phases[0].length>=3&&phases[2]>=2)
  await shot('during')
  await require('./finish-watch.cjs')(p)
  await shot('after')
  assert.deepEqual(await p.evaluate(()=>grassStats()),[tufts,tufts])
  await p.reload()
  await p.waitForFunction(()=>s&&s.mown&&!Journey.current)
  assert.deepEqual(await inspect(),[tufts,tufts])
  assert(await p.evaluate(()=>!Game.act(structuredClone(s),'mow',0)))
  await p.evaluate(()=>{s.turn+=12;hud()})
  assert.deepEqual(await inspect(),[tufts,0])
  const expanded=await p.evaluate(()=>{
   s.turn=16 // The fourth day is rainy on this seed.
   s.site.radius=9.9
   s.layout=Layout.initial(s)
   Object.assign(s.layout.find(f=>f.folding),{x:4,z:-3})
   hud()
   if(!world.canMow()||!Game.act(s,'mow',0))throw Error('Cannot mow a wider plot')
   hud()
   return grassStats()
  })
  assert(expanded[0]>tufts&&expanded[0]===expanded[1])
  assert.deepEqual(errors,[])
  console.log('Mowing route, short grass, save, duplicate prevention and regrowth passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
