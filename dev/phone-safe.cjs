// Run after node dev/ios.cjs. Pass --web to check the mobile Web build in WebKit.
'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const maker=require('./maker.cjs')
const {webkit}=require('playwright-core')
const web=process.argv.includes('--web')
const root=path.resolve(__dirname,web?'..':'../ios/YAEI/Game')
const screens=[
 // Width, height, safe area (top, right, bottom, left), all in CSS pixels.
 [390,844,47,0,34,0],[844,390,0,47,21,47],
 [402,874,62,0,34,0],[874,402,0,62,21,62]
]
;(async()=>{
 const browser=await webkit.launch({headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [key,val] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(key,val)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  assert.equal(await p.locator('html[data-native-viewport]').count(),web?0:1)
  assert.match(await p.locator('meta[name=viewport]').getAttribute('content'),/viewport-fit=cover/)
  await p.evaluate(()=>{
   const postcard=CampPhotos
   try{CampPhotos=env=>env;window.rig=world.postcard()}finally{CampPhotos=postcard}
   // Capture the actual plan camera, not a copy of its projection formula.
   const render=rig.renderer.render
   rig.renderer.render=function(scene,camera){
    if(scene===rig.scene&&camera.isOrthographicCamera)window.planCamera=camera
    return render.call(this,scene,camera)
   }
  })
  const tap=selector=>p.locator(selector).tap()
  async function rotate(stage,selectors,check){
   for(const [width,height,...safe] of screens){
    const label=stage+' '+width+'x'+height
    await p.setViewportSize({width,height})
    // A web browser may report the new safe area after its resize event.
    if(web)await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    await p.evaluate(({safe,web})=>{
     ;['top','right','bottom','left'].forEach((edge,i)=>document.documentElement.style.setProperty('--safe-'+edge,safe[i]+'px'))
     if(!web)window.dispatchEvent(new Event('yaeiviewport'))
     return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    },{safe,web})
    await p.waitForFunction(({width,height})=>{
     const c=document.getElementById('scene')
     return c.width>=width&&c.height>=height&&Math.abs(c.width/width-c.height/height)<.004&&Math.abs(rig.cam.aspect-width/height)<.0001
    },{width,height})
    const failures=await p.evaluate(({width,height,safe:[top,right,bottom,left],selectors})=>{
     const issues=[]
     const rect=document.getElementById('scene').getBoundingClientRect()
     if(rect.x||rect.y||rect.width!==width||rect.height!==height||Math.abs(visualViewport.scale-1)>.001)issues.push('canvas '+JSON.stringify(rect))
     if(window.sessionState&&window.sessionState!==s)issues.push('lost camp')
     for(const selector of ['#tempoToggle','#soundToggle',...selectors]){
      const nodes=document.querySelectorAll(selector)
      if(!nodes.length)issues.push('missing '+selector)
      for(const el of nodes){
       const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
       if(!r.width||!r.height||r.left<left-.5||r.top<top-.5||r.right>width-right+.5||r.bottom>height-bottom+.5)
        issues.push(selector+' outside safe area '+[r.left,r.top,r.right,r.bottom].map(Math.round))
       else if(el.matches('button,input,select')&&!el.contains(hit))issues.push(selector+' covered by '+(hit?.id||hit?.className||hit?.nodeName))
      }
     }
     return issues
    },{width,height,safe,selectors})
    errors.push(...failures.map(issue=>label+' '+issue))
    if(check)await check(label)
   }
   console.log(stage+' checked at '+screens.length+' sizes')
  }
  await rotate('profile',['#wardrobe','#playerName','#wardrobe select','#wardrobe [data-save]','#tools button'])
  await tap('#wardrobe [data-save]')
  await p.uncheck('#publicStart')
  await rotate('title',['.brand','.pack','.editCamper','#publicStart','.pack select[data-language]','.biomes button','[data-a=go]','#tools button'])
  await tap('.biomes button[data-i="0"]')
  await tap('[data-a=go]')
  await p.waitForSelector('.mapView')
  // A fixed terrain keeps the test taps away from randomly generated cliffs.
  await p.locator('#fieldSeed').fill('0')
  await tap('#applySeed')
  await p.waitForFunction(()=>Field.seed===0)
  await rotate('map',['.mapView','.mapControls button','#fieldSeed','#applySeed','#rerollMap','#mapBack','#landHere'],async label=>{
   // Avoid randomly placed landmark buttons, then compare the pin's anchor with a real touch.
   const [x,y]=await p.locator('.mapView').evaluate(el=>{
    const r=el.getBoundingClientRect()
    for(const dx of [.61,.42,.5])for(const dy of [.55,.43,.65]){
     const x=Math.round(r.x+r.width*dx),y=Math.round(r.y+r.height*dy)
     if(document.elementFromPoint(x,y)===el)return [x,y]
    }
    throw Error('No exposed map surface')
   })
   await p.touchscreen.tap(x,y)
   const anchor=await p.locator('#mapPin').evaluate(el=>{
    const r=el.parentElement.getBoundingClientRect()
    return !el.hidden&&[r.x+parseFloat(el.style.left),r.y+parseFloat(el.style.top)]
   })
   assert(anchor&&Math.hypot(anchor[0]-x,anchor[1]-y)<3,label+' touch '+[x,y]+' pin '+anchor)
  })
  await tap('#mapBack')
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.lumber=200;s.wood=200;hud();window.sessionState=s
  })
  const pick=async label=>{
   const point=await p.evaluate(()=>{
    const v=new THREE.Vector3(1.25,0,-.5).project(rig.cam)
    return world.buildView.point((1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,0)
   })
   assert(point&&Math.hypot(point.x-1.25,point.z+.5)<.001,label+' camera picking')
  }
  await rotate('camp',['.status','.status header button','#camperName','.status .miniBars button','#campDock button','#campAssist button','#tools button'],pick)
  await tap('#campAssist [data-a=autopilot]')
  await p.waitForSelector('#lifeCard')
  await rotate('autopilot',['#lifeCard','#lifeCard .lifeClose'])
  await tap('#lifeCard .lifeClose')
  // The default tank occupies the old test destination at (4.25,4.25).
  await maker.tank(p,-4,3.5)
  await maker.make(p,'table')
  let placed=false
  await rotate('layout',['.buildStage','.buildHeader button','.planMoves button','.buildSub button','.buildFinish button'],async label=>{
   if(!placed){
    const fraction=await p.evaluate(()=>.5+4.25/Layout.size)
    await maker.put(p,fraction,fraction)
    await p.waitForSelector('[data-edit=undo]:enabled')
    placed=true
   }
   const drift=await p.locator('#plot .footprint').evaluate(el=>{
    const r=el.getBoundingClientRect(),v=new THREE.Vector3(4.25,0,4.25).project(planCamera)
    return Math.hypot(r.x+r.width/2-(1+v.x)*innerWidth/2,r.y+r.height/2-(1-v.y)*innerHeight/2)
   })
   assert(drift<1,label+' table misaligned by '+drift+'px')
  })
  await tap('[data-edit=preview]')
  await rotate('3D preview',['.buildHeader button','.buildActions button:not([hidden])','.buildFinish button','.planMoves [data-edit=select]'],pick)
  await tap('[data-edit=cancel]');await tap('[data-edit=leave]')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
