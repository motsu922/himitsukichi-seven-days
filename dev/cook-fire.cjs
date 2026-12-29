const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:760},reducedMotion:'no-preference'}),errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).click()
  await p.evaluate(()=>{
   Field.configure(0);watchOn=false;begin(false,Field.survey(0,210,0));Tempo.set(1)
   Object.assign(s,{wood:15,stone:2,stones:[1,2],serial:3,full:52})
   s.food[0]=s.food[1]=s.food[2]=2
   hud()
   const photos=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=photos}
   const watch=world.watch,pose=rig.actor.pose
   world.watch=(kind,...args)=>{
    const stage=watch(kind,...args)
    window.playback={kind,stage}
    return stage
   }
   rig.actor.pose=(t,o={})=>{window.stance=o;pose(t,o)}
  })
  async function blocked(reason){
   const checks=await p.evaluate(()=>[
    Game.dish(s,1).err,Game.ration(s,1).err,Game.dish(s,0).err,Game.ration(s,0).err,
    perform('cook',1),perform('pack',1),s.food[2],s.turn
   ])
   assert.deepEqual(checks,[reason,reason,'','',false,false,2,0])
  }
  await blocked('火床が必要')
  await click('[data-group=live]');await click('[data-a=cookMenu]')
  assert(await p.locator('#modal [data-a=cook][data-i="1"]').isDisabled())
  await click('#modal [data-a=rationMenu]')
  assert(await p.locator('#modal [data-a=pack][data-i="1"]').isDisabled())
  await click('#modal [data-a=fireMenu]');await click('#modal [data-a=heat]')
  assert.deepEqual(await p.evaluate(()=>[s.pit,s.stone,s.wood,s.heat]),[[1,2],0,13,true])
  await p.evaluate(()=>{
   perform('outFire',0)
   s.layout=Layout.initial(s)
   Object.assign(s.layout.find(o=>o.type==='fire'),{x:2.75,z:2.5})
   s.layout.push({type:'table',x:-3,z:2.25,r:0})
   for(const item of s.layout)if(Layout.check(s.layout,item))throw Error('Invalid fixture: '+item.type)
   hud();watchOn=true
  })
  await blocked('着火が必要')
  // Look across the hearth so the progress controls stay clear of the pot.
  await p.mouse.move(590,360);await p.mouse.down()
  await p.mouse.move(576,314,{steps:3});await p.mouse.up()
  await p.mouse.wheel(0,-115)
  async function prepare(action,index){
   const hot=index===1
   const sample=await p.evaluate(({action,index})=>{
    window.playback=null
    const wood=s.wood
    if(!perform(action,index)||!playback?.stage)throw Error('No animation for '+action+' '+index)
    const {kind,stage}=playback,{actor,scene}=rig
    const fire=s.layout.find(o=>o.type==='fire'),table=s.layout.find(o=>o.type==='table')
    const pos=actor.root.position,dist=item=>Math.hypot(pos.x-item.x,pos.z-item.z)
    // Advance the normal journey callback in small steps. Hold the middle
    // of the work phase so a slow renderer cannot skip over the pan.
    const start=pos.clone(),prev=pos.clone()
    let walking=false,jump=0
    for(let t=0;t<stage.duration*.45;t+=.04){
     stage.onFrame(1+t*1000)
     if(stance.walk>.1)walking=true
     jump=Math.max(jump,prev.distanceTo(pos));prev.copy(pos)
    }
    document.querySelector('#pauseWatch').click();stage.dirty=true
    let pan=false
    scene.updateMatrixWorld(true)
    scene.traverseVisible(o=>{
     if(!o.isMesh||!o.name.startsWith('activity-'))return
     const box=new THREE.Box3().setFromObject(o),center=box.getCenter(new THREE.Vector3())
     if(Math.hypot(center.x-fire.x,center.z-fire.z)<.04&&box.max.y>Layout.base(s.site,fire)+.7)pan=true
    })
    return {kind,cooking:stage.cooking,walking,jump,moved:start.distanceTo(pos),tool:stance.tool,
     fire:dist(fire),table:dist(table),pan,woodSpent:wood-s.wood,
     facing:Math.cos(actor.root.rotation.y-Math.atan2(fire.x-pos.x,fire.z-pos.z))}
   },{action,index})
   console.log(action,index,sample)
   assert.equal(sample.kind,action)
   assert.equal(sample.cooking,hot)
   assert.equal(sample.woodSpent,0)
   assert(sample.walking&&sample.jump<.4&&sample.moved>1)
   assert.equal(sample.pan,hot)
   if(hot){
    assert(sample.fire>=1.1&&sample.fire<1.25&&sample.facing>.97&&sample.table>3)
    assert.equal(sample.tool,'spoon')
   }else assert(sample.table<1.25&&sample.fire>3)
   if(hot&&action==='cook'){
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    await p.screenshot({path:'dev/cook-fire.jpg',quality:94})
   }
   await click('#skipWatch')
   assert(await p.evaluate(()=>!Object.keys(rig.geo).some(k=>k.startsWith('activity-'))))
  }
  await prepare('pack',0)
  assert(await p.evaluate(()=>{watchOn=false;const lit=perform('heat',0);watchOn=true;return lit&&s.wood===11}))
  await prepare('cook',1)
  await prepare('pack',1)
  assert.deepEqual(await p.evaluate(()=>[s.meals,s.portable,s.food[2],s.turn,s.heat]),[[1],[0,1],0,0,true])
  await p.evaluate(()=>{watchOn=false;perform('outFire',0);perform('rest',0);watchOn=true})
  await prepare('cook',0)
  assert.deepEqual(await p.evaluate(()=>[s.meals,s.wood,s.heat]),[[1,0],11,false])
  assert.deepEqual(errors,[])
  console.log('Cooking OK: fire and ignition required, moved hearth and pan, packing and cold meals at table')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
