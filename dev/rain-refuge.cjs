'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1160,height:730},reducedMotion:'no-preference'}),errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('showJourneys','false')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,210,0))
   Tempo.set(1)
   const photos=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=photos}
   const pose=rig.actor.pose,watch=world.watch
   world.watch=(...args)=>{
    const stage=watch(...args)
    window.playback={kind:args[0],stage}
    return stage
   }
   window.samples=[]
   rig.actor.pose=(t,o={})=>{
    pose(t,o)
    const {x,y,z}=rig.actor.root.position
    samples.push({x,y,z,walk:o.walk||0,tool:o.tool||'',sit:Math.max(o.seated||0,o.bendDown||0)})
   }
   window.atPoint=(x,z)=>samples.length>=3&&samples.slice(-3).every(a=>Math.hypot(a.x-x,a.z-z)<.12&&a.walk<.1)
  })
  const shot=async name=>{
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   await p.screenshot({path:'dev/rain-'+name+'.jpg',quality:94})
  }
  const waitAt=({x,z})=>p.waitForFunction(({x,z})=>atPoint(x,z),{x,z})
  async function check(type){
   const tent=type==='shelter',cabin=type==='cottage',name=tent?'tent':cabin?'cottage':type==='roof'?'tarp':'large-tarp'
   const {dry,rain,turn,home}=await p.evaluate(type=>{
    const state=Game.start(0,Field.survey(0,210,0))
    const wet=t=>Skills.raining({...state,turn:t})
    const turn=Array.from({length:28},(_,i)=>i+1).find(t=>t%4===1&&!wet(t-1)&&wet(t)&&wet(t+1)&&!wet(t+2))
    if(turn===undefined)throw Error('No two consecutive rainy daylight slots')
    Object.assign(state,{turn:turn-1,eventSeed:1,stress:44,hp:76,full:90})
    const home={type,x:1.5,z:-.75,r:0}
    if(type==='cottage')Object.assign(home,{cw:4,cd:4})
    if(type==='shelter')home.folding=true
    else state.tentAt=-1
    // A seat in the open must not draw a resting camper out into the rain.
    state.layout=[home,{type:'bench',x:-2.25,z:1.75,r:0}]
    for(const item of state.layout)if(Layout.check(state.layout,item))throw Error('Bad fixture '+item.type)
    saved=state;watchOn=false;begin(true)
    window.samples=[]
    const [x,z]=Trail.idle(s),refuge=Trail.refuge({...s,turn})
    if(!refuge||refuge.cover.type!==type)throw Error('Missing refuge for '+type)
    return {dry:{x,z},rain:{x:refuge.x,z:refuge.z},turn,home}
   },type)
   await waitAt(dry)
   await p.mouse.move(575,358);await p.mouse.wheel(0,-1290)
   assert(Math.hypot(rain.x-home.x,rain.z-home.z)<1)
   await p.evaluate(turn=>{
    window.samples=[]
    s.turn=turn;hud();watchOn=true
   },turn)
   await waitAt(rain)
   const path=await p.evaluate(()=>samples.slice())
   assert(path.some(p=>p.walk>.1),name+' should be reached on foot')
   if(tent||cabin){
    // Check where the animated camper crosses the front wall, independent
    // of the path returned by the route planner.
    const gate=home.z+(cabin?1.36:1.5)
    const j=path.findIndex((p,k)=>k&&path[k-1].z>=gate&&p.z<gate)
    assert(j>0,'No entrance crossing')
    const a=path[j-1],b=path[j],x=a.x+(b.x-a.x)*(gate-a.z)/(b.z-a.z)
    assert(Math.abs(x-home.x)<(cabin?.68:.8),'Walked through a wall')
   }
   if(cabin)assert(await p.evaluate(home=>rig.geo.extra0.visible&&!rig.geo.cottageRoof0.visible&&
    Math.abs(rig.actor.root.position.y-Layout.base(s.site,home)-.052)<.001,home))
   assert(await p.evaluate(()=>Skills.raining(s)&&rig.rain.visible&&rig.actor.root.visible))
   await shot(name)
   // Recreate the camp from a rainy save before the next action. The
   // player's return must work even without a preceding change in weather.
   await p.evaluate(()=>{
    window.samples=[]
    saved=structuredClone(s)
    begin(true)
   })
   await waitAt(rain)
   await p.mouse.move(575,358);await p.mouse.wheel(0,-1290)
   for(const [action,i,tool] of [['study',6,'tablet'],['rest',0,'cup']]){
    const work=await p.evaluate(({action,i,x,z})=>{
     window.samples=[];window.playback=null
     if(!Skills.raining(s)||!perform(action,i)||!playback?.stage)throw Error('No rainy '+action+' animation')
     const {stage,kind}=playback
     // Advance the actual journey callback, then freeze the working pose
     // while taking the screenshot, including on slow software renderers.
     for(let t=0;t<stage.duration*.5;t+=.04)stage.onFrame(1+t*1000)
     document.querySelector('#pauseWatch').click()
     stage.dirty=true
     return {kind,pose:samples.at(-1),distance:Math.max(...samples.map(p=>Math.hypot(p.x-x,p.z-z))),
      turn:s.turn,study:s.skills?.[6],message:s.log[0]}
    },{action,i,...rain})
    console.log(name,action,work)
    assert.equal(work.kind,action)
    assert.equal(work.pose.tool,tool)
    assert(work.pose.sit>.7)
    assert(work.distance<.35,'Action left the sheltered spot')
    if(cabin)assert(await p.evaluate(()=>!rig.geo.cottageRoof0.visible&&rig.geo.extra0.visible))
    assert.equal(work.study,50)
    assert.equal(work.turn,turn+(action==='study'?1:2))
    assert.match(work.message,/雨音/)
    await shot(name+'-'+action)
    await p.evaluate(()=>{window.samples=[]})
    await p.locator('#skipWatch').click()
    await p.locator('#watchBar').waitFor({state:'detached'})
    await waitAt(action==='study'?rain:dry)
   }
   assert(await p.evaluate(()=>!Skills.raining(s)&&!rig.rain.visible&&!s.end))
   if(cabin)assert(await p.evaluate(()=>rig.geo.cottageRoof0.visible))
  }
  await check('shelter')
  await check('roof')
  await check('tarp')
  await check('cottage')
  assert.deepEqual(errors,[])
  console.log('Rain refuge OK: entrance, tarp, cottage, seated study, rest and clearing weather')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
