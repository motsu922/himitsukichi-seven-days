const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1120,height:718}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=f=>raf(t=>f(t+(window.offset||0)))
  })
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const before=await p.evaluate(()=>{
   const show=Thought.frame
   Thought.frame=(...args)=>{
    const [cam,root,state,t,visible,pose]=args
    window.pose=pose;window.here=root.position.toArray()
    window.visitors=root.parent.children.filter(m=>m.name).map(m=>m.name)
    show(...args)
   }
   begin(false,Field.survey(0,218,6))
   s.layout=[{type:'bench',x:1,z:.5,r:0},{type:'table',x:-1,z:-.5,r:1}]
   s.water=5;s.hp=47;s.stress=65;s.queue=[['wood',0]]
   hud()
   return JSON.stringify(s)
  })
  const snap=name=>p.screenshot({path:'dev/'+name+'.jpg',quality:88})
  await p.waitForSelector('#thought')
  await p.waitForFunction(()=>window.pose?.walk>.05)
  await p.waitForFunction(()=>window.pose?.chair>.9)
  await snap('leisure')
  const pos=await p.evaluate(()=>here)
  assert(Math.abs(pos[0]-1)<.24)
  assert.equal(await p.evaluate(()=>JSON.stringify(s)),before)
  await p.evaluate(()=>window.offset=18000)
  await p.waitForFunction(()=>window.pose?.walk>.05)
  await p.waitForFunction(()=>window.pose?.rightHand&&window.pose?.chair==null)
  await snap('desk')
  assert.equal(await p.evaluate(()=>JSON.stringify(s)),before)
  await p.evaluate(()=>{perform('wood',0,true)})
  await require('./finish-watch.cjs')(p)
  assert(await p.evaluate(()=>s.queue.length===0&&s.wood>0))
  assert.deepEqual(errors,[])
  console.log('Walk, bench, table, unchanged save and immediate command passed')
 }finally{await b.close()}
})()
