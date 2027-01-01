// A whole tree, its stump and the successive cuts stay in the same coordinate
// frame. Local +Z points from the worker to the tree; it falls along local +X.
function Logging(w,s,stop){
 const T=THREE,{sin,cos,PI,hypot,min,max,abs,atan2}=Math,{rod,quad,tri,box}=w
 const clamp=x=>min(1,max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const {x,y,z,angle,faceX,faceZ}=stop,d=hypot(faceX-x,faceZ-z)
 const ground=(a,b)=>stop.ground(x+a*cos(angle)+b*sin(angle),z+b*cos(angle)-a*sin(angle))-y
 const site=new T.Group(),meshes=[],hasAxe=s.bag.includes(3)
 const hasSaw=typeof CampScore!=='undefined'&&CampScore.owns(s,'saw')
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
   const depth=joint===0?.67*max(0,.52*a-.87*b):hasSaw?.006:.48*max(0,-a-.22*b)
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
 let adze,saw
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
 if(hasSaw){
  // One batched folding saw. +Z runs from the grip through the hinge
  // to the blade tip. The teeth lean back to cut on the pull stroke.
  const red='#fa512e',rubber='#303438',steel='#d3dfe4'
  rod([0,-.022,-.118],[0,0,-.056],.031,red,.026,8)
  rod([0,0,-.056],[0,0,.105],.026,red,.032,8)
  for(let i=0;i<5;i++)box(0,-.021,-.046+i*.023,.042,.016,.011,rubber)
  rod([-.032,0,.108],[.032,0,.108],.042,red,.042,12)
  rod([-.035,0,.108],[.035,0,.108],.019,rubber,.019,8)
  rod([-.037,0,.108],[.037,0,.108],.01,steel,.01,8)
  box(0,.032,.057,.029,.013,.043,rubber)
  const start=.124,pitch=.024,tip=start+20*pitch
  for(const x of [-.004,.004]){
   quad([x,-.045,start],[x,.032,start],[x,-.006,tip],[x,-.045,tip],steel)
   quad([x,.032,start],[x,.043,start],[x,.004,tip],[x,-.006,tip],'#8295a0')
   for(let j=0;j<20;j++){
    const z=start+j*pitch
    tri([x,-.045,z],[x,-.063,z+.003],[x,-.045,z+pitch],'#81949f')
   }
  }
  quad([-.004,.043,start],[.004,.043,start],[.004,.004,tip],[-.004,.004,tip],steel)
  saw=layer(w.actor.right);saw.visible=false;saw.userData.tool='saw'
 }
 // Test the short roll against nearby furniture and the large rock shelf.
 // The cabin ground itself is sampled through stop.ground, as it is for feet.
 const obstacles=[]
 if(s.site&&max(abs(faceX),abs(faceZ))<Layout.extent(s.site)+4){
  const layout=Layout.initial(s)
  for(const item of layout){
   if(['roof','tarp','deck','cottage'].includes(item.type))continue
   const p=Layout.absolute(layout,item),[w,h]=Layout.dimensions(p)
   if(abs(p.x-faceX)<4+w/2&&abs(p.z-faceZ)<4+h/2)obstacles.push([p.x,p.z,w/2,h/2])
  }
  if(s.site.loft)obstacles.push([-3.375,-3.375,1.625,1.625])
 }
 const blocked=obstacles.length?(a,b,r)=>{
  const u=x+a*cos(angle)+b*sin(angle),v=z+b*cos(angle)-a*sin(angle)
  return obstacles.some(([cx,cz,w,h])=>abs(u-cx)<w+r&&abs(v-cz)<h+r)
 }:null
 const motion=TimberMotion({ground,hinge,foot,d,run,radius,length,lift,cuts,blocked})
 const {at,cutY,shift}=motion
 const tilt=atan2(cutY(1)-cutY(0),at(1)-at(0))
 function place(mesh,body){
  mesh.position.set(body.x,body.y,body.z)
  mesh.rotation.set(0,-(body.yaw||0),body.pitch-PI/2,'YZX')
  mesh.rotateY(body.roll)
 }
 function fall(u){
  const state=motion.pose(u)
  for(let i=0;i<3;i++)place(trunk[i],state.logs[i])
  place(crown,state.crown)
  bundle.position.copy(trunk[0].position);bundle.quaternion.copy(trunk[0].quaternion)
  bundle.scale.copy(trunk[0].scale);bundle.visible=u>.942;trunk[0].visible=!bundle.visible
 }
 const sparks=[]
 for(let j=0;j<13;j++){
  box(0,0,0,.021+.009*cos(j),.013,.056+.031*sin(j),j%3?'#e7af67':'#996238',j)
  sparks.push(layer(site,false))
 }
 // One batched mesh for the dry litter displaced by the trunk. Each
 // fragment follows its own small ballistic arc from the contact patch.
 const litter=[]
 for(let i=0;i<29;i++){
  const f=i/29,a=i*2.4,side=i%2?1:-1
  const x=foot+(.15+.79*f)*min(length,4.1),z=d+side*.19
  const dx=.22+.30*sin(a),dz=side*(.33+.17*cos(3*a)),h=.09+.29*sin(2*a)**2
  litter.push({x,z,dx,dz,h,duration:Math.sqrt(8*h/9.81),bottom:ground(x,z),end:ground(x+dx,z+dz),angle:a})
  tri([x,0,z],[x,0,z+.03],[x+.05,0,z],['#827044','#aa7943','#5a592c','#8c913a'][i%4])
 }
 const flutter=layer(site,false),vertices=flutter.geometry.attributes.position
 flutter.frustumCulled=false
 function impact(u){
  const time=(u-motion.impact)*14
  flutter.visible=time>=0&&time<.69
  if(!flutter.visible)return
  for(let i=0;i<litter.length;i++){
   const l=litter[i],t=clamp((time-i*.003)/l.duration),angle=l.angle+7*t
   const x=l.x+t*l.dx,z=l.z+t*l.dz,y=l.bottom+(l.end-l.bottom)*t+4*l.h*t*(1-t)
   const r=.053*ease(t*6)*ease((1-t)*4)
   vertices.setXYZ(i*3,x+r*cos(angle),y,z+r*sin(angle))
   vertices.setXYZ(i*3+1,x+r*.52*sin(angle),y+r*.51*cos(3*angle),z-r*.52*cos(angle))
   vertices.setXYZ(i*3+2,x-r*cos(angle),y,z-r*sin(angle))
  }
  vertices.needsUpdate=true
 }
 function debris(u){
  const hit=impacts.filter(h=>u>=h.u).at(-1)
  for(let i=0;i<sparks.length;i++){
   const mesh=sparks[i];mesh.visible=!!hit
   if(!hit)continue
   const fine=hasSaw&&hit.j
   const dt=min(.78,(u-hit.u)*14),a=i*2.4+.3*hit.j,scatter=dt*(.82+.47*sin(i*6.47))*(fine?.28:1)
   const x=hit.x+scatter*cos(a),z=hit.z+scatter*sin(a)
   const floor=ground(x,z)+(fine?.004:.012),top=hit.y+dt*(1.5+.87*cos(a))*(fine?.45:1)-4.905*dt*dt
   if(hasSaw)mesh.scale.setScalar(fine?.29:1)
   mesh.position.set(x,max(floor,top),z);mesh.rotation.set(top>floor?dt*12:0,a+dt*5,0)
  }
 }
 const impacts=[]
 for(const [j,[start,finish,n]] of cuts.entries()){
  if(hasSaw&&j){
   for(let i=0;i<n;i++){
    const progress=(i+.75)/n
    impacts.push({u:start+(finish-start)*(.13+.74*progress),j,
     x:at(j),y:cutY(j)+radius[j]*(1-progress),z:d+shift-radius[j]*.84})
   }
   continue
  }
  for(let i=0;i<n;i++)impacts.push({u:start+(finish-start)*(i+.754)/n,j,
   x:j?at(j):0,y:j?cutY(j)+radius[j]:hinge,z:j?d+shift:d-radius[0]})
 }
 // Use the same impact times as the chips. Restoring or seeking a journey
 // must not replay the axe strokes from the missed part of the animation.
 let heard=0
 function sounds(u){
  const from=heard
  if(u<=from)return
  heard=u
  if(u===1||u-from>.04||typeof CampAudio==='undefined'||typeof Tempo!=='undefined'&&Tempo.paused)return
  for(const hit of impacts)if(from<hit.u&&u>=hit.u){
   if(hasSaw&&hit.j)CampAudio.cue('saw')
   else CampAudio.cue('axe',(hasAxe?1:.82)*(hit.j?.84:1))
  }
  if(from<.30&&u>=.30)CampAudio.cue('split')
  if(from<motion.impact&&u>=motion.impact)CampAudio.cue('fall')
  for(let j=1;j<cuts.length;j++){
   const roll=cuts[j][1]
   if(from<roll&&u>=roll)CampAudio.cue('split',.42)
  }
 }
 function pose(progress,t){
  const u=clamp(progress)
  fall(u);impact(u);debris(u);sounds(u)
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
   const brace=ease((u-motion.impact+.02)/.02)*ease((motion.impact+.037-u)/.037)
   o.lean=.081*brace;o.bendDown=.106*brace
   walk(.446,.529,-.138,-.26,at(1),shift)
  }
  for(let j=1;j<=3;j++){
   const here=at(j),[start,finish]=cuts[j]
   if(u>=start&&u<=finish){o.offsetX=here;o.offsetZ=shift}
   walk(finish,cuts[j+1]?.[0]??1,here,shift,j===3?0:at(j+1),j===3?0:shift)
  }
  o.offsetY=ground(o.offsetX,o.offsetZ)-ground(0,0)
  for(const [j,[start,finish,n]] of cuts.entries()){
   const q=clamp((u-start)/(finish-start))*n
   const sawing=hasSaw&&j,progress=clamp((q/n-.13)/.74)
   const f=q%1,open=sawing?progress:(Math.floor(q)+ease((f-.684)/.07))/n
   for(const change of joints[j])change(open)
   if(u<=start||u>=finish)continue
   const blend=ease(q*4)*ease((n-q)*5)
   if(sawing){
    // Keep the teeth in the crosscut as the wrist travels back and forth.
    // The log's pitch rotates the entire cutting plane on a hillside.
    const push=.5-.5*cos(2*PI*n*progress),reach=.519-.175*push
    const height=cutY(j)-o.offsetY+radius[j]*(1-progress)*cos(tilt)
    const angle=.21+.32*clamp((.38-height)/.4)
    const rise=radius[j]*(1-progress)+(reach*sin(angle)+.063)/cos(angle)
    const gripY=cutY(j)-o.offsetY+rise*cos(tilt)
    o.tool='saw';o.angle=angle
    o.focus=.41*blend
    o.bendDown=clamp(1.35-gripY)*blend
    o.lean=(.89+.12*push-.24*clamp(gripY-.45))*blend
    o.rightHand=[-rise*sin(tilt),gripY,d-reach,blend]
    o.rightGrip=blend;o.rightPalm=[(PI/2+angle)*blend,0,tilt*blend]
    o.leftHand=[.25,.54,.235,blend]
    saw.rotation.set(angle,0,tilt,'ZXY')
    saw.scale.setScalar(ease((blend-.55)/.45))
    continue
   }
   const lift=ease(f/.34)*ease((.74-f)/.34),strike=ease((f-.39)/.354)*ease((1-f)/.204)
   const hitY=(j?cutY(j)+radius[j]*.85:hinge)-o.offsetY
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
  if(saw)saw.visible=o.tool==='saw'&&saw.scale.x>0
  return o
 }
 function dispose(){
  site.removeFromParent()
  for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();delete w.geo[mesh.name]}
 }
 pose(0,0)
 return {pose,dispose}
}
