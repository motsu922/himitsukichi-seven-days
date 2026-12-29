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
   s.wood=30;s.vine=20;s.eventSeed=1;Tempo.set(1);watchOn=true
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
  for(const [id,mode] of [[0,'lap'],[1,'desk'],[2,'desk'],[1,'tent']]){
   const data=await p.evaluate(({id,mode})=>{
    s.layout=mode==='lap'?[]:[{type:'table',x:2,z:3,r:0}]
    if(mode==='tent')for(let t=0;t<80;t++){s.turn=t;if(Skills.raining(s))break}
    hud();world.reset()
    const {source,amount,key,name}=Game.processes[id]
    const before=[s[source],s[key]||0]
    if(!perform('process',id))throw Error(Game.processError(s,id)||'no action')
    return {spent:before[0]-s[source],amount,result:s[key]-before[1],key,name,
     mode:spot.sheltered?'tent':spot.surface!=null?'desk':'lap'}
   },{id,mode})
   assert.equal(data.spent,data.amount);assert.equal(data.result,1);assert.equal(data.mode,mode)
   await p.locator('#pauseWatch').click()
   const verify=await p.evaluate(()=>{
    const {w,stage,draw}=run,labels=[],samples=[]
    const meshes=Object.values(w.geo).filter(m=>m.name.startsWith('activity-'))
    for(let t=0;t<stage.duration;t+=.08){
     const label=draw(t)
     if(labels.at(-1)!==label)labels.push(label)
     const visible=meshes.find(m=>m.geometry.drawRange.count>0&&Number.isFinite(m.geometry.drawRange.count))
     if(visible&&visible.geometry.drawRange.count<visible.geometry.attributes.position.count){
      run.seek=t-.78;samples.push(visible.geometry.drawRange.count)
      if(spot.sheltered&&Math.hypot(w.actor.root.position.x-spot.x,w.actor.root.position.z-spot.z)>.01)throw Error('left the roof')
     }
    }
    // Replay forward into the shot so the follow camera eases to its
    // working angle rather than retaining the final return-to-camp pose.
    for(let t=0;t<run.seek;t+=.08)draw(t)
    stage.dirty=true
    return {labels,coverage:new Set(samples).size,groups:meshes.length}
   })
   assert(verify.labels.includes(data.name+'が完成'),JSON.stringify(verify))
   assert(verify.coverage>=3&&verify.groups>=2)
   await frames()
   const path='dev/process-'+data.key+'-'+mode
   await p.screenshot({path:path+'.jpg',quality:92})
   await p.locator('#hikeView').click();await frames()
   await p.screenshot({path:path+'-eye.jpg',quality:92})
   await p.locator('#skipWatch').click()
   assert(await p.evaluate(()=>!Object.keys(run.w.geo).some(k=>k.startsWith('activity-'))))
  }
  assert.deepEqual(errors,[])
  console.log('Braiding, weaving, planing, material costs, table, lap, rain shelter, POV and cleanup passed')
 }finally{await browser.close()}
})()
