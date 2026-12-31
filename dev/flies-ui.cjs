'use strict'
// Exercise a meal, the idle clock and washing up using the live 3D scene.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.setDefaultTimeout(40000)
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  const capture=async name=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/flies-'+name+'.jpg',quality:94})
  }
  await p.goto('https://yaei.invalid/index.html')
  await require('./finish-watch.cjs').install(p)
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.layout=[...Layout.initial(s),{type:'table',x:-3,z:2.25,r:0}]
   Object.assign(s,{wood:18,heat:true,pit:[1,2],water:8,full:14,stress:50,eventSeed:1})
   s.food.fill(3)
   for(const i of [0,1,2])if(!Game.act(s,'cook',i))throw Error('Cook '+i+Game.dish(s,i).err)
   hud()
   const original=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=original}
   window.meshes=()=>[rig.dishes.at(0),rig.dishes.serving(0),rig.dishes.serving(1)].map(m=>m?.userData.flies??-1)
   window.advanceIdle=n=>{
    const old=CampTime.now
    let now=old()
    try{
     CampTime.now=()=>now;CampClock.reset();CampClock.tick()
     now+=n*1000;CampClock.tick()
    }finally{CampTime.now=old;CampClock.reset()}
   }
   show('cookMenu')
  })
  assert.deepEqual(await p.evaluate(()=>meshes()),[-1,0,0])
  assert.equal(await p.locator('.readyMeals [data-a=eat]').count(),4)
  await capture('menu')
  const tap=async q=>{await p.locator(q).first().tap();await p.evaluate(()=>finishWatch())}
  await tap('.readyMeals [data-a=eat][data-i="1"]')
  assert.deepEqual(await p.evaluate(()=>[s.meals,Game.dirty(s),meshes()]),[[1],1,[0,0,0]])
  await p.evaluate(()=>{
   closeMenu();s.prepared[0].cookedAt=CampClock.minutes(s)-1380
   advanceIdle(59)
  })
  assert.deepEqual(await p.evaluate(()=>meshes()),[0,0,0])
  await p.evaluate(()=>advanceIdle(1))
  assert.deepEqual(await p.evaluate(()=>meshes()),[2,2,0])
  const flyReport=await p.evaluate(()=>{
   const start=s.stress
   advanceIdle(20)
   const dish=rig.dishes.at(0),swarm=dish.getObjectByName('dish-flies-0')
   const plate=rig.dishes.serving(0)
   rig.dishes.tick(0)
   const old=swarm.instanceMatrix.array.slice()
   rig.dishes.tick(1)
   return [s.stress-start,!!plate.getObjectByName('serving-flies-0'),old.some((n,i)=>n!==swarm.instanceMatrix.array[i]),document.querySelector('#dishTap').classList.contains('buzzing'),document.querySelector('.cleanGauge b').textContent===String(s.hygiene)]
  })
  assert.deepEqual(flyReport,[1,true,true,true,true])
  if(process.env.YAEI_CAPTURE){
   const close=await p.evaluate(()=>{
    const {renderer,scene,dishes}=rig
    const spot=dishes.serving(0).position.clone()
    spot.y+=.10
    const camera=new THREE.PerspectiveCamera(42,1.5,.025,50)
    camera.position.copy(spot).add(new THREE.Vector3(.4,.55,.83));camera.lookAt(spot)
    const size=renderer.getSize(new THREE.Vector2())
    renderer.setSize(1080,720,false)
    const previous=rig.cam.position.clone()
    try{
     rig.cam.position.copy(camera.position)
     dishes.tick(1)
     renderer.render(scene,camera)
     return renderer.domElement.toDataURL('image/jpeg',.96)
    }finally{rig.cam.position.copy(previous);renderer.setSize(size.x,size.y,false)}
   })
   fs.writeFileSync('dev/flies-table.jpg',Buffer.from(close.split(',')[1],'base64'))
  }
  await p.evaluate(()=>show('cookMenu'))
  await capture('stale')
  assert.equal(await p.locator('.readyMeals [data-a=tidy][data-i="1"]:enabled').count(),1)
  await tap('.readyMeals [data-a=tidy][data-i="1"]')
  assert.deepEqual(await p.evaluate(()=>[s.prepared.map(d=>d.id),s.water,Game.dirty(s),Game.flies(s),meshes()]),[[2],7,0,0,[-1,0,-1]])
  assert.deepEqual(errors,[])
  console.log(mobile?'WebKit':'Chromium','separate meals, live fly animation, two timers and selective washing up passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
