// A reservation plays inside World. The actor, camp, clock, weather and camera
// stay in place. The outdoor grid follows the actor and unloads distant tiles.
function Expedition(w,terrain,s,kind,i,start,target,snack,found,catchInfo,event,attempt){
 const {sin,cos,atan2,PI,hypot,min,max,abs}=Math,T=THREE
 const {actor,cam,sun,scene,rain,canvas}=w,root=actor.root,V=(...v)=>new T.Vector3(...v)
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
 const homeCam=cam.position.clone(),homeQ=cam.quaternion.clone(),light=sun.position.clone()
 const local=!!(target?.tree||target?.fungus),origin=local?target.focus:V(0,1.32,.43),homeYaw=root.rotation.y
 const homeAxis=homeCam.clone().sub(origin),bearing=atan2(homeAxis.x,homeAxis.z)
 const homeTarget=sun.target.position.clone(),homeRain=rain.position.clone()
 light.sub(homeTarget)
 const sea=terrain.waterY(),layout=Layout.initial(s)
 const heights=layout.filter(p=>p.type==='deck').map(p=>[p,Layout.dimensions(p),Layout.base(s.site,p)+.04])
 function ground(x,z){
  let h=terrain.earth(x,z)
  if(max(abs(x),abs(z))<Layout.radius+.1)for(const [p,[a,b],y] of heights){
   if(abs(x-p.x)<=a/2&&abs(z-p.z)<=b/2&&y-h<.75)h=max(y,h)
  }
  return h
 }
 const relocating=kind==='relocate'
 const trip=relocating||['mixed','stone','wood','bamboo','berry','roots','hunt','fish','fetch','drift','forage','worms'].includes(kind)
 const foodIndex=['berry','roots','fish','hunt'].indexOf(kind)
 const sources=local||relocating?{}:Game.materials(s,kind,i)
 const improved=!local&&!relocating&&!sources[kind]&&typeof Roads!=='undefined'&&Roads.level(s,foodIndex<0?kind:'get',foodIndex<0?i:foodIndex)
 const stops=[]
 let arrivalView,arrivalSun
 if(relocating){
  const path=Trail.relocation(s,target.destination,start,target.arrival,terrain.trees,target.base)
  const [x,z]=path.at(-1),dx=x-target.arrival[0],dz=z-target.arrival[1]
  const offset=V(dx,ground(dx,dz)+.04,dz)
  arrivalView=origin.clone().add(offset)
  arrivalSun=homeTarget.clone().add(offset)
  stops.push({kind,x,z,angle:homeYaw,path})
  // A move must not replay the previous outing's discovery or incident.
  event=null
 }else if(local){
  const {x:faceX,z:faceZ}=target.tree||target.fungus
  const angle=atan2(faceX-start[0],faceZ-start[1])
  const x=faceX-.85*sin(angle),z=faceZ-.85*cos(angle)
  stops.push({x,z,faceX,faceZ,kind,fungus:target.fungus,path:[start,[x,z]]})
 }else if(trip)stops.push(...Trail.plan(s,kind,i,start,improved?[]:terrain.trees,sources).stops)
 else{
  const roles={moment:[['desk','kitchen'],[],['fire'],['RFhammock'],['chair'],[]][i],device:[String(i).split(':')[0]],pack:['desk','kitchen'],drink:['tank','desk','chair'],wash:['wash','tank'],rinse:['wash','tank'],kindle:['logs','work'],heat:['fire','heater'],outFire:['fire'],
   cook:['kitchen','stove','fire','desk'],boil:['kitchen','fire','stove'],rest:['chair','bed'],sleep:['bed','shelter'],build:['work'],tidy:['shelf','desk']}
  const tags={table:'desk',bench:'chair',chest:'shelf'}
  const choices=roles[kind]||[],match=p=>choices.includes(p.role||tags[p.type]||p.type)
  const piece=kind==='farm'?target.plot:layout[target]&&match(layout[target])?layout[target]:choices.map(role=>layout.find(p=>(p.role||tags[p.type]||p.type)===role)).find(Boolean)
  const approach=piece&&Trail.approach(s,start,Layout.absolute(layout,piece))
  const [x,z]=start
  if(approach&&piece.type==='bench'){
   approach.seat=piece
   const [dx,dz]=Layout.rotate(0,1,piece.r)
   approach.faceX=approach.x+dx*.8;approach.faceZ=approach.z+dz*.8
  }
  if(approach&&piece.type==='table'&&['cook','pack'].includes(kind))approach.desk=.52+Layout.base(s.site,piece)-ground(approach.x,approach.z)
  stops.push({kind,...(approach||{x,z,faceX:x+.73,faceZ:z+.41,path:[start]})})
 }
 const segments=[],legs=[],route=[start]
 const mishap=event==='trip'||event==='fall'
 const visitor=event&&!mishap?Encounter(w,s,event,ground):null
 let featured=null
 let time=0
 function add(length,data){
  const leg={...data,from:time,to:time+length}
  time=leg.to;legs.push(leg)
 }
 function walk(path,back,stop,load){
  let meters=0
  const links=[]
  for(let j=1;j<path.length;j++){
   const [a,b]=path[j-1],[x,z]=path[j],dx=x-a,dz=z-b,len=hypot(dx,dz)
   if(len<.001)continue
   const site=s.site
   const crosses=improved&&site&&s.map!==1&&(a+site.x<Field.channel(s.map,b+site.z))!==(x+site.x<Field.channel(s.map,z+site.z))
   const part={a,b,dx,dz,len,start:meters,speed:improved&&!crosses?1.5:1}
   if(!back)segments.push(part)
   links.push(part);meters+=len
  }
  const travel=links.reduce((d,part)=>d+part.len/part.speed,0)
  if(meters>.001){
   const duration=travel/1.85+.55
   const special=event&&!featured&&!back
   const wait=special?(event==='fall'?3.1:event==='trip'?1.35:4.6):0
   add(duration+wait,{mode:'walk',back,stop,load,links,meters,travel,wait})
   if(special){
    featured=legs.at(-1)
    featured.start=featured.from+min(duration*.38,1.8)
   }
  }
 }
 add(1.25,{mode:'leave'})
 let load=''
 for(const p of stops){
  if(relocating){walk(p.path,false,p,load);continue}
  const {x,z,faceX,faceZ,kind:k}=p
  Object.assign(p,{i,ground,y:ground(x,z)+.012,angle:atan2(faceX-x,faceZ-z),
   faceY:['fish','fetch'].includes(k)?sea:ground(faceX,faceZ)})
  if(k==='pack')p.packed=true
  if(k==='fish')p.catchInfo=catchInfo
  if(attempt&&!attempt.success)p.missed=true
  p.activity=k==='study'?{pose:(u,t)=>Tablet.pose(i,u,t),dispose(){}}:k==='wood'?Logging(w,s,p):FieldActivity(w,k==='pack'?'cook':k==='moment'?(i===3||i===4?'rest':'drink'):k,s,p)
  p.activity.pose(0,0)
  walk(p.path,false,p,load)
  route.push(...p.path.slice(1))
  const cargo=p.missed?'':kind==='mixed'&&load?'mixed':k==='hunt'?'game':Journey.kinds[k][2]
  add(({study:8.6,fish:6.4,hunt:5.4,wood:14,stone:3.4,fetch:3.6,sleep:3.2})[k]||4.5,{mode:'work',stop:p,load,cargo})
  load=cargo
 }
 let treasure
 if(found&&!relocating){
  const p=stops.at(-1)
  Salvage.draw(w,found)
  treasure=w.flush('recoveredItem')
  const a=p.angle-1.7
  const x=p.x+1.12*sin(a),z=p.z+1.12*cos(a)
  treasure.position.set(x,ground(x,z),z)
  treasure.rotation.y=a+1.45
  add(3.45,{mode:'find',stop:p,load})
 }
 if(!relocating){
  walk(route.reverse(),true,stops.at(-1),load)
  if(snack)add(2.7,{mode:'eat',load})
 }
 add(1.55,{mode:'arrive',load})
 // Leave room for arms, a bundle of logs and the resource being gathered.
 function workArea(p,x,z){
  if(relocating)return hypot(x-p.x,z-p.z)<1.55
  const dx=x-p.x,dz=z-p.z
  if(p.kind!=='wood')return hypot(x-p.faceX,z-p.faceZ)<1.55
  const a=dx*cos(p.angle)-dz*sin(p.angle),b=dx*sin(p.angle)+dz*cos(p.angle)
  return a>-1.8&&a<7&&b>-1.4&&b<3
 }
 if(trip)terrain.setTrail((x,z)=>stops.some(p=>workArea(p,x,z))||
  segments.some(({a,b,dx,dz,len})=>{
   const f=clamp(((x-a)*dx+(z-b)*dz)/(len*len))
   return (x-a-f*dx)**2+(z-b-f*dz)**2<.68**2
  }))
 const speedAt=(leg,t)=>{
  const d=leg.to-leg.from-leg.wait,r=min(.55,d/2),v=leg.travel/(d-r)
  const t0=t-leg.from-(leg.wait?min(leg.wait,max(0,t-leg.start)):0)
  let remaining=t0<r?v*t0*t0/(2*r):t0>d-r?leg.travel-v*(d-t0)**2/(2*r):v*(t0-r/2)
  for(const l of leg.links){
   if(remaining<=l.len/l.speed)return l.start+remaining*l.speed
   remaining-=l.len/l.speed
  }
  return leg.meters
 }
 function sample(leg,d){
  const p=leg.links.find(l=>l.start+l.len>=d)||leg.links.at(-1)
  const u=clamp((d-p.start)/p.len)
  return [p.a+p.dx*u,p.b+p.dz*u]
 }
 const boat=s.bag.includes(9)&&trip?RiverBoat(w):null
 let drag,az=bearing,azOffset=0,tilt=.35,zoom=1,prev=0,yaw=homeYaw
 const events=new AbortController()
 function listen(type,fn){canvas.addEventListener(type,fn,{signal:events.signal})}
 listen('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)})
 listen('pointermove',e=>{
  if(!drag)return
  azOffset-=(e.clientX-drag[0])*.006;tilt=max(.08,min(1.36,tilt+(e.clientY-drag[1])*.005))
  drag=[e.clientX,e.clientY];stage.dirty=true
 })
 listen('lostpointercapture',()=>drag=null)
 listen('wheel',e=>{zoom=min(2.6,max(.62,zoom+e.deltaY*.001));stage.dirty=true})
 const stage={inWorld:true,duration:time,rate:1,dirty:true,frame,dispose,canHike:trip,first:false,throughEyes:false}
 const baseFov=cam.fov
 let sight=initialHeading()
 function initialHeading(){
  const link=legs.find(leg=>leg.mode==='walk')?.links[0]
  return link?atan2(link.dx,link.dz):homeYaw
 }
 const trailing=stops[0],first=legs.find(l=>l.mode==='walk')
 const initial=first&&!first.back?atan2(first.links[0].dx,first.links[0].dz):trailing.angle
 function frame(t){
  const leg=legs.find(l=>t<l.to)||legs.at(-1),{mode,back,stop:p,meters}=leg
  const dt=max(0,t-prev),local=t-leg.from,remain=max(0,leg.to-t)
  stage.turnProgress=(stage.turnDelta||0)*ease(t/time)
  prev=t
  const u=clamp(local/(leg.to-leg.from))
  const blend=mode==='leave'?ease(u):mode==='arrive'?ease(1-u):1
  const landing=relocating&&mode==='arrive'
  if(relocating)stage.arrivalFade=landing?ease((u-.45)/.52):0
  let [x,z]=start,label='出発の準備',face=initial,pan=initial+2.39
  let tight=0,bias=0,weight=leg.load,pose={hat:s.bag.includes(8)}
  stage.rate=1
  if(treasure)treasure.visible=legs.find(l=>l.mode==='find').to>t
  for(const action of legs)if(action.mode==='work'&&t>=action.to&&!action.done){
   action.stop.activity.pose(1,action.to);action.done=true
  }
  let cutting=0,wide=0
  const progress=leg===featured?clamp((t-leg.start)/leg.wait):0
  const reacting=progress>0&&progress<1
  let direction=0
  if(mode==='walk'){
   const d=speedAt(leg,t),left=max(0,meters-d)
   ;[x,z]=sample(leg,d)
   const [a,b]=sample(leg,d-.55),[c,e]=sample(leg,d+.55)
   face=atan2(c-a,e-b)
   direction=face
   const edge=min(d,left)
   // Keep long walks at the selected game speed so the trail can be observed.
   pose.walk=ease(edge/.32);pose.step=d*PI/.66
   pose.look=.115*sin(t*1.37)
   pan=face+(back?-.75:2.39)
   if(!back&&!relocating){
    face=turn(face,p.angle,ease(1-left/.74))
    tight=ease(1-left/4);bias=tight
    pan=turn(pan,p.angle+1.05,tight)
   }else if(back){
    tight=ease(1-d/4);bias=tight
    pan=turn(pan,p.angle+1.05,tight)
   }
   const where=relocating?target.title+'へ':back?'基地へ戻る':sources[p.kind]?({wood:'木のそばへ',stone:'自然石へ',bamboo:Game.countries[s.map].material+'のそばへ'})[p.kind]:trip?({worms:'湿った土',forage:Game.foods[i],drift:'水辺',wood:'林',stone:'岩場',bamboo:Game.countries[s.map].grove,berry:Game.maps[s.map][4][0],roots:Game.maps[s.map][4][1],hunt:'狩り場',fish:'釣り場',fetch:i?'池':'川'})[p.kind]+'へ':'移動中'
   label=where+'　'+Math.ceil(left)+' m'+(improved?' ・ 整備道':'')
   if(reacting){
    stage.rate=1
    label=Game.incidentName(s,event)
    const v=progress,blend=ease(v/.13)*ease((1-v)/.17)
    pose.walk*=1-blend
    if(mishap){
     const fall=event==='fall'
     const drop=ease(v/.24)*ease((1-v)/.43)
     const brace=ease(v/.19)*ease((1-v)/.37)
     pose.lean=drop*(fall?1.18:.58)
     pose.focus=.3*drop
     pose.bendDown=drop*(fall?1:.34)
     pose.leftHand=[fall?.29:.46,fall?.17:1.11,fall?.58:.32,brace]
     pose.rightHand=[fall?-.27:-.5,fall?.15:1.06,fall?.61:.43,brace]
     pan=turn(pan,face+1.4,blend)
    }else{
     pose.look=0
     pose.focus=(event==='rabbit'?.36:.05)*blend
     if(event==='camper')pose.rightHand=[-.48+.075*sin(v*32),1.62,.18,ease((v-.19)/.12)*ease((.81-v)/.14)]
     pan=turn(pan,direction+2.94,blend)
    }
   }
  }else if(mode==='work'){
   x=p.x;z=p.z;face=p.angle;pan=face+1.05
   tight=bias=1
   pose=p.activity.pose(u,t)
   if(kind==='moment'&&(i===2||i===5))pose={focus:-(i===2?.62:.07)*sin(PI*u),look:.42*sin(t*.93)}
   if(u>(p.kind==='wood'?.95:.86))weight=leg.cargo
   label=kind==='farm'?({till:'畑を耕す',sow:'植えつけ',water:'水やり',harvest:'収穫する'}[i.split(':')[0]]):kind==='forage'?Game.foods[i]+([9,17].includes(i)?'を掘る':'を採る'):kind==='moment'?Memories.jobs(s)[i].name:kind==='device'?Appliances.name(i):Journey.kinds[p.kind][1]
   if(kind==='study'){label=(i===2?'釣り':'狩猟')+'の勉強　＋'+Skills.studyXP+' XP';pan=face+2.34;tight=1}
   if(p.missed&&u>.6)label=attempt.message
   if(p.kind==='fish'&&u>.62&&catchInfo)label=(catchInfo.rarity===4?'超レア！ ':catchInfo.rarity===3?'レア！ ':'')+catchInfo.name+'　'+catchInfo.length+' cm'
   if(p.kind==='wood'){
    cutting=ease((u-.04)/.17)*ease((.98-u)/.12)
    wide=cutting*ease((.64-u)/.16)
    pan=turn(pan,1.26+1.47*ease((u-.16)/.165)+p.angle,cutting)
    label=u<.30?(s.bag.includes(3)?'手斧で伐採':'割れ石で伐採'):u<.48?'幹が倒れる':u<.90?'丸太を切り分ける':'木材を束ねる'
   }
  }else if(mode==='find'){
   x=p.x;z=p.z;face=p.angle-1.7;pan=face+1.08
   const reach=ease(u*3)*ease((1-u)*3)
   pose.focus=.45;pose.bendDown=.78*reach;pose.lean=.46*reach
   pose.leftHand=[.19,.55,.57,reach];pose.rightHand=[-.19,.55,.57,reach]
   tight=reach;label='発見！ '+Salvage.names[found]
   treasure.position.y=ground(treasure.position.x,treasure.position.z)+.7*ease((u-.66)*3)
  }else if(mode==='eat'){
   const take=ease(u*3)*ease((1-u)*3)
   face=homeYaw;pan=face+.69;tight=take
   pose.tool='snack'+snack.i;pose.focus=.26*take
   pose.rightHand=[-.28+.22*take,.85+.58*take,.19+.055*take,take]
   pose.look=-.09*take
   label=Game.rations[snack.i][0]+'を食べる　＋'+snack.gain
  }else if(mode==='arrive'){
   face=turn(yaw,homeYaw,ease(u));pan=az
   if(u>.48)weight=''
   if(landing){
    x=trailing.x;z=trailing.z
    label=target.title+'に到着'
   }else{
    pose.bendDown=trip?.4*sin(PI*u)**2:0
    label=trip?'基地に到着':'完了'
   }
  }else if(!trip)label=Journey.kinds[kind][0]
  pose.load=weight
  if(kind==='fetch'&&(back||mode==='arrive'&&u<.5)){
   pose.tool='bucket';pose.rightHand=[-.372,.728+.027*sin(t*6),.161]
  }
  terrain.follow(x,z)
  let y=ground(x,z)+.012
  if(mode==='work'&&p.seat){
   const sit=ease(u/.155)*ease((1-u)/.155)
   const [dx,dz]=Layout.rotate(0,.18,p.seat.r)
   x+=(p.seat.x+dx-x)*sit;z+=(p.seat.z+dz-z)*sit
   y+=(Layout.base(s.site,p.seat)+.147-y)*sit
   pose.bendDown=sit
  }
  if(mode==='work'&&p.kind==='wood'){
   const {offsetX:a=0,offsetY:b=0,offsetZ:c=0}=pose
   x+=a*cos(p.angle)+c*sin(p.angle);z+=c*cos(p.angle)-a*sin(p.angle)
   y+=b
   face=p.angle+(pose.yaw||0)
  }
  const depth=sea-y
  yaw=mode==='work'&&p.kind==='wood'?face:turn(yaw,face,1-Math.exp(-dt*9))
  const afloat=boat&&mode==='walk'&&s.map!==1&&depth>0?ease(depth/.24):0
  if(boat){
   const rowing=boat.sail(x,sea,z,yaw,t,afloat)
   if(afloat){
    y=sea+.04;pose={...pose,walk:0,...rowing}
    stage.rate=min(stage.rate,4)
    label='ボートで渡る　'+label.split('　').at(-1)
   }
  }
  const gaze=visitor?.frame(x,z,direction,afloat?0:progress)
  if(gaze!=null){
   const amount=ease(progress/.22)*ease((1-progress)/.23)
   pose.look=max(-.87,min(.87,atan2(sin(gaze-yaw),cos(gaze-yaw))))*amount
  }
  actor.shade.visible=!afloat
  root.position.set(x,y,z)
  root.rotation.y=yaw
  actor.pose(t,pose)
  // One continuous camera, with an offset the player can change by dragging.
  az=turn(az,pan,1-Math.exp(-min(.18,dt)*3.65))
  const fish=p?.kind==='fish'||p?.kind==='hunt'
  const offset=bias*(fish?.85:.26)
  const eye=V(x+offset*sin(p?.angle||0),max(y+.98,sea+.68),z+offset*cos(p?.angle||0))
  if(kind==='study')eye.y-=.46*(pose.seated||0)
  const portrait=cam.aspect<.76
  if(cutting){
   const middle=V(p.x+2.1*cos(p.angle)+.85*sin(p.angle),y+2.6,p.z-2.1*sin(p.angle)+.85*cos(p.angle))
   eye.lerp(middle,wide)
  }
  const pause=kind==='moment'&&mode==='work'&&i<3?sin(PI*u)**2:0
   const pitch=tilt-.103*tight+.13*cutting+.32*(pose.seated||0)-(i===2?.57:.35)*pause
  const size=(4.63-(kind==='study'?1.5*ease(u/.2)*ease((1-u)/.2):0)+1.65*afloat-(fish?.12:1.02)*tight+.88*cutting+wide*(portrait?10.3:5.4))*zoom*(portrait?1.19:1)
  // Orbit into the follow view instead of interpolating through the subject.
  const angle=turn(bearing,turn(az,i===0?-1.7:i===1?1.7:az,pause)+azOffset,blend)
  const elevation=turn(atan2(homeAxis.y,hypot(homeAxis.x,homeAxis.z)),pitch,blend)
  eye.lerp(landing?arrivalView:origin,1-blend)
  const pos=V(cos(elevation)*sin(angle),sin(elevation),cos(elevation)*cos(angle)).multiplyScalar(homeAxis.length()*(1-blend)+size*blend).add(eye)
  for(let j=1;j<=5;j++){
   const u=j/5,px=eye.x+(pos.x-eye.x)*u,pz=eye.z+(pos.z-eye.z)*u
   const floor=Layout.onRock(s.site,px,pz)?2.15+s.site.rise/2:ground(px,pz)
   pos.y+=blend*max(0,eye.y+(floor+.37-eye.y)/u-pos.y)
  }
  // Switch to eye level during the hike only. Tasks retain their cinematic framing.
  stage.throughEyes=stage.first&&mode==='walk'&&!(reacting&&mishap)
  if(stage.throughEyes){
   const dist=speedAt(leg,t)
   const [a,b]=sample(leg,dist-1.7),[c,d]=sample(leg,dist+3.5)
   const facing=atan2(c-a,d-b)
   sight=turn(sight,facing,dt===0?1:1-Math.exp(-dt*7))
   const pitch=Math.max(-.95,Math.min(.85,.24-tilt))
   cam.position.set(x,y+(afloat?1.16:1.59)+.016*sin(pose.step*2||0),z)
   const theta=sight+azOffset
   cam.lookAt(cam.position.x+sin(theta),cam.position.y+pitch,cam.position.z+cos(theta))
   stage.rate=1
  }else{
   cam.position.copy(pos);cam.lookAt(eye)
   if(!blend)cam.quaternion.copy(homeQ)
  }
  const fov=stage.throughEyes?70:baseFov
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  w.focus.value.set(eye.x,eye.z)
  if(scene.fog?.isFog){
   const d=cam.position.distanceTo(eye)
   scene.fog.near=d+2;scene.fog.far=d+29
  }
  sun.target.position.copy(landing?arrivalSun:homeTarget).lerp(root.position,blend)
  sun.target.updateMatrixWorld()
  sun.position.copy(light).add(sun.target.position)
  rain.position.copy(sun.target.position)
  return label
 }
 function dispose(){
  events.abort()
  cam.fov=baseFov;cam.updateProjectionMatrix();root.visible=true
  if(treasure){treasure.removeFromParent();treasure.geometry.dispose();delete w.geo.recoveredItem}
  for(const stop of stops)stop.activity?.dispose()
  boat?.dispose()
  visitor?.dispose()
  if(trip)terrain.setTrail(null)
  terrain.follow(...start)
  actor.shade.visible=true
  root.position.set(start[0],ground(...start)+.012,start[1])
  root.rotation.y=homeYaw;actor.pose(performance.now()/1000,{hat:s.bag.includes(8)})
  sun.position.copy(light).add(homeTarget);sun.target.position.copy(homeTarget);sun.target.updateMatrixWorld()
  rain.position.copy(homeRain);w.focus.value.set(0,.43)
  cam.position.copy(homeCam);cam.quaternion.copy(homeQ)
  w.renderer.shadowMap.needsUpdate=true
 }
 return stage
}
