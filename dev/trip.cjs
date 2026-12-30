const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1240,height:780}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,650));errors.push(e.text())}})
  p.setDefaultTimeout(30000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   const real=Expedition
   Expedition=(w,...args)=>{
    window.w=w
    window.stage=real(w,...args)
    window.fields??=new Set()
    fields.add(w.scene)
    const f=stage.frame
    stage.frame=t=>f(window.clockTime??t)
    return stage
   }
   window.run=(x,z,action,i=0,map=0)=>{
    area=map;begin(false,Field.survey(area,x,z));s.eventSeed=1
    if(Game.needsBoat(s,action,i)){s.bag.push(9);hud()}
    if(action==='get'&&i===2){s.eventSeed=8;s.worms=1} // Show a catch in the return animation.
    s.queue=[[action,i]]
    Planner.open()
    document.querySelector('[data-plan=run]').click()
   }
   run(202,-76,'wood',1)
  })
  const snap=async label=>{await p.screenshot({path:'dev/'+label+'.jpg',quality:88})}
  const seek=async t=>{
   await p.evaluate(t=>{window.clockTime=t<0?stage.duration+t:t;stage.dirty=true},t)
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const data=await p.evaluate(()=>[document.querySelector('#phase').textContent,...w.actor.root.position.toArray().map(n=>+n.toFixed(2)),stage.duration])
   console.log(data);return data
  }
  await p.locator('#pauseWatch').click()
  await seek(0);await snap('tripStart')
  const away=await seek(5);await snap('tripWalk')
  const half=await p.evaluate(()=>stage.duration/2)
  const tree=await seek(half-4.7)
  assert.match(tree[0],/伐採/)
  assert.ok(Math.hypot(tree[1]-3,tree[3]-18)<1)
  await snap('tripChop')
  await seek(half-1.03);await snap('tripFall')
  const mid=await seek(half+.8)
  await snap('tripCollect')
  const back=await seek(-5);await snap('tripBack')
  const home=await seek(-.01)
  assert.match(away[0],/林/)
  assert.match(back[0],/基地へ/)
  assert.match(mid[0],/切り分け/)
  assert.ok(Math.hypot(mid[1]-3,mid[3]-18)<3)
  assert.ok(Math.hypot(home[1]+.41,home[3]-1.89)<.1)
  await require('./finish-watch.cjs')(p)
  await p.locator('#autoStatus').waitFor({state:'detached'})
  const run=async (x,z,a,i,m=0)=>{
   await p.evaluate(v=>run(...v),[x,z,a,i,m])
   await p.locator('#pauseWatch').click()
   await seek(await p.evaluate(()=>stage.duration/2))
  }
  await run(202,-76,'get',2)
  await snap('tripFish')
  await p.setViewportSize({width:390,height:844})
  await seek(await p.evaluate(()=>stage.duration/2+.32));await snap('tripMobile')
  await require('./finish-watch.cjs')(p);await p.locator('#autoStatus').waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>[s.lastAttempt.success,s.fishCount,s.worms]),[true,1,0])
  await run(200,-100,'fetch',1,1)
  await snap('tripPond')
  await require('./finish-watch.cjs')(p);await p.locator('#autoStatus').waitFor({state:'detached'})
  await run(-320,50,'get',0,2)
  await snap('tripSnow')
  await require('./finish-watch.cjs')(p);await p.locator('#autoStatus').waitFor({state:'detached'})
  assert.equal(await p.evaluate(()=>fields.size),1)
  assert.equal(await p.evaluate(()=>Object.keys(w.geo).filter(k=>k.startsWith('activity-')).length),0)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
