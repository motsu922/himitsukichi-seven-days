'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),nav=require('./nav.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1140,height:740},hasTouch:true}),errors=[]
  p.setDefaultTimeout(50000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0))
   Object.assign(s,{wood:96,stone:6,stones:[1,2,3,4,5,6],serial:7,eventSeed:1,stress:61,full:18,fresh:{4:[5],5:[5]}})
   for(const id of [4,5,25])s.food[id]=1
   hud()
   const photo=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=photo}
   const buildGrill=CampGrill
   CampGrill=(...args)=>{
    const grill=buildGrill(...args),draw=grill.frame
    const tasting=window.tasting={elapsed:0,bites:0,chews:0,savored:false}
    let start,open=false
    grill.frame=(t,a,b,r,eaten)=>{
     const pose=draw(t,a,b,r,eaten)
     if(!eaten)start=t
     else if(!tasting.finished){
      tasting.elapsed=t-start
      tasting.finished=eaten===1
      if(pose?.nibble>.75&&!open)tasting.bites++
      open=pose?.nibble>.75
      if(pose?.chew>.45&&!open)tasting.chews++
      if(pose?.savor>.85)tasting.savored=true
     }
     return pose
    }
    return grill
   }
  })
  const tap=sel=>p.locator(sel).first().tap()
  const edit=k=>tap('#designer [data-edit="'+k+'"]')
  const photo=k=>p.screenshot({path:'dev/grill-stand-'+k+'.jpg',quality:88})
  // The field clock can tick while the player taps the stand. Canceling
  // cooking must still leave every resource and all meal state untouched.
  const status=()=>p.evaluate(()=>{const {clockMinutes,...state}=s;return state})
  const select='#bbq select[aria-label="焼く場所"]'
  await p.evaluate(()=>{
   const batch=Game.processes.findIndex(recipe=>recipe.key==='lumber'&&recipe.yield===12)
   if(!perform('process',batch))throw Error('Unable to mill planks for the stand')
  })
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.wood,s.lumber]),[84,12])
  await nav(p,'craft')
  await edit('craft');await tap('#stoneTab')
  await p.locator('[data-stone-shape]').last().tap()
  assert.equal(await p.inputValue('#role'),'grill')
  assert.match(await p.inputValue('#craftName'),/バーベキュー台/)
  await tap('#finishCraft');await edit('save')
  await require('./finish-watch.cjs')(p)
  const made=await p.evaluate(()=>{
   const items=Layout.initial(s),index=items.findIndex(o=>o.role==='grill')
   GrillUI.open(index)
   const stand=items[index]
   return {index,used:stand.blocks.filter(b=>b[3]).map(b=>b[4]),remaining:s.stones,wood:s.wood,lumber:s.lumber,cost:Layout.woodFor(stand,s)}
  })
  assert.equal(new Set(made.used).size,4)
  assert.deepEqual([...made.used,...made.remaining].sort(),[1,2,3,4,5,6])
  assert.equal(made.wood,84)
  assert(made.cost>0)
  assert.equal(made.lumber,12-made.cost)
  assert.equal(await p.inputValue(select),String(made.index))
  assert.equal(await p.getAttribute('#bbq [data-start]','data-action'),'fireMenu')
  await tap('#bbq [data-quit]')
  await p.waitForSelector('#bbq',{state:'detached'})
  await p.evaluate(()=>{
   if(!perform('heat',0))throw Error('Unable to light the existing campfire')
  })
  await require('./finish-watch.cjs')(p)
  const index=await p.evaluate(()=>{
   const a=Layout.initial(s),i=a.findIndex(o=>o.role==='grill'),stand=a[i]
   // Check a rotated, player-positioned stand, not the original fire.
   Object.assign(stand,{x:2.75,z:1.75,r:1})
   const error=Layout.check(a,stand)
   if(error)throw Error(error)
   s.layout=a;save();hud()
   return i
  })
  const open=async()=>{
   const point=await p.evaluate(async index=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const {cam,canvas}=rig,stand=rig.roots()['extra'+index]
    const pos=stand.position.clone()
    pos.y+=StoneFurniture.top(Layout.initial(s)[index].blocks)+.12
    pos.project(cam)
    const rect=canvas.getBoundingClientRect()
    const x=rect.left+(pos.x+1)*rect.width/2,y=rect.top+(1-pos.y)*rect.height/2
    return {x,y,picked:world.buildView.pick(x,y,true)}
   },index)
   assert.equal(point.picked,index)
   await p.touchscreen.tap(point.x,point.y)
   assert.equal(await p.inputValue(select),String(index))
   assert.equal(await p.locator(select+' option').count(),2)
   for(const id of [4,5,25])await tap('[data-ingredient="'+id+'"]')
   await tap('#bbq [data-start]')
   await p.waitForSelector('body.grilling',{state:'attached'})
  }
  const before=await status()
  await open()
  assert(await p.isDisabled('[data-grill=eat]'))
  const site=await p.evaluate(index=>{
   const pos=rig.scene.getObjectByName('camp-grill').position
   const stand=rig.roots()['extra'+index],fire=rig.roots().fire.position,at=rig.actor.root.position
   const distance=target=>Math.hypot(pos.x-target.x,pos.z-target.z)
   return {offset:distance(stand.position),raised:pos.y-stand.position.y,fire:distance(fire),camper:distance(at)}
  },index)
  assert(site.offset<.01&&site.raised>0&&site.fire>2)
  assert(site.camper>=1.22&&site.camper<2,'Leave room for the skewer handles')
  await photo('desktop')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#firesideBar',{state:'detached'})
  assert.deepEqual(await status(),before)
  assert(await p.evaluate(()=>!rig.scene.getObjectByName('camp-grill')))
  await open()
  await p.setViewportSize({width:390,height:844})
  await p.waitForFunction(()=>parseFloat(document.querySelector('.grillGauge i').style.left)>51)
  await tap('[data-grill=turn]')
  await photo('mobile')
  await p.waitForSelector('[data-grill=eat]:enabled')
  const serving=await p.evaluate(()=>CampClock.minutes(s)+Game.workMinutes(s,'bbq',0))
  await tap('[data-grill=eat]')
  await p.waitForSelector('.bbqBar.served')
  assert.equal(await p.evaluate(()=>CampClock.minutes(s)),serving)
  assert(await p.isDisabled('[data-grill=exit]'))
  await p.keyboard.press('Escape')
  assert(await p.locator('.bbqBar.served').isVisible())
  await p.waitForFunction(()=>{
   const first=rig.scene.getObjectByName('camp-grill').children.filter(o=>o.isGroup)[0]
   return first?.visible&&first.getWorldPosition(new THREE.Vector3()).distanceTo(rig.actor.mouth.getWorldPosition(new THREE.Vector3()))<.16
  })
  await photo('served')
  const distance=await p.evaluate(()=>rig.actor.mouth.getWorldPosition(new THREE.Vector3()).distanceTo(rig.cam.position))
  assert(distance>1&&distance<4,'Keep the camper and skewer in view above the stand')
  await p.waitForFunction(()=>tasting.savored)
  const first=await p.evaluate(()=>tasting)
  assert(first.elapsed>=6&&first.elapsed<8.5&&first.bites===3&&first.chews>=3,'Three bites with chewing and a final pause on the fish')
  await p.evaluate(()=>Tempo.set(3))
  await p.waitForFunction(()=>rig.scene.getObjectByName('camp-grill').children.filter(o=>o.isGroup).every(o=>!o.visible))
  const time=await p.evaluate(()=>tasting.elapsed)
  assert(time>=24-.001&&time<25,'Eight simulation seconds per skewer at all speeds')
  assert(await p.isEnabled('[data-grill=exit]'))
  await tap('[data-grill=exit]')
  await p.waitForSelector('#firesideBar',{state:'detached'})
  const result=await p.evaluate(()=>[s.food[4],s.food[5],s.food[25],s.fresh[4].length,s.fresh[5].length,
   s.turn,s.ate,s.meals.at(-1),s.scraps,s.stress,s.layout.filter(o=>o.role==='grill').length])
  assert.deepEqual(result.slice(0,9),[0,0,0,0,0,0,true,'bbq:4,5,25',1])
  assert(result[9]<61&&result[10]===1)
  assert.deepEqual(errors,[])
  console.log('Stone barbecue stand: craft, fire gate, scene tap, cooking position, cancellation and serving OK',site)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
