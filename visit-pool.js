'use strict'

// A short alternating game played on the actual RFbilliards table.
function VisitPool(w,state,table,actors){
 const T=THREE,V=(...p)=>new T.Vector3(...p),step=624,hit=264
 // Shot angles are in the local felt plane. Integrate at 120 Hz even if frames are skipped.
 const shots=[[-.209,4.09],[-.109,3.41],[-.106,3.65],[.102,3.82]],duration=shots.length*step/120
 let side=1
 function point(x,z){
  const [dx,dz]=Layout.rotate(x*side,z*side,table.r||0)
  return [table.x+dx,table.z+dz]
 }
 const spots=[point(-1.62,.15),point(1.62,.035)]
 const layout=Layout.initial(state)
 const index=layout.findIndex(p=>p.type===table.type&&p.x===table.x&&p.z===table.z)
 const base=w.geo['extra'+index],floor=base?.parent?.position.y??Layout.support(state.site,layout,table)
 const geometry=base?.geometry,range=geometry&&{...geometry.drawRange}
 // RareFurniture appends the static rack and resting cue after the rails.
 // Hide just those triangles during play, without changing paint or rebuilding the table.
 let end=0
 const vertices=geometry?.attributes.position
 for(let i=0;i<vertices?.count;i+=3){
  if(vertices.getY(i)>.848&&Math.abs(vertices.getX(i))<1&&Math.abs(vertices.getZ(i))<.5){end=i;break}
 }
 const set=new T.Group()
 set.name='visit-pool'
 set.position.set(table.x,floor,table.z);set.rotation.y=-(table.r||0)*Math.PI/2
 const assets=new Set(),own=o=>{assets.add(o);return o}
 const materials=new Map()
 function mesh(parent,shape,color){
  if(!materials.has(color))materials.set(color,own(new T.MeshStandardMaterial({color,roughness:.28})))
  const m=new T.Mesh(own(shape),materials.get(color))
  parent.add(m)
  return m
 }
 const ivory='#fff6dc',tones=['#e4a617','#226ac0','#cd3227','#7d3d96','#e8761f','#258b63','#982849']
 const sphere=new T.SphereGeometry(.04,16,12),band=new T.SphereGeometry(.0404,16,6,0,2*Math.PI,.91,Math.PI-1.82)
 const shade=own(new T.CircleGeometry(.044,16)),shadowMat=own(new T.MeshBasicMaterial({color:0x092820,transparent:true,opacity:.54,depthWrite:false}))
 const sprites=[0,1,9,3,11,8,6,4,14,2,12,13,5,7,15,10].map(number=>{
  const ink=number===0?ivory:number===8?'#15161d':tones[(number-1)%7]
  const ball=mesh(set,sphere,number>8?ivory:ink)
  if(number>8)mesh(ball,band,ink)
  const shadow=new T.Mesh(shade,shadowMat)
  shadow.rotation.x=-Math.PI/2
  set.add(shadow)
  return {ball,shadow}
 })
 const cues=actors.map((_,i)=>{
  const cue=new T.Group()
  function segment(a,b,r,s,color){
   const m=mesh(cue,new T.CylinderGeometry(s,r,b-a,10),color)
   m.rotation.x=Math.PI/2;m.position.z=(a+b)/2
  }
  segment(-1.47,-1.45,.018,.018,'#2f2721')
  segment(-1.45,-1.20,.018,.016,'#633925')
  segment(-1.20,-.78,.016,.014,i?'#952c18':'#214d5b')
  for(const z of [-1.20,-1.17,-.82,-.79])segment(z,z+.012,.0165,.0165,'#eab657')
  segment(-.78,-.03,.014,.008,'#edbb79')
  segment(-.03,-.009,.008,.008,ivory)
  segment(-.009,0,.008,.008,'#4398b5')
  return cue
 })
 const axis=V(),spin=new T.Quaternion()
 function rack(){
  const a=[{x:-.627,z:.18}]
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++)a.push({x:.35+i*.071,z:(j-i/2)*.08})
  return a.map(p=>({...p,vx:0,vz:0,drop:0}))
 }
 function advance(balls){
  for(let i=0;i<balls.length;i++){
   const b=balls[i]
   if(b.drop){b.drop+=1/120;continue}
   const speed=Math.hypot(b.vx,b.vz)
   if(!speed)continue
   const dx=b.vx/120,dz=b.vz/120,k=Math.max(0,1-(.92/speed+.24)/120)
   axis.set(dz,0,-dx).normalize()
   sprites[i].ball.quaternion.premultiply(spin.setFromAxisAngle(axis,speed/(.04*120)))
   b.x+=dx;b.z+=dz;b.vx*=k;b.vz*=k
   if(i&&Math.hypot(b.x-Math.round(b.x/1.083)*1.083,Math.abs(b.z)-.582)<.092){
    b.drop=1/120
    continue
   }
   if(Math.abs(b.x)>1.053){b.x=Math.sign(b.x)*1.053;b.vx*=-.78}
   if(Math.abs(b.z)>.525){b.z=Math.sign(b.z)*.525;b.vz*=-.78}
  }
  for(let i=0;i<balls.length;i++){
   const a=balls[i]
   if(a.drop)continue
   for(let j=i+1;j<balls.length;j++){
    const b=balls[j]
    if(b.drop)continue
    const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz
    if(d2>=.0064||!d2)continue
    const d=Math.sqrt(d2),nx=dx/d,nz=dz/d,h=(.08-d)*.5
    a.x-=nx*h;a.z-=nz*h;b.x+=nx*h;b.z+=nz*h
    const impulse=Math.max(0,((a.vx-b.vx)*nx+(a.vz-b.vz)*nz)*.97)
    a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse
   }
  }
 }
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
 const from=V(0,0,1),opening=[]
 function player(i,t,turn,phase){
  const actor=actors[i],root=actor.root,at=root.position,cue=cues[i]
  const active=turn%2===i
  const ease=active?smooth(phase/1.1)*(1-smooth((phase-2.54)/1.22)):0
  const [x,z]=point(start.x,start.z),[bx,bz]=point(balls[0].x,balls[0].z)
  const idle=Math.atan2(table.x-at.x,table.z-at.z),aim=Math.atan2(x-at.x,z-at.z)+.025
  const yaw=idle+angle(opening[i]-idle)*(1-smooth(t/.52))+angle(aim-idle)*ease
  root.rotation.y=yaw
  const c=Math.cos(yaw),s=Math.sin(yaw),y=floor+.889-at.y
  const white=V((x-at.x)*c-(z-at.z)*s,y,(x-at.x)*s+(z-at.z)*c)
  const [theta]=shots[turn],[ux,uz]=Layout.rotate((turn%2?-side:side)*Math.cos(theta),side*Math.sin(theta),table.r||0)
  // If a chair forced a different stance, keep the tip aligned with the ball.
  const dir=V(ux*c-uz*s,-.087,ux*s+uz*c).normalize()
  const grip=white.clone().addScaledVector(dir,-Math.max(.1,white.z-.14))
  grip.x=Math.max(-.325,Math.min(-.216,grip.x))
  grip.z=.14
  const shaft=white.clone().sub(grip),reach=shaft.length()-.04
  shaft.normalize()
  const bridge=grip.clone().addScaledVector(shaft,Math.min(.54,reach-.12))
  bridge.y-=.028
  const breathe=Math.sin(t*2.8+i)
  const stance=V(-.30,.943+.01*breathe,.155).lerp(grip,ease)
  const aimAxis=V(-.1,1,.25).normalize().lerp(shaft,ease).normalize()
  const practice=.05+.045*Math.cos((phase-1.2)*11)
  const pull=practice*(1-smooth((phase-1.65)/.35))+.18*smooth((phase-1.65)/.35)
  const thrust=(-pull+.24*smooth((phase-2)/.297)-.20*smooth((phase-2.3)/.6))*ease
  stance.addScaledVector(aimAxis,thrust)
  cue.position.copy(stance).addScaledVector(aimAxis,.954+(reach-.954)*ease)
  cue.quaternion.setFromUnitVectors(from,aimAxis)
  cue.scale.z=1+Math.max(0,reach-1.25)*ease/1.25
  const look=angle(Math.atan2(bx-at.x,bz-at.z)-yaw)
  actor.pose(t,{
   grounded:true,hat:state.bag?.includes(8),lean:.05+.70*ease,bendDown:.32*ease,
   focus:.28-.49*ease+.042*breathe,look:Math.max(-.55,Math.min(.55,look))*(1-ease),
   rightHand:stance.toArray(),leftHand:[...bridge.toArray(),ease],
   rightPalm:[-.4-.6*ease,0,-.5],leftPalm:[-.92,0,1.25*ease]
  })
 }
 let balls=rack(),start=balls[0],played=0,live=false,disposed=false
 function frame(t,dt){
  t=Math.max(0,Math.min(duration,t))
  const tick=Math.floor(t*120+1e-6),turn=Math.min(shots.length-1,Math.floor(tick/step))
  if(disposed)return turn%2
  if(!live){
   // A blocked end can make the walking planner swap the two players.
   const a=actors[0].root.position,b=actors[1].root.position
   const [ux,uz]=Layout.rotate(1,0,table.r||0)
   if((b.x-a.x)*ux+(b.z-a.z)*uz<0){side=-1;set.rotation.y+=Math.PI}
   if(end)geometry.setDrawRange(0,end)
   w.renderer.shadowMap.needsUpdate=true
   w.scene.add(set)
   actors.forEach(({root},i)=>{opening[i]=root.rotation.y;root.add(cues[i])})
   live=true
  }
  if(tick<played){
   balls=rack();start=balls[0];played=0
   sprites.forEach(({ball})=>ball.quaternion.identity())
  }
  while(played<tick){
   const shot=Math.floor(played/step)
   if(played%step===hit){
    start={...balls[0]}
    const [theta,speed]=shots[shot]
    balls[0].vx=(shot%2?-1:1)*speed*Math.cos(theta)
    balls[0].vz=speed*Math.sin(theta)
    if(dt>0&&dt<.4&&tick-played<48&&typeof CampAudio!=='undefined')CampAudio.cue('clink',.46)
   }
   if(played%step>=hit)advance(balls)
   if(++played%step===0)start=balls[0]
  }
  balls.forEach(({x,z,drop},i)=>{
   const {ball,shadow}=sprites[i],f=smooth(drop/.17)
   ball.visible=f<1;shadow.visible=!drop
   ball.position.set(x,.889-f*.065,z);ball.scale.setScalar(1-f)
   shadow.position.set(x,.850,z)
  })
  for(let i=0;i<2;i++)player(i,t,turn,t-turn*step/120)
  return turn%2
 }
 function dispose(){
  if(disposed)return
  disposed=true
  if(live&&end){geometry.setDrawRange(range.start,range.count);w.renderer.shadowMap.needsUpdate=true}
  set.removeFromParent()
  cues.forEach(c=>c.removeFromParent())
  assets.forEach(a=>a.dispose())
 }
 return {spots,duration,frame,dispose}
}
