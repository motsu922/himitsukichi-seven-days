'use strict'
// node dev/craft-motion.cjs before | after [saw] [https://...]
// The portable game runs unchanged. Only this inspection camera and clock
// are controlled by the test so the same strike can be compared in both runs.
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const variant=process.argv[2]||'after'
const saw=process.argv.includes('saw')
const url=process.argv.find(v=>/^https?:/.test(v))
assert(['before','after'].includes(variant))
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1152,height:864}}),errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await p.addInitScript(()=>{
   localStorage.setItem('yaei.language','ja')
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await p.goto(url||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForFunction(()=>typeof world!=='undefined'&&world&&document.fonts.status==='loaded')
  await p.evaluate(saw=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
   Object.assign(s,{eventSeed:1,lumber:5,wood:4,clockMinutes:195});hud()
   const play=Expedition,action=FurnitureCare.activity
   FurnitureCare.activity=(w,stop)=>{
    const job=action(w,stop),pose=job.pose
    job.pose=(u,...args)=>{
     const q=pose(u,...args)
     run.u=u;run.q=q;run.duration=job.duration
     return q
    }
    return job
   }
   Expedition=(w,...args)=>{
    window.run={w,t:0}
    const stage=play(w,...args),draw=stage.frame
    run.draw=draw
    stage.frame=()=>{
     const label=draw(run.t)
     if(run.angle){
      const {cam,actor}=w
      const at=(x,y,z)=>actor.root.localToWorld(new THREE.Vector3(x,y,z))
      cam.position.copy(saw?at(-1.67,1.49,1.47):at(-2.16,1.72,.96))
      cam.lookAt(at(-.05,saw?.88:1.145,.24));cam.updateMatrixWorld()
     }
     return label
    }
    return stage
   }
   if(saw){
    s.layout=[{type:'table',x:2,z:3,r:0}];hud();world.reset()
    if(!perform('process',Game.processes.findIndex(x=>x.key==='lumber')))throw Error('Expected sawmill activity')
   }else startEditor()
  },saw)
  const photo=async(tag,t)=>{
   await p.evaluate(async t=>{
    run.t=t
    for(let i=0;i<3;i++){
     Journey.current.stage.dirty=true
     await new Promise(resolve=>requestAnimationFrame(resolve))
    }
   },t)
   await p.screenshot({path:'dev/craft-'+variant+'-'+tag+'.jpg',quality:96})
  }
  if(saw){
   await p.locator('#watchBar').waitFor()
   const report=await p.evaluate(()=>{
    Tempo.set(1);document.querySelector('#pauseWatch').click()
    const {w,draw}=run
    const blade=Object.values(w.geo).find(o=>o.userData.tool==='saw')
    const cuts=[]
    for(let n=0;n<Journey.current.stage.duration*120;n++){
     const t=n/120
     if(draw(t)!=='のこぎりで丸太を挽く'||!blade.visible)continue
     const handle=blade.localToWorld(new THREE.Vector3(-.0955,.0395,0))
     const hand=w.actor.right.getWorldPosition(new THREE.Vector3())
     cuts.push({t,gap:hand.distanceTo(handle),y:blade.position.y})
    }
    run.angle=true
    const t=cuts.slice(Math.floor(.25*cuts.length),Math.floor(.5*cuts.length)).sort((a,b)=>b.y-a.y)[0].t
    run.t=t
    return {samples:cuts.length,t,grip:Math.max(...cuts.map(c=>c.gap))}
   })
   console.log(variant,'saw',JSON.stringify(report))
   await photo('saw',report.t)
   assert(report.samples>60&&Number.isFinite(report.grip))
   if(variant==='after')assert(report.grip<.01,'The right palm should track the saw grip')
   assert.deepEqual(errors,[])
   return
  }
  const edit=a=>p.locator('#designer [data-edit='+a+']').first().click()
  await edit('group2')
  await p.locator('#buildItems [data-kind=table]').click()
  const plot=await p.locator('#plot').boundingBox()
  await p.mouse.click(plot.x+plot.width*.30,plot.y+plot.height*.67)
  await edit('save')
  await p.locator('#watchBar').waitFor()
  const report=await p.evaluate(()=>{
   if(Journey.current.action!=='maintain'||!s.layout.some(p=>p.type==='table'))throw Error('Expected actual table construction')
   Tempo.set(1);document.querySelector('#pauseWatch').click()
   const {w,draw}=run,{root,right}=w.actor,children=root.children,idx=children.indexOf(right)
   const elbow=children[idx-2],upper=children[idx-3],fore=children[idx-1]
   const at=o=>o.getWorldPosition(new THREE.Vector3())
   const frames=[],hz=120
   for(let k=0;k<Journey.current.stage.duration*hz;k++){
    run.t=k/hz;draw(run.t)
    if(run.u>.54)break
    if(run.q?.tool!=='hammer'||run.u<.18)continue
    root.updateMatrixWorld(true)
    const tool=right.getObjectByName('ClawHammer')||right.children.slice(1).find(o=>o.visible)
    if(!tool?.visible)throw Error('Missing hammer at '+run.u)
    const head=tool.localToWorld(new THREE.Vector3(0,.27,0))
    // Probe the striking face against the top of the first nail.
    const nail=w.scene.getObjectByName('CareJoint')?.children.find(o=>o.scale.x===.027&&o.scale.y===.008)
    const contact=nail&&tool.localToWorld(new THREE.Vector3(0,.27,.088)).distanceTo(nail.localToWorld(new THREE.Vector3(0,.5,0)))
    const hand=at(right),joint=at(elbow)
    const shoulder=upper.position.clone().multiplyScalar(2).sub(elbow.position)
    const forward=right.position.z-shoulder.z
    frames.push({u:run.u,t:run.t,hand,head,joint,forward,contact,grip:at(tool).distanceTo(hand),fore:hand.distanceTo(joint),
     upper:2*at(upper).distanceTo(joint),gap:at(fore).distanceTo(hand.clone().lerp(joint,.5))})
   }
   if(frames.length<60)throw Error('Short hammer interval')
   const minima=frames.filter((v,k,a)=>k&&k+1<a.length&&v.head.y<a[k-1].head.y&&v.head.y<=a[k+1].head.y)
   const hit=minima.sort((a,b)=>Math.abs(a.u-.38)-Math.abs(b.u-.38))[0]
   if(!hit)throw Error('Missing hammer swing')
   const peak=frames.filter(v=>v.t<hit.t&&v.t>hit.t-.48).sort((a,b)=>b.head.y-a.head.y)[0]
   const lift=frames.find(v=>v.t>=hit.t+.18)
   const max=f=>Math.max(...frames.map(f)),step=key=>max((v,i)=>i?v[key].distanceTo(frames[i-1][key]):0)
   run.angle=true;run.t=peak.t
   return {samples:frames.length,positions:[peak,hit,lift].map(({t,u,head,hand,forward})=>({t,u,y:head.y,palm:hand.y,forward})),
    travel:peak.head.y-hit.head.y,contact:hit.contact,maxStep:{elbow:step('joint'),hand:step('hand'),head:step('head')},
    grip:max(f=>f.grip),gap:max(f=>f.gap),arm:[max(f=>f.upper),max(f=>f.fore)]}
  })
  console.log(variant,JSON.stringify(report))
  for(const [i,tag] of ['raise','hit','return'].entries()){
   await photo(tag,report.positions[i].t)
  }
  assert(report.travel>.1&&report.positions[2].y>report.positions[1].y+.03)
  if(variant==='after'){
   assert(report.positions.every(p=>p.forward>.12),'Hand must clear the shoulder')
   assert(report.contact<.01,'The hammer should strike the head of the nail')
  }
  assert(report.grip<.01&&report.gap<.01,'Tool and arm must stay attached to the hand')
  assert(report.maxStep.elbow<.065&&report.maxStep.hand<.065&&report.maxStep.head<.1,'No abrupt jumps at 120 Hz')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
