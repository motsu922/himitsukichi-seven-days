// The fire, light, weather and camper all stay in the existing camp scene.
function Fireside(w,s,start,exit,menu,grillIndex){
 const {min,max,hypot,sin,cos,atan2,PI}=Math,T=THREE
 const {cam,actor,scene,canvas,sun,focus}=w,root=actor.root
 if(typeof start==='function'){exit=start;start=null}
 start??=[root.position.x,root.position.z]
 const layout=Layout.initial(s),choice=layout[grillIndex]
 const stand=menu&&choice?.type==='custom'&&choice.role==='grill'
 const piece=stand?choice:layout.find(p=>p.type==='fire')
 if(!piece||!(s.heat||s.embers))return null
 const V=(...args)=>new T.Vector3(...args)
 const clamp=(x,a=0,b=1)=>max(a,min(b,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
 const turn=(a,b,f)=>a+atan2(sin(b-a),cos(b-a))*f
 const home=cam.position.clone(),orientation=cam.quaternion.clone(),position=root.position.clone()
 const homeYaw=root.rotation.y,target=sun.target.position.clone(),solar=sun.position.clone()
 const oldFocus=focus.value.clone(),fog=scene.fog,near=fog?.near,far=fog?.far
 const fire=Layout.absolute(layout,piece)
 const hearth=stand?V(fire.x,Layout.support(s.site,layout,piece)+StoneFurniture.top(piece.blocks)+.09,fire.z):w.roots().fire?.position.clone()||V(fire.x,Layout.base(s.site,fire),fire.z)
 const decks=layout.filter(p=>p.type==='deck').map(p=>[p,...Layout.dimensions(p),Layout.base(s.site,p)])
 function floor(x,z){
  let y=w.ground(x,z)
  for(const [p,a,b,h] of decks)if(Math.abs(x-p.x)<=a/2&&Math.abs(z-p.z)<=b/2&&h-y<.75)y=max(y,h+.04)
  return y
 }
 // Follow the same obstacle-aware approach used for work at camp.
 const stock=stand?['stock-wood','stock-stones'].map(k=>w.geo[k]?.userData).filter(Boolean):[]
 const approach=Trail.approach(s,start,fire,stock),path=approach?.path||[start]
 if(stand&&!approach){notice('バーベキュー台の周りに通路を空けてください');return null}
 const [x,z]=path.at(-1),seat=V(x,floor(x,z)+.012,z)
 const facing=atan2(fire.x-x,fire.z-z),gap=hypot(fire.x-x,fire.z-z)
 const links=[]
 let length=0
 path.slice(1).forEach(([x,z],i)=>{
  const [a,b]=path[i],dx=x-a,dz=z-b,n=hypot(dx,dz)
  if(n>.001){links.push({a,b,dx,dz,n,from:length});length+=n}
 })
 function point(m){
  const link=links.find(l=>m<l.from+l.n)
  if(!link)return seat
  const f=clamp((m-link.from)/link.n)
  const x=link.a+link.dx*f,z=link.b+link.dz*f
  return V(x,floor(x,z)+.012,z)
 }
 // Check actual placed meshes, including tall walls and overhead tarps.
 const obstacles=[]
 for(const [name,g] of Object.entries(w.roots())){
  // The serving view passes over the grill's edge. Its padded bounds cover
  // the sight line to the camper, just like those of the open campfire.
  if(name==='fire'||stand&&name==='extra'+grillIndex)continue
  g.updateWorldMatrix(true,true)
  g.traverseVisible(m=>{
   if(!m.isMesh)return
   if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
   const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
   if(!box.isEmpty()&&box.distanceToPoint(hearth)<9)obstacles.push(box.expandByScalar(.13))
  })
 }
 const sizes={timber:[.5,.5,.5],post:[.25,2,.25],beam:[2,.25,.25],bamboo:[1.5,1.5,.125],floor:[1,.125,1],soil:[.5,.25,.5]}
 for(const p of s.pieces||[]){
  if(hypot(p.x-fire.x,p.z-fire.z)>9)continue
  let [a,h,b]=p.k==='stone'?Stones.size([0,0,0,1,p.id,p.dir]).map(n=>n/4):sizes[p.k]||sizes.timber
  if(p.k!=='stone'&&p.dir%2)[a,b]=[b,a]
  obstacles.push(new T.Box3().setFromCenterAndSize(V(p.x,p.y,p.z),V(a,h,b)).expandByScalar(.12))
 }
 if(s.site?.loft)obstacles.push(new T.Box3(V(-5,-3,-5),V(-1.75,2.2+s.site.rise/2,-1.75)))
 const ray=new T.Ray(),hit=V()
 function clearance(eye,direction,meters){
  ray.set(eye,direction)
  for(const box of obstacles){
   if(!box.containsPoint(eye)&&ray.intersectBox(box,hit))meters=min(meters,hit.distanceTo(eye))
  }
  for(let d=.45;d<meters;d+=.22){
   if(eye.y+direction.y*d<floor(eye.x+d*direction.x,eye.z+d*direction.z)+.24)return d-.2
  }
  return meters
 }
 const axis=(a,b)=>V(cos(b)*sin(a),sin(b),cos(b)*cos(a))
 const center=seat.clone().lerp(hearth,.52);center.y+=.54
 const distance=()=>max(2.26,gap*1.14+.7)*max(1,1.03/cam.aspect)
 let angle=facing+1.2,pitch=.24,zoom=1,best=-Infinity
 for(const a of [1.2,-1.2,1.57,-1.57,.88,-.88,2,-2])for(const b of [.24,.41,.7,1.02]){
  const d=clearance(center,axis(facing+a,b),distance())
  const score=d-.6*b-.25*Math.abs(Math.abs(a)-1.2)
  if(score>best){best=score;angle=facing+a;pitch=b}
 }
 if(menu){pitch=max(.71,pitch);zoom=.8}
 const natural=angle,elevation=pitch
 // A bed of hot coals between the existing logs, with a slower pulse than the flame.
 const geometry=new T.DodecahedronGeometry(1,0)
 const material=new T.MeshBasicMaterial({color:0xff9b54,toneMapped:false})
 const coals=new T.InstancedMesh(geometry,material,64),dummy=new T.Object3D()
 for(let j=0;j<coals.count;j++){
  const a=j*2.39996,r=.415*Math.sqrt(j/64),n=.028+.028*(.5+sin(j*67)*.5)
  dummy.position.set(r*sin(a),.04+.05*cos(j*7)**2,r*cos(a))
  dummy.scale.set(n*1.44,n*.71,n);dummy.rotation.set(.28*cos(j),a,.23);dummy.updateMatrix()
  coals.setMatrixAt(j,dummy.matrix)
  coals.setColorAt(j,new T.Color([0x632311,0xff631d,0xffcf77,0x9f4021,0xdc4512][j%5]))
 }
 coals.position.copy(hearth);scene.add(coals)
 const glow=stand?new T.PointLight(0xff8e43,.8,2.3):null
 if(glow){glow.position.copy(hearth);glow.position.y+=.2;scene.add(glow)}
 const events=new AbortController(),signal=events.signal,pointers=new Map()
 const listen=(el,type,fn,extra={})=>el.addEventListener(type,fn,{...extra,signal})
 const bar=document.createElement('nav')
 bar.id='firesideBar';bar.setAttribute('aria-label','焚き火を眺める')
 const control=(id,img,label,more='')=>'<button data-fire="'+id+'" title="'+label+'" aria-label="'+label+'" data-tip="'+label+'">'+icon(img,21)+more+'</button>'
 bar.innerHTML=control('reset','rotate','視点を戻す')+control('cup','cup','カップを手にする')+control('exit','left','基地に戻る（Esc）','戻る')
 document.body.append(bar)
 const cup=bar.querySelector('[data-fire="cup"]')
 let holding=false,held=0,sipTime=0,dead=false,t=0,last=0,yaw=homeYaw
 cup.setAttribute('aria-pressed','false')
 const bbq=menu?GrillUI.cook(w,s,menu,bar,facing,signal,exit,stand?hearth.clone().add(V(0,-.395,0)):null):null
 // The grill needs supervision until a meal is served. One whole meal is
 // one offline action, regardless of skewer count and foreground speed.
 let away=null,credit=0
 if(bbq){
  function leave(){
   if(!away&&bbq.remaining)away={at:Date.now(),paused:Tempo.paused}
  }
  function resume(){
   if(!away||document.hidden)return
   if(!away.paused)credit=min(bbq.remaining,credit+max(0,Date.now()-away.at)/AwaySim.interval*bbq.duration)
   away=null;last=0
  }
  listen(document,'visibilitychange',()=>document.hidden?leave():resume())
  listen(window,'pagehide',leave)
  listen(window,'pageshow',resume)
 }
 function toggle(){
  holding=!holding;cup.setAttribute('aria-pressed',String(holding))
  if(holding)sipTime=t
 }
 function reset(){angle=natural;pitch=elevation;zoom=menu?.8:1}
 listen(bar,'click',e=>{
  const cmd=e.target.closest('button')?.dataset.fire
  if(cmd==='cup')toggle()
  if(cmd==='reset')reset()
  if(cmd==='exit'&&!bbq?.remaining)exit()
 })
 const adjust=scale=>{if(!ZoomLock.fixed)zoom=clamp(zoom*scale,.67,2.45)}
 const tilt=d=>pitch=clamp(pitch+d,.06,1.36)
 listen(window,'keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  switch(e.key.toLowerCase()){
   case 'escape':if(!bbq?.remaining)exit();break
   case 'a':case 'arrowleft':angle-=.095;break
   case 'd':case 'arrowright':angle+=.095;break
   case 'w':case 'arrowup':tilt(.07);break
   case 's':case 'arrowdown':tilt(-.07);break
   case '=':case '+':adjust(.92);break
   case '-':adjust(1.08);break
   default:return
  }
  e.preventDefault();e.stopImmediatePropagation()
 },{capture:true})
 listen(canvas,'wheel',e=>{e.preventDefault();adjust(Math.exp(clamp(e.deltaY,-150,150)*.0015))},{passive:false})
 listen(canvas,'dblclick',e=>{e.stopImmediatePropagation();reset()},{capture:true})
 listen(canvas,'pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,[e.clientX,e.clientY])
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,event,e=>pointers.delete(e.pointerId))
 listen(canvas,'pointermove',e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  pointers.delete(e.pointerId)
  if(pointers.size){
   const [x,y]=pointers.values().next().value
   adjust(max(12,hypot(old[0]-x,old[1]-y))/max(12,hypot(e.clientX-x,e.clientY-y)))
  }else{angle-=(e.clientX-old[0])*.008;tilt((e.clientY-old[1])*.006)}
  pointers.set(e.pointerId,[e.clientX,e.clientY])
 })
 const stage={grill:!!bbq,inWorld:true,duration:Infinity,rate:1,dirty:true,turnDelta:0,turnProgress:0,onFrame,dispose}
 const walkDuration=length?length/1.45+.46:0
 let lastBite=0,lastSip=0,lastReach=0
 function onFrame(ms){
  if(dead||away)return
  const dt=credit+(last?clamp((ms-last)*.001,0,.09*Tempo.rate):0)
  const audible=!credit&&dt>0&&!Tempo.paused&&!document.hidden&&typeof CampAudio!=='undefined'
  credit=0
  last=ms;t+=dt;stage.render=true
  const u=walkDuration?clamp(t/walkDuration):1,m=length*(.62*u+.38*ease(u))
  const pos=point(m),delta=point(m+.42).clone().sub(point(m-.42))
  const settle=ease((t-walkDuration)/1.26),walk=ease(m/.2)*ease((length-m)/.26)
  yaw=turn(yaw,turn(atan2(delta.x,delta.z),facing,ease(1-(length-m)/.55)),1-Math.exp(-dt*9))
  root.position.copy(pos);root.rotation.y=yaw
  held=clamp(held+(holding?1:-1)*dt*1.8)
  const cupPose=settle*ease(held),cycle=(t-max(sipTime,walkDuration+1.26)+14)%14
  const sip=cupPose*ease((cycle-1.2)/1.18)*ease((4.75-cycle)/1.17)
  const bend=(stand ? .22 : 1.46)*settle,hip=.909-.447*bend
  const action=bbq?.frame(t,dt,settle)
  const bite=action?.bite||0,reach=action?.reach||0,serve=action?.serve||0,nibble=action?.nibble||0
  // One cue per contact, including a whole fish's three distinct bites.
  // Offline credit advances the pose and the edge detectors silently.
  if(audible){
   if(action?.sizzle)CampAudio.bed('sizzle',action.sizzle)
   if(lastReach>.6&&reach<=.6)CampAudio.cue('clink',.68)
   if(lastBite<.94&&bite>=.94)CampAudio.cue('bite')
   if(lastSip<.94&&sip>=.94)CampAudio.cue('sip')
  }
  lastBite=bite;lastSip=sip;lastReach=reach
  const chew=action?.chew||0,savor=action?.savor||0,carry=action?.carry||0
  const reachForFood=serve*(1-carry)
  const gripY=hip+.15+.14*reach+.12*carry+.13*bite+.085*reachForFood-.054*savor
  const gripZ=.33+.28*reach+.24*reachForFood-.08*bite+.036*carry
  const hand=[-.18-.085*carry,gripY,gripZ,settle]
  actor.pose(t,{
   walk,step:m*PI/.62,hat:s.bag.includes(8),bendDown:bend,
   lean:settle*(.19+.036*sin(.85*t))+.32*sin(PI*settle)-.12*sip+.045*bite-.09*savor,
   look:.12*sin(.52*t)+.046*sin(1.37*t)-.08*bite+.13*savor,
   focus:settle*(.21+.06*cos(.71*t))-.32*sip+.053*nibble+.035*chew-.19*savor,
   mouth:nibble+.19*chew,rightPalm:serve?[-.45,0,-.85]:undefined,
   leftHand:[.197,hip+.12,.31,settle],
   atMouth:bite?p=>action.grip(action,hand,p):undefined,
   rightHand:bbq?hand:[-.2+.05*cupPose+.11*sip,hip+.1+.11*cupPose+.32*sip,.285-.35*sip,settle],
   tool:cupPose>.12?'cup':'',angle:-.72*sip
  })
  if(action?.eaten)action.hold(action)
  const glow=.72+.105*sin(4*t)+.09*cos(t*6.9)+.044*sin(17*t)
  material.color.setRGB(glow*1.36,glow*.71,glow*.42)
  const eye=pos.clone().lerp(hearth,.52);eye.y+=.79-.25*settle
  if(bbq){
   const portrait=stand&&cam.aspect<.72
   eye.lerp(hearth.clone().add(V(0,stand ? .24 : .54,0)),settle*(portrait ? .2 : .83)*(1-serve))
   if(serve)eye.lerp(pos.clone().add(V(0,hip+.5,0)),.72*serve)
  }
  const direction=axis(angle,max(.06,pitch+.11*(1-settle)-serve*.29))
  const d=distance()*zoom*(ZoomLock.fixed?1:1-(cam.aspect<.72?.32:.15)*serve)+.63*hypot(seat.x-pos.x,seat.z-pos.z)
  const desired=eye.clone().addScaledVector(direction,max(.6,clearance(eye,direction,d)))
  const mix=ease(t/1.55)
  cam.position.copy(home).lerp(desired,mix)
  cam.lookAt(eye)
  if(mix<1)cam.quaternion.slerp(orientation,1-mix)
  focus.value.set(eye.x,eye.z)
  if(fog?.isFog){fog.near=cam.position.distanceTo(eye)+2;fog.far=fog.near+27}
  sun.target.position.copy(target).lerp(eye,mix);sun.target.updateMatrixWorld()
 }
 function dispose(){
  if(dead)return
  dead=true;events.abort();bar.remove();bbq?.dispose()
  for(const id of pointers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  glow?.removeFromParent();coals.removeFromParent();coals.dispose();geometry.dispose();material.dispose()
  if(fog?.isFog){fog.near=near;fog.far=far}
  focus.value.copy(oldFocus);sun.position.copy(solar);sun.target.position.copy(target);sun.target.updateMatrixWorld()
  cam.position.copy(home);cam.quaternion.copy(orientation)
  root.position.copy(position);root.rotation.y=homeYaw;actor.pose(performance.now()/1000,{hat:s.bag.includes(8)})
  w.renderer.shadowMap.needsUpdate=true
 }
 return stage
}
