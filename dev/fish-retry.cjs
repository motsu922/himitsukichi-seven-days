const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1100,height:716}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  p.setDefaultTimeout(36000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForFunction(()=>typeof world!=='undefined'&&world)
  await p.evaluate(()=>{
   // Observe the real cast animation, including the point the hook comes up.
   const run=Expedition,activity=FieldActivity
   Expedition=(w,terrain,...args)=>{
    window.trip={w,terrain}
    trip.stage=run(w,terrain,...args)
    return trip.stage
   }
   FieldActivity=(w,kind,...args)=>{
    const action=activity(w,kind,...args),pose=action.pose
    if(kind==='fish')action.pose=(u,t,index)=>{
     trip.cast={u,index}
     return pose(u,t,index)
    }
    return action
   }
   window.record=state=>({
    turn:state.turn,time:CampClock.minutes(state),hp:state.hp,stress:state.stress,worms:state.worms,xp:state.skills?.[2]||0,
    fish:state.food[4],fresh:state.fresh[4]?.length||0,book:state.fishBook,attempt:state.lastAttempt,result:state.lastFishing
   })
   Field.configure(0)
  })
  let lastHistory
  for(const test of [
   {seed:37,bait:5,casts:3,caught:3},
   {seed:37,bait:2,casts:2,caught:0},
   {seed:13,bait:4,casts:2,caught:2},
   {seed:6,bait:1,casts:1,caught:1}
  ]){
   await p.setViewportSize(test.caught>=2?{width:390,height:844}:{width:1100,height:716})
   const {before,preview,estimate,actual,minutes,names}=await p.evaluate(({seed,bait})=>{
    const [x,z]=Field.nodes(0)[4]
    begin(false,Field.survey(0,x+78,z))
    s.eventSeed=seed;s.worms=bait;s.queue=[['get',2]];hud()
    const before=record(s),estimate=Game.estimate(s,'get',2),plan=Planner.simulate()
    if(plan.blocked||JSON.stringify(before)!==JSON.stringify(record(s)))throw Error('Invalid or destructive preview')
    if(!perform('get',2,true))throw Error('Could not go fishing')
    Tempo.set(0)
    const names=Object.fromEntries(FishBook.catalog.map(f=>[f.id,f.name]))
    return {before,preview:record(plan.p),estimate,actual:record(s),minutes:plan.minutes,names}
   },test)
   const {casts,caught,success,fishList}=actual.attempt
   assert.deepEqual(actual,preview)
   assert.deepEqual([estimate.hp,estimate.stress,estimate.slots],[actual.hp-before.hp,actual.stress-before.stress,actual.turn-before.turn])
   assert.equal(estimate.work,45+15*(test.casts-1))
   assert(estimate.travel>0)
   assert.equal(minutes,estimate.work+estimate.travel)
   assert.equal(actual.time-before.time,minutes)
   assert.equal(success,test.caught>0)
   assert.equal(caught,test.caught)
   assert.equal(casts.length,test.casts)
   assert.equal(actual.worms,test.bait-test.casts)
   assert.equal(actual.xp-before.xp,(test.casts-Number(success))*30)
   assert.equal(fishList.length,caught)
   assert.deepEqual(actual.result.fishList,fishList)
   assert.equal(actual.result.caught,caught)
   const records=structuredClone(before.book)
   for(const f of fishList){
    const r=records[f.id]??={count:0,best:0}
    assert(names[f.id]&&f.length>0)
    assert.equal(f.first,!r.count)
    assert.equal(f.record,r.count>0&&f.length>r.best)
    r.count++;r.best=Math.max(r.best,f.length)
   }
   assert.deepEqual(actual.book,records)
   const count=book=>Object.values(book).reduce((n,f)=>n+f.count,0)
   assert.equal(count(actual.book)-count(before.book),caught)
   assert.equal(actual.fish-before.fish,caught)
   assert.equal(actual.fresh-before.fresh,caught)
   assert(!(await p.locator('#catchResult').isVisible()))
   const report=await p.evaluate(()=>{
    const {stage,w,terrain}=trip,actor=w.actor,at=actor.root.position,pose=actor.pose
    let sample,home,bank,line,out=false,back=false,label,rows
    const visible=()=>!!document.getElementById('catchResult')?.getClientRects().length
    const rounds=[]
    actor.pose=(t,o)=>{sample=o;pose(t,o)}
    try{
     Tempo.set(3)
     const start=CampTime.now()
     for(let k=0;k<12000;k++){
      stage.onFrame(start+150*k)
      if(!Journey.current)break
      label=document.getElementById('phase').textContent
      home??=at.clone()
      if(label.includes('釣り場へ')&&sample.walk>.5){
       if(visible())throw Error('Result revealed before reaching the bank')
       out=true
      }
      if(label.includes('基地へ戻る')&&sample.walk>.5){
       if((sample.load==='fish')!==s.lastAttempt.success)throw Error('Wrong return cargo')
       if(!visible())throw Error('Result missing on return')
       back=label
      }
      const match=/^(\d+)投目/.exec(label)
      if(!match)continue
      if(!out||back||sample.tool!=='fish')throw Error('No rod at the bank: '+label)
      if(!bank){
       bank=at.clone()
       if(bank.distanceTo(home)<10)throw Error('Camp and bank coincide')
       const yaw=actor.root.rotation.y
       if(terrain.surface(at.x+2*Math.sin(yaw),at.z+2*Math.cos(yaw))>terrain.waterY())throw Error('Rod does not face the water')
       const tackle=w.scene.children.find(g=>g.position.distanceTo(bank)<.2&&g.children.some(m=>m.isLine))
       line=tackle?.children.find(m=>m.isLine)
      }
      if(bank.distanceTo(at)>.01)throw Error('Moved away between casts')
      const index=+match[1]-1,r=rounds[index]??={min:Infinity,max:-Infinity,line:false}
      r.min=Math.min(r.min,sample.angle);r.max=Math.max(r.max,sample.angle)
      r.line||=!!line?.visible;r.label=label
      const {u}=trip.cast,final=index===s.lastAttempt.casts.length-1
      if(visible()!==(final&&u>=.55))throw Error('Incorrect reveal at '+u+' on '+label)
      if(final&&u>=.55&&!rows){
       const panel=document.getElementById('catchResult')
       rows=[...panel.querySelectorAll('[data-catch]')].map(el=>el.textContent)
      }
     }
     if(Journey.current||!visible())throw Error('Missing result after arrival')
     return {rounds,out,back,label,home:at.distanceTo(home),rows}
    }finally{actor.pose=pose;Tempo.set(0)}
   })
   assert(report.out)
   assert.equal(report.rounds.length,casts.length)
   for(const [i,r] of report.rounds.entries()){
    const c=casts[i]
    assert(r.min<0&&r.max>1&&r.line,'Each cast must swing a rod and send out a line')
    assert.equal(c.remaining,test.bait-i-1)
    assert(r.label.includes('残り'+c.remaining)&&r.label.includes('釣果 '+c.total+'/3'),r.label)
    assert(r.label.includes(c.success?c.fish.name:c.remaining?'再挑戦':'エサ切れ'),r.label)
   }
   assert(report.back.includes('合計 '+caught+'匹'))
   assert(report.label.includes('基地に到着')&&report.home<.01)
   await p.locator('#watchBar').waitFor({state:'detached'})
   const result=p.locator('#catchResult')
   assert(await result.isVisible())
   assert(await result.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1
   }),'The result card must fit the viewport')
   const compact=t=>t.replace(/\s/g,'')
   const check=text=>{
    if(!caught)assert.match(compact(text),/釣果0匹.*エサ切れ/)
    for(const f of fishList)assert(compact(text).includes(names[f.id])&&compact(text).includes(f.length+'cm'),text)
   }
   check(await result.innerText())
   assert.equal(report.rows.length,caught)
   const remaining=report.rows.map(compact)
   for(const f of fishList){
    const row=remaining.findIndex(t=>t.includes(names[f.id])&&t.includes(f.length+'cm'))
    assert(row>=0,JSON.stringify({f,remaining}))
    remaining.splice(row,1)
   }
   assert.deepEqual(await p.evaluate(()=>[record(s),record(JSON.parse(localStorage.getItem(key))),s.queue]),[actual,actual,[]])
   await p.evaluate(()=>FishBook.open())
   const history=p.locator('#fishBook [data-last-catch]')
   assert(await history.isVisible())
   lastHistory=await history.innerText()
   check(lastHistory)
   await p.locator('#fishBook .fishHead button').click()
   await p.locator('#fishBook').waitFor({state:'detached'})
   console.log({seed:test.seed,bait:test.bait,casts:casts.length,caught,label:report.label})
  }
  // Hunting can replace the last attempt. The book still remembers the trip.
  await p.evaluate(()=>{delete s.lastAttempt;save()})
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  await p.locator('#ui [data-a=journal]').click()
  await p.locator('#modal [data-a=fishBook]').click()
  assert.equal(await p.locator('#fishBook [data-last-catch]').innerText(),lastHistory)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
