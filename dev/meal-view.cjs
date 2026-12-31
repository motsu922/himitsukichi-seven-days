'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1050,height:720},hasTouch:true})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.echoShare','0')
   localStorage.setItem('yaei.muted','true')
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   const original=Expedition
   Expedition=(w,...args)=>{
    const stage=original(w,...args),draw=stage.frame
    const shot=window.shot={w,stage,t:0}
    stage.frame=()=>draw(shot.t)
    return stage
   }
   window.prepare=id=>{
    s=Game.start(0,Field.survey(0,210,0))
    Object.assign(s,{wood:14,water:6,full:48,tentAt:-1,serial:3,heat:true,pit:[1,2],layout:[{type:'fire',x:2.75,z:2.25,r:0}]})
    if(id===3)s.layout.push({type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3})
    for(const item in Game.recipes[id][1])s.food[item]=3
    s.fresh[4]=s.food[4]?[8,8,8]:[]
    hud();world.reset()
    if(!perform('cook',id))throw Error('Failed to start '+id)
    document.querySelector('#pauseWatch').click()
    shot.saved=JSON.stringify(s)
   }
   window.seek=t=>{shot.t=t;shot.stage.dirty=true}
   window.camera=()=>[...shot.w.cam.position.toArray(),...shot.w.cam.quaternion.toArray(),shot.w.cam.fov]
   window.framing=()=>{
    const {cam}=shot.w,dish=shot.stage.meal.dish
    const radius=shot.stage.dining.stop.i===3?.114:.133
    const h=radius===.114?.091:.037
    const rim=Array.from({length:32},(_,i)=>{
     const t=i*Math.PI/16
     return dish.localToWorld(new THREE.Vector3(radius*Math.cos(t),h,radius*Math.sin(t))).project(cam)
    })
    const extent=k=>[Math.min(...rim.map(v=>v[k])),Math.max(...rim.map(v=>v[k]))]
    const [left,right]=extent('x'),[bottom,top]=extent('y')
    const deck=document.querySelector('.watchDeck')
    const span=(right-left)*innerWidth/(2*Math.min(innerWidth,innerHeight))
    return {span,left,right,top,bottom,above:innerHeight*(1-bottom)/2<deck.getBoundingClientRect().top,fit:deck.clientWidth>=deck.scrollWidth-1}
   }
  })
  const food=page.locator('#mealView'),pov=page.locator('#hikeView')
  async function toggle(button,active){
   await button.click()
   await page.waitForFunction(active=>shot.stage.mealView===active&&!shot.stage.dirty&&!shot.stage.viewMoving,active)
  }
  for(const id of [3,2]){
   if(id===2)await page.setViewportSize({width:390,height:844})
   await page.evaluate(id=>prepare(id),id)
   assert(await food.isHidden())
   await page.evaluate(()=>seek(shot.stage.preparation.from+1.5))
   await food.waitFor()
   await page.waitForFunction(()=>shot.stage.prepActive&&!shot.stage.dirty&&!shot.stage.viewMoving)
   const prep=await page.evaluate(()=>camera())
   await toggle(food,true)
   assert(await page.evaluate(()=>shot.stage.prepActive&&!shot.stage.diningActive&&Journey.current.paused))
   assert.notDeepEqual(await page.evaluate(()=>camera()),prep)
   await toggle(food,false)
   assert(prep.every((v,j)=>Number.isFinite(v)))
   assert((await page.evaluate(()=>camera())).every((v,j)=>Math.abs(v-prep[j])<1e-6),'Restore cooking camera')
   assert(await page.evaluate(()=>!shot.stage.dining&&s.full===48&&s.prepared.length===1&&!Game.dirty(s)))
   await require('./finish-watch.cjs')(page)
   await page.evaluate(id=>{
    s.heat=false
    if(!perform('eat',id)||shot.stage.preparation||!shot.stage.dining)throw Error('Dining without a fire: '+id)
    document.querySelector('#pauseWatch').click()
    shot.saved=JSON.stringify(s)
   },id)
   await page.evaluate(()=>seek(shot.stage.dining.from+1.69))
   await food.waitFor()
   await page.waitForFunction(()=>shot.stage.diningActive&&!shot.stage.dirty&&!shot.stage.viewMoving)
   assert.equal(await food.getAttribute('aria-label'),'料理を近くで見る')
   const before=await page.evaluate(()=>camera())
   await toggle(food,true)
   assert.equal(await food.getAttribute('aria-pressed'),'true')
   const framing=await page.evaluate(()=>framing())
   console.log(id,framing)
   assert(framing.left>-.98&&framing.right<.98&&framing.bottom>-.98&&framing.top<.98)
   assert(framing.span>.5&&framing.span<.92&&framing.above&&framing.fit)
   if(process.env.MEAL_VIEW_SHOTS)await page.screenshot({path:path.join(process.env.MEAL_VIEW_SHOTS,'meal-view-'+id+'.jpg'),quality:92})
   await toggle(food,false)
   const restored=await page.evaluate(()=>camera())
   assert(before.every((v,j)=>Math.abs(v-restored[j])<1e-6),'Restore the paused camera')
   await toggle(pov,false)
   assert.equal(await pov.getAttribute('aria-pressed'),'true')
   await toggle(food,true)
   assert.equal(await pov.getAttribute('aria-pressed'),'false')
   await toggle(food,false)
   assert.equal(await pov.getAttribute('aria-pressed'),'true')
   await toggle(pov,false)
   assert.equal(await pov.getAttribute('aria-pressed'),'false')
   assert(await page.evaluate(()=>JSON.stringify(s)===shot.saved&&Journey.current.paused))
   await page.evaluate(()=>seek(shot.stage.dining.to+.01))
   await food.waitFor({state:'hidden'})
   await require('./finish-watch.cjs')(page)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
