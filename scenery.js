// Shared lighting for the outdoor tiles. The mirrored view uses the same
// landscape and solar time, at a lower resolution and refresh rate.
function Scenery(T,renderer,scene,cam,sun,mobile=false){
 const {max,min,abs}=Math,vec=()=>new T.Vector3()
 const shade=document.createElement('canvas'),ctx=shade.getContext('2d')
 shade.width=shade.height=512
 const ao=new T.CanvasTexture(shade)
 ao.flipY=false
 const u={
  footL:{value:vec()},footR:{value:vec()},grove:{value:ao},groveCenter:{value:new T.Vector2()},
  reflection:{value:null},mirrorVP:{value:new T.Matrix4()},reflecting:{value:0},
  radiance:{value:vec()},sunAxis:{value:vec()},
  riverSky:{value:new T.Color()},cavern:{value:new T.Vector3(0,0,0)}
 }
 function shadows(s,props,trail,x,z){
  ctx.fillStyle='white';ctx.fillRect(0,0,512,512)
  u.groveCenter.value.set(x,z)
  ctx.save();ctx.translate(256,256);ctx.scale(10,10);ctx.translate(-x,-z)
  function pool(a,b,w,d,intensity,crown=false){
   if(abs(a-x)>27||abs(b-z)>27)return
   ctx.save();ctx.translate(a,b);ctx.scale(w,d)
   const fade=ctx.createRadialGradient(0,0,0,0,0,1)
   // Red holds ground occlusion. Green falls off faster under tree crowns
   // only, so ordinary contact shadows cannot project leaves onto the camp.
   // B-G also carries the sparse winter crown, independent of ground tint.
   const ink=crown==='winter'?'rgba(0,0,230,':crown?'rgba(190,0,190,':'rgba(0,0,0,'
   fade.addColorStop(0,ink+intensity+')')
   fade.addColorStop(.32,ink+intensity*.6+')')
   fade.addColorStop(1,'rgba(0,0,0,0)')
   ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  for(const {k,x,z,key} of props.values()){
   if(trail?.(x,z,key))continue
   const r=k==='wood'?1.15:k==='stone'?.98:k==='bamboo'?.7:.43
   pool(x,z,r,r,.67)
   if(k==='wood'){
    const leafy=s.map!==2&&!(s.map===0&&Game.season(s)===3)
    if(leafy)pool(x,z,4.25,4.25,.88,true)
    else pool(x,z,3.35,3.35,.24,'winter')
   }
  }
  const layout=Layout.initial(s)
  for(const p of layout){
   const obj=Layout.absolute(layout,p)
   const [w,d]=Layout.dimensions(obj)
   pool(obj.x,obj.z,w*.9+.35,d*.9+.35,.68)
   // Keep a narrow seam of shade where a pitched fly meets the soil.
   // This is baked into the existing occlusion texture when a tile changes.
   if(obj.type==='shelter'&&Game.hasTent(s)&&!s.built.includes(0)){
    ctx.save();ctx.translate(obj.x,obj.z);ctx.rotate((obj.r||0)*Math.PI*.5)
    const width=1.13,length=1.48
    for(const side of [-1,1]){
     for(let i=-1;i<=1;i++)pool(side*width,i*.88,.46,.92,.61)
     pool(0,side*length,1.27,.38,.46)
    }
    ctx.restore()
   }
  }
  ctx.restore()
  ao.needsUpdate=true
 }
 const eye=new T.PerspectiveCamera(),normal=new T.Vector3(0,1,0),dir=vec(),plane=new T.Plane()
 const q=new T.Vector4(),clip=new T.Vector4()
 let target,last=-Infinity
 function mirror(y,t){
  if(!target)target=new T.WebGLRenderTarget(512,320,{depthBuffer:true,generateMipmaps:false})
  eye.position.copy(cam.position);eye.position.y=2*y-cam.position.y
  cam.getWorldDirection(dir);dir.y*=-1
  eye.up.set(0,-1,0);eye.lookAt(dir.add(eye.position));eye.updateMatrixWorld()
  // Make the water surface itself the near clipping plane.
  plane.set(normal,-y-.009).applyMatrix4(eye.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  q.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
  if(clip.dot(q)<.001)return
  clip.multiplyScalar(2/clip.dot(q))
  eye.projectionMatrix.copy(cam.projectionMatrix)
  const e=eye.projectionMatrix.elements
  e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  u.mirrorVP.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  const old=renderer.getRenderTarget(),update=renderer.shadowMap.needsUpdate
  const dome=scene.getObjectByName('SkyDome')
  u.reflection.value=null;u.reflecting.value=-1
  try{
   renderer.shadowMap.needsUpdate=false
   dome?.position.copy(eye.position)
   renderer.setRenderTarget(target);renderer.render(scene,eye)
   last=t
  }finally{
   dome?.position.copy(cam.position)
   renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=update
   u.reflection.value=target.texture;u.reflecting.value=1
  }
 }
 function frame(s,actor,solar,t,ultra,flat,land){
  u.sunAxis.value.copy(sun.position).sub(sun.target.position).normalize()
  const daylight=solar?min(1,max(0,solar.altitude*6)):0
  const clear=daylight*(1-(solar?.cloud||0)*.94)
  u.radiance.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(clear*min(1.3,sun.intensity*.5))
  u.riverSky.value.copy(scene.fog?.color||scene.background)
  const cave=land?.cave
  u.cavern.value.set(cave?.x||0,cave?.z||0,cave?1:0)
  if(s&&actor.root.visible&&actor.shade.visible&&!flat){
   actor.feet[0].getWorldPosition(u.footL.value)
   actor.feet[1].getWorldPosition(u.footR.value)
  }else{
   u.footL.value.setScalar(-10000);u.footR.value.setScalar(-10000)
  }
  u.reflecting.value=0
  if(!s?.site||!ultra||flat)return
  const y=Resources.waterY(s)
  const shore=Field.shore(s.map,s.site.x+cam.position.x,s.site.z+cam.position.z)
  if(shore>23||cam.position.y<=y+.08||cam.position.y>y+23)return
  // A mirror pass draws the whole scene again. Fast-forwarding a walk
  // should not triple the number of those passes on a phone.
  const clock=mobile?performance.now()/1000:t
  if(clock-last>(mobile?.16:.11)||last>clock||!target)mirror(y,clock)
  else u.reflecting.value=1
 }
 return {u,shadows,frame,reset(menu){
  last=-Infinity
  if(menu){ctx.fillStyle='#fff';ctx.fillRect(0,0,512,512);ao.needsUpdate=true}
 }}
}
