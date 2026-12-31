const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1120,height:750}}),errors=[]
  p.setDefaultTimeout(20000)
  p.on('pageerror',error=>{errors.push(error.message);console.error(error)})
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.wood=30;s.vine=20;s.eventSeed=1;Tempo.set(1)
   const action=Expedition,field=FieldActivity
   FieldActivity=(w,k,s,stop)=>{window.spot=stop;return field(w,k,s,stop)}
   Expedition=(w,...args)=>{
    const stage=action(w,...args)
    window.run={w,stage,seek:0,draw:stage.frame}
    stage.frame=()=>run.draw(run.seek)
    return stage
   }
  })
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>Planner.open())
  await p.locator('[data-plan=tab][data-index="3"]').click()
  let boards=0
  for(const [index,[id,count]] of [[3,1],[4,4],[5,12]].entries()){
   const option=p.locator('#choices [data-plan=plus][data-index="'+id+'"]')
   const icons=await option.locator('.resourceMark').evaluateAll(nodes=>nodes.map(n=>[n.title,+n.querySelector('b').textContent]))
   assert.match(icons[0][0],/^木材/)
   assert.match(icons[1][0],/^板材/)
   assert.deepEqual(icons.map(a=>a[1]),[count,count])
   await option.click()
   boards+=count
   assert.equal(await p.evaluate(()=>Planner.simulate().p.lumber),boards)
   await p.locator('#planner [data-plan=review]').click()
   assert.equal(await p.locator('#planner :is(#projection,.planWhen)').count(),0)
   assert.equal(await p.locator('#choices .job .actionImpact').count(),index+1)
   await p.locator('#planner [data-plan=back]').click()
  }
  assert.deepEqual(await p.evaluate(()=>{
   const {p,blocked}=Planner.simulate()
   return [p.wood,p.lumber,blocked,s.wood,s.lumber||0]
  }),[13,17,false,30,0])
  await p.locator('#planner [data-plan=review]').click()
  await p.locator('[data-plan=clear]').click()
  await p.locator('#planner [data-a=close]').click()
  await p.setViewportSize({width:1120,height:750})
  for(const [id,mode] of [[0,'lap'],[1,'desk'],[2,'desk'],[3,'lap'],[4,'desk'],[5,'tent'],[1,'tent']]){
   const data=await p.evaluate(({id,mode})=>{
    s.layout=mode==='lap'?[]:[{type:'table',x:2,z:3,r:0}]
    if(mode==='tent')for(let t=0;t<80;t++){s.turn=t;if(Skills.raining(s))break}
    hud();world.reset()
    const {source,amount,key,name,yield:produced=1}=Game.processes[id]
    const before=[s[source],s[key]||0]
    if(!perform('process',id))throw Error(Game.processError(s,id)||'no action')
    return {spent:before[0]-s[source],amount,result:s[key]-before[1],produced,key,name,
     mode:spot.sheltered?'tent':spot.surface!=null?'desk':'lap'}
   },{id,mode})
   assert.equal(data.spent,data.amount);assert.equal(data.result,data.produced);assert.equal(data.mode,mode)
   await p.locator('#pauseWatch').click()
   const verify=await p.evaluate(()=>{
    const {w,stage,draw}=run,labels=[],samples=[]
    const meshes=Object.values(w.geo).filter(m=>m.name.startsWith('activity-'))
    const saw=meshes.find(m=>m.userData.tool==='saw'),boards=meshes.find(m=>m.userData.product==='lumber')
    const motion=[],layers=new Set()
    let cutting
    for(let t=0;t<stage.duration;t+=.08){
     const label=draw(t)
     if(labels.at(-1)!==label)labels.push(label)
     if(saw?.visible&&label==='のこぎりで丸太を挽く'){
      motion.push(saw.position.x)
      // Photograph the blade above the log, not buried at the bottom of its kerf.
      if(saw.position.y>.135&&boards.geometry.drawRange.count>0)cutting=t
     }
     if(boards)layers.add(boards.geometry.drawRange.count/boards.geometry.attributes.position.count)
     const visible=meshes.find(m=>m.geometry.drawRange.count>0&&Number.isFinite(m.geometry.drawRange.count))
     if(visible&&visible.geometry.drawRange.count<visible.geometry.attributes.position.count){
      run.seek=t-.78;samples.push(visible.geometry.drawRange.count)
      if(spot.sheltered&&Math.hypot(w.actor.root.position.x-spot.x,w.actor.root.position.z-spot.z)>.01)throw Error('left the roof')
     }
    }
    if(cutting!=null)run.seek=cutting
    // Replay forward into the shot so the follow camera eases to its
    // working angle rather than retaining the final return-to-camp pose.
    for(let t=0;t<run.seek;t+=.08)draw(t)
    stage.dirty=true
    return {labels,coverage:new Set(samples).size,groups:meshes.length,
     stroke:motion.length?Math.max(...motion)-Math.min(...motion):0,stack:[...layers]}
   })
   assert(verify.labels.includes(data.name+'が完成'),JSON.stringify(verify))
   assert(verify.coverage>=3&&verify.groups>=2)
   if(data.key==='lumber'){
    assert(verify.stroke>.15&&verify.labels.includes('板材を重ねる'),JSON.stringify(verify))
    assert.deepEqual(verify.stack,[0,.25,.5,.75,1])
   }
   await frames()
   const path='dev/process-'+data.key+'-'+mode
   await p.screenshot({path:path+'.jpg',quality:92})
   await p.locator('#hikeView').click();await frames()
   await p.screenshot({path:path+'-eye.jpg',quality:92})
   await require('./finish-watch.cjs')(p)
   assert(await p.evaluate(()=>!Object.keys(run.w.geo).some(k=>k.startsWith('activity-'))))
  }
  assert.deepEqual(errors,[])
  console.log('Braiding, weaving, planing, sawing and stacking 1/4/12 bundles, planner, table, lap, rain shelter, POV and cleanup passed')
 }finally{await browser.close()}
})()
