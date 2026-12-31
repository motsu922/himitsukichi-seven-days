'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1180,height:740}}),errors=[]
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).click()
  const action=async name=>{
   await require('./nav.cjs')(p,name)
   await click('[data-a="'+name+'"]:visible')
  }
  const resume=async()=>{await p.reload();await p.locator('body.play #campDock').waitFor()}
  const inspect=()=>p.evaluate(()=>{
   // Inspect the live rendering environment, including after a full reload.
   const postcard=CampPhotos
   let w
   try{CampPhotos=env=>env;w=world.postcard()}finally{CampPhotos=postcard}
   const dish=w.dishes.at(0),item=s.dishes?.[0],stored=JSON.parse(localStorage.getItem(key))
   const result={count:Game.dirty(s),water:s.water,raw:s.raw,scraps:s.scraps,
    saved:stored.dishes,savedWater:stored.water,mesh:!!dish,geometry:!!w.geo['dirty-dishes-0']}
   if(!dish)return result
   const table=Layout.initial(s).find(o=>o.type==='table'),[width,depth]=Layout.dimensions(table)
   const top=CampDishes.surface(s,Layout.initial(s),table)
   const {x,y,z}=dish.position
   return {...result,item,x,y,z,vertices:dish.geometry.attributes.position.count,
    onTable:Math.abs(x-table.x)<width/2&&Math.abs(z-table.z)<depth/2&&Math.abs(y-top)<.015,
    visible:dish.visible&&dish.parent===w.scene&&w.geo[dish.name]===dish,
    messy:dish.userData.messy,id:dish.userData.id}
  })
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   // Put the preparation fire far away from the only dining chair.
   Object.assign(s,{full:42,stress:10,eventSeed:1,water:0,raw:1,heat:true,pit:[1,2],tentAt:-1,serial:3,
    layout:[{type:'fire',x:2.75,z:2.25,r:0},{type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3}]})
   for(const item of s.layout)if(Layout.check(s.layout,item))throw Error('Invalid fixture: '+item.type)
   s.food[2]=1
   save();hud();world.reset()
  })
  await action('cookMenu')
  await click('#modal [data-a=cook][data-i="1"]')
  assert(await p.evaluate(()=>Journey.current?.stage.preparation&&!Journey.current.stage.dining&&s.full===42&&s.prepared[0].id===1))
  await finish(p)
  assert.equal((await inspect()).count,0)
  await resume()
  await action('cookMenu')
  await click('#modal [data-a=eat][data-i="1"]')
  const dining=await p.evaluate(()=>{
   const {stage}=Journey.current,{stop}=stage.dining
   if(stop.seat?.type!=='campChair')throw Error('Expected seated dining')
   return {x:stop.seat.x,z:stop.seat.z}
  })
  await finish(p)
  const after=await inspect()
  assert(after.visible&&after.geometry&&after.vertices>100&&after.onTable&&after.messy)
  assert.deepEqual([after.count,after.scraps,after.water,after.raw,after.id],[1,1,0,1,1])
  assert(Math.hypot(dining.x-after.x,dining.z-after.z)<1.8,'Dishes stay at the seat where the meal ended')
  assert.deepEqual([after.item.x,after.item.z],[after.x,after.z])
  assert.deepEqual(after.saved,[after.item])
  await resume()
  assert.deepEqual(await inspect(),after)
  await p.setViewportSize({width:390,height:844})
  await action('tidy')
  assert(await p.evaluate(()=>!Journey.current&&document.querySelector('#toast').textContent.includes('1L')))
  assert.deepEqual(await inspect(),after,'Raw water alone must not start washing or remove the dish')
  await action('waterMenu')
  await click('#modal [data-a=boil]')
  await finish(p)
  const ready=await inspect()
  assert(ready.visible&&ready.onTable&&ready.water===1&&ready.raw===0)
  await action('tidy')
  assert.equal(await p.evaluate(()=>Journey.current?.action),'tidy')
  await finish(p)
  const clean=await inspect()
  assert.deepEqual(clean,{count:0,water:0,raw:0,scraps:0,saved:[],savedWater:0,mesh:false,geometry:false})
  await resume()
  assert.deepEqual(await inspect(),clean)
  await p.evaluate(()=>{
   const now=CampClock.minutes(s)
   s.water=2
   s.prepared=[{id:1,cookedAt:now},{id:2,cookedAt:now-1440}]
   Game.leaveDish(s,0)
   hud()
   const postcard=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=postcard}
   if(!rig.dishes.serving(0).visible||!rig.dishes.serving(1).visible)throw Error('Missing meal')
   if(!perform('tidy',0))throw Error('No ordinary washing')
   const {stage}=Journey.current
   for(let t=0;t<stage.duration;t+=.25){
    stage.frame(t)
    if(!rig.dishes.serving(0).visible||!rig.dishes.serving(1).visible)throw Error('Ordinary washing removed food')
   }
  })
  await finish(p)
  assert.deepEqual(await p.evaluate(()=>{
   if(s.prepared.length!==2||!perform('tidy',1))throw Error('No discard order')
   const {stage}=Journey.current
   const fresh=rig.dishes.serving(0),old=rig.dishes.serving(1)
   let collect=false,washed=false
   for(let t=0;t<stage.duration;t+=.15){
    const label=stage.frame(t)
    if(label==='食べ残しを集める'&&!old.visible)collect=true
    if(label==='食器を洗う'&&!old.visible)washed=true
    if(!fresh.visible)throw Error('Discard order reached a fresh plate')
   }
   return [collect,washed,s.prepared.map(q=>q.id),s.water]
  }),[true,true,[1],0])
  await finish(p)
  assert(await p.evaluate(()=>rig.dishes.serving(0).visible&&!rig.dishes.serving(1)&&!Game.dirty(s)))
  assert.deepEqual(errors,[])
  console.log('Clean table: actual meal seat, visible scraps, save/reload, missing water, boil, wash once and remove mesh')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
