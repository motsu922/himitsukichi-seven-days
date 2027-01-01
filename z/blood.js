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
 // One brief spatter at the contact point, with no new scent markers.
 function bite(point,angle,side){
  for(let i=0;i<13;i++){
   const a=angle+side*(.56+random()*2.18),speed=.45+random()*.92
   red.emit(point.x,point.y,point.z,sin(a)*speed,.36+random()*1.7,
    cos(a)*speed,.009+random()*.012,.62+random()*.3)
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
 return {spray,drip,bite,update(dt,now){green.update(dt);red.update(dt,now)},reset(){green.reset();red.reset()}}
}
if(typeof module!=='undefined')module.exports=createBlood

// Paint the lens only on impact or resize. The compositor handles the fade.
function createBloodLens(canvas){
 const b=canvas.getContext('2d')
 let seed=0,last=0,opacity=0,heavy=false,dirty=false
 function draw(){
  const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1200000/(innerWidth*innerHeight)))
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
  const w=canvas.width,h=canvas.height,size=Math.min(w,h)
  let state=seed
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  function drop(x,y,r,stretch,angle){
   b.save()
   b.translate(x,y);b.rotate(angle);b.scale(r,r*stretch)
   const wet=b.createRadialGradient(-.26,.25,.05,0,0,1.04)
   wet.addColorStop(0,'#cc1c0eda');wet.addColorStop(.65,'#890c08f1');wet.addColorStop(1,'#440405f8')
   b.fillStyle=r>size*.005?wet:'#840707e8'
   b.beginPath();b.arc(0,0,1,0,Math.PI*2);b.fill()
   if(r>size*.009){
    b.lineWidth=.058;b.strokeStyle='#ffad8a8c'
    b.beginPath();b.arc(0,0,.78,3.8,4.47);b.stroke()
   }
   b.restore()
  }
  // Lobed splashes, tiny satellite droplets and a few gravity streaks.
  for(const [x,y,a] of [[0,.35,.42],[1,.6,3.65],[.26,0,1.07],[.74,1,4.25],[0,.82,-.5],[1,.1,2.6]]){
   const cx=x*w+(rnd()-.5)*size*.09,cy=y*h+(rnd()-.5)*size*.1
   const radius=size*(.052+.046*rnd())
   b.save()
   b.translate(cx,cy);b.rotate(a)
   b.beginPath()
   for(let j=0;j<54;j++){
    const t=j*Math.PI/27,s=radius*(.52+.28*rnd()+(j%5===1?rnd()*.88:0))
    b.lineTo(Math.cos(t)*s,Math.sin(t)*s*.72)
   }
   b.closePath()
   const stain=b.createRadialGradient(0,0,0,0,0,radius*1.65)
   stain.addColorStop(0,'#3c0405');stain.addColorStop(.44,'#780305e8');stain.addColorStop(1,'#c5200f66')
   b.fillStyle=stain;b.fill()
   for(let j=0;j<53;j++){
    const t=(rnd()-.5)*2.6,d=radius*(.46+2.46*rnd()**1.9)
    const r=radius*(.013+.16*rnd()**4)*(1-.26*d/radius)
    drop(Math.cos(t)*d,Math.sin(t)*d,r,.36+.57*rnd(),t)
   }
   b.restore()
   if(y<.9){
    const x0=cx+Math.cos(a)*radius*.71,y0=cy+Math.sin(a)*radius*.71
    const length=radius*(.64+rnd()*1.4),r=radius*.097
    b.beginPath();b.moveTo(x0-r,y0);b.lineTo(x0+r,y0)
    b.quadraticCurveTo(x0-r*.35,y0+length*.68,x0+r*.5,y0+length)
    b.lineTo(x0-r*.5,y0+length);b.closePath();b.fillStyle='#720506cb';b.fill()
    drop(x0,y0+length,r,1.45,0)
   }
  }
  // Fade towards the action. Keep the middle clear even on narrow screens.
  b.save();b.globalCompositeOperation='destination-in'
  b.translate(w/2,h/2);b.scale(w/2,h/2)
  const mask=b.createRadialGradient(0,0,.61,0,0,1.04)
  mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000')
  b.fillStyle=mask;b.fillRect(-1,-1,2,2);b.restore()
  dirty=false
 }
 function splash(){
  heavy=true;dirty=true;seed=(Math.random()*4294967296)>>>0
 }
 function reset(){
  last=opacity=0;heavy=dirty=false;canvas.style.opacity='0'
 }
 addEventListener('resize',()=>{if(opacity)dirty=true})
 function update(p,t){
  const dt=Math.max(0,t-last);last=t
  if(p.bandaged||p.hp>=100)heavy=false
  const injured=p.bleeding&&(heavy||p.hp<=35)||!p.hp
  if(!injured&&!opacity)return
  if(injured&&!opacity&&!dirty)splash()
  const next=injured?Math.min(.95,.52+Math.max(0,35-p.hp)*.013):Math.max(0,opacity-dt*.55)
  if(dirty)draw()
  if(next!==opacity)canvas.style.opacity=next.toFixed(3)
  opacity=next
 }
 return {splash,reset,update}
}
