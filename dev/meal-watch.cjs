'use strict'
// Hold simulation time while inspecting the same rig used by the live journey.
// Exercise the real cook menu, a queued meal, weather and packed food.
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
   localStorage.setItem('yaei.zoomFree','1')
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('campMomentEyes','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.muted','true')
   localStorage.setItem('yaei.echoShare','0')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,210,0));Tempo.set(1)
   const expedition=Expedition
   Expedition=(w,...args)=>{
    const stage=expedition(w,...args)
    if(!stage)throw Error('No journey for '+args[2])
    const pose=w.actor.pose,run=window.run={w,stage,draw:stage.frame,time:0,pose}
    w.actor.pose=(t,q={})=>{run.posture=q;pose(t,q)}
    stage.frame=()=>run.draw(run.time)
    return stage
   }
   window.balance=q=>JSON.stringify([q.turn,q.wood,q.water,q.food,q.fresh,q.full,q.stress,q.skills?.[6],q.ate,q.scraps,q.meals,q.prepared,q.portable,q.queue])
   window.serving=(action,name)=>{
    const drink=name.includes('ジュース'),count=drink?4:6,seconds=drink?17:26
    if(action.bites!==count||!(Math.abs(action.duration-seconds)<=2))throw Error(name+' has the wrong pace')
    const hits=Array.from({length:count},(_,k)=>action.biteAt(k))
    for(const [k,u] of hits.entries()){
     if(!(u>0&&u<1&&(u-(hits[k-1]||0))*action.duration>1))throw Error(name+' rushes bite '+(k+1))
    }
    return hits
   }
   window.prepare=({i,place,pack,queued,hungry})=>{
    const rain=place==='tent',kind=pack?'pack':'cook'
    s=Game.start(0,Field.survey(0,210,0))
    const recipe=(pack?Game.rations:Game.recipes)[i]
    Object.assign(s,{wood:13,water:7,stress:67,full:hungry?Game.rationThreshold:48,eventSeed:1,tentAt:rain?0:-1,layout:[],serial:3})
    if(!pack&&i>=90)s.skills={6:900}
    if(recipe[4]){
     s.heat=true;s.pit=[1,2]
     s.layout.push({type:'fire',x:2.25,z:2.25,r:0})
    }
    if(rain){
     for(let t=0;t<50;t++)if(Skills.raining({...s,turn:t})){s.turn=t;break}
     if(!Skills.raining(s))throw Error('No rainy weather')
     // A rainy hot meal requires cover over the flame as well as the seat.
     if(recipe[4])s.layout.push(Layout.overFire(s.layout,'roof',s.site))
     s.layout.push({type:'shelter',x:1,z:-.75,r:0,folding:true},{type:'bench',x:-3,z:2.25,r:0})
    }else if(place==='table'){
     s.layout.push({type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3})
    }
    if(Kitchen.needsSpace(i,pack)&&!Game.equipped(s,'desk'))s.layout.push({type:'table',x:-1.75,z:2.25,r:1})
    for(const item of s.layout)if(Layout.check(s.layout,item))throw Error('Invalid fixture: '+item.type)
    for(const k in recipe[1])s.food[k]=3
    s.fresh[4]=s.food[4]?[8,8,8]:[]
    s.fresh[5]=s.food[5]?[8,8,8]:[]
    if(queued)s.queue=[[kind,i],['eat',i],['rest',0]]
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
    assert(await p.evaluate(async()=>{
     const image=new Image();image.src='assets/meals.webp';await image.decode()
     const shots=[...document.querySelectorAll('#modal .mealPhoto')].map(el=>getComputedStyle(el).backgroundPosition)
     return image.width===1440&&image.height===108*Math.ceil(Game.recipes.length/10)&&shots.length>0&&new Set(shots).size===shots.length
    }),'Each recipe needs its own picture')
    await p.locator('#modal [data-a=cook][data-i="'+fixture.i+'"]').click()
   }else assert(await p.evaluate(({i,pack,queued})=>perform(pack?'pack':'cook',i,!!queued),fixture))
   await p.locator('#pauseWatch').click()
   await testBalance()
   return info
  }
  async function finish(){
   await require('./finish-watch.cjs')(p)
   assert(await p.evaluate(()=>{
    const {w,pose}=run
    w.actor.pose=pose
    return !document.querySelector('#watchBar')&&!document.body.classList.contains('watching')&&
     !w.actor.root.getObjectByName('Meal')&&!w.scene.getObjectByName('MealDish')&&
     !Object.keys(w.geo).some(k=>k.startsWith('activity-'))
   }),'Meal and cooking props should be released')
   await testBalance()
  }
  async function eat(i,queued=false){
   await p.evaluate(({i,queued})=>{
    const result=structuredClone(s)
    if(!Game.act(result,'eat',i))throw Error('Meal unavailable: '+i)
    if(queued)result.queue.shift()
    window.expected=balance(result)
    if(!perform('eat',i,queued))throw Error('Eating did not start')
    document.querySelector('#pauseWatch').click()
   },{i,queued})
   await testBalance()
  }
  for(const fixture of [
   {i:3,place:'table',shot:'soup',menu:true,eyes:true},
   {i:2,place:'table',shot:'fish',queued:true},
   {i:4,place:'standing',shot:'skewer'},
   {i:50,place:'standing',shot:'juice'},
   {i:93,place:'table',shot:'steak',menu:true},
   {i:97,place:'table',shot:'bouillabaisse',queued:true},
   {i:99,place:'standing',shot:'herb-tomatoes'},
   {i:101,place:'table',shot:'pumpkin'},
   {i:1,place:'tent',shot:'rain-hot'},
   {i:0,place:'tent',shot:'rain',mobile:true}
  ]){
   if(fixture.mobile)await p.setViewportSize({width:390,height:844})
   const {name,hot}=await start(fixture)
   const kitchen=await p.evaluate(()=>{
    const {preparation:a,dining:b}=run.stage
    if(!a||b||s.meals.length||s.full!==48||Game.dirty(s)||s.prepared.length!==1)throw Error('Preparation must stop before dining')
    const leg=run.stage.stations.find(l=>l.stop.hearth)||a
    const motion=seek((leg.from+leg.to)/2),pos=run.w.actor.root.position
    const pan=run.w.scene.getObjectsByProperty('name','MealInPan').find(p=>p.visible)
    if(!pan||!pan.children.length)throw Error('Missing ingredients in pan for '+a.stop.i)
    return {...motion,fire:Math.hypot(pos.x-2.25,pos.z-2.25)}
   })
   if(hot)assert(kitchen.fire>1&&kitchen.fire<1.3,'Cook at the fire '+JSON.stringify(kitchen))
   if(fixture.menu)await shot('cooking')
   await finish()
   await eat(fixture.i,fixture.queued)
   const prep=await p.evaluate(()=>{
    const {preparation:a,dining:b}=run.stage
    if(a||!b||run.stage.cooking||s.prepared.length)throw Error('Dining must not cook a second time')
    const action=b.stop.activity
    run.hits=serving(action,Game.recipes[b.stop.i][0])
    if(Math.abs(b.to-b.from-action.duration)>.001)throw Error('Playback truncated the meal')
    return {seat:b.stop.seat?.type,sheltered:!!b.stop.sheltered,dish:b.stop.i,seconds:action.duration,bites:action.bites}
   })
   assert.equal(prep.dish,fixture.i)
   if(fixture.place==='table')assert.equal(prep.seat,'campChair')
   if(fixture.place==='standing')assert.equal(prep.seat,undefined)
   assert.equal(prep.sheltered,fixture.place==='tent')
   if(fixture.menu){
    const carry=await p.evaluate(()=>seek(run.stage.dining.from/2))
    assert(carry.carried>.2&&carry.jump<.35)
    await shot('carry')
   }
   const mid=await p.evaluate(()=>{
    const {stage,w}=run,{root}=w.actor,{from,to}=stage.dining
    const motion=seek(from+(to-from)*run.hits[0])
    if(w.scene.getObjectByName('MealInPan')?.visible)throw Error('Second helping left in pan')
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
   console.log(name,prep.seconds+' s',prep.bites+' bites',mid)
   assert(mid.visible&&mid.jump<.35&&mid.open>.2&&mid.distance<8)
   assert.equal(mid.label,name+(name.includes('ジュース')?'を飲む':'を食べる'))
   if(fixture.place==='table')assert(mid.seated>.9&&mid.chair<.3&&mid.carried>.2,'Walk the meal to the rotated seat')
   if(fixture.place==='tent')assert(mid.dry&&mid.rain,'Stay under cover instead of walking to the bench outside')
   await shot(fixture.shot)
   assert.equal(await p.locator('#phase').innerText(),mid.label)
   if(fixture.eyes){
    await p.evaluate(()=>{
     const {from,to}=run.stage.dining
     seek(from+(to-from)*(run.hits[0]+run.hits[1])/2)
    })
    await p.locator('#hikeView').click()
    await p.waitForFunction(()=>run.stage.throughEyes&&!run.stage.dirty&&run.w.cam.getWorldDirection(new THREE.Vector3()).y<0)
    await shot('pov')
    const q=await p.evaluate(()=>run.w.cam.quaternion.toArray())
    await p.mouse.move(530,400);await p.mouse.down();await p.mouse.move(655,435,{steps:4});await p.mouse.up();await frames()
    assert(await p.evaluate(q=>run.w.cam.quaternion.angleTo(new THREE.Quaternion(...q))>.18,q))
    await p.locator('#hikeView').click();await frames()
   }
   if(fixture.queued){await finish();continue}
   const result=await p.evaluate(()=>{
    const {stage,w}=run,{root,right}=w.actor,{to}=stage.dining
    const meal=root.getObjectByName('Meal'),food=meal.userData,bowl=meal.getObjectByName('MealDish')
    let mouth=0,minY=Infinity,maxY=-Infinity,finished=food.bites,least=food.remaining
    let emptyAt,lastVisible
    while(run.time<to-.06){
     seek(run.time+.035)
     mouth=Math.max(mouth,run.posture.mouth||0)
     minY=Math.min(minY,right.position.y);maxY=Math.max(maxY,right.position.y)
     if(food.bites<finished||food.bites>finished+1||food.remaining>least+.00001)throw Error('Meal moved backwards or skipped a bite')
     finished=food.bites;least=food.remaining
     if(least<.00001&&finished===run.hits.length){
      emptyAt??=run.time
      if(meal.visible&&bowl.visible&&bowl.parent)lastVisible=run.time
     }
    }
    const back=seek(stage.duration-.02)
    return {mouth,hand:maxY-minY,least,finished,linger:lastVisible-emptyAt,back}
   })
   assert(result.mouth>.2&&result.hand>.1,JSON.stringify(result))
   assert(result.finished===prep.bites&&result.least===0&&result.linger>=1,JSON.stringify(result))
   assert(result.back.jump<.35,JSON.stringify(result))
   assert.equal(result.back.label,'ごちそうさま')
   await finish()
  }
  await start({i:0,pack:true,place:'table'})
  assert(await p.evaluate(()=>{
   seek(run.stage.duration*.5)
   return !run.stage.dining&&!run.w.actor.root.getObjectByName('Meal')&&s.meals.length===0&&s.portable.length===1
  }),'Packed rations stay in the bag')
  await finish()
  await start({i:0,pack:true,place:'table',hungry:true})
  assert(await p.evaluate(()=>{
   if(!s.lastSnack||s.portable.length||s.meals.length!==1)return false
   const start=run.stage.duration-.85-6.5
   let bites=0,open=false
   for(let step=1;step<130;step++){
    const {label}=seek(start+step*.05)
    if(!label.includes('を食べる'))return false
    const now=run.posture.mouth>.5
    if(now&&!open){
     if(run.posture.tool!=='snack0')return false
     bites++
    }
    open=now
   }
   return bites===2&&!run.posture.tool
  }),'A hungry camper takes two bites from a single ration')
  await finish()
  await start({i:2,place:'table'})
  await finish()
  await p.evaluate(()=>{
   s.food[0]=s.food[1]=s.food[2]=1
   if(!Game.act(s,'savor',0)||!Game.act(s,'cook',1))throw Error('Could not assemble three courses')
   s.heat=false;hud()
  })
  await eat(-1)
  assert.deepEqual(await p.evaluate(()=>{
   const {stage,w}=run,{meal,dining}=stage
   if(stage.preparation||stage.cooking||Game.dirty(s)!==3||s.dishes.some(d=>d.x!==s.dishes[0].x||!d.raised))throw Error('Meal is not at one table')
   const ids=[]
   for(const {index,id,from,to} of meal.courses){
    const motion=seek(dining.from+(from+to)/2)
    const models=w.actor.root.getObjectsByProperty('name','Meal')
    if(motion.jump>.35||models.length!==1||!models[0].visible||models[0].userData.recipe!==id||run.posture.chair<.9)throw Error('Wrong serving: '+id)
    for(let j=0;j<3;j++)if(w.dishes.serving(j).visible!==(j>index))throw Error('Duplicate plate: '+id)
    ids.push(id)
   }
   // A seek directly into the second course must not spend another plate.
   run.draw(dining.from+meal.courses[1].from+2)
   if(meal.id!==0||!meal.savor||s.meals.length!==3)throw Error('Missing special dish')
   return ids
  }),[2,0,1])
  await finish()
  // Sample every recipe, including regional ingredients and late unlocks,
  // without asking the game to spend another portion.
  const count=await p.evaluate(()=>{
   const {w}=run,{root,mouth}=w.actor
   for(const i of ['iceShaver','nutMill']){
    const action=DeviceAction(w,{i})
    try{
     const q=action.pose(.8,4)
     const bowl=w.geo['handheld-'+root.id]
     if(!bowl.visible||bowl.position.y>1.1||q.leftHand[1]>1.1||q.rightHand[1]>1.1)throw Error('Dessert tasted during preparation: '+i)
    }finally{action.dispose()}
   }
   for(const [i,[name]] of Game.recipes.entries()){
    const action=CampMeal(w,s,{i})
    try{
     const meal=root.getObjectByName('Meal'),bowl=meal.getObjectByName('MealDish')
     const hits=serving(action,name),food=meal.userData
     const draw=u=>{
      const t=u*action.duration
      w.actor.pose(t,action.pose(u,t))
      root.updateMatrixWorld(true)
     }
     draw(0)
     if(food.bites!==0||food.remaining!==1)throw Error(name+' was served partly eaten')
     for(const [k,u] of hits.entries()){
      draw(u)
      const bounds=new THREE.Box3().setFromObject(bowl)
      if(!Number.isFinite(bounds.min.x)||bounds.isEmpty())throw Error('No dish for '+name)
      const lips=mouth.getWorldPosition(new THREE.Vector3())
      const distance=name.includes('ジュース')?bounds.distanceToPoint(lips):
       meal.getObjectByName('MealUtensil').getWorldPosition(new THREE.Vector3()).distanceTo(lips)
      if(!(distance<.04))throw Error(name+' did not reach the mouth on bite '+(k+1))
      // After swallowing, the bowl must stay in hand, including the last
      // pause before putting it away. Each bite removes exactly one portion.
      draw((u+(hits[k+1]??1))/2)
      if(!meal.visible||!bowl.visible)throw Error(name+' put the dish away early')
      if(food.bites!==k+1||Math.abs(food.remaining-(1-(k+1)/hits.length))>.00001)throw Error(name+' wrong amount after bite '+(k+1))
     }
    }finally{action.dispose()}
    if(root.getObjectByName('Meal'))throw Error('Dish left behind by '+name)
   }
   return Game.recipes.length
  })
  await testBalance()
  assert.deepEqual(errors,[])
  console.log(count+' recipes, six bites or four sips, pause after eating, two-bite ration, seating, shelter, POV, queue and single charge passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
