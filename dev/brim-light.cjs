// Isolate the same 3D camper used by the game. No shadow map, so even the
// fitting room and the lowest phone quality must shade the face correctly.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const browser=process.env.YAEI_WEBKIT?await webkit.launch():await chromium.launch({
  channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:520,height:520}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setContent('<style>body{margin:0;background:#dce5d1}</style><canvas></canvas>')
  for(const file of ['assets/three.min','avatar-face','avatar-hair','avatar-head','avatar-clothes','camper','fitting-room']){
   await page.addScriptTag({path:path.resolve(__dirname,'../'+file+'.js')})
  }
  await page.evaluate(()=>{
   const T=THREE,scene=new T.Scene(),actor=Camper(),cam=new T.OrthographicCamera(-.191,.191,.191,-.191,.01,10)
   const canvas=document.querySelector('canvas')
   const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(520,520)
   const sun=new T.DirectionalLight(0xffedce,2.55)
   scene.add(actor.root,new T.HemisphereLight(0xfff8e9,0xdacfc3,1.55),sun)
   const gl=renderer.getContext(),face=actor.root.getObjectByName('CamperFace')
   window.renderHat=(headwear,x,y,elevation=0,turn=0)=>{
    actor.outfit({headwear,hair:'classic'})
    actor.pose(.22,{grounded:false,focus:0,look:turn})
    actor.root.updateMatrixWorld(true)
    const at=face.localToWorld(new T.Vector3(0,.115,0))
    sun.position.set(x,y,1)
    cam.position.copy(at).add(new T.Vector3(0,Math.sin(elevation),Math.cos(elevation)).multiplyScalar(3))
    cam.lookAt(at);cam.updateProjectionMatrix()
    renderer.render(scene,cam)
    const sample=(x,y)=>{
     const p=face.localToWorld(new T.Vector3(x*.001,y*.001,.08)).project(cam)
     const pixels=new Uint8Array(4*81)
     gl.readPixels(Math.round((p.x+1)*260)-4,Math.round((p.y+1)*260)-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     let sum=0
     for(let i=1;i<pixels.length;i+=4)sum+=pixels[i]
     return Math.round(sum/81)
    }
    return [sample(-36,91),sample(36,91),sample(0,90)]
   }
  })
  async function draw(name,...args){
   const values=await page.evaluate(args=>renderHat(...args),args)
   if(process.env.YAEI_CAPTURE)fs.writeFileSync(path.join(__dirname,'brim-'+name+'.jpg'),await page.screenshot({quality:95,type:'jpeg'}))
   return values
  }
  const high=await draw('high','cap',0,1.25)
  const low=await draw('low','cap',0,.17)
  const left=await draw('left','cap',-1,.7)
  const right=await draw('right','cap',1,.7)
  await draw('below','cap',0,1.25,-.34)
  await draw('above','cap',0,1.25,.48)
  const bare=await draw('bare','none',0,1.25)
  const bucket=await draw('bucket','bucket',.3,.62)
  const wide=await draw('wide','wide',.3,.62)
  const tilt=await draw('turn','cap',0,1.25,0,.83)
  console.log({high,low,left,right,bare,bucket,wide,tilt})
  assert.deepEqual(errors,[])
  assert(low[2]>high[2]+20&&bare[2]>high[2]+12,'Sunlight should clear a raised bill')
  assert(left[0]>left[1]+15&&right[1]>right[0]+15,'The shadow should switch sides')
  assert.notDeepEqual(tilt,high,'Turning the head must change the lighting')
  assert(high.every(c=>c>36),'Retain sky fill in the shadow')
  // The fitting room uses a separate camera with two directional lights.
  await page.evaluate(()=>{
   const canvas=document.body.appendChild(document.createElement('canvas'))
   canvas.style.cssText='width:520px;height:520px;display:block;position:fixed;inset:0'
   const room=FittingRoom(canvas)
   room.outfit({headwear:'cap',hair:'classic'});room.toggle()
  })
  const frame=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  await frame()
  const first=await page.screenshot()
  await page.mouse.move(244,270);await page.mouse.down();await page.mouse.move(244,190);await page.mouse.up()
  await frame()
  assert(!first.equals(await page.screenshot()),'Vertical drag should reveal the face from below')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
