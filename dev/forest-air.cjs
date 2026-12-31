'use strict'
// Run with Playwright WebKit. Optional YAEI_AIR_CAPTURE=before/after
// writes the final canvas, never any player save or the user's browser data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {webkit}=require('playwright-core')
const root=path.join(__dirname,'..')
const capture=process.env.YAEI_AIR_CAPTURE
const scenes=[
 ['camp',1,30,[4.1,3.45,9],[0,1.32,.43]],
 ['light',1,20,[-7,2.4,1],[0,1.32,.43]],
 ['trees',1,30,[.35,2,4.9],[0,1.32,.43]],
 ['dawn',0,9,[-6,2,-1],[0,1.32,.43]],
 ['night',3,10,[4.1,3.45,9],[0,1.32,.43]],
 ['evening',2,60,[4.1,3.45,9],[0,1.32,.43]],
 ['dusk',2,90,[4.1,3.45,9],[0,1.32,.43]],
 ['afterglow',2,120,[4.1,3.45,9],[0,1.32,.43]]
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
   if(capture==='before'&&/^\/(daylight|world|forest-lens|roam|expedition|nature|fireside|postcard)\.js$/.test(u.pathname))
    return r.fulfill({contentType:'application/javascript',body:require('node:child_process').execFileSync('git',['show','e99abee:'+u.pathname.slice(1)],{encoding:'utf8'})})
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
   Tempo.set(0);Field.configure(324916);area=0;begin(false,Field.survey(0,192,10))
   const old=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=old}
   const {renderer,cam,scene}=rig
   const look=cam.lookAt.bind(cam),draw=renderer.render.bind(renderer)
   window.time=4173
   CampTime.now=()=>window.time
   cam.lookAt=(...args)=>{
    if(!window.sampleView?.[3])return look(...args)
    cam.position.fromArray(window.sampleView[3])
    look(...window.sampleView[4])
   }
   renderer.render=(sc,c)=>{
    const u=sc.children[0]?.material?.uniforms
    if(window.disableFarBlur&&u?.farBlur)u.farBlur.value.y=0
    draw(sc,c)
    if(renderer.getRenderTarget()||!window.readFrame||--window.readFrame)return
    const gl=renderer.getContext()
    const sky=scene.getObjectByName('SkyDome').material.uniforms
    const frame=renderer.domElement.toDataURL('image/jpeg',.95)
    window.frameData={frame,gl:gl.getError(),site:s.site.seed||0,sea:Resources.waterY(s),
     eye:cam.position.toArray(),calls:renderer.info.render.calls,angle:sky.light.value.y,
     cloud:sky.cloud.value,blur:u?.farBlur?.value.y,twilight:sky.twilight?.value,
     near:scene.fog.near,far:scene.fog.far,skyColor:sky.horizon.value.toArray(),fog:scene.fog.color.toArray()}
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
   if(view[3])assert.deepEqual(eye,view[3])
   assert.equal(data.gl,0);assert.equal(data.site,324916)
   assert.deepEqual(data.fog,data.skyColor,'The rendered ridge and geometry use the same horizon colour')
   assert(frame.length>1000)
   console.log(view[0],calls,[data.angle,data.near,data.far,data.blur,data.cloud].map(n=>n?.toFixed(2)).join(" "))
   if(capture)fs.writeFileSync(path.join(__dirname,'air91-'+path.basename(capture)+'-'+view[0]+'.jpg'),Buffer.from(frame.split(',')[1],'base64'))
   return {...data,frame,eye}
  }
  const shots={}
  for(const view of scenes)shots[view[0]]=await rendering(view)
  await rendering(['default',1,30])
  await p.evaluate(()=>world.quality(false))
  const standard=await rendering(['standard',...scenes[0].slice(1)])
  if(capture!=='before'){
   // The portrait overview pulls the camera back about 33 m. Using the
   // initial 8–34 m fog here would hide the camp itself behind the grid.
   const landscape=p.viewportSize()
   await p.setViewportSize({width:390,height:844})
   await p.evaluate(()=>{window.sampleView=null;startEditor()})
   await p.locator('#designer [data-edit=preview]').tap()
   const preview=await rendering(['editor',1,30])
   const [x,y,z]=preview.eye,d=Math.hypot(x,y-1.32,z-.43)
   assert(d>30,'Exercise the pulled-back portrait camera')
   assert.deepEqual([preview.near,preview.far].map(n=>Math.round((n-d)*10)/10),[24,30])
   assert.deepEqual(preview.fog,standard.fog,'3D preview should retain the daylight horizon')
   await p.locator('#designer [data-edit=cancel]').tap()
   await p.setViewportSize(landscape)
   const resumed=await rendering(['resumed',...scenes[0].slice(1)])
   assert.deepEqual([resumed.near,resumed.far,resumed.fog],[standard.near,standard.far,standard.fog])
  }
  const weather=async(w,name)=>{
   const turn=await p.evaluate(w=>{
    const t=Array.from({length:365},(_,i)=>4*i+1).find(t=>Game.weather(s,t).w===w)
    if(t===undefined)throw Error('No weather fixture for '+w)
    s.turn=t;s.clockMinutes=30;world.set(area,s);return t
   },w)
   return rendering([name,turn,30,...scenes[0].slice(3)])
  }
  const wet=await weather(2,'rain'),cloud=await weather(1,'cloud')
  await p.evaluate(()=>{s.turn=1;world.set(area,s);world.explore()})
  const walk=await rendering(['walk',1,30])
  await p.evaluate(()=>world.set(area,s))
  const refresh=await rendering(['refresh',1,30])
  await p.evaluate(()=>document.querySelector('#pov').click())
  const first=await rendering(['first',1,30])
  if(capture==='before')return
  // Isolate the optical effect from weather and palette changes. This
  // fixed patch left of the tent covers the far canopy and mountain edge.
  await p.evaluate(()=>{window.disableFarBlur=true})
  const sharp=await rendering(['sharp',1,30])
  const [soft,crisp]=await p.evaluate(frames=>Promise.all(frames.map(async frame=>{
   const im=new Image();im.src=frame;await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=im.width;canvas.height=im.height
   const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0)
   const data=ctx.getImageData(im.width*.337,im.height*.17,im.width*.086,im.height*.14)
   const p=data.data
   let sat=0,edges=0
   for(let j=0;j<p.length;j+=4){
    const hi=Math.max(p[j],p[j+1],p[j+2])
    sat+=(hi-Math.min(p[j],p[j+1],p[j+2]))/Math.max(1,hi)
    if(j>=4*data.width)edges+=Math.abs(p[j+2]-p[j+2-4*data.width])
   }
   return {saturation:4*sat/p.length,detail:4*edges/p.length}
  })),[first.frame,sharp.frame])
  console.log({soft,crisp})
  assert(soft.saturation>.28&&soft.saturation>=crisp.saturation*.93,'Distant colours should survive lens blur')
  assert(soft.detail<crisp.detail*.9,'The distant tree line should soften')
  const offsets=(frame,i)=>{
   const [,,,eye,aim]=scenes[i]
   const d=Math.hypot(...eye.map((x,k)=>x-aim[k]))
   return [frame.near-d,frame.far-d].map(v=>Math.round(v*10)/10)
  }
  assert.deepEqual(offsets(shots.camp,0),[24,30])
  assert.deepEqual(offsets(standard,0),[24,30])
  assert(shots.camp.fog[1]>2*shots.camp.fog[2],'Green hills should stay vivid')
  assert(shots.camp.blur>0&&standard.blur>0&&first.blur>0&&walk.blur===refresh.blur)
  assert.equal(wet.blur,0)
  assert.deepEqual(offsets(wet,0),[-.6,19])
  assert.deepEqual(offsets(cloud,0),[20.6,29.4])
  assert.deepEqual(offsets(shots.night,4),[-.6,26])
  // The forest stays green through golden hour. It gets darker as the
  // sun drops, while the camera keeps blurring the distant trees.
  assert.deepEqual(offsets(shots.dawn,3),[24,30])
  let green=shots.camp.fog[1]
  for(const name of ['evening','dusk','afterglow']){
   const shot=shots[name]
   assert.deepEqual(offsets(shot,0),[24,30],name)
   assert.equal(shot.blur,shots.camp.blur,name)
   assert(shot.twilight>.4&&shot.fog[1]<green,name)
   assert(shot.fog[1]>Math.max(shot.fog[0],shot.fog[2])*1.35,name+' washed out')
   green=shot.fog[1]
  }
  assert.deepEqual([walk.near,walk.far],[refresh.near,refresh.far])
  assert(first.near>=24&&first.near<25&&first.far<31)
  assert(walk.near>first.near&&walk.far>first.far)
  console.log('Visibility follows the subject, time of day and weather across camera and quality changes')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
