// Short-lived world-space droplets. Two bounded batches share one mesh
// geometry and material, with no extra draw calls when both are empty.
function createBlood(T,scene,terrain,mobile){
 const geometry=new T.IcosahedronGeometry(1,0)
 const material=new T.MeshBasicMaterial({toneMapped:false})
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(),color=new T.Color()
 const {sin,cos,random,min,max,hypot}=Math
 function batch(name,limit,palette){
  const mesh=new T.InstancedMesh(geometry,material,limit)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;scene.add(mesh)
  const slots=Array.from({length:limit},()=>({life:0,normal:new T.Vector3()}))
  const colors=palette.map(c=>new T.Color(c))
  let cursor=0,dirty=false
  function emit(x,y,z,vx,vy,vz,size,life,born){
   const m=slots[cursor]
   cursor=(cursor+1)%limit
   m.x=x;m.y=y;m.z=z;m.vx=vx;m.vy=vy;m.vz=vz;m.size=size;m.life=life;m.age=0;m.born=born
   m.yaw=random()*6.283;m.flat=false;m.tint=colors[Math.floor(random()*colors.length)]
   dirty=true
  }
  function update(dt,now){
   if(!dirty)return
   let n=0
   for(const m of slots){
    if(!m.life)continue
    const step=m.born==null?dt:max(0,now-m.born-m.age)
    m.age+=step
    if(m.age>=m.life){m.life=0;continue}
    if(!m.flat){
     m.x+=m.vx*step;m.z+=m.vz*step;m.y+=(m.vy-7*step)*step;m.vy-=14*step
     const floor=terrain.height(m.x,m.z)
     if(m.y<=floor){
      m.flat=true;m.y=floor+.016
      const x=m.x,z=m.z
      m.normal.set(terrain.height(x-.06,z)-terrain.height(x+.06,z),.12,terrain.height(x,z-.06)-terrain.height(x,z+.06)).normalize()
     }
    }
    const fade=min(1,(m.life-m.age)/1.1),r=m.size*fade
    dummy.position.set(m.x,m.y,m.z)
    if(m.flat){
     dummy.quaternion.setFromUnitVectors(up,m.normal)
     dummy.rotateY(m.yaw)
     dummy.scale.set(r*2.13,.009*fade,r*1.47)
    }else{
     dir.set(m.vx,m.vy,m.vz)
     dummy.quaternion.setFromUnitVectors(up,dir.normalize())
     dummy.scale.set(r,r*(1.25+min(1.6,hypot(m.vx,m.vy,m.vz)*.27)),r)
    }
    dummy.updateMatrix()
    mesh.setMatrixAt(n,dummy.matrix)
    mesh.setColorAt(n++,color.copy(m.tint).multiplyScalar((m.flat?.49:1)*(.22+.78*fade)))
   }
   dirty=mesh.visible=n>0;mesh.count=n
   if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
  function reset(){
   for(const m of slots)m.life=0
   mesh.count=cursor=0;mesh.visible=dirty=false
  }
  return {emit,update,reset}
 }
 const green=batch('infected-blood',mobile?96:150,[0x92da43,0x72c531,0x589c26,0xa8eb65,0x3e9813])
 // The main drop and two flecks always fit even during a full sprint.
 const red=batch('survivor-blood',240,[0xe02817,0xee3424,0xbe1010,0xf53a21])
 function spray(e){
  const count=(mobile?13:18)+(e.fatal?7:0)
  for(let i=0;i<count;i++){
   const a=e.a+(random()-.5)*3.05+(i%4?0:Math.PI)
   const speed=.65+random()*2.38
   green.emit(e.x+sin(a)*.16,e.y+(e.kind==='brute'?1.32:1.05)+random()*.22,e.z+cos(a)*.16,
    sin(a)*speed,random()*3.8-.73,cos(a)*speed,.024+random()**2*.054,2.1+random()*2)
  }
 }
 function drip(e){
  const side=random()<.5?-.13:.13
  for(let i=0;i<3;i++){
   const dx=(random()-.5)*.6,dz=(random()-.5)*.6
   const offset=i?side:0
   // Centre the main stain exactly on the scent waypoint, with a 0.28s fall.
   red.emit(e.x+cos(e.a)*offset,e.y+.79,e.z-sin(e.a)*offset,
    i?sin(e.a)*.62+dx:0,i?-.6-random():-.862,i?cos(e.a)*.62+dz:0,
    (i?.023:.058+e.wound*.025),e.expires-e.born,e.born)
  }
 }
 return {spray,drip,update(dt,now){green.update(dt);red.update(dt,now)},reset(){green.reset();red.reset()}}
}
if(typeof module!=='undefined')module.exports=createBlood
