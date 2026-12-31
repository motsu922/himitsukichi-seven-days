function SceneExposure(renderer,scene,lens,width,height){
  const T=THREE,before=renderer.getRenderTarget()
  const out=document.createElement('canvas')
  out.width=width;out.height=height
  const ctx=out.getContext('2d')
  const target=new T.WebGLRenderTarget(width,height,{samples:renderer.capabilities.isWebGL2?2:0})
  target.texture.colorSpace=T.SRGBColorSpace
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,lens)
   const data=ctx.createImageData(width,height),row=width*4,raw=new Uint8Array(row*height)
   renderer.readRenderTargetPixels(target,0,0,width,height,raw)
   for(let i=0;i<height;i++)data.data.set(raw.subarray(i*row,(i+1)*row),(height-1-i)*row)
   ctx.putImageData(data,0,0)
   return out
  }finally{renderer.setRenderTarget(before);target.dispose()}
}

// Two offscreen exposures. Neither the player's camera nor the saved world is changed.
function CampPhotos(w,state,parts,az,el,idle,pose){
 const {actor,renderer,scene,ground}=w,T=THREE
 const {sin,cos,min,max,hypot}=Math
 const layout=Layout.initial(state),root=actor.root
 const position=root.position.clone(),rotation=root.rotation.clone(),visible=root.visible
 const t=performance.now()/1000,fog=scene.fog
 const [x,z]=idle,y=ground(x,z)+.012
 const picture=(width,lens)=>SceneExposure(renderer,scene,lens,width,900)
 try{
  actor.eyeView(false);root.visible=true;root.position.set(x,y,z)
  // Centre the exterior on the footprint, following the player's orbit.
  let left=x-1.7,right=x+1.7,back=z-2.2,front=z+1.5
  for(const p of layout){
   const q=Layout.absolute(layout,p),[a,b]=Layout.dimensions(q)
   left=min(left,q.x-a/2);right=max(right,q.x+a/2)
   back=min(back,q.z-b/2);front=max(front,q.z+b/2)
  }
  const dist=max(6.6,hypot(right-left,front-back)*1.23+1.1)
  const target=new T.Vector3((right+left)*.5,layout.length?1.34:.98,(back+front)*.5)
  const lens=new T.PerspectiveCamera(44,1.38,.07,140),pitch=max(.26,min(el,.74))
  lens.position.set(sin(az)*cos(pitch),sin(pitch),cos(az)*cos(pitch)).multiplyScalar(dist).add(target)
  lens.lookAt(target)
  if(fog?.isFog){scene.fog=fog.clone();w.air(dist)}
  const outside=picture(1242,lens)
  // Find a clear view of the face and hands, even in a small enclosed hut.
  const eye=new T.Vector3(x,y+1.29,z),ray=new T.Raycaster()
  const solids=[]
  for(const group of parts)group.traverseVisible(m=>{if(m.isMesh)solids.push(m)})
  let heading=.54,distance=0
  for(const yaw of [.54,-.48,1.08,-1.16,1.75,-1.78,2.5,-2.47,3.14]){
   ray.set(eye,new T.Vector3(sin(yaw),.11,cos(yaw)).normalize())
   ray.far=3.25
   const first=ray.intersectObjects(solids,false)[0]
   const reach=first?max(.55,first.distance-.16):3.12
   if(reach>distance){heading=yaw;distance=reach}
   if(distance>=3.1)break
  }
  root.rotation.y=heading-.43
  const cup=state.water>0||state.momentTurn===state.turn&&state.pastimes?.at(-1)<=1
  actor.pose(t,{hat:state.bag.includes(8),look:.26,focus:cup?.14:-.09,
   ...(cup?{tool:'cup',rightHand:[-.21,1.24,.35,1]}:{rightHand:[-.38,1.59,.34,1]})})
  const portrait=new T.PerspectiveCamera(distance<1.7?57:44,.9,.04,140)
  const px=x+sin(heading)*distance,pz=z+cos(heading)*distance
  portrait.position.set(px,max(ground(px,pz)+.48,y+1.52),pz)
  portrait.lookAt(x,y+max(1.01,1.49-.17*distance),z)
  w.air(distance)
  const inside=picture(810,portrait)
  return {outside,inside}
 }finally{
  scene.fog=fog;root.position.copy(position);root.rotation.copy(rotation);root.visible=visible
  actor.pose(t,pose)
 }
}
