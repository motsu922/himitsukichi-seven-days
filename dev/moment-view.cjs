const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1180,height:740}}),errors=[]
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   const original=Expedition
   Expedition=(w,...args)=>{
    const stage=original(w,...args)
    window.trip={w,stage,draw:stage.frame,seek:4}
    stage.frame=()=>trip.draw(trip.seek)
    return stage
   }
   s.stress=60;s.water=4;s.food[1]=2
   hud();Memories.open()
  })
  assert.equal(await p.locator('[data-memory]').count(),12)
  await p.locator('[data-memory-eyes]').click()
  await p.locator('[data-memory="0"]').click()
  await p.locator('[data-memory-now]').click()
  await p.waitForSelector('#hikeView[aria-pressed="true"]')
  await p.locator('#pauseWatch').click()
  assert.deepEqual(await p.evaluate(()=>[s.water,s.food[1],s.stress]),[3,1,50])
  await p.screenshot({path:'dev/eyes-tea.jpg'})
  await p.keyboard.press('v')
  await p.waitForFunction(()=>!trip.stage.throughEyes)
  assert(await p.evaluate(()=>trip.w.actor.root.visible&&trip.w.actor.root.children[0].visible))
  await p.keyboard.press('v')
  await p.waitForFunction(()=>trip.stage.throughEyes)
  const q=await p.evaluate(()=>trip.w.cam.quaternion.toArray())
  await p.mouse.move(530,320);await p.mouse.down();await p.mouse.move(675,411);await p.mouse.up()
  await p.waitForFunction(q=>trip.w.cam.quaternion.toArray().some((x,i)=>Math.abs(x-q[i])>.01),q)
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>trip.w.actor.root.children[0].visible&&trip.w.cam.fov!==70))
  await require('./finish-watch.cjs').install(p)
  const jobs=await p.evaluate(()=>{
   const saved=structuredClone(s)
   const result=[]
   for(let i=0;i<12;i++){
    s=structuredClone(saved)
    Object.assign(s,{turn:i===1?2:i===2?27:0,heat:true,pit:[1,2],wattHours:10,water:4,momentTurn:-1})
    s.food[0]=s.food[1]=3
    s.layout=Layout.initial(s)
    if(i===4)s.layout.push({type:'bench',x:2.5,z:2,r:0})
    if(i===3)s.layout.push({type:'RFhammock',x:-3,z:3,r:0},{type:'radio',x:3,z:3,r:0})
    hud()
    if(!perform('moment',i))throw Error('Could not play '+i+' '+Memories.jobs(s)[i].err)
    const {w,stage,draw}=trip
    let low=10,high=-10,down=10,up=-10
    for(let t=0;t<stage.duration;t+=.13){
     draw(t)
     const eye=w.cam.position.y-w.actor.root.position.y
     const pitch=w.cam.getWorldDirection(new THREE.Vector3()).y
     low=Math.min(low,eye);high=Math.max(high,eye);up=Math.max(up,pitch);down=Math.min(down,pitch)
     if(!Number.isFinite(eye+pitch)||w.actor.root.children[0].visible||!w.actor.root.visible)throw Error('Invalid eyes '+i)
    }
    result.push({low,high,up,down})
    finishWatch()
   }
   return result
  })
  assert(jobs[2].up>.5&&jobs[8].up>.5&&jobs[9].down<-.45)
  assert(jobs[4].low<1.2&&jobs[10].low<.92)
  await p.setViewportSize({width:390,height:844})
  for(const i of [10,9]){
   await p.evaluate(i=>{
    Object.assign(s,{turn:0,heat:true,pit:[1,2],momentTurn:-1})
    hud();perform('moment',i)
    trip.seek=trip.stage.duration*.56
   },i)
   await p.locator('#pauseWatch').click()
   await p.screenshot({path:'dev/eyes-'+i+'.jpg'})
   await require('./finish-watch.cjs')(p)
  }
  assert.deepEqual(errors,[])
  console.log('12 moments, first person at standing/chair/seated heights, paused drag, V, mobile, camera restoration OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
