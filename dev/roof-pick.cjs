'use strict'
// Run with Playwright against the web or packaged iOS game.
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {pathToFileURL}=require('node:url')
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:430,height:850},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  p.setDefaultTimeout(18000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForSelector('#playerName')
  const frames=async()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,210,0));closeMenu()
   const orig=CampPhotos
   try{CampPhotos=e=>e;window.rig=world.postcard()}finally{CampPhotos=orig}
   window.setupRoof=(type,x)=>{
    Object.assign(s,{turn:40,clockMinutes:100,eventSeed:2,built:[],tentAt:-1,pit:null,heat:false,embers:false,
     layout:[{type,x,z:1.5,r:0},{type:'table',x,z:1,r:0}]})
    const plan=Layout.initial(s)
    for(const part of plan)if(Layout.check(plan,part,s.site))throw Error('bad fixture '+part.type)
    window.roof=plan.findIndex(q=>q.type===type)
    window.desk=plan.findIndex(q=>q.type==='table')
    hud()
   }
   setupRoof('tarp',0)
   world.reset()
   // Compare the first geometric hit to the actual touch, never replacing pick().
   window.probeRoof=()=>{
    const {cam,canvas,geo}=rig,top=geo['extra'+roof],table=geo['extra'+desk]
    if(!top||!table)throw Error('missing mesh')
    const rect=canvas.getBoundingClientRect(),ray=new THREE.Raycaster()
    for(const dx of [0,.35,-.35,.57,-.57])for(const dz of [0,.25,-.25]){
     const v=table.parent.position.clone().add(new THREE.Vector3(dx,.865,dz)).project(cam)
     const x=Math.round(rect.left+(v.x+1)*rect.width/2),y=Math.round(rect.top+(1-v.y)*rect.height/2)
     if(document.elementFromPoint(x,y)!==canvas)continue
     ray.setFromCamera(new THREE.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),cam)
     const hits=ray.intersectObjects([top,table])
     if(hits[0]?.object!==top||!hits.some(h=>h.object===table))continue
     return {x,y,roof,desk,opacity:top.material.opacity,hit:world.buildView.pick(x,y,true),edit:world.buildView.pick(x,y)}
    }
    throw Error('no covered point: '+JSON.stringify([cam.position,top.parent.position,table.parent.position]))
   }
  })
  await frames()
  await p.mouse.move(215,325);await p.mouse.down();await p.mouse.move(215,510,{steps:5});await p.mouse.up()
  await frames()
  const probe=()=>p.evaluate(()=>probeRoof())
  const check=async through=>{
   const info=await probe(),want=through?info.desk:info.roof
   assert.equal(info.hit,want,JSON.stringify(info))
   assert.equal(info.edit,want,JSON.stringify(info))
   return info
  }
  const shot=async key=>{if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/159-'+key+'.jpg',quality:92})}
  for(const type of ['tarp','roof']){
   if(type==='roof')await p.evaluate(()=>setupRoof('roof',0))
   await p.waitForFunction(()=>rig.geo['extra'+roof].material.opacity<.25)
   const {x,y}=await check(true)
   await shot(type)
   await p.touchscreen.tap(x,y)
   await p.locator('#lifeCard').waitFor()
   assert.equal(await p.getAttribute('#lifeCard','aria-label'),await p.evaluate(()=>Layout.label(Layout.initial(s)[desk])))
   await shot(type+'-tap')
   await p.locator('#lifeCard .lifeClose').tap()
  }
  // A solid tarp can still be selected. Drive a render-only cutaway, then
  // remove the guard key as a paused action does between rendered frames.
  await p.evaluate(()=>setupRoof('tarp',2.5))
  await frames()
  assert.equal((await check(false)).opacity,1)
  await p.evaluate(()=>{
   const guard=rig.cameraGuard
   window.adjust=guard.correct
   window.draws=0
   guard.correct=(...args)=>{adjust(...args);guard.cutaways.add('extra'+roof);draws++}
  })
  await p.waitForFunction(()=>draws>=2)
  const temp=await p.evaluate(()=>{rig.cameraGuard.cutaways.clear();return probeRoof()})
  assert.equal(temp.opacity,1)
  assert.equal(temp.hit,temp.desk,JSON.stringify(temp))
  await p.evaluate(()=>{draws=0;rig.cameraGuard.correct=(...args)=>{draws++;return adjust(...args)}})
  await p.waitForFunction(()=>draws>=2)
  await p.evaluate(()=>{rig.cameraGuard.correct=adjust})
  await check(false)
  // The plan uses hit boxes rather than ray hits. A tap over empty space
  // under the canopy should not select it; a tap over the table should.
  await p.evaluate(()=>setupRoof('tarp',0))
  await p.waitForFunction(()=>rig.geo['extra'+roof].material.opacity<.25)
  await p.evaluate(()=>startEditor())
  await p.waitForFunction(()=>world.buildView.fadedCanopy(roof))
  const selected=()=>p.locator('#buildItems [aria-pressed=true]').getAttribute('data-kind',{timeout:3000})
  const tapPlan=async(x,z)=>{
   const [a,b]=await p.evaluate(([x,z])=>{
    const r=document.querySelector('#plot').getBoundingClientRect()
    return [r.x+r.width*(.5+x/Layout.size),r.y+r.height*(.5+z/Layout.size)]
   },[x,z])
   await p.touchscreen.tap(a,b)
   await frames()
  }
  await tapPlan(1.55,1.5)
  assert.equal(await p.locator('#buildItems [data-kind=tarp][aria-pressed=true]').count(),0)
  await tapPlan(0,1)
  assert.equal(await selected(),'table')
  await p.locator('.planMoves [data-edit=select]').tap()
  await p.locator('#buildItems [data-kind=tarp]').tap()
  assert.equal(await selected(),'tarp')
  await p.locator('#designer [data-edit=preview]').tap()
  await p.waitForFunction(()=>world.buildView.fadedCanopy(roof))
  await frames()
  const target=await check(true)
  await p.touchscreen.tap(target.x,target.y)
  assert.equal(await selected(),'table')
  await shot('edit')
  assert.deepEqual(errors,[])
  console.log('Taps through large/small tarps, furniture menu, camera cutaway, restored cover, 2D and 3D editing OK')
 }finally{await b.close()}
})()
