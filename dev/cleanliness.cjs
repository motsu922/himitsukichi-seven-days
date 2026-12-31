'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await page.addInitScript(()=>{
   localStorage.setItem('yaei.zoomFree','1')
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await page.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,110,0));Tempo.set(1)
   const original=Expedition
   Expedition=(w,...args)=>{
    const stage=original(w,...args),draw=stage.frame,pose=w.actor.pose
    const run=window.run={w,stage,draw,pose,t:0}
    w.actor.pose=(t,q)=>{run.q=q;pose(t,q)}
    stage.frame=()=>draw(run.t)
    return stage
   }
   window.fresh=({pond,...values})=>{
    closeMenu()
    const site=pond?Field.survey(0,-350,-244):Field.survey(0,110,0)
    if(site.err)throw Error(site.err)
    s=Object.assign(Game.start(0,site),{eventSeed:1,makeNews:true,tentAt:-1,layout:[],hygiene:19,water:3,raw:2},values)
    hud();world.reset()
   }
   window.stock=q=>[q.hygiene,q.water,q.raw,q.turn]
   window.motion=(op,i)=>{
    const {draw,w,stage}=run,labels=new Set()
    draw(0)
    const start=w.actor.root.position.clone(),pos=w.actor.root.position
    const homeCam=w.cam.position.clone(),orientation=w.cam.quaternion.clone()
    let max=0,work=0,out=0,back=0,at=0,step=0,minY=Infinity,maxY=-Infinity,bank=Infinity
    let closest=Infinity,rotation=0,ratio=1,range=homeCam.distanceTo(pos)
    const previous=pos.clone()
    for(let t=0;t<stage.duration;t+=.09){
     const label=draw(t),dist=start.distanceTo(pos)
     const next=w.cam.position.distanceTo(pos)
     ratio=Math.max(ratio,next/range,range/next);range=next
     rotation=Math.max(rotation,w.cam.quaternion.angleTo(orientation))
     step=Math.max(step,pos.distanceTo(previous));previous.copy(pos)
     max=Math.max(dist,max)
     const q=run.q
     if(q.walk>.2){if(work)back++;else out++}
     if(q.walk||!(q.bendDown>.25&&q.rightHand&&q.leftHand))continue
     closest=Math.min(closest,range)
     labels.add(label);work++
     minY=Math.min(minY,q.rightHand[1]);maxY=Math.max(maxY,q.rightHand[1])
     if(op==='bathe')bank=Math.min(bank,Field.waterInfo(s.map,s.site.x+pos.x,s.site.z+pos.z)[i])
     if(!at&&label===(op==='bathe'?'左腕を洗う':'手を洗う'))at=t+(op==='bathe'?1.5:2.6)
    }
    draw(stage.duration-.01)
    const home=pos.distanceTo(start),drift=w.cam.position.distanceTo(homeCam)
    // Replay the approach for the screenshot. Jumping back in one frame
    // leaves the actor facing home because the yaw solver integrates dt.
    for(let t=0;t<at;t+=.09)draw(t)
    run.t=at;stage.dirty=true
    return {max,step,out,back,work,lift:maxY-minY,bank,home,labels:[...labels],closest,rotation,ratio,drift}
   }
  })
  const fresh=opts=>page.evaluate(opts=>fresh(opts),opts)
  const gauge=page.locator('.miniBars .cleanGauge')
  const water=async()=>{
   await gauge.click()
   await page.locator('#modal .cleanActions [data-a=waterMenu]').click()
  }
  const button=(op,i=0)=>page.locator('#modal [data-a="'+op+'"][data-i="'+i+'"]').first()
  const shot=async name=>{
   if(process.env.CLEAN_SHOTS)await page.screenshot({path:path.join(process.env.CLEAN_SHOTS,'clean-'+name+'.jpg'),quality:90})
  }
  await fresh({water:0})
  assert.equal(await gauge.locator('b').innerText(),'19')
  await water()
  assert(await button('wash').isDisabled())
  assert(await button('bathe',1).isDisabled(),'No boat for the opposite bank')
  await fresh({turn:3});await water()
  assert(await button('bathe').isDisabled(),'No bathing at night')
  await fresh({hygiene:100});await water()
  assert(await button('wash').isDisabled()&&await button('bathe').isDisabled())
  for(const [op,i,initial,expected] of [['wash',0,19,[49,2,2,0]],['bathe',0,19,[89,3,2,0]],['bathe',1,46,[100,3,2,0]]]){
   await fresh({pond:i===1,hygiene:initial})
   await water()
   const action=button(op,i)
   assert(await action.isEnabled())
   await action.scrollIntoViewIfNeeded()
   if(op==='wash')await shot('menu')
   await action.click()
   await page.locator('#pauseWatch').click()
   const timing=await page.evaluate(([op,i])=>{
    const start=Journey.current.before
    return {...Game.timing(start,op,i),elapsed:CampClock.minutes(s)-CampClock.minutes(start)}
   },[op,i])
   assert.equal(timing.work,op==='wash'?5:30)
   assert.equal(timing.travel>0,op==='bathe')
   assert.equal(timing.elapsed,timing.work+timing.travel)
   const result=await page.evaluate(([op,i])=>motion(op,i),[op,i])
   console.log(op,i,result)
   assert(result.work>20&&result.lift>.1&&result.home<.1)
   assert(result.closest<3.5&&result.rotation<.001&&result.ratio<1.32&&result.drift<.01,'Continuous orbit and return to the original view')
   if(op==='bathe'){
    assert(result.max>15&&result.out>10&&result.back>10&&result.step<.6&&result.bank<3)
    assert.deepEqual(result.labels,['顔を洗う','左腕を洗う','右腕を洗う','顔をすすぐ'])
   }
   await page.waitForFunction(()=>!run.stage.dirty)
   await shot(op+i)
   await page.evaluate(()=>{run.w.actor.pose=run.pose})
   await finish(page)
   assert.deepEqual(await page.evaluate(()=>stock(s)),expected)
   assert.deepEqual(await page.evaluate(()=>stock(JSON.parse(localStorage.getItem(key)))),expected)
  }
  for(const [unwell,bruisedUntil,label,need] of [[false,4,'ケガ','bruise'],[true,0,'病気','unwell'],[true,4,'ケガ・病気','both']]){
   await fresh({unwell,bruisedUntil,meds:1})
   assert.equal(await gauge.locator('small').innerText(),label)
   assert.equal(await page.evaluate(()=>Thought.read(s).need),need)
   assert(await page.evaluate(()=>{
    const saved=JSON.stringify(s)
    for(const [op,i] of [['build',0],['wood',0],['get',3]]){
     if(!Game.healthReason(s,op,i)||Game.act(s,op,i))return false
    }
    if(JSON.stringify(s)!==saved)return false
    show('materialsMenu')
    return true
   }))
   assert(await button('wood').isDisabled())
   await page.evaluate(()=>closeMenu())
   if(unwell&&bruisedUntil)await shot('both')
   await gauge.click()
   assert.equal(await page.locator('.cleanDetail strong').innerText(),label)
   assert(await page.evaluate(()=>[...document.querySelectorAll('.cleanGauge,.cleanDetail,.cleanActions')].every(el=>el.clientWidth>=el.scrollWidth-1)))
   if(unwell&&bruisedUntil)await shot('care')
   await page.locator('.cleanDetail [data-a=med]').click()
   assert(await page.evaluate(()=>!s.unwell&&!(s.bruisedUntil>s.turn)&&s.meds===0&&!Game.healthReason(s,'wood',0)))
   assert.equal(await gauge.locator('small').textContent(),'要注意')
  }
  await fresh({unwell:true,hygiene:50})
  await gauge.click()
  await page.locator('.cleanDetail [data-a=rest]').click()
  await finish(page)
  assert(await page.evaluate(()=>!s.unwell))
  assert.deepEqual(errors,[])
  console.log('Mobile hygiene, water costs, return journeys, work animations, health restrictions, first aid and rest passed.')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
