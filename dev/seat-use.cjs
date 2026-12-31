'use strict'
// Exercise real camp actions, including a tap on the rendered armchair.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:790},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('campMomentEyes','false')
   localStorage.setItem('yaei.zoomFree','1')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const tap=sel=>p.locator(sel).tap()
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  await p.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,210,0))
   Tempo.set(1);s.lumber=8;s.eventSeed=1;s.stress=54;s.hp=65
   FirstCamp.start(s)
   Object.assign(s.guide,{logs:true,raw:true,water:true,fire:true})
   hud()
  })
  await tap('#firstCamp .lesson')
  await tap('#modal [data-make=lesson]')
  await tap('#designer [data-edit=save]')
  await finish(p)
  await p.evaluate(()=>{
   delete s.guide;hud()
   const layout=Layout.initial(s),chair=layout.find(p=>p.type==='campChair'),table=layout.find(p=>p.type==='table')
   const [dx,dz]=Layout.rotate(0,Layout.catalog.campChair[2]/2+.36,chair.r)
   const [w,d]=Layout.dimensions(table)
   if(Math.abs(chair.x+dx-table.x)>w/2||Math.abs(chair.z+dz-table.z)>d/2)throw Error('Need a table blocking the front approach')
   window.dining=structuredClone(s)
   const expedition=Expedition,activity=FieldActivity
   FieldActivity=(w,k,...args)=>{
    if(k!=='rest')return activity(w,k,...args)
    const log=w.log
    w.log=(...args)=>{run.logs++;return log(...args)}
    try{return activity(w,k,...args)}finally{w.log=log}
   }
   Expedition=(w,...args)=>{
    const pose=w.actor.pose
    window.run={w,pose,logs:0}
    w.actor.pose=(t,q={})=>{run.posture=q;pose(t,q)}
    return expedition(w,...args)
   }
  })
  async function setup(place){
   await p.evaluate(place=>{
    s=structuredClone(dining)
    if(place==='choice')s.layout.push({type:'armchair',r:0,x:-2.5,z:2.25})
    if(place==='custom'){
     const blocks=[]
     for(let x=0;x<3;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++)blocks.push([x,y,z,0])
     s.layout=[{type:'custom',title:'沢の腰掛け',role:'chair',blocks,r:3,x:-1.75,z:1.5}]
    }
    if(place==='ground')s.layout=[]
    if(place==='rain'){
     s.tentAt=-1
     s.layout=[{type:'stool',x:-1,z:2.75,r:0},{type:'tarp',x:2.5,z:2.5,r:0},{type:'bench',x:2.5,z:2.25,r:0}]
     do{s.turn++}while((!Skills.raining(s)||s.turn%4===3)&&s.turn<48)
     if(!Skills.raining(s))throw Error('Expected rainy daytime')
    }
    const plan=Layout.initial(s)
    for(const item of plan)if(Layout.check(plan,item))throw Error('Invalid fixture: '+Layout.label(item))
    hud();world.reset()
   },place)
   await frames()
  }
  async function test(place,type,shot){
   if(place!=='lesson')await setup(place)
   if(place==='choice'){
    const point=await p.evaluate(()=>{
     const parts=Layout.initial(s),index=parts.findIndex(p=>p.type==='armchair'),chair=parts[index]
     for(const h of [.46,.6,.35,.8])for(const dz of [0,-.28,.25]){
      const v=new THREE.Vector3(chair.x,Layout.support(s.site,parts,chair)+h,chair.z+dz).project(run.w.cam)
      const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
      if(document.elementFromPoint(x,y)?.id==='scene'&&world.buildView.pick(x,y,true)===index)return [x,y]
     }
    })
    assert(point,'Second chair must be visible and tappable')
    await p.touchscreen.tap(...point)
    await tap('#lifeCard [data-job=rest]')
   }else{
    await tap('[data-group=live]')
    if(place==='moment'){
     await tap('[data-a=momentMenu]:visible')
     await tap('[data-memory="4"]')
     await tap('[data-memory-now]')
    }else await tap('[data-a=rest]:visible')
   }
   await p.locator('#pauseWatch').waitFor()
   const sample=await p.evaluate(type=>{
    const {stage,action,i,before}=Journey.current,layout=Layout.initial(before)
    const chair=type&&layout.find(p=>p.type===type)
    const root=run.w.actor.root,origin=CampTime.now()
    let side=false,stable=0
    // Advance through the normal path and settling animation, measuring
    // the actor itself rather than trusting a selected seat or task name.
    for(let n=0;n<stage.duration*20&&Journey.current;n++){
     stage.onFrame(origin+50*n)
     const q=run.posture||{},pos=root.position
     if(chair&&q.walk>.1){
      const [u,v]=Layout.rotate(pos.x-chair.x,pos.z-chair.z,-chair.r)
      if(Math.abs(u)>.45&&Math.abs(u)<1&&Math.abs(v)<.35)side=true
     }
     // Lounge places each foot separately. A diner still uses chair.
     const settle=q.spa&&q.legs?q.legs.left[3]:chair?q.chair:q.seated
     stable=settle>.98?stable+1:0
     if(stable<12)continue
     const direction=root.rotation.y,shift=.15*(q.bendDown||0)+.175*(q.seated||0)
     const x=pos.x-shift*Math.sin(direction),z=pos.z-shift*Math.cos(direction)
     const y=pos.y+.909-.447*(q.bendDown||0)-.786*(q.seated||0)
     const surface=chair?Layout.support(before.site,layout,chair)+(Game.furnitureHeight[type]||.5):Resources.earth(before,pos.x,pos.z)
     const distance=chair?Math.hypot(x-chair.x,z-chair.z):0
     const facing=chair?Math.cos(direction+chair.r*Math.PI/2):1
     document.querySelector('#pauseWatch').click()
     return {action,i,side,distance,facing,rise:y-surface,logs:run.logs,stump:!!run.w.roots().stump}
    }
    throw Error('No settled pose for '+(type||'ground'))
   },type)
   console.log(place,sample)
   assert.equal(sample.action,place==='moment'?'moment':'rest')
   if(place==='moment')assert.equal(sample.i,4)
   if(type==='campChair')assert(sample.side,'The table blocks the front. Approach from the side.')
   assert(sample.distance<.18&&sample.facing>.94,'Hips should be over the selected seat and facing forward')
   assert(sample.rise>.035&&sample.rise<.22,'Hips should rest at seat height')
   assert(!sample.logs&&!sample.stump,'Resting must not create a temporary log seat')
   if(shot){
    const zoom=await p.evaluate(()=>Math.round((8.1-run.w.orbit().d)/.006))
    await p.mouse.move(485,392);await p.mouse.down();await p.mouse.move(575,354,{steps:4});await p.mouse.up()
    await p.mouse.wheel(0,zoom);await frames()
    await p.screenshot({path:'dev/seat-'+shot+'.jpg',quality:93})
   }
   await finish(p)
   await p.evaluate(()=>{run.w.actor.pose=run.pose})
   await p.waitForFunction(()=>!Planner.running)
  }
  await test('lesson','campChair','lesson')
  await test('choice','armchair')
  await test('moment','campChair')
  await test('custom','custom')
  await test('ground',null,'ground')
  await test('rain','bench')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
