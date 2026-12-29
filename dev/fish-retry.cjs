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
  await p.evaluate(()=>{
   // Only drive the clock. Keep the real shore, gear, pose, UI and save path.
   const run=Expedition
   Expedition=(w,terrain,...args)=>{
    const stage=run(w,terrain,...args)
    window.trip={stage,w,terrain,clock:0,draw:stage.frame}
    stage.frame=()=>trip.draw(trip.clock)
    return stage
   }
   window.record=state=>({
    turn:state.turn,hp:state.hp,stress:state.stress,worms:state.worms,xp:state.skills?.[2]||0,
    fish:state.food[4],fresh:state.fresh[4]?.length||0,book:state.fishBook,attempt:state.lastAttempt
   })
   Field.configure(0);watchOn=true
  })
  for(const test of [
   {seed:37,bait:5,casts:3,success:true},
   {seed:37,bait:2,casts:2,success:false},
   {seed:13,bait:4,casts:2,success:true,skip:true}
  ]){
   const {before,preview,estimate,actual,minutes}=await p.evaluate(({seed,bait})=>{
    const [x,z]=Field.nodes(0)[4]
    begin(false,Field.survey(0,x+78,z))
    s.eventSeed=seed;s.worms=bait;s.queue=[['get',2]];hud()
    const before=record(s),estimate=Game.estimate(s,'get',2),plan=Planner.simulate()
    if(plan.blocked||JSON.stringify(before)!==JSON.stringify(record(s)))throw Error('Invalid or destructive preview')
    if(!perform('get',2,true))throw Error('Could not go fishing')
    return {before,preview:record(plan.p),estimate,actual:record(s),minutes:plan.minutes}
   },test)
   await p.locator('#pauseWatch').click()
   const {casts,caught,success}=actual.attempt
   assert.deepEqual(actual,preview)
   assert.deepEqual([estimate.hp,estimate.stress,estimate.slots],[actual.hp-before.hp,actual.stress-before.stress,1])
   assert.equal(minutes,45+15*(test.casts-1))
   assert.equal(actual.turn,before.turn+1)
   assert.equal(success,test.success)
   assert.equal(casts.length,test.casts)
   assert.equal(actual.worms,test.bait-test.casts)
   assert.equal(actual.xp-before.xp,(test.casts-Number(success))*30)
   assert(success?caught>=1&&caught<=3:caught===0)
   const count=book=>Object.values(book).reduce((n,f)=>n+f.count,0)
   assert.equal(count(actual.book)-count(before.book),caught)
   assert.equal(actual.fish-before.fish,caught)
   assert.equal(actual.fresh-before.fresh,caught)
   const report=await p.evaluate(skip=>{
    const {stage,w,terrain}=trip,actor=w.actor,at=actor.root.position,pose=actor.pose
    let sample,home,bank,line,out=false,back=false,label
    const rounds=[]
    actor.pose=(t,o)=>{sample=o;pose(t,o)}
    try{
     for(trip.clock=0;trip.clock<stage.duration;trip.clock+=.15){
      label=stage.frame(trip.clock)
      home??=at.clone()
      if(label.includes('釣り場へ')&&sample.walk>.5)out=true
      if(label.includes('基地へ戻る')&&sample.walk>.5){
       if((sample.load==='fish')!==s.lastAttempt.success)throw Error('Wrong return cargo')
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
      if(skip&&label.includes('再挑戦'))break
     }
     trip.clock=Math.min(trip.clock,stage.duration-.01)
     stage.dirty=true
     return {rounds,out,back,label,home:at.distanceTo(home)}
    }finally{actor.pose=pose}
   },!!test.skip)
   assert(report.out)
   assert.equal(report.rounds.length,test.skip?1:casts.length)
   for(const [i,r] of report.rounds.entries()){
    const c=casts[i]
    assert(r.min<0&&r.max>1&&r.line,'Each cast must swing a rod and send out a line')
    assert.equal(c.remaining,test.bait-i-1)
    assert(r.label.includes('残り'+c.remaining)&&r.label.includes('釣果 '+c.total+'/3'),r.label)
    assert(r.label.includes(c.success?c.fish.name:c.remaining?'再挑戦':'エサ切れ'),r.label)
   }
   if(!test.skip){
    assert(report.back.includes('合計 '+caught+'匹'))
    assert(report.label.includes('基地に到着')&&report.home<.01)
   }
   await p.waitForFunction(text=>document.querySelector('#phase')?.textContent===text,report.label)
   await p.locator('#skipWatch').click()
   await p.locator('#watchBar').waitFor({state:'detached'})
   assert.deepEqual(await p.evaluate(()=>[record(s),record(JSON.parse(localStorage.getItem(key))),s.queue]),[actual,actual,[]])
   console.log({seed:test.seed,bait:test.bait,casts:casts.length,caught,label:report.label})
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
