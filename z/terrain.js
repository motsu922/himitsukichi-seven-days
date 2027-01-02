// The same seeded data drives the meshes, ground contact and injury checks.
const ZTerrain=(()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const MAX_ROOTS=57,WIDTH=.24,FALL_LIMIT=1.1
 function sequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 }
 function clear(x,z,r,list){
  for(const o of list){
   const radius=o.r??(o.hx!=null?Math.hypot(o.hx,o.hz):.68)
   if((x-o.x)**2+(z-o.z)**2<(r+radius)**2)return false
  }
  return true
 }
 function make(occupied=[],seed=502){
  const rand=sequence(seed^0x63130c9d),cliffs=[],zones=[],roots=[]
  // Keep the four open approach trails, the campsite and corner caches clear.
  // Reserve the whole ramp before planting the forest. Its midpoint lies
  // 1.5 m behind the nominal cliff centre.
  for(const [sx,sz,h] of [[-1,-1,3.6],[1,1,2.85],[1,-1,4.35],[-1,1,2.55]]){
   for(let n=0;n<96;n++){
    const x=sx*(9+rand()*13),z=sz*(9+rand()*13)
    if(Math.hypot(x,z)<15||Math.hypot(26-Math.abs(x),26-Math.abs(z))<8||!clear(x,z,7,occupied))continue
    cliffs.push({x,z:z+1.5,h})
    zones.push({x,z,r:6.1})
    break
   }
  }
  function height(x,z){
   for(const c of cliffs){
    const u=x-c.x,v=z-c.z
    if(Math.abs(u)<=4&&v>=-5&&v<=2.000001){
     const w=clamp((4-Math.abs(u))/2.3)
     return c.h*w*clamp((v+5)/5.6)
    }
   }
   return 0
  }
  function nearCliff(x,z,pad=0){
   return cliffs.some(c=>Math.abs(x-c.x)<=4+pad&&z>=c.z-5-pad&&z<=c.z+2+pad)
  }
  // Generate only at the start of a run or day. New days keep previously
  // learned obstacles in place, and add one new obstacle per difficulty step.
  function populate(day,runSeed,obstacles=[],exclusions=[]){
   const target=clamp(Math.floor(day)+7,8,MAX_ROOTS)
   const roll=sequence(runSeed^Math.imul(day,0x45d9f3b)^0xb3631067)
   if(day<=1)roots.length=0
   for(let i=roots.length;i<target;i++){
    // Place some across the trails out of camp, the rest in open forest.
    // If an imported base blocks the preferred sector, retry on the full map.
    const arm=i%4,trail=i<4||i%3===0
    for(let n=0;n<180;n++){
     const across=trail&&n<16
     const axis=(arm<2?1:-1)*(8+roll()*(i<4?9:21))
     const side=roll()*4-2
     const x=across?(arm%2?side:axis):roll()*58-29
     const z=across?(arm%2?axis:side):roll()*58-29
     const half=1.08+.28*roll(),r=half+WIDTH
     if(x*x+z*z<(6+r)**2||!clear(x,z,r,zones)||!clear(x,z,r,roots)||
        !clear(x,z,r,occupied)||!clear(x,z,r,obstacles)||!clear(x,z,r,exclusions))continue
     const angle=across?(arm%2?0:Math.PI/2)+(roll()-.5)*.85:roll()*Math.PI
     const dx=Math.cos(angle),dz=Math.sin(angle)
     roots.push({x,z,r,dx,dz,half,vertical:Math.abs(dz)>Math.abs(dx),kind:i%3===1?'branch':'root'})
     break
    }
   }
  }
  // Oriented capsules match the span of the rendered root, including when
  // rotated. Only check the long axis after a cheap bounding-circle test.
  function nearRoot(x,z,r=0){
   for(const o of roots){
    const dx=x-o.x,dz=z-o.z
    if(dx*dx+dz*dz>(o.r+r)**2)continue
    const u=clamp(dx*o.dx+dz*o.dz,-o.half,o.half)
    if((dx-o.dx*u)**2+(dz-o.dz*u)**2<=(WIDTH+r)**2)return true
   }
   return false
  }
  populate(1,seed)
  return {cliffs,roots,zones,height,rootAt:nearRoot,nearRoot,nearCliff,populate,fallLimit:FALL_LIMIT}
 }
 function draw(scene,terrain,texture){
  const T=THREE,V=(...v)=>new T.Vector3(...v)
  const rock=new T.MeshStandardMaterial({side:T.DoubleSide,map:texture('rock_face_03.jpg'),color:0xb1ab9e,roughness:1})
  const soil=new T.MeshStandardMaterial({side:T.DoubleSide,map:texture('forest_ground_04.jpg'),roughness:.98,color:0xcfc8a2})
  // Two wood batches and one depth-tested outline across the entire map. Matrices
  // change only when the day changes, never in the render loop.
  const stick=new T.CylinderGeometry(.83,1,1,7)
  function batch(capacity,color){
   const mesh=new T.InstancedMesh(stick,new T.MeshStandardMaterial({color,roughness:.92}),capacity)
   mesh.castShadow=true;mesh.frustumCulled=false
   scene.add(mesh)
   return mesh
  }
  const brown=batch(MAX_ROOTS*8+24,0xa2683b),edge=batch(MAX_ROOTS*3+24,0xffb853)
  // Share actual light positions, lantern ramp and the fire's last embers
  // with the night veil. Unlit portions must not give away a hidden root.
  const lights={foot:{value:V()},campfire:{value:V()},dark:{value:0},beam:{value:0},
   teamMode:{value:0},teamLamps:{value:[V(),V(),V(),V()]}}
  const rim=new T.InstancedMesh(stick,new T.ShaderMaterial({
   uniforms:lights,transparent:true,depthWrite:false,side:T.BackSide,toneMapped:false,
   vertexShader:`
    varying vec2 spot;
    void main(){
     vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vec3 outer=position*(1.0+vec3(.054,.108,.054)/size);
     vec4 world=modelMatrix*instanceMatrix*vec4(outer,1.);
     world.y=max(.018,world.y);
     spot=world.xz;
     gl_Position=projectionMatrix*viewMatrix*world;
    }`,
   fragmentShader:`
    uniform vec3 foot,campfire;
    uniform float dark,beam,teamMode;
    uniform vec3 teamLamps[4];
    varying vec2 spot;
    void main(){
     float daylight=1.-smoothstep(.4,.9,dark);
     float lamp=beam*(1.-smoothstep(6.95,11.7,distance(spot,foot.xz)));
     if(teamMode>.5){
      float radius=3.5+2.5*beam;
      lamp=beam*(1.-smoothstep(radius-1.5,radius,distance(spot,foot.xz)));
      for(int i=0;i<4;i++){
       vec3 point=teamLamps[i];
       lamp=max(lamp,point.z*(1.-smoothstep(4.5,6.,distance(spot,point.xy))));
      }
     }
     float fire=campfire.y*(1.-smoothstep(2.45,5.45,distance(spot,campfire.xz)));
     float light=max(daylight,max(lamp,fire));
     if(light<=.06)discard;
     gl_FragColor=vec4(1.,.095,.055,.96*smoothstep(.06,.85,light));
    }`
  }),brown.instanceMatrix.count+edge.instanceMatrix.count)
  rim.name='injury-outline';rim.frustumCulled=false;rim.count=0;scene.add(rim)
  const pole=new T.Object3D(),up=V(0,1,0)
  function branch(a,b,r,mat){
   const d=b.clone().sub(a)
   pole.position.copy(a).lerp(b,.5);pole.scale.set(r,d.length()+.018,r)
   pole.quaternion.setFromUnitVectors(up,d.normalize());pole.updateMatrix()
   mat.setMatrixAt(mat.count++,pole.matrix)
   rim.setMatrixAt(rim.count++,pole.matrix)
  }
  brown.count=edge.count=0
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
   // Only mark the lip where crossing it can actually injure the player.
   const end=4-2.3*FALL_LIMIT/c.h
   const at=u=>V(c.x+u,terrain.height(c.x+u,c.z+1.95)+.061,c.z+1.95)
   for(const [a,b] of [[-end,-1.7],[-1.7,1.7],[1.7,end]]){
    for(let i=0;i<4;i++)branch(at(a+(b-a)*i/4),at(a+(b-a)*(i+1)/4),.056,i%2?edge:brown)
   }
  }
  const brownRim=brown.count,edgeRim=edge.count
  function sync(){
   brown.count=brownRim;edge.count=edgeRim;rim.count=brownRim+edgeRim
   for(const o of terrain.roots){
    const at=(u,h,d=0)=>V(o.x+o.dx*u*o.half-o.dz*d,h,o.z+o.dz*u*o.half+o.dx*d)
    if(o.kind==='branch'){
     branch(at(-1,.085),at(.05,.15),.14,brown)
     branch(at(.05,.15),at(.91,.085,.08),.10,brown)
     branch(at(.91,.085,.08),at(1,.1,.08),.08,edge)
     branch(at(-.35,.1),at(.1,.22,-.26),.068,brown)
     branch(at(.1,.22,-.26),at(.3,.29,-.32),.045,edge)
     branch(at(.4,.12),at(.56,.28,.21),.043,brown)
    }else{
     const joint=i=>at(i/3-1,.048+.13*Math.sin(i*Math.PI/6),.093*Math.sin(i*2))
     for(let i=0;i<6;i++){
      branch(joint(i),joint(i+1),.122,brown)
      if(i===1||i===4){
       const side=i===1?1:-1
       branch(joint(i),at(i/3-.81,.083,side*.22),.066,brown)
       branch(at(i/3-.81,.083,side*.22),at(i/3-.67,.04,side*.32),.054,edge)
      }
     }
    }
   }
   brown.instanceMatrix.needsUpdate=edge.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=true
  }
  sync()
  return {sync,lights,rim}
 }
 return {make,draw}
})()
if(typeof module!=='undefined')module.exports=ZTerrain
