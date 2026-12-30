// A whole tree, its stump and the successive cuts stay in the same coordinate
// frame. Local +Z points from the worker to the tree; it falls along local +X.
function Logging(w,s,stop){
 const T=THREE,{sin,cos,PI,hypot,min,max,abs,atan2}=Math,{rod,quad,tri,box}=w
 const V=(...p)=>new T.Vector3(...p),up=V(0,1,0)
 const clamp=x=>min(1,max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const {x,y,z,angle,faceX,faceZ}=stop,d=hypot(faceX-x,faceZ-z)
 const ground=(a,b)=>stop.ground(x+a*cos(angle)+b*sin(angle),z+b*cos(angle)-a*sin(angle))-y
 const site=new T.Group(),meshes=[],hasAxe=s.bag.includes(3)
 // The stop faces the actual tree, not the point where the worker stands.
 const variant=ForestTrees.variant(faceX,faceZ,s),species=ForestTrees.kind(s.map,variant)
 const wood=ForestTrees.wood(s.map,variant),scale=.83+.35*abs(sin(faceX*47.7+faceZ*19.9))
 const birch=species.id==='tree-downy',palm=['tree-alexandra','tree-buriti','tree-pandanus','tree-socratea'].includes(species.id)
 const lowCrown=['tree-maple','tree-laurel','tree-fig','tree-juniper','tree-pandanus'].includes(species.id)
 site.userData.tree=species.id
 site.position.set(x,y,z);site.rotation.y=angle;w.scene.add(site)
 function layer(parent=site,cast=true){
  const mesh=w.flush('logging-'+site.id+'-'+meshes.length,undefined,cast)
  meshes.push(mesh);parent.add(mesh);return mesh
 }
 const soil=ground(0,d),hinge=soil+.565,run=lowCrown?.55:.69
 const radius=[.92,.86,.80,.74].map(f=>wood.r*scale*f)
 const foot=max(.38,radius[0]*2.13)
 const cuts=[[0,.3,4],[.529,.613,2],[.664,.747,2],[.797,.881,2]]
 const joints=cuts.map(()=>[])
 // V-shaped cuts change both adjoining faces. Only the vertices in an end
 // ring move, leaving the bark and the annual rings attached throughout.
 function end(mesh,height,joint,sign){
  const p=mesh.geometry.attributes.position,indices=[]
  for(let i=0;i<p.count;i++){
   if(abs(p.getY(i)-height)>.001)continue
   const a=p.getX(i),b=p.getZ(i)
   const depth=joint===0?.67*max(0,.52*a-.87*b):.48*max(0,-a-.22*b)
   if(depth)indices.push([i,depth*sign])
  }
  joints[joint].push(f=>{
   for(const [i,depth] of indices)p.setY(i,height+depth*f)
   p.needsUpdate=true
  })
 }
 function timber(length,r0,r1){
  const n=18
  function point(j,u,f=1){
   const a=j*PI*2/n,r=(r0+(r1-r0)*u)*(1+.041*sin(a*5)+.025*cos(a*7))*f
   return [r*cos(a),u*length,r*sin(a)]
  }
  for(let i=0;i<n;i++){
   quad(point(i,0),point(i+1,0),point(i+1,1),point(i,1),wood.bark,.97+.13*cos(i))
   if(birch||palm){
    for(let j=1;j<7;j++){
     const u=j/7
     if(birch&&cos(i*.7+j*1.6)>.18)continue
     const h=birch?.018+.012*sin(i*2+j):.021
     quad(point(i,u,1.012),point(i+1,u,1.012),point(i+1,u+h,1.012),point(i,u+h*.81,1.012),wood.grain)
    }
   }else if(i%3!==0){
    const a=.18+.148*cos(i*5)
    tri(point(i,a,1.006),point(i+.17,a+.094,1.018),point(i,.78+.2*sin(i*2),1.006),wood.grain)
   }
   // Palms have scattered vascular bundles rather than annual growth rings.
   const rings=palm?[1,.9,0]:[1,.89,.765,.724,.49,.459,.226,.184,0]
   for(const u of [0,1])for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j],color=j===1?wood.bark:j%2?'#b87842':'#edbd7c'
    quad(point(i,u,a),point(i+1,u,a),point(i+1,u,b),point(i,u,b),color,.99+.045*cos(i))
   }
   if(palm)for(const u of [0,1])for(let j=1;j<=4;j++){
    const f=.16*j+.12*sin(i+j*4),face=u+(u?.001:-.001)
    tri(point(i,face,f),point(i+.22,face,f+.018),point(i,face,f+.045),wood.grain)
   }
  }
  return layer()
 }
 const stump=timber(.75,radius[0]*1.29,radius[0])
 stump.position.set(0,hinge-.75,d);end(stump,.75,0,-1)
 for(let i=0;i<8;i++){
  const a=i*2.4,b=radius[0]*(2.03+.46*sin(i)),x=b*cos(a),z=d+b*sin(a)
  rod([0,soil+.226,d],[x,ground(x,z)-.045,z],radius[0]*.66,wood.root,radius[0]*.18,8)
 }
 layer()
 const trunk=[]
 for(let j=0;j<3;j++){
  const m=timber(run,radius[j],radius[j+1])
  end(m,0,j,1);end(m,run,j+1,-1);trunk.push(m)
 }
 // Rebuild the instanced tree in its own units. The crown pivots at the
 // final crosscut, with the same scale and world orientation as the original.
 const cut=(hinge-soil+3*run)/scale
 ForestTrees.draw(w,s.map,variant,true,cut,s)
 const crown=layer()
 const g=crown.geometry
 g.translate(0,-cut,0).scale(scale,scale,scale).rotateY(faceX+faceZ-angle)
 g.computeBoundingBox()
 const length=g.boundingBox.max.y+3*run
 const lift=min(.34,atan2(max(0,g.boundingBox.max.x-radius[3])*.46,g.boundingBox.max.y))
 // A split section is lashed into three pack-sized pieces at the stump.
 for(let i=0;i<3;i++){
  const a=i*2*PI/3,b=.087*cos(a),c=.087*sin(a)
  rod([b,0,c],[b,run-.014*i,c],.08,wood.bark,.076,10)
  for(const end of [0,run-.014*i])rod([b,end-.002,c],[b,end+.002,c],.066,'#edbd7c',.066,10)
 }
 for(const y of [.155,run-.18])for(let i=0;i<18;i++){
  const knot=j=>[.166*cos(j*PI/9),y,.166*sin(j*PI/9)]
  rod(knot(i),knot(i+1),.012,'#e1be84',.012,6)
 }
 const bundle=layer()
 let adze
 if(!hasAxe){
  rod([0,-.15,0],[0,.526,0],.024,'#774125',.021,9)
  // Flaked stone head and the crossed lashings binding it to the haft.
  const outline=[[.418,-.078],[.514,-.055],[.53,.08],[.505,.165],[.395,.17],[.391,.072]]
  for(const j of [-1,1])for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length]
   tri([j*.052,.457,.025],[0,...a],[0,...b],i%2?'#6c7878':'#49555e')
  }
  for(let j=-2;j<=2;j++)for(const i of [-1,1])
   rod([i*.027,.362+j*.014,.027],[-i*.037,.527+j*.005,-.034],.009,'#d9b073',.009,6)
  adze=layer(w.actor.right);adze.visible=false
 }
 // A rigid fall about the lip of the stump, followed by the short slide
 // off the hinge and a damped rebound of the crown.
 const slope=atan2(ground(foot+length,d)-ground(foot,d)-.1,length)
 const at=i=>foot+run*i*cos(slope)
 function fall(u){
  const f=clamp((u-.30)/.135),impact=max(0,u-.435)
  const bounce=abs(sin(impact*PI/.026))*Math.exp(-impact*63)
  const a=(PI/2-slope)*(.047*f+.953*f*f)-.092*bounce
  const ax=radius[1]*(1-cos(a))+(foot-radius[1])*ease((f-.68)/.32)
  const drop=ease((f-.76)/.24)
  const ay=(hinge+radius[1]*sin(a))*(1-drop)+(ground(foot,d)+radius[0])*drop+.067*bounce
  const settle=ease((u-.435)/.047)
  const joint=i=>V(ax+i*run*sin(a),ay+i*run*cos(a),d)
  for(let i=0;i<3;i++){
   const mesh=trunk[i],roll=ease((u-cuts[i+1][1]+.009)/.056)
   const ends=[]
   for(let j=0;j<2;j++){
    const x=at(i+j)+roll*(j?-.058:.042),z=d+roll*(.302+.093*i+(j-.5)*.184*(i%2?1:-1))
    const target=V(x,ground(x,z)+radius[i+j],z)
    ends.push(joint(i+j).lerp(target,settle))
   }
   mesh.position.copy(ends[0])
   const vec=ends[1].sub(ends[0])
   mesh.scale.y=vec.length()/run
   mesh.quaternion.setFromUnitVectors(up,vec.normalize())
   mesh.rotateY(roll*(1.84+i*.326))
  }
  const tail=V(at(3),ground(at(3),d)+radius[3],d)
  crown.position.copy(joint(3).lerp(tail,settle))
  crown.rotation.z=-a+lift*ease((f-.85)/.15)
  bundle.position.copy(trunk[0].position);bundle.quaternion.copy(trunk[0].quaternion)
  bundle.scale.copy(trunk[0].scale);bundle.visible=u>.942;trunk[0].visible=!bundle.visible
 }
 const sparks=[]
 for(let j=0;j<13;j++){
  box(0,0,0,.021+.009*cos(j),.013,.056+.031*sin(j),j%3?'#e7af67':'#996238',j)
  sparks.push(layer(site,false))
 }
 function debris(u){
  const hit=impacts.filter(h=>u>=h.u).at(-1)
  for(let i=0;i<sparks.length;i++){
   const mesh=sparks[i];mesh.visible=!!hit
   if(!hit)continue
   const dt=min(.78,(u-hit.u)*14),a=i*2.4+.3*hit.j,scatter=dt*(.82+.47*sin(i*6.47))
   const x=hit.x+scatter*cos(a),z=hit.z+scatter*sin(a)
   const floor=ground(x,z)+.012,top=hit.y+dt*(1.5+.87*cos(a))-4.905*dt*dt
   mesh.position.set(x,max(floor,top),z);mesh.rotation.set(top>floor?dt*12:0,a+dt*5,0)
  }
 }
 const impacts=[]
 for(const [j,[start,finish,n]] of cuts.entries()){
  for(let i=0;i<n;i++)impacts.push({u:start+(finish-start)*(i+.754)/n,j,
   x:j?at(j):0,y:j?ground(at(j),d)+2*radius[j]:hinge,z:j?d:d-radius[0]})
 }
 // Use the same impact times as the chips. Restoring or seeking a journey
 // must not replay the axe strokes from the missed part of the animation.
 let heard=0
 function sounds(u){
  const from=heard
  if(u<=from)return
  heard=u
  if(u===1||u-from>.04||typeof CampAudio==='undefined'||typeof Tempo!=='undefined'&&Tempo.paused)return
  for(const hit of impacts)if(from<hit.u&&u>=hit.u)CampAudio.cue('axe',(hasAxe?1:.82)*(hit.j?.84:1))
  if(from<.30&&u>=.30)CampAudio.cue('split')
  if(from<.435&&u>=.435)CampAudio.cue('fall')
  for(let j=1;j<cuts.length;j++){
   const roll=cuts[j][1]
   if(from<roll&&u>=roll)CampAudio.cue('split',.42)
  }
 }
 function pose(progress,t){
  const u=clamp(progress)
  fall(u);debris(u);sounds(u)
  const o={hat:s.bag.includes(8),offsetX:0,offsetY:0,offsetZ:0,yaw:0,walk:0,focus:.17}
  function walk(start,finish,x0,z0,x1,z1){
   if(u<start||u>finish)return
   const q=(u-start)/(finish-start),travel=ease(q),stride=ease(q*5)*ease((1-q)*5)
   o.offsetX=x0+(x1-x0)*travel;o.offsetZ=z0+(z1-z0)*travel
   o.walk=stride;o.step=travel*hypot(x1-x0,z1-z0)*PI/.644
   o.yaw=atan2(x1-x0,z1-z0)*stride
  }
  if(u>.3&&u<.529){
   const back=ease((u-.3)/.047)*ease((.529-u)/.081)
   o.offsetX=-.138*back;o.offsetZ=-.26*back
   o.yaw=.54*back;o.look=.32*back;o.focus=.18-.415*sin((u-.3)*PI/.229)
   o.walk=.48*sin(PI*back);o.step=back*PI
   walk(.446,.529,-.138,-.26,at(1),0)
  }
  for(let j=1;j<=3;j++){
   const here=at(j),[start,finish]=cuts[j]
   if(u>=start&&u<=finish)o.offsetX=here
   walk(finish,cuts[j+1]?.[0]??1,here,0,j===3?0:at(j+1),0)
  }
  o.offsetY=ground(o.offsetX,o.offsetZ)-ground(0,0)
  for(const [j,[start,finish,n]] of cuts.entries()){
   const q=clamp((u-start)/(finish-start))*n
   const f=q%1,open=(Math.floor(q)+ease((f-.684)/.07))/n
   for(const change of joints[j])change(open)
   if(u<=start||u>=finish)continue
   const blend=ease(q*4)*ease((n-q)*5)
   const lift=ease(f/.34)*ease((.74-f)/.34),strike=ease((f-.39)/.354)*ease((1-f)/.204)
   const hitY=(j?ground(at(j),d)+radius[j]*1.85:hinge)-o.offsetY
   const hitZ=d-(j?.028:radius[0]*.86)
   const impact=j?2.025:1.833,angle=.875-1.015*lift+(impact-.875)*strike
   const ty=hitY-.455*cos(impact)+.171*sin(impact),tz=hitZ-.455*sin(impact)-.171*cos(impact)
   const a=-.135+.096*strike,b=(1-strike)*(1.142+.481*lift)+strike*ty,c=(1-strike)*(.317-.08*lift)+strike*tz
   o.focus=.32+.092*strike-.17*lift
   o.bendDown=min(.96,max(.09,.943-hitY*1.185))*strike*blend
   o.lean=(.128-.18*lift+(j?.67:.29)*strike)*blend
   o.tool=hasAxe?'axe':'chopper';o.angle=angle
   o.rightHand=[a,b,c,blend];o.leftHand=[a+.054,b-.11*cos(angle),c-.11*sin(angle),blend]
  }
  if(adze){adze.visible=o.tool==='chopper';adze.rotation.x=o.angle||0}
  return o
 }
 function dispose(){
  site.removeFromParent()
  for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();delete w.geo[mesh.name]}
 }
 pose(0,0)
 return {pose,dispose}
}
