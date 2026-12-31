'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'ja-JP'})
  const errors=[],url=new URL(process.argv[2])
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(18000)
  await p.route('**/*',r=>r.request().method()==='GET'&&new URL(r.request().url()).origin===url.origin?r.continue():r.abort())
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(url.href)
  await require('./finish-watch.cjs').install(p)
  await p.evaluate(()=>{
   Field.configure(1);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.eventSeed=1;s.hp=63
   s.layout=[...Layout.initial(s),{type:'campChair',x:-2,z:1.5,r:0},{type:'fire',x:2,z:2,r:0}]
   hud();world.reset()
   const old=CampPhotos
   try{CampPhotos=w=>w;window.view149=world.postcard()}finally{CampPhotos=old}
  })
  for(const [width,height] of [[390,844],[320,568],[375,667],[568,320],[844,390]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const menu=p.locator('#tools [data-group=more]')
   const rect=await menu.boundingBox()
   assert(rect.width>=44&&rect.height>=44,JSON.stringify(rect))
   const overlaps=await menu.evaluate(b=>{
    const m=b.getBoundingClientRect()
    return ['.foldStatus','.campFind','#soundToggle','#tempoToggle','#camperWindow','#campSky'].filter(sel=>{
     const a=document.querySelector(sel)?.getBoundingClientRect()
     return a?.width&&a?.height&&a.left<m.right&&a.right>m.left&&a.top<m.bottom&&a.bottom>m.top
    })
   })
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/nearby-menu-'+width+'.jpg',quality:93})
   assert.deepEqual(overlaps,[],width+' overlaps '+overlaps)
   await menu.tap()
   await p.locator('#campShelf[data-tray=more]').waitFor()
   await p.keyboard.press('Escape')
  }
  const idle=await p.evaluate(()=>{
   const leisure=Leisure(view149),breaks=[]
   for(let j=0;j<16;j++){
    const t=j*140
    leisure.frame(s,t)
    leisure.frame(s,t+7)
    leisure.frame(s,t+15)
    const now=leisure.now
    breaks.push([now?.kind,now?.place?.kind,now?.place?.piece?.type])
    leisure.frame(s,t+130)
   }
   leisure.reset()
   return breaks
  })
  assert(idle.every(([,kind])=>kind!=='ground')&&idle.filter(([,kind,type])=>kind==='chair'&&type==='campChair').length>=4,JSON.stringify(idle))
  await p.evaluate(()=>{s.layout=Layout.initial({...s,layout:null});s.hp=100;hud();world.reset()})
  for(const op of ['mixed','mixed','wood','stone']){
   const sample=await p.evaluate(op=>{
    const src=Game.materials(s,op,0),start=Trail.idle(s)
    const {stops}=Trail.plan(s,op,0,start,[],src)
    const coords=stops.map(p=>[p.x,p.z])
    const keys=stops.map(p=>src[p.kind].key)
    if(!perform(op,0))throw Error('Trip failed '+op)
    const min=coords.map(()=>Infinity),stage=Journey.current.stage
    for(let t=0;t<stage.duration;t+=.18){
     stage.frame(t)
     const {x,z}=view149.actor.root.position
     coords.forEach(([a,b],i)=>min[i]=Math.min(min[i],Math.hypot(x-a,z-b)))
    }
    finishWatch()
    return {min,removed:keys.every(k=>s.picked[k]>s.turn),keys}
   },op)
   assert(sample.min.every(d=>d<.25)&&sample.removed,JSON.stringify(sample))
   console.log(op,sample.keys)
  }
  assert.deepEqual(errors,[])
  console.log('Menu, 16 idle breaks, actual mixed and single harvest stops OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
