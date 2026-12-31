// A few flies around the camper's head while they wave them off (thought.js).
// The ones on the plates themselves are drawn in dirty-dishes.js.
function FlySwarm({scene,actor}){
 const T=THREE,{sin,cos,max,min}=Math,count=3,dummy=new T.Object3D()
 let mesh=null,v=0,last=0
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
 function frame(state,t,pose={},active=true){
  const on=active&&pose.need==='flies'&&Game.flies(state)>0
  if(!on&&!v)return
  if(!mesh){
   mesh=new T.InstancedMesh(shape(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),count)
   mesh.name='FlySwarm';mesh.frustumCulled=false;scene.add(mesh)
  }
  const dt=min(.1,max(0,t-last));last=t
  v=max(0,min(1,v+(on?1.6:-1.1)*dt))
  const p=actor.root.position
  for(let i=0;i<count;i++){
   const a=i*2.399,b=i*.754,u=t*(1.5+1.3*((i*.71)%1))+a
   dummy.position.set(p.x+.3*cos(u+.7*sin(1.9*u))+.024*sin(17*u),p.y+1.58+.13*sin(3*u)+(1-v)*.5+.024*sin(13*u+a),p.z+.3*sin(1.13*u+b)+.024*cos(19*u))
   dummy.rotation.set(.3*sin(9*u),-u*1.3+b,.5*sin(23*u))
   dummy.scale.setScalar(v);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
  }
  mesh.visible=v>0;mesh.instanceMatrix.needsUpdate=true
 }
 return {frame}
}
