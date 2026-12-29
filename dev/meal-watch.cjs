'use strict'
// Hold simulation time while inspecting the same rig used by the live journey.
// Exercise the real cook menu, a queued meal, skips, weather and packed food.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1160,height:760},hasTouch:true,reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(45000)
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('campMomentEyes','false')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,210,0));Tempo.set(1);watchOn=true
   const expedition=Expedition
   Expedition=(w,...args)=>{
    const stage=expedition(w,...args)
    if(!stage)throw Error('No journey for '+args[2])
    const pose=w.actor.pose,run=window.run={w,stage,draw:stage.frame,time:0,pose}
    w.actor.pose=(t,q={})=>{run.posture=q;pose(t,q)}
    stage.frame=()=>run.draw(run.time)
    return stage
   }
   window.balance=q=>JSON.stringify([q.turn,q.wood,q.water,q.food,q.fresh,q.full,q.stress,q.skills?.[6],q.ate,q.scraps,q.meals,q.portable,q.queue])
   window.prepare=({i,place,pack,queued})=>{
    const rain=place==='tent',kind=pack?'pack':'cook'
    s=Game.start(0,Field.survey(0,210,0))
    const recipe=(pack?Game.rations:Game.recipes)[i]
    Object.assign(s,{wood:13,water:7,stress:67,full:48,eventSeed:1,tentAt:rain?0:-1,layout:[],serial:3})
    if(recipe[4]){
     s.heat=true;s.pit=[1,2]
     s.layout.push({type:'fire',x:2.75,z:2.25,r:0})
    }
    if(rain){
     for(let t=0;t<50;t++)if(Skills.raining({...s,turn:t})){s.turn=t;break}
     if(!Skills.raining(s))throw Error('No rainy weather')
     s.layout.push({type:'shelter',x:1,z:-.75,r:0,folding:true},{type:'bench',x:-3,z:2.25,r:0})
    }else if(place==='table'){
     s.layout.push({type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3})
    }
    for(const item of s.layout)if(Layout.check(s.layout,item))throw Error('Invalid fixture: '+item.type)
    for(const k in recipe[1])s.food[k]=3
    s.fresh[4]=s.food[4]?[8,8,8]:[]
    s.fresh[5]=s.food[5]?[8,8,8]:[]
    if(queued)s.queue=[[kind,i],['rest',0]]
    hud();world.reset()
    const result=structuredClone(s)
    if(!Game.act(result,kind,i))throw Error('Blocked: '+recipe[0])
    if(queued)result.queue.shift()
    window.expected=balance(result)
    return {name:recipe[0],hot:!!recipe[4]}
   }
   window.seek=at=>{
    const {stage,draw}=run,{root}=run.w.actor
    const previous=root.position.clone()
    let jump=0,travel=0,carried=0,label=''
    while(run.time<at){
     run.time=Math.min(at,run.time+.04)
     label=draw(run.time)
     const step=previous.distanceTo(root.position)
     jump=Math.max(jump,step);travel+=step
     if(label.startsWith('食事を運ぶ')&&run.posture.walk>.1)carried+=step
     previous.copy(root.position)
    }
    stage.dirty=true
    return {label,jump,travel,carried}
   }
  })
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const shot=async name=>{await frames();await p.screenshot({path:'dev/meal-'+name+'.jpg',quality:92})}
  const testBalance=async()=>{
   assert(await p.evaluate(()=>balance(s)===expected&&balance(JSON.parse(localStorage.getItem(key)))===expected),'One serving must correspond to one transaction, including after reload')
  }
  const start=async fixture=>{
   const info=await p.evaluate(fixture=>prepare(fixture),fixture)
   if(fixture.menu){
    await p.locator('[data-group=live]').click()
    await p.locator('[data-a=cookMenu]:visible').click()
    await p.locator('#modal [data-a=cook][data-i="'+fixture.i+'"]').click()
   }else assert(await p.evaluate(({i,pack,queued})=>perform(pack?'pack':'cook',i,!!queued),fixture))
   await p.locator('#pauseWatch').click()
   await testBalance()
   return info
  }
  async function finish(skip){
   if(skip)await p.locator('#skipWatch').click()
   else await p.evaluate(()=>{
    // Drive the normal playback clock up to its automatic end.
    const {stage}=run
    document.querySelector('#pauseWatch').click()
    const now=performance.now()
    for(let n=1;n<1000&&document.querySelector('#watchBar');n++)stage.onFrame(now+200*n)
   })
   assert(await p.evaluate(()=>{
    const {w,pose}=run
    w.actor.pose=pose
    return !document.querySelector('#watchBar')&&!document.body.classList.contains('watching')&&
     !w.actor.root.getObjectByName('Meal')&&!w.scene.getObjectByName('MealDish')&&
     !Object.keys(w.geo).some(k=>k.startsWith('activity-'))
   }),'Meal and cooking props should be released')
   await testBalance()
  }
  for(const fixture of [
   {i:3,place:'table',shot:'soup',menu:true,eyes:true},
   {i:2,place:'table',shot:'fish',queued:true},
   {i:4,place:'standing',shot:'skewer'},
   {i:50,place:'standing',shot:'juice'},
   {i:1,place:'tent',shot:'rain-hot'},
   {i:0,place:'tent',shot:'rain',mobile:true}
  ]){
   if(fixture.mobile)await p.setViewportSize({width:390,height:844})
   const {name,hot}=await start(fixture)
   const prep=await p.evaluate(()=>{
    const {preparation:a,dining:b}=run.stage
    if(!a||!b||b.from<a.to)throw Error('Expected preparation followed by dining')
    const motion=seek((a.from+a.to)/2),pos=run.w.actor.root.position
    return {...motion,seat:b.stop.seat?.type,sheltered:!!b.stop.sheltered,
     dish:b.stop.i,fire:Math.hypot(pos.x-2.75,pos.z-2.25)}
   })
   assert.equal(prep.dish,fixture.i)
   if(hot)assert(prep.fire>1&&prep.fire<1.3,'Cook at the fire')
   if(fixture.place==='table')assert.equal(prep.seat,'campChair')
   if(fixture.place==='standing')assert.equal(prep.seat,undefined)
   assert.equal(prep.sheltered,fixture.place==='tent')
   if(fixture.menu){
    await shot('cooking')
    const carry=await p.evaluate(()=>{const {preparation:a,dining:b}=run.stage;return seek((a.to+b.from)/2)})
    assert(carry.carried>1&&carry.jump<.35)
    await shot('carry')
   }
   const mid=await p.evaluate(()=>{
    const {stage,w}=run,{root}=w.actor,{from,to}=stage.dining
    const motion=seek(from+(to-from)*.278)
    const meal=root.getObjectByName('Meal'),bowl=meal?.getObjectByName('MealDish')
    if(!meal||!bowl)throw Error('Missing serving dish')
    let visible=true
    for(let n=bowl;n;n=n.parent)visible=visible&&n.visible
    const box=new THREE.Box3().setFromObject(bowl)
    const {x,z}=root.position,seat=stage.dining.stop.seat,refuge=w.refuge.current
    return {...motion,visible:visible&&!box.isEmpty(),seated:run.posture.chair||0,open:run.posture.mouth||0,
     distance:w.cam.position.distanceTo(root.position),
     chair:seat&&Math.hypot(x-seat.x,z-seat.z),rain:w.rain.visible,
     dry:refuge&&Math.hypot(x-refuge.x,z-refuge.z)<.08}
   })
   console.log(name,mid)
   assert(mid.visible&&mid.jump<.35&&mid.open>.2&&mid.distance<8)
   assert.equal(mid.label,name+(name.includes('ジュース')?'を飲む':'を食べる'))
   if(fixture.place==='table')assert(mid.seated>.9&&mid.chair<.3&&mid.carried>1,'Walk the meal to the rotated seat')
   if(fixture.place==='tent')assert(mid.dry&&mid.rain,'Stay under cover instead of walking to the bench outside')
   await shot(fixture.shot)
   assert.equal(await p.locator('#phase').innerText(),mid.label)
   if(fixture.eyes){
    await p.evaluate(()=>{const {from,to}=run.stage.dining;seek(from+(to-from)*.33)})
    await p.locator('#hikeView').click();await frames()
    assert(await p.evaluate(()=>run.stage.throughEyes&&run.w.cam.getWorldDirection(new THREE.Vector3()).y<0))
    await shot('pov')
    const q=await p.evaluate(()=>run.w.cam.quaternion.toArray())
    await p.mouse.move(530,400);await p.mouse.down();await p.mouse.move(655,435,{steps:4});await p.mouse.up();await frames()
    assert(await p.evaluate(q=>run.w.cam.quaternion.angleTo(new THREE.Quaternion(...q))>.18,q))
    await p.locator('#hikeView').click();await frames()
   }
   if(fixture.queued){await finish(true);continue}
   const result=await p.evaluate(()=>{
    const {stage,w}=run,{root,right}=w.actor,{from,to}=stage.dining
    const food=root.getObjectByName('Meal').userData
    const level=food.remaining
    let mouth=0,minY=Infinity,maxY=-Infinity,finished=0,least=1
    while(run.time<to-.06){
     seek(run.time+.035)
     mouth=Math.max(mouth,run.posture.mouth||0)
     minY=Math.min(minY,right.position.y);maxY=Math.max(maxY,right.position.y)
     finished=Math.max(finished,food.bites);least=Math.min(least,food.remaining)
    }
    const back=seek(stage.duration-.02)
    return {mouth,hand:maxY-minY,level,least,finished,back}
   })
   assert(result.mouth>.2&&result.hand>.1,JSON.stringify(result))
   assert(result.finished===3&&result.level>result.least&&result.least<.1,JSON.stringify(result))
   assert(result.back.jump<.35,JSON.stringify(result))
   assert.equal(result.back.label,'ごちそうさま')
   await finish(false)
  }
  await start({i:0,pack:true,place:'table'})
  assert(await p.evaluate(()=>{
   seek(run.stage.duration*.5)
   return !run.stage.dining&&!run.w.actor.root.getObjectByName('Meal')&&s.meals.length===0&&s.portable.length===1
  }),'Packed rations stay in the bag')
  await finish(true)
  await start({i:2,place:'table'})
  await finish(true)
  // Sample every recipe, including regional ingredients and late unlocks,
  // without asking the game to spend another portion.
  const count=await p.evaluate(()=>{
   const {w}=run,{root,mouth}=w.actor
   for(const [i,[name]] of Game.recipes.entries()){
    const action=CampMeal(w,s,{i})
    try{
     const meal=root.getObjectByName('Meal')
     w.actor.pose(2.5,action.pose(.278,2.5))
     root.updateMatrixWorld(true)
     const bounds=new THREE.Box3().setFromObject(meal.getObjectByName('MealDish'))
     if(!Number.isFinite(bounds.min.x)||bounds.isEmpty())throw Error('No dish for '+name)
     const lips=mouth.getWorldPosition(new THREE.Vector3())
     const distance=name.includes('ジュース')?bounds.distanceToPoint(lips):
      meal.getObjectByName('MealUtensil').getWorldPosition(new THREE.Vector3()).distanceTo(lips)
     if(!(distance<.04))throw Error(name+' did not reach the mouth')
     w.actor.pose(8,action.pose(.89,8))
     if(meal.userData.bites!==3||meal.userData.remaining!==0)throw Error(name+' did not finish')
    }finally{action.dispose()}
    if(root.getObjectByName('Meal'))throw Error('Dish left behind by '+name)
   }
   return Game.recipes.length
  })
  await testBalance()
  assert.deepEqual(errors,[])
  console.log(count+' recipes, rotated seat, shelter, standing, three bites, POV, skip, queue and single inventory charge passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
