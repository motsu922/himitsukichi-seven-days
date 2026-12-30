const {chromium}=require('playwright'),assert=require('node:assert/strict')
const finishWatch=require('./finish-watch.cjs')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   // Hold a real expedition at the same point while interacting with the
   // scene. Sample its original frames for the entire out-and-back trip.
   const play=Expedition,tracked=new WeakSet()
   Expedition=(w,...args)=>{
    const stage=play(w,...args),draw=stage.frame
    window.trip={w,stage,draw,seek:.6,duration:stage.duration}
    stage.frame=()=>draw(trip.seek)
    if(!tracked.has(w.actor)){
     const pose=w.actor.pose
     tracked.add(w.actor)
     w.actor.pose=(t,o)=>{trip.pose=o;pose(t,o)}
    }
    return stage
   }
   window.stats=()=>[s.wood,CampClock.minutes(s),s.hp,s.full,s.hydration,s.stress,s.hygiene]
  })
  const panel=p.locator('#observation .notesTree'),confirm=p.locator('#observation [data-lens=chop]')
  for(const along of [false,true]){
   await p.evaluate(along=>{
    Field.configure(1);begin(false,Field.survey(0,147,-29));s.eventSeed=1
    if(along)s.bag.push(3)
    s.queue=[['rest',0]];hud()
    if(along&&!perform('get',0))throw Error('Could not start gathering outing')
   },along)
   await p.locator('#trailTree').waitFor()
   if(along)await p.locator('#trailTree').tap()
   else{
    await p.evaluate(()=>{s.hp=2})
    await p.locator('#trailTree').tap()
    assert.match(await panel.locator('strong').innerText(),/体力不足/)
    assert.equal(await confirm.count(),0)
    await p.locator('#observation [data-notes-close]').tap()
    await p.locator('#observation').waitFor({state:'detached'})
    await p.evaluate(()=>{s.hp=100})
    const point=await p.evaluate(()=>{
     const trees=world.fieldNotes.visible().filter(o=>o.tree&&document.elementFromPoint(o.x,o.y)?.id==='scene')
     const distance=o=>Math.hypot(o.item.x+.65,o.item.z-4.08)
     const row=trees.sort((a,b)=>distance(a)-distance(b))[0]
     return [row.x,row.y]
    })
    await p.touchscreen.tap(...point)
   }
   await panel.waitFor()
   const key=await panel.getAttribute('data-key')
   assert(key)
   const before=await p.evaluate(({along,key})=>{
    const row=world.fieldNotes.visible().find(o=>o.tree&&o.item.key===key)
    const {name,x,z}=row.item
    const start=along?trip.w.actor.root.position.toArray():null
    return {name,x,z,start,turn:s.turn,stats:stats(),queue:s.queue,progress:along?trip.stage.routeProgress:0}
   },{along,key})
   const amount=along?3:2,work=along?15:20,minutes=work+1
   assert((await p.locator('#observation header').innerText()).includes(before.name))
   const text=await panel.innerText()
   assert(await confirm.isVisible(),text)
   assert(text.includes('＋'+amount),text)
   assert.equal(text.includes('寄り道'),along)
   const cost=panel.locator('.actionImpact')
   assert.match(await cost.getAttribute('aria-label'),new RegExp(minutes+'分.*作業'+work+'分.*徒歩1分.*体力 −2.*ストレス ＋3.*清潔 −4'))
   await confirm.tap()
   await p.locator('#observation').waitFor({state:'detached'})
   await p.locator('#watchBar').waitFor()
   const report=await p.evaluate(({along,before,key})=>{
    const {stage,w,draw}=trip,at=w.actor.root.position
    const time=along?stage.duration-trip.duration:stage.duration,from=along?trip.seek:0
    const start=before.start||[at.x,at.y,at.z]
    if(!along){draw(0);start[0]=at.x;start[2]=at.z}
    let walked=false,cut=false,down=false,sawn=false,returned=false,steady=true
    const fresh=!along||s.wood===before.stats[0]&&!s.picked?.[key]&&!stage.canDetour&&!!stage.treeDetour({key}).reason
    for(let dt=0;dt<time;dt+=.08){
     const label=draw(from+dt)
     if(trip.pose.walk>.3&&(!along||label.includes('寄り道')))walked=true
     if(walked&&label.includes('伐採')&&trip.pose.tool===(along?'axe':'chopper')&&Math.hypot(at.x-before.x,at.z-before.z)<1.3)cut=true
     if(cut&&label.includes('幹が倒れる'))down=true
     if(down&&label.includes('切り分け')&&trip.pose.tool===(along?'axe':'chopper'))sawn=true
     if(sawn&&trip.pose.walk>.3&&(!along||label.includes('元の道へ戻る')))returned=true
     if(along&&Math.abs(stage.routeProgress-before.progress)>1e-6)steady=false
    }
    trip.seek=from+time+(along?.0001:-.0001)
    draw(trip.seek)
    const copy=structuredClone(s),previous=JSON.stringify(copy)
    const duplicate=Game.act(copy,'chop',0,true,'hearth',undefined,key)
    return {time,fresh,walked,cut,down,sawn,returned,steady,resumed:!along||stage.canDetour,
     distance:Math.hypot(at.x-start[0],at.z-start[2]),turn:s.turn,picked:s.picked?.[key],queue:s.queue,
     stats:stats(),duplicate:duplicate||JSON.stringify(copy)!==previous}
   },{along,before,key})
   console.log({along,key,...report})
   assert(report.time>4&&report.fresh&&report.walked&&report.cut&&report.down&&report.sawn&&report.returned)
   assert(report.steady&&report.resumed&&report.distance<.01)
   assert.equal(report.duplicate,false)
   assert.equal(report.turn,before.turn)
   assert.equal(report.picked,before.turn+9)
   assert.deepEqual(report.queue,before.queue)
   assert.deepEqual(report.stats,[amount,minutes,-2,-4,-3,3,-4].map((n,i)=>before.stats[i]+n))
   await finishWatch(p)
   await p.waitForFunction(key=>!world.fieldNotes.visible().some(o=>o.item.key===key),key)
   const saved=()=>p.evaluate(key=>[s.wood,s.picked[key],s.log.filter(l=>l.includes('近くの木を伐採')).length],key)
   const expected=[report.stats[0],report.picked,1]
   assert.deepEqual(await saved(),expected)
   if(along){
    await p.reload()
    await p.locator('body.play #campDock').waitFor()
    assert.deepEqual(await saved(),expected)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Single-tree logging at camp and en route, tools, costs, return path, one reward and persistence passed')
 }finally{await b.close()}
})()
