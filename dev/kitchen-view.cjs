'use strict'
const mobile=!!process.env.YAEI_WEBKIT,assert=require('node:assert/strict')
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const browser=await(mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const page=await browser.newPage({locale:'ja-JP',viewport:mobile?{width:390,height:844}:{width:960,height:660},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  await page.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.zoomFree':'1'}))localStorage.setItem(k,v)
  })
  await page.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href)
  await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   s=Game.start(0,Field.survey(0,210,0))
   Object.assign(s,{wood:15,water:8,skills:{6:900},full:45,tentAt:-1,serial:3,eventSeed:1,heat:true,pit:[1,2],layout:[{type:'fire',x:2.75,z:2.25,r:0},{type:'table',x:-1.75,z:2.25,r:1},{type:'campChair',x:-3.5,z:2.25,r:3}]})
   s.food=Game.foods.map(()=>6)
   s.layout[0].x=2.25
   hud();world.reset()
   show('rationMenu')
   const reserve=document.querySelector('[data-a=holdPreserves]')
   reserve.click()
   if(!s.holdPreserves||!JSON.parse(localStorage.getItem(key)).holdPreserves)throw Error('Reserve failed to save')
   document.querySelector('[data-a=holdPreserves]').click()
   if(s.holdPreserves)throw Error('Reserve failed to release')
   closeMenu()
   const photos=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=photos}
   window.runDish=(i,pack)=>{
    world.endWatch()
    const job=window.job=world.watch(pack?'pack':'cook',i,structuredClone(s))
    if(job)job.onFrame=()=>{job.render=true}
    if(!job)throw Error('Missing dish '+i)
    const moves=job.stations.flatMap(leg=>{
     const {firstStep,lastStep,score}=leg.stop
     return score.steps.slice(firstStep,lastStep+1).map(step=>{
      const start=leg.from+step.from-score.steps[firstStep].from
      return {...step,start,span:step.to-step.from,leg}
     })
    })
    window.showStep=(k,v=.5)=>{
     const {start,span,leg,op,label}=moves[k]
     const text=job.frame(start+span*v)
     if(!text.endsWith(label))throw Error([i,pack,k,label,text].join(' '))
     const at=leg.stop.activity.focus.clone()
     if(!Number.isFinite(at.length()+rig.cam.position.length()))throw Error('Bad focus')
     job.dirty=true
     return {op,text,fire:!!leg.stop.hearth,table:!!leg.stop.piece}
    }
    window.checkTransition=k=>{
     const {leg,start}=moves[k]
     if(!k||leg!==moves[k-1].leg)return
     const {right,left}=rig.actor
     job.frame(start-.008)
     const r=right.position.clone(),l=left.position.clone()
     job.frame(start+.008)
     if(r.distanceTo(right.position)>.036||l.distanceTo(left.position)>.036)
      throw Error('Hand discontinuity '+i+' / '+k)
    }
    return moves.length
   }
  })
  if(!process.env.YAEI_SHOTS_ONLY){
   const totals=await page.evaluate(()=>{
    let count=0,steps=0,strokes=0,folds=0
    for(const pack of [false,true])for(const i of (pack?Game.rations:Game.recipes).keys()){
     const n=runDish(i,pack)
     if(n!==Kitchen.recipe(i,pack).length-1)throw Error('Truncated score')
     for(let k=0;k<n;k++){
      checkTransition(k)
      const {table,op,fire}=showStep(k)
      const station=rig.scene.getObjectsByProperty('name','MealInPan').find(o=>o.visible)
      station?.traverseVisible(mesh=>{
       const key=mesh.userData.part
       if(!key)return
       if(key.startsWith('food-')&&(!mesh.material.bumpMap||!mesh.geometry.attributes.uv))
        throw Error('Missing ingredient texture '+key)
       if(['knife','tongs','ladle','spatula','pestle','salt','cup'].includes(key)){
        const at=mesh.getWorldPosition(new THREE.Vector3())
        if(at.distanceTo(rig.actor.right.getWorldPosition(new THREE.Vector3()))>.002)
         throw Error('Detached '+key+' at '+i+' / '+k)
       }
      })
      if(Kitchen.heat.has(op)&&!fire)throw Error('Cold fire '+i+' '+op)
      if(!pack&&[1,9,27,43,64,65,79].includes(i)){
       const recipe=Kitchen.recipe(i,false).slice(1)
       const a=recipe.findIndex(x=>x[0]==='wrap'),b=recipe.findIndex(x=>x[0]==='open')
       if(k>=a&&k<=b){
        let mesh
        station.traverseVisible(m=>{if(m.name==='CookingFoil')mesh=m})
        if(!mesh)throw Error('Missing foil '+i+' / '+k)
        if(op==='wrap'||op==='open'||op==='press'){
         const pos=mesh.geometry.attributes.position,heights=[]
         for(const t of [.02,.24,.44,.62,.8,.98]){
          showStep(k,t)
          let high=-1
          for(let j=0;j<pos.count;j++){
           if(!(pos.getY(j)>=0&&Math.abs(pos.getX(j))<=.335&&Math.abs(pos.getZ(j))<=.185))throw Error('Off board '+i+' / '+k)
           high=Math.max(high,pos.getY(j))
          }
          heights.push(high)
         }
         if(op==='open'){
          if(heights[0]<.09||heights.at(-1)>.008)throw Error('Opening '+i)
          folds++
         }
         if(op==='wrap'&&(heights[0]>.008||Math.max(...heights)<.1))throw Error('Folding '+i+': '+heights)
         showStep(k)
        }
       }
      }
      if(['grate','cut','fillet','mash','press'].includes(op)&&!table)throw Error('No table '+i+' '+op)
      if(station?.children.some(o=>o.visible&&o.children.some(q=>q.userData.part==='knife'))){
       const v=()=>new THREE.Vector3()
       const guide=rig.actor.left.getObjectByName('CookingLeft')
       for(const f of [.125,.375,.625,.875]){
        showStep(k,f)
        const board=station.children.find(o=>o.visible&&o.getObjectByName('ingredients'))
        const stock=board.getObjectByName('ingredients').children[0]
        const knife=board.children.find(o=>o.userData.part==='knife')
        if(!knife?.visible||!guide?.visible)throw Error('Missing grip')
        stock.updateWorldMatrix(true,false)
        const blade=knife.getWorldPosition(v()),side=v().set(1,0,0).transformDirection(knife.matrixWorld)
        let gap=Infinity
        for(const p of guide.userData.pads){
         const pt=guide.localToWorld(p.clone())
         if(pt.clone().sub(blade).dot(side)<.018)throw Error('Fingers in blade path')
         const ray=new THREE.Ray(pt.clone().add(v().set(0,.09,0)),v().set(0,-1,0))
         const mesh=stock.geometry,attr=mesh.attributes.position,hit=v(),a=v(),b=v(),c=v()
         const point=(x,j)=>x.fromBufferAttribute(attr,mesh.index?mesh.index.getX(j):j).applyMatrix4(stock.matrixWorld)
         for(let n=0;n<(mesh.index||attr).count;n+=3){
          if(ray.intersectTriangle(point(a,n),point(b,n+1),point(c,n+2),false,hit))
           gap=Math.min(gap,pt.y-hit.y-.006)
         }
        }
        if(gap<-.005||gap>.006)throw Error('Fingertip gap '+[k,f,gap])
        strokes++
       }
      }
     }
     job.frame(job.duration-.12)
     if(rig.scene.getObjectsByProperty('name','MealInPan').some(o=>o.visible))throw Error('Leftovers')
     world.endWatch()
     if(Object.keys(rig.geo).some(key=>key.startsWith('activity-')))throw Error('Leaked props')
     count++;steps+=n
    }
    return {count,steps,strokes,folds}
   })
   console.log('3D recipe playback',totals)
   assert.equal(totals.count,require('../game').recipes.length+require('../game').rations.length)
   assert(totals.strokes>=640)
   assert.equal(totals.folds,7)
   const camera=await page.evaluate(async()=>{
    runDish(6,false)
    const [a,b]=job.stations
    if(!b||b.from-a.to<.5)throw Error('Expected a walk from board to hearth')
    const sample=()=>{
     let far=0,jump=0,prev
     for(let t=a.to-1.5;t<=b.from+1.5;t+=.045){
      job.frame(t)
      if(!job.prepActive)throw Error('Dropped cooking view between stations')
      const pos=rig.cam.position
      far=Math.max(far,pos.distanceTo(rig.actor.root.position))
      if(prev)jump=Math.max(jump,pos.distanceTo(prev))
      prev=pos.clone()
     }
     return {far,jump}
    }
    const follow=sample()
    job.mealView=true
    for(let n=0;n<7;n++){await new Promise(r=>setTimeout(r,94));job.frame(a.to-2)}
    const close=sample()
    const held=job.mealView
    job.frame(job.duration)
    const released=!job.mealView
    world.endWatch()
    return {follow,close,held,released}
   })
   console.log('Board to hearth',camera)
   assert(camera.held&&camera.released)
   assert(camera.follow.far<5&&camera.close.far<3.5)
   assert(camera.follow.jump<.5&&camera.close.jump<.5)
  }
  if(process.env.YAEI_CAPTURE){
   await page.evaluate(()=>document.body.classList.add('watching'))
   for(const [id,k,near=true,pack=false] of JSON.parse(process.env.YAEI_CAPTURE)){
    const point=await page.evaluate(async({id,k,near,pack})=>{
     runDish(id,pack)
     showStep(k)
     job.mealView=near
     for(let j=0;j<9;j++){
      await new Promise(r=>setTimeout(r,75))
      showStep(k,.57)
     }
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     return showStep(k,.57)
    },{id,k,near,pack})
    console.log(id,point)
    await page.screenshot({path:'dev/kitchen-'+(mobile?'m':'')+(pack?'p':'')+id+'-'+k+(near?'':'-far')+'.jpg',quality:93})
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
