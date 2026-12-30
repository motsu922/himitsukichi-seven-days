'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,220))})
  await page.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const before=await page.evaluate(async()=>{
   // Generate a real snapshot, then switch to the visitor's own wardrobe.
   const host=Game.start(0,Field.survey(0,220,38))
   localStorage.setItem('campOutfitV1',JSON.stringify({gender:'female',cap:'#8b5981',jacket:'#cc9134'}))
   host.playerName='ハル & みどり🌿'
   const invitation=await VisitCode.encode(host,{includeName:true})
   localStorage.removeItem('campOutfitV1')
   const camp=await VisitCode.decode(invitation)
   begin(false,Field.survey(0,320,-36))
   s.wood=7;s.queue=[['get',0]];s.food[0]=3;s.stress=40;s.full=72;s.eventSeed=1
   save();hud()
   // No farm here and no lucky return gift: both inventories must be identical.
   const collect=Souvenirs.collect
   Souvenirs.collect=(base,player)=>collect(base,player,()=>.99)
   const create=VisitLife
   VisitLife=(w,state,ui,visitor,floorAt)=>{
    let npc,colors
    const camper=Camper
    Camper=()=>{
     npc=camper()
     const outfit=npc.outfit
     npc.outfit=settings=>{colors={...settings};outfit(settings)}
     return npc
    }
    let life
    try{life=create(w,state,ui,visitor,floorAt)}finally{Camper=camper}
    const frame=life.frame,direct=life.direct
    let t=0,face=w.actor.root.rotation.y
    const poses={}
    for(const [name,rig] of [['host',npc],['visitor',w.actor]]){
     const pose=rig.pose
     rig.pose=(at,p)=>{poses[name]={tool:p.tool,hand:p.rightHand,angle:p.angle,mouth:p.mouth};pose(at,p)}
    }
    // Only drive the meeting clock. The scene, camera, input and disposal
    // still run through the normal visitor and exploration code.
    life.direct=()=>face
    life.frame=(_,dt,first,...rest)=>frame(t,0,first,...rest)
    window.meeting={colors,poses,life,
     snapshot:()=>[JSON.stringify(s),localStorage.getItem(key),JSON.stringify(state)],
     mesh:name=>w.scene.getObjectByName(name),
     advance(seconds){
      for(let left=seconds;left>1e-6;left-=.08){
       const dt=Math.min(.08,left)
       if(life.active)face=direct(dt,face)
       w.actor.root.position.copy(visitor);w.actor.root.rotation.y=face
       life.center(visitor.clone(),dt,false)
       t+=dt;frame(t,dt,false)
      }
     }}
    return life
   }
   Visits.enter(camp)
   return meeting.snapshot()
  })
  const menu=page.locator('body.visiting #roam #visitLife')
  const option=id=>menu.locator('[data-together='+id+']')
  const press=async id=>{
   await option(id).tap()
   assert.equal(await menu.getAttribute('data-activity'),id==='stop'?'':id)
  }
  const advance=async seconds=>page.evaluate(n=>{
   meeting.advance(n)
   return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  },seconds)
  const say=async who=>{
   const bubble=page.locator('#roam #visitSpeech[data-who='+who+']')
   await bubble.waitFor({state:'visible'})
   const words=await bubble.innerText()
   assert(words.trim().length>0)
   const label=bubble.locator('.visitHost')
   if(who==='host')assert.equal(await label.textContent(),'ハル & みどり🌿')
   else assert.equal(await label.count(),0)
   return words
  }
  const check=async()=>assert.deepEqual(await page.evaluate(()=>meeting.snapshot()),before)
  const grill=()=>page.evaluate(()=>!!meeting.mesh('GuestGrill')?.visible)
  const shot=async name=>page.screenshot({path:'dev/visit-life-'+name+'.jpg',quality:91})
  await menu.waitFor()
  for(const id of ['talk','toast','bbq'])assert(await option(id).isVisible())
  assert(await option('stop').isHidden())
  assert(await page.evaluate(()=>meeting.mesh('CampHost')?.visible&&meeting.colors.gender==='female'&&meeting.colors.cap==='#8b5981'&&Wardrobe.load().gender==='male'))
  await press('talk')
  await advance(1.2)
  const first=await say('host')
  assert(await page.evaluate(()=>meeting.poses.host.mouth>0&&meeting.poses.host.hand[3]>.5))
  await shot('talk')
  await advance(3.55)
  assert.notEqual(await say('visitor'),first)
  assert(await page.evaluate(()=>meeting.poses.visitor.mouth>0))
  await advance(10)
  assert(await option('stop').isHidden())
  await check()
  await press('toast')
  await advance(1.95)
  assert.match(await say('host'),/乾杯/)
  assert(await page.evaluate(()=>Object.values(meeting.poses).every(p=>p.tool==='cup'&&p.hand[1]>1.3)))
  await shot('toast')
  await advance(1.2)
  assert.match(await say('visitor'),/乾杯/)
  await advance(2.85)
  assert(await page.evaluate(()=>Object.values(meeting.poses).every(p=>p.angle<-.5)))
  await advance(4)
  await check()
  await press('bbq')
  await advance(2)
  assert(await grill())
  await say('host')
  await shot('bbq')
  await advance(3)
  await say('visitor')
  await press('stop')
  assert(!await grill())
  assert(await page.locator('#visitSpeech').isHidden())
  assert(await option('talk').isVisible())
  await check()
  await page.setViewportSize({width:1160,height:730})
  await press('bbq')
  await advance(9)
  assert(await grill())
  await say('host')
  await shot('bbq-wide')
  await advance(10)
  await say('visitor')
  await advance(3)
  assert(!await grill()&&await option('stop').isHidden())
  await check()
  // Leaving while another pair of skewers is on the grill must also clean up.
  await press('bbq')
  await advance(2)
  assert(await grill())
  await check()
  await page.evaluate(()=>Tempo.set(0))
  await page.locator('#roam #back').tap()
  await page.locator('#roam').waitFor({state:'detached'})
  assert.equal(await page.locator('#visitLife,#visitSpeech').count(),0)
  assert(await page.evaluate(()=>!meeting.mesh('CampHost')&&!meeting.mesh('GuestGrill')&&!meeting.life.active))
  await check()
  assert.deepEqual(errors,[])
  console.log('Visit life passed: host appearance, speech, replies, toast, BBQ, interruption, exit and unchanged saves')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
