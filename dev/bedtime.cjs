const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1180,height:740}}),errors=[]
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   const expedition=Expedition,sleep=CampSleep
   CampSleep=(w,s,p)=>{window.spot=p.bed;return sleep(w,s,p)}
   Expedition=(w,...args)=>{
    const stage=expedition(w,...args)
    window.trip={w,stage,draw:stage.frame,seek:0}
    stage.frame=()=>trip.draw(trip.seek)
    return stage
   }
   window.night=type=>{
    delete s.layout
    Object.assign(s,{turn:3,wet:0,stress:65,hp:68,full:94,hydration:95,heat:true,embers:1,pit:[1,2],eventSeed:1,
     tentAt:type==='ground'?-1:0,built:type==='bed'?[0,4]:[],queue:type==='bed'?[['sleep',0],['rest',0]]:[]})
    if(type==='bed'){
     s.layout=Layout.initial(s)
     Object.assign(s.layout.find(p=>p.type==='shelter'),{x:2.75,z:-1,r:1})
    }
    if(type==='cottage'){
     s.tentAt=-1
     s.layout=[{type,x:2.25,z:-2,r:1,cw:4,cd:6}]
    }
    if(type==='vineBed')s.layout=[{type,x:3,z:2,r:1}]
    hud()
   }
   night('tent')
  })
  await p.locator('[data-group=live]').click()
  await p.locator('[data-a=sleep]:visible').click()
  for(const type of ['tent','bed','ground','cottage','vineBed']){
   if(type!=='tent')assert(await p.evaluate(type=>{night(type);return perform('sleep',0,type==='bed')},type))
   await p.locator('#watchBar.following').waitFor()
   const result=await p.evaluate(()=>{
    const {w,stage,draw}=trip,{root,feet}=w.actor
    const cabin=spot.type==='cottage'
    const cover=cabin?w.geo.cottageRoof2:spot.type==='shelter'?w.geo.camp:w.geo.shelterRoof
    const prev=root.position.clone(),night=JSON.stringify(s),labels=[]
    const head=w.actor.mouth.parent,body=head.parent
    let jump=0,down=false,lift=false,travel=0,peek=0,translucent=false,dawn=0
    let asleep=0,breaths=0,previousLift=0,left=false,right=false,covered=false,lastLight=0
    for(let t=0;t<stage.duration;t+=.04){
     const verb=draw(t).split('　')[0],at=root.position
     if(stage.turnProgress<lastLight||stage.turnProgress-lastLight>.002)throw Error('Abrupt daylight change')
     lastLight=stage.turnProgress
     if(labels.at(-1)!==verb)labels.push(verb)
     if(t){
      const d=prev.distanceTo(at);jump=Math.max(jump,d);travel+=d
     }
     prev.copy(at)
     if(verb==='すやすや眠る'){
      asleep+=.04
      const chest=body.rotation.x+1.55
      if(chest>0&&previousLift<=0)breaths++
      previousLift=chest
      if(head.rotation.y<-.12)left=true
      if(head.rotation.y>.12)right=true
      if(w.geo.bedCover&&asleep>2&&asleep<37){
       if(Math.abs(chest/.023-w.geo.bedCover.rotation.x/.011)>.001)throw Error('Quilt out of sync')
       covered=true
      }
      down=feet[0].position.z>.76&&Math.hypot(spot.x-at.x,spot.z-at.z)<.02
      if(spot.type==='vineBed'){
       const floor=Layout.support(s.site,Layout.initial(s),spot)
       if(Math.abs(at.y-floor-.49)>.001||Math.abs(root.rotation.y)>.001)throw Error('Misaligned daybed or pillow')
      }
      if(cabin){
       if(Math.abs(at.y-Layout.base(s.site,spot.cover)-.05)>.001)throw Error('Sleeping off the cottage floor')
       translucent=!cover.visible&&w.geo.extra2.visible
      }else if(cover?.material.opacity<.15)translucent=true
      if(stage.turnProgress<.59)peek=t
     }
     if(verb==='朝の伸び'){lift=feet[0].position.z<.6;dawn=stage.turnProgress}
    }
    trip.seek=peek
    stage.dirty=true
    return {spot,travel,jump,down,lift,labels,translucent,dawn,asleep,breaths,left,right,covered,
     turn:s.turn,queue:s.queue,fire:s.heat||!!s.embers,stable:JSON.stringify(s)===night}
   })
   console.log(type,JSON.stringify(result))
   assert.equal(result.spot.type,type==='tent'?'shelter':type)
   assert(result.down&&result.lift&&result.dawn>.98&&result.travel>2&&result.jump<.28)
   assert(Math.abs(result.asleep-38)<.1&&result.breaths>=7&&result.breaths<=9)
   assert(result.left&&result.right)
   if(type==='bed')assert(result.covered)
   assert(result.labels.includes('横になる')&&result.labels.includes('目を覚ます')&&result.labels.includes('朝を迎えた'))
   assert.equal(result.translucent,!['ground','vineBed'].includes(type))
   assert(!result.fire&&result.turn===4&&result.stable)
   if(type==='bed')assert.deepEqual(result.queue,[['rest',0]])
   await p.waitForFunction(()=>document.querySelector('#phase')?.textContent==='すやすや眠る')
   await p.screenshot({path:'dev/sleep-'+type+'.jpg',quality:92})
   await require('./finish-watch.cjs')(p)
   assert(await p.evaluate(()=>!trip.w.scene.getObjectByName('nightRest')&&!trip.w.geo.bedCover&&
    !trip.w.geo.camp?.material.transparent&&trip.w.geo.cottageRoof2?.visible!==false&&
    trip.w.actor.root.rotation.x===0&&JSON.parse(localStorage.getItem(key)).turn===4))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
