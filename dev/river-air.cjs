'use strict'
// Run with Playwright WebKit. Optional YAEI_LIGHT_CAPTURE=before/after
// writes the final canvas, never any player save or the user's browser data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {webkit}=require('playwright-core')
const root=path.join(__dirname,'..')
const capture=process.env.YAEI_LIGHT_CAPTURE
const scenes=[
 ['bank',1,0,[-15.2,-2.35,3.4],[-17.65,-4.09,-.3]],
 ['river',0,245,[-16,-2.2,7],[-17,-2.9,-6]],
 ['dawn',0,0,[-16,5.3,0],[4,5.2,.5]],
 ['sunset',2,30,[-13,-2,.3],[-33,-1.4,3]],
 ['dusk',2,55,[-13,-2,.3],[-33,-1.4,3]],
 ['night',3,5,[-13,-2,.3],[-33,-1.4,3]]
]
;(async()=>{
 const b=await webkit.launch({headless:true})
 try{
  const p=await b.newPage({viewport:{width:820,height:462},isMobile:true,deviceScaleFactor:1.25,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  p.setDefaultTimeout(40000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(/WebGL.*(ERROR|INVALID)|program failed|shader error|camera effects unavailable/i.test(m.text()))errors.push(m.text().slice(0,530))})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const f=path.join(root,u.pathname)
   return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true',campQuality:'ultra'}))localStorage.setItem(k,v)
   let n=8516
   Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,-80,-167))
   const old=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=old}
   const {renderer,cam,scene}=rig
   const look=cam.lookAt.bind(cam),draw=renderer.render.bind(renderer)
   window.time=4173
   CampTime.now=()=>window.time
   cam.lookAt=(...args)=>{
    if(!window.sampleView)return look(...args)
    cam.position.fromArray(window.sampleView[3])
    look(...window.sampleView[4])
   }
   renderer.render=(sc,c)=>{
    draw(sc,c)
    if(renderer.getRenderTarget()||!window.readFrame||--window.readFrame)return
    const u=sc.children[0]?.material?.uniforms,gl=renderer.getContext()
    const sky=scene.getObjectByName('SkyDome').material.uniforms
    const frame=renderer.domElement.toDataURL('image/jpeg',.95)
    window.frameData={frame,gl:gl.getError(),site:s.site.seed||0,sea:Resources.waterY(s),
     eye:cam.position.toArray(),calls:renderer.info.render.calls,angle:sky.light.value.y,
     cloud:sky.cloud.value,farBlur:u?.farBlur?.value.y,twilight:sky.twilight?.value,
     skyColor:sky.horizon.value.toArray(),fog:scene.fog.color.toArray()}
   }
  })
  const rendering=async view=>{
   await p.evaluate(view=>{
    window.sampleView=view;s.turn=view[1];s.clockMinutes=view[2]
    window.time=view[5]||4173
    rig.renderer.shadowMap.needsUpdate=true
    window.frameData=null;window.readFrame=4
   },view)
   await p.waitForFunction(()=>!!window.frameData)
   const {frame,eye,calls,...data}=await p.evaluate(()=>window.frameData)
   assert.deepEqual(errors,[])
   assert.deepEqual(eye,view[3]);assert.equal(data.gl,0);assert.equal(data.sea,-4.08);assert.equal(data.site,0)
   assert.deepEqual(data.fog,data.skyColor,'The rendered ridge and geometry use the same horizon colour')
   assert(frame.length>1000)
   console.log(view[0],calls,data.angle.toFixed(2),data.twilight)
   if(capture)fs.writeFileSync(path.join(__dirname,'river-air-'+path.basename(capture)+'-'+view[0]+'.jpg'),Buffer.from(frame.split(',')[1],'base64'))
   return {...data,frame}
  }
  const shots={}
  for(const view of scenes)shots[view[0]]=await rendering(view)
  assert.equal(shots.night.farBlur,0)
  assert.equal(shots.bank.twilight,0)
  assert.equal(shots.night.twilight,0)
  assert(shots.dawn.twilight>.7&&shots.dusk.twilight>.7&&shots.dusk.twilight>shots.sunset.twilight)
  const later=await rendering(['wash',...scenes[0].slice(1),4860])
  assert.notEqual(later.frame,shots.bank.frame,'Ripples move while water level stays fixed')
  await p.evaluate(()=>world.quality(false))
  await rendering(['standard',...scenes[0].slice(1)])
  const sampleCount=await p.evaluate(()=>{
   // Inspect the real solar path for each region without changing the live
   // forecast, clock, camera or camp.
   const light=Daylight({sun:new THREE.DirectionalLight(),sky:new THREE.HemisphereLight(),scene:{background:new THREE.Color()}})
   let n=0
   for(let map=0;map<4;map++)for(let turn=0;turn<4;turn++){
    const state={...s,map,turn}
    light.set(state,true)
    for(let clockMinutes=0;clockMinutes<CampClock.span(state);clockMinutes+=30){
     state.clockMinutes=clockMinutes
     light.frame(0,{w:0})
     const {twilight,altitude}=light.settings
     light.frame(0,{w:1})
     const cloudy=light.settings.twilight
     light.frame(0,{w:2})
     const storm=light.settings.twilight
     if(!(twilight<=1&&twilight>=cloudy&&cloudy>=storm&&storm>=0&&storm<.02))throw Error('Cloud cover')
     if((altitude>=.42||altitude<=-.19)&&twilight!==0)throw Error('Colour leaked into high sun or night')
     n++
    }
   }
   return n
  })
  assert.equal(sampleCount,192)
  console.log('WebKit sky and shore passed,',sampleCount,'sun positions in clear, cloudy and wet weather')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
