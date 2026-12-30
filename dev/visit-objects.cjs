'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1160,height:730},hasTouch:true}),errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.addInitScript(()=>localStorage.setItem('campAutonomy','true'))
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const original=await page.evaluate(async()=>{
   const host=Game.start(0,Field.survey(0,220,38))
   host.layout=[{type:'RFbilliards',x:3,z:1.5,r:0},{type:'RFbonsai',x:-3,z:1,r:0}]
   const guest=await VisitCode.decode(await VisitCode.encode(host))
   begin(false,Field.survey(0,320,-36))
   s.wood=12;s.water=3;s.stress=28;s.food[0]=5;s.queue=[['get',0]];s.eventSeed=1
   save();hud()
   const collect=Souvenirs.collect
   Souvenirs.collect=(camp,player)=>collect(camp,player,()=>.99)
   const create=VisitLife
   VisitLife=(w,state,ui,visitor,floorAt)=>{
    const life=create(w,state,ui,visitor,floorAt)
    const direct=life.direct,frame=life.frame,speech=VisitObjects.speech
    const host=w.scene.getObjectByName('CampHost'),actors=[host,w.actor.root]
    const panel=ui.querySelector('#visitLife')
    let face=w.actor.root.rotation.y,t=0,arrived=false
    // Hold on each sampled instant while the regular renderer catches up.
    life.direct=()=>face
    life.frame=(_,dt,first)=>frame(t,0,first)
    VisitObjects.speech=(...args)=>{arrived=true;return speech(...args)}
    const pool=()=>w.scene.getObjectByName('visit-pool')
    window.tour={
     saved:()=>[JSON.stringify(s),localStorage.getItem(key),JSON.stringify(state)],
     state:()=>[panel.dataset.activity||'',panel.dataset.object||'',!!pool()],
     inFrame:()=>actors.every(a=>a.visible&&[.15,1.52].every(y=>{
      const p=a.position.clone();p.y+=y;p.project(w.cam)
      return Math.abs(p.x)<.95&&Math.abs(p.y)<1&&Math.abs(p.z)<1
     })),
     balls:()=>pool().children.filter(o=>o.geometry?.type==='SphereGeometry').map(o=>o.position.toArray()),
     step(seconds,until){
      arrived=false
      const moved=[0,0],largest=[0,0],last=actors.map(a=>a.position.clone())
      for(let remaining=seconds;remaining>1e-6;remaining-=.06){
       const dt=Math.min(.06,remaining)
       if(life.active)face=direct(dt,face)
       w.actor.root.position.copy(visitor);w.actor.root.rotation.y=face
       life.center(visitor.clone(),dt,false)
       t+=dt;frame(t,dt,false)
       actors.forEach((a,i)=>{
        const distance=last[i].distanceTo(a.position)
        moved[i]+=distance;largest[i]=Math.max(largest[i],distance)
        last[i].copy(a.position)
       })
       if(until==='arrive'&&arrived||until==='end'&&!life.active)break
      }
      return {arrived,moved,largest,active:life.active}
     }
    }
    return life
   }
   Visits.enter(guest)
   return tour.saved()
  })
  const step=async (seconds,until='')=>page.evaluate(([n,target])=>tour.step(n,target),[seconds,until])
  const state=async (activity='',item='',pool=false)=>assert.deepEqual(await page.evaluate(()=>tour.state()),[activity,item,pool])
  const saved=async()=>assert.deepEqual(await page.evaluate(()=>tour.saved()),original)
  const option=id=>page.locator('#roam #visitLife [data-together='+id+']')
  const talk=async who=>{
   const bubble=page.locator('#roam #visitSpeech[data-who='+who+']')
   await bubble.waitFor({state:'visible'})
   const r=await bubble.boundingBox()
   assert(r.x>=0&&r.x+r.width<=page.viewportSize().width,'Speech must stay in the viewport')
   return bubble.innerText()
  }
  const shot=async name=>page.screenshot({path:'dev/visit-'+name+'.jpg',quality:91})
  const walk=async()=>{
   const trip=await step(14,'arrive')
   assert(trip.arrived&&trip.moved.every(n=>n>.6)&&trip.largest.every(n=>n<.18),JSON.stringify(trip))
  }
  const balls=()=>page.evaluate(()=>tour.balls())
  await option('pool').waitFor()
  assert(await option('look').isVisible())
  assert(await page.evaluate(()=>Tempo.auto))
  // Five seconds count only after the visitor allows autonomous activities.
  await page.evaluate(()=>Tempo.toggleAuto())
  await step(6);await state()
  await page.evaluate(()=>Tempo.toggleAuto())
  await step(4.9);await state()
  await step(.2);await state('pool','RFbilliards')
  await walk()
  await step(1.3)
  await state('pool','RFbilliards',true)
  const start=await balls()
  assert.equal(start.length,16)
  const first=await talk('host')
  assert.match(first,/[ぁ-んァ-ン一-龠]/u)
  await shot('pool-host')
  await step(2.5)
  const moved=await balls()
  assert(moved.filter((b,i)=>Math.hypot(b[0]-start[i][0],b[2]-start[i][2])>.02).length>1)
  await step(2.8)
  assert.notEqual(await talk('visitor'),first)
  await shot('pool-visitor')
  await saved()
  await step(16,'end');await state()
  await step(4.9);await state()
  await step(.2);await state('look','RFbonsai')
  await walk()
  await step(1.6)
  assert.match(await talk('host'),/盆栽/)
  await step(2.5)
  assert.equal(await talk('visitor'),await page.evaluate(()=>VisitObjects.notes.RFbonsai))
  await shot('bonsai')
  await option('stop').tap()
  await state();await saved()
  await step(6);await state()
  // Exercise both buttons directly, including stopping a live match.
  await page.setViewportSize({width:390,height:844})
  await option('pool').tap()
  await walk();await step(1.5)
  await state('pool','RFbilliards',true)
  await page.waitForFunction(()=>tour.inFrame())
  await talk('host');await shot('pool-mobile')
  await step(5.2)
  assert.match(await talk('visitor'),/[ぁ-んァ-ン一-龠]/u)
  await shot('pool-mobile-visitor')
  await option('stop').tap()
  await state();await saved()
  await option('look').tap()
  await walk();await step(1.5)
  await state('look','RFbonsai')
  assert.match(await talk('host'),/盆栽/)
  await step(12,'end')
  await state();await saved()
  await page.evaluate(()=>Tempo.set(0))
  await page.locator('#roam #back').tap()
  await page.locator('#roam').waitFor({state:'detached'})
  await state();await saved()
  assert.deepEqual(errors,[])
  console.log('Visit objects passed: two walking campers, automatic match and tour, alternating shots, bonsai, manual controls and unchanged saves')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
