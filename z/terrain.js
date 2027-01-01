// Terrain data drives the rendered plateau, contact height and landing damage.
const ZTerrain=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 function make(occupied=[]){
  const allowed=(x,z,r)=>occupied.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+r)
  const cliffs=[[-13,-12,3.6],[13,12,2.85],[15,-14,4.35],[-16,14,2.55]]
   .filter(([x,z])=>allowed(x,z,7)).map(([x,z,h])=>({x,z,h}))
  const roots=[[-8,.3],[9,-.4],[1.7,7.5],[-1.5,-8],[21,4],[-20,4],[2,23],[-3,-22]]
   .filter(([x,z])=>allowed(x,z,2)).map(([x,z])=>({x,z,vertical:Math.abs(x)>Math.abs(z)}))
  const zones=[...cliffs.map(c=>({...c,r:6.3})),...roots.map(c=>({...c,r:1.55}))]
  function height(x,z){
   for(const c of cliffs){
    const u=x-c.x,v=z-c.z
    if(Math.abs(u)<=4&&v>=-5&&v<=2){
     const w=clamp((4-Math.abs(u))/2.3)
     return c.h*w*clamp((v+5)/5.6)
    }
   }
   return 0
  }
  function rootAt(x,z){
   return roots.some(o=>Math.abs(x-o.x)<(o.vertical?.24:1.34)&&Math.abs(z-o.z)<(o.vertical?1.34:.24))
  }
  return {cliffs,roots,zones,height,rootAt}
 }
 function draw(scene,terrain,texture){
  const T=THREE,V=(...v)=>new T.Vector3(...v)
  const rock=new T.MeshStandardMaterial({side:T.DoubleSide,map:texture('rock_face_03.jpg'),color:0xb1ab9e,roughness:1})
  const soil=new T.MeshStandardMaterial({side:T.DoubleSide,map:texture('forest_ground_04.jpg'),roughness:.98,color:0xcfc8a2})
  const stick=new T.CylinderGeometry(1,1,1,7)
  const brown=new T.MeshStandardMaterial({color:0x955532}),edge=new T.MeshStandardMaterial({color:0xffb337,emissive:0x773511})
  function branch(a,b,r,mat){
   const d=b.clone().sub(a),m=new T.Mesh(stick,mat)
   m.position.copy(a).lerp(b,.5);m.scale.set(r,d.length(),r)
   m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.castShadow=true;scene.add(m)
  }
  for(const c of terrain.cliffs){
   const top=new T.PlaneGeometry(8,7,40,35).rotateX(-Math.PI/2),p=top.attributes.position
   for(let i=0;i<p.count;i++)p.setY(i,terrain.height(c.x+p.getX(i),c.z+p.getZ(i)-1.5)+.025)
   top.computeVertexNormals()
   const surface=new T.Mesh(top,soil);surface.position.set(c.x,0,c.z-1.5);surface.receiveShadow=true;scene.add(surface)
   const front=new T.PlaneGeometry(8,1,40,6),q=front.attributes.position
   for(let i=0;i<q.count;i++){
    const x=q.getX(i),f=q.getY(i)+.5
    q.setY(i,f*(terrain.height(c.x+x,c.z+2)+.05));q.setZ(i,Math.sin(f*3.14159)*(.1+.088*Math.cos(x*5+f*6)))
   }
   front.computeVertexNormals()
   const wall=new T.Mesh(front,rock);wall.position.set(c.x,0,c.z+2);wall.castShadow=wall.receiveShadow=true;scene.add(wall)
   for(let i=-4;i<4;i++){
    const at=u=>V(c.x+u,terrain.height(c.x+u,c.z+1.86)+.061,c.z+1.86)
    branch(at(i*.45),at((i+1)*.45),.05,i%2?edge:brown)
   }
  }
  for(const o of terrain.roots){
   const at=(u,h,d)=>V(o.x+(o.vertical?d:u),h,o.z+(o.vertical?u:d))
   for(let i=0;i<6;i++){
    const u=i*.46-1.38
    branch(at(u,.086,.1*Math.sin(i*2)),at(u+.46,.089,.1*Math.sin((i+1)*2)),.111,brown)
    if(i===1||i===4)branch(at(u,.1,0),at(u+.29,.05,.36),.055,edge)
   }
  }
 }
 return {make,draw}
})()
if(typeof module!=='undefined')module.exports=ZTerrain
