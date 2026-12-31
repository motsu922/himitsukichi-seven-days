// Small flies over washing-up that has been left too long (neglect.js). One
// draw call however many there are, and nothing at all when there are none.
function FlySwarm({scene,dishes,actor}){
 const T=THREE,{sin,cos,max,min}=Math,most=22,face=3
 const counts=[0,6,10,14,19]
 let mesh=null,shown=0,last=0
 const dummy=new T.Object3D(),flies=[]
 // A dark body with two pale wings, drawn larger than life so that a phone
 // held at arm's length still shows what they are.
 function shape(){
  const pos=[],col=[]
  const tri=(a,b,c,hex)=>{const k=new T.Color(hex);for(const p of [a,b,c]){pos.push(...p);col.push(k.r,k.g,k.b)}}
  const n=[0,0,.021],s=[0,0,-.021],w=.0115,ring=[[w,0,0],[0,w,0],[-w,0,0],[0,-w,0]]
  ring.forEach((p,i)=>{const q=ring[(i+1)%4];tri(n,p,q,'#3c3528');tri(s,q,p,'#191a17')})
  for(const j of [-1,1])tri([j*.004,.009,.008],[j*.034,.019,-.012],[j*.013,.013,-.03],'#dfe6df')
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  return g
 }
 function make(){
  mesh=new T.InstancedMesh(shape(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),most+face)
  mesh.name='FlySwarm';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;scene.add(mesh)
  for(let i=0;i<most+face;i++){const a=i*2.399,b=i*.754;flies.push({a,b,v:0,r:.12+.2*((i*.618)%1),h:.08+.3*((i*.382)%1),speed:1.5+1.3*((i*.71)%1),x:0,y:0,z:0})}
 }
 function frame(state,t,pose={},active=true){
  // The meal's result is saved at departure, so while the dishes are on their
  // way to the basin the flies still belong to the camp as it was.
  const job=typeof Journey!=='undefined'?Journey.current:null
  const camp=job?.action==='tidy'?job.before:state
  const at=active&&camp?Neglect.level(camp):0
  if(!at&&!shown)return
  if(!mesh)make()
  const dt=min(.1,max(0,t-last));last=t
  const piles=[]
  for(let i=0;at;i++){const p=dishes.at(i);if(!p)break;if(p.visible)piles.push(p.position)}
  const swat=at&&pose.need==='flies'
  let n=0
  flies.forEach((f,i)=>{
   const near=i>=most,on=near?swat:i<counts[at]&&piles.length>0
   f.v=max(0,min(1,f.v+(on?1.6:-1.1)*dt))
   if(!f.v)return
   if(near&&on){const p=actor.root.position;f.x=p.x;f.y=p.y+1.53;f.z=p.z}
   else if(on){const p=piles[i%piles.length];f.x=p.x;f.y=p.y+.05;f.z=p.z}
   // Darting loops, with every third fly settling on the plate now and then.
   const u=t*f.speed+f.a,rest=!near&&i%3===0?max(0,min(1,3*sin(t*.31+f.b)-1.4)):0
   const r=(near?.3:f.r)*(1-.72*rest),h=(near?.05+.13*sin(3*u):f.h*(.75+.4*sin(1.7*u+f.b)))*(1-rest)+(1-f.v)*.5
   const jitter=.024*(1-rest)
   const x=f.x+r*cos(u+.7*sin(1.9*u))+jitter*sin(17*u),z=f.z+r*sin(1.13*u+f.b)+jitter*cos(19*u),y=f.y+h+jitter*sin(13*u+f.a)
   dummy.position.set(x,y,z)
   dummy.rotation.set(.3*sin(9*u)*(1-rest),-u*1.3+f.b,.5*sin(23*u)*(1-rest))
   dummy.scale.setScalar(f.v*(near?1.25:1.75));dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix)
  })
  shown=n;mesh.count=n;mesh.visible=n>0
  if(n)mesh.instanceMatrix.needsUpdate=true
 }
 return {frame,get count(){return shown}}
}
