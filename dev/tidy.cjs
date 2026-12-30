const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1100,height:750}}),errors=[]
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   // Scrub only the animation clock. Run the real pathfinder, activity
   // geometry, camper pose, action queue, skip control and save handlers.
   const play=Expedition
   let watched
   Expedition=(w,...args)=>{
    const stage=play(w,...args)
    if(w.actor!==watched){
     watched=w.actor
     const pose=watched.pose
     watched.pose=(t,o)=>{if(window.tidyTrip)tidyTrip.stance=o;pose(t,o)}
    }
    window.tidyTrip={w,stage,draw:stage.frame,seek:0}
    stage.frame=()=>tidyTrip.draw(tidyTrip.seek)
    return stage
   }
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   Object.assign(s,{water:2,pit:[1,2],scraps:2,eventSeed:1})
   s.layout=Layout.initial(s)
   s.layout.push({type:'table',x:-3.75,z:3.5,r:0},{type:'chest',x:3.25,z:2.75,r:0})
   for(const item of s.layout)if(Layout.check(s.layout,item))throw Error('Invalid fixture: '+item.type)
   hud()
  })
  await p.locator('[data-group=live]').click()
  await p.locator('[data-a=tidy]:visible').click()
  async function check(furnished){
   await p.locator('#watchBar.following').waitFor()
   const result=await p.evaluate(furnished=>{
    const {w,stage,draw}=tidyTrip,root=w.actor.root,at=root.position
    const last=at.clone(),verbs=[],snapshot=JSON.stringify(s)
    const distance=type=>{
     const p=Layout.initial(s).find(o=>o.type===type)
     return Math.hypot(p.x-at.x,p.z-at.z)
    }
    let carry=false,bend=0,jump=0,travel=0,from,to
    for(let t=0;t<stage.duration;t+=.05){
     const verb=draw(t).split('　')[0]
     tidyTrip.seek=t
     if(verbs.at(-1)!==verb)verbs.push(verb)
     const delta=at.distanceTo(last)
     if(t>0)jump=Math.max(jump,delta)
     travel+=delta;last.copy(at)
     if(verb==='食べ残しを集める'){
      bend=Math.max(bend,tidyTrip.stance.bendDown||0)
      if(furnished)from=distance('table')
     }
     if(verb==='包みを運ぶ'&&root.children.some(o=>o.name.startsWith('activity-')&&o.visible)){
      carry=true
      if(!furnished)break // Skip with the carried prop still attached.
     }
     if(verb==='保管箱にしまう'&&furnished)to=distance('chest')
    }
    return {verbs,travel,jump,bend,carry,from,to,scraps:s.scraps,stable:JSON.stringify(s)===snapshot}
   },furnished)
   const verbs=['食べ残しのそばへ','食べ残しを集める','包んで密閉する','包みを持ち上げる','洗い場に運ぶ','洗い桶に水を注ぐ','食器を洗う','すすいで水を切る','包みを運ぶ']
   if(furnished){
    verbs.push('保管箱にしまう','ふたを閉める','基地へ戻る','片付け完了')
    assert(result.from<1.2&&result.to<1&&result.travel>6)
   }
   assert.deepEqual(result.verbs,verbs)
   assert(result.stable&&result.scraps===0&&result.jump<.25&&result.carry&&result.travel>1)
   assert(result.bend>(furnished?.1:.7))
   await require('./finish-watch.cjs')(p)
   assert.equal(await p.evaluate(()=>s.water),furnished?1:0)
   assert(await p.evaluate(()=>{
    const {w}=tidyTrip
    return !Object.keys(w.geo).some(k=>k.startsWith('activity-'))&&
     !w.actor.root.children.some(o=>o.name.startsWith('activity-'))&&
     JSON.parse(localStorage.getItem(key)).scraps===0&&!perform('tidy',0)
   }))
  }
  await check(true)
  await p.setViewportSize({width:390,height:844})
  assert(await p.evaluate(()=>{
   delete s.layout;s.scraps=1;s.queue=[['tidy',0],['rest',0]]
   hud();return perform('tidy',0,true)
  }))
  await check(false)
  assert.deepEqual(await p.evaluate(()=>s.queue),[['rest',0]])
  assert.deepEqual(errors,[])
  console.log('Tidy OK: table to chest, ground fallback, wrapping, carrying, storage, water, queue and save')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
