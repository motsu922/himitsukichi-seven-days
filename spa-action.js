// The approaches end outside the facilities. The last few steps in each
// building's own coordinates include its stairs, threshold, bench or tub.
const SpaAction=(()=>{
 const {PI,sin,cos,min,max,hypot}=Math
 const ease=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
 const mix=(a,b,v)=>a+(b-a)*v
 function at(piece,u,v){
  const [x,z]=Layout.rotate(u,v,piece.r)
  return [piece.x+x,piece.z+z]
 }
 function plan(s,i,start,layout=Layout.initial(s)){
  const types=['sauna','coldBath',null,null,'goemon','hammock']
  if(!Number.isInteger(i)||!Game.spaOptions(s)[i])return null
  const stops=[],pathTo=Trail.nearby(s,start,[],[])
  let from=start
  function door(piece,n){
   let [x,z]=at(piece,0,Layout.dimensions({...piece,r:0})[1]/2+.36)
   let path=pathTo(from,[x,z])
   if(!path&&n===4){
    // Try the foot of the steps first, then open stretches of rim.
    // Avoid climbing across the fire hatch and flue on the right.
    const approach=Trail.nearby(s,start,[],[],piece)
    for(const angle of [0,-PI/2,PI,PI/2,-PI/8,-3*PI/8,-5*PI/8,-7*PI/8,7*PI/8]){
     const radius=angle===PI/2?1.33:angle===0?1.28:1.19
     ;[x,z]=at(piece,sin(angle)*radius,cos(angle)*radius)
     path=approach(from,[x,z])
     if(path)break
    }
   }
   if(!path)return null
   const base=Layout.support(s.site,layout,piece)
   return {kind:'spa',n,piece,index:layout.indexOf(piece),x,z,base,faceX:piece.x,faceZ:piece.z,path}
  }
  function rest(){
   const distance=p=>hypot(p.x-from[0],p.z-from[1])
   const seats=layout.filter(p=>(Game.furnitureRole(p)==='chair'||['RFsofa','RFrocker','RFthrone','RFegg'].includes(p.type))&&!Layout.cabinAt(layout,p.x,p.z))
   for(const piece of seats.sort((a,b)=>distance(a)-distance(b))){
    const stop=door(piece,2)
    if(!stop)continue
    const height=piece.type==='custom'?max(...piece.blocks.map(b=>(b[1]+Stones.size(b)[1])/4)):Game.furnitureHeight[piece.type]||DeviceAction.seats[piece.type]
    // A player-defined chair can include a backrest higher than the seat.
    stop.height=min(.59,height)
    return stop
   }
   // With no chair, sit on the ground facing out into the landscape.
   for(let j=0;j<12;j++){
    const a=j*2.4+.55,x=3.9*sin(a),z=3.9*cos(a)
    if(hypot(x-from[0],z-from[1])<1)continue
    const path=pathTo(from,[x,z])
    if(path)return {kind:'spa',n:2,x,z,faceX:x+sin(a),faceZ:z+cos(a),path}
   }
   const path=pathTo(from,start)||[from], [x,z]=path.at(-1)
   return {kind:'spa',n:2,x,z,faceX:x,faceZ:z+1,path}
  }
  const cold=layout.some(p=>p.type==='coldBath')
  for(const n of i===3?(cold?[0,1,2]:[0,2]):[i]){
   const piece=layout.find(p=>p.type===types[n])
   const stop=n===2?rest():piece&&door(piece,n)
   if(!stop)return null
   stop.where=n===2?(stop.piece?'椅子':'外気浴'):Layout.label(piece)
   from=[stop.x,stop.z]
   stops.push(stop)
  }
  return {stops,home:i===4?stops[0].path.slice().reverse():pathTo(from,start)}
 }
 function canReach(s,i,start=Trail.idle(s)){return !!plan(s,i,start)}

 // One short-lived group per facility. No generated meshes are added to the
 // saved layout or to the render cache used by future visits.
 function effects(w,p){
  const T=THREE,hot=p.n===0,pot=p.n===4,group=new T.Group(),steam=[],ripples=[],drops=[]
  const water=pot?.94:.75
  group.position.set(p.piece.x,p.base,p.piece.z)
  group.rotation.y=-p.piece.r*PI/2
  group.visible=false
  w.scene.add(group)
  let map
  if(hot||pot){
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=64
   const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32)
   fade.addColorStop(0,'rgba(255,255,255,.94)');fade.addColorStop(.57,'rgba(255,255,255,.33)');fade.addColorStop(1,'rgba(255,255,255,0)')
   ctx.fillStyle=fade;ctx.fillRect(0,0,64,64)
   map=new T.CanvasTexture(canvas)
  }
  const common={depthWrite:false,transparent:true}
  if(map)for(let j=0;j<13;j++){
   const m=new T.Sprite(new T.SpriteMaterial({...common,map,color:0xfff4e4}))
   steam.push(m);group.add(m)
  }
  const ring=hot?null:new T.RingGeometry(.963,1,56)
  if(ring)for(let j=0;j<5;j++){
   const m=new T.Mesh(ring,new T.MeshBasicMaterial({...common,side:T.DoubleSide,color:0xbcf3ff}))
   m.rotation.x=-PI/2
   ripples.push(m);group.add(m)
  }
  const bead=new T.SphereGeometry(.014,6,5),glint=new T.MeshBasicMaterial({color:0xe5faff,transparent:true,depthWrite:false})
  for(let j=0;j<(hot?5:14);j++){
   const m=new T.Mesh(bead,glint)
   drops.push(m);group.add(m)
  }
  function update(t,fade,rest,splash,first){
   group.visible=fade>0
   if(!group.visible)return
   steam.forEach((m,j)=>{
    const u=(j/steam.length+t*(hot?.39:.31))%1
    if(hot)m.position.set(-1+.19*sin(t+j*4)+.48*u,1.22+1.11*u,.5+.18*cos(t*1.4+j*7)-.28*u)
    else m.position.set(.46*sin(j*2.4)+.077*sin(t+j),water+.81*u,.46*cos(j*2.4)+.125*u)
    m.scale.setScalar(.2+.94*u)
    m.material.opacity=(hot?.33:first?.092:.19)*fade*sin(PI*u)
   })
   ripples.forEach((m,j)=>{
    const u=(j/ripples.length+t*.72)%1
    m.position.set(.06*cos(j),water+.016+.004*sin(5*t+j),.11*(1-u))
    m.scale.setScalar(.19+(pot?.45:.56)*u)
    m.material.opacity=(.28+.44*splash)*fade*sin(PI*u)
   })
   glint.opacity=hot?(first?0:.85*rest):.93*splash
   drops.forEach((m,j)=>{
    const u=(j/drops.length+t*(hot?1.16:2.3))%1
    const spread=.21+.38*u,a=j*2.4
    if(hot)m.position.set((j%2?-1:1)*(.124+.045*u),1.46-.34*u,-.776+j*.023+.09*u)
    else m.position.set(spread*sin(a),water+.01+.24*sin(PI*u),spread*cos(a)+.17)
    m.scale.set(.85,1.8,.85).multiplyScalar(sin(PI*u))
   })
  }
  function dispose(){
   group.removeFromParent()
   for(const m of [...steam,...ripples])m.material.dispose()
   bead.dispose();glint.dispose();ring?.dispose();map?.dispose()
  }
  return {update,dispose}
 }
 // Lying in the hammock is a stay like any other (lounge.js): what the camper
 // does there depends on the hour, the season and what stands beside it.
 function hammock(w,p,s){
  const duration=Relax.seconds('spa',5),plan=Nearby.plan(s),place=Lounge.bed(s,plan,plan.find(q=>q.type===p.piece.type&&q.x===p.piece.x&&q.z===p.piece.z)||p.piece)
  const stay=Lounge.session(s,place),props=w.lounge??=LoungeProps(w.actor),stop={x:p.x,y:p.y,z:p.z,yaw:p.angle}
  let total=duration
  function pose(u,t){
   const elapsed=u*total,k=max(0,min(1,elapsed/2.8,(total-elapsed)/2.8)),o=stay.pose(elapsed,t),q=Lounge.settle(o,place,stop,k,t)
   const lie=o.lie*ease(k*2-1),shift=Lounge.swing(w,p.index,t,lie),[dx,dz]=Layout.rotate(0,shift,p.piece.r)
   const label=k<.6?(u<.5?'ハンモックに腰を下ろす':'ゆっくり立ち上がる'):'ハンモックに揺られる'
   q.pose.gaze=max(-1.1,min(1.2,-.12-o.focus*1.1+1.1*lie))
   q.pose.spa={x:q.x+dx,y:q.y,z:q.z+dz,face:q.yaw,label,lie}
   q.pose.after=body=>props.frame(q.props,q.show,t,stay.drink,body)
   return q.pose
  }
  return {duration,pose,stay,setTotal(n){total=n;stay.setTotal(n)},dispose(){Sauna.sway(w,p.index,0);props.hide()}}
 }
 function activity(w,p,s){
  if(p.n===5)return hammock(w,p,s)
  const hot=p.n===0,pot=p.n===4,bath=p.n===1||pot,chair=p.n===2&&!!p.piece
  const duration=Relax.seconds('spa',p.n)
  const fx=hot||bath?effects(w,p):null
  const depth=p.piece?hypot(p.x-p.piece.x,p.z-p.piece.z):0
  const yaw=pot?Math.atan2(p.x-p.piece.x,p.z-p.piece.z):p.piece?-p.piece.r*PI/2:p.angle
  let opened=false,lastBath=-1
  function pose(u,t,first=false,extra=0){
   // Hold the camera and the walk home while the bather stays in the
   // water. Only the middle of the pose repeats, never the entry steps.
   if(pot&&extra>0){
    t+=extra
    const end=1-5.25/duration
    if(u<=end+1e-6)u=.105+(u-.105+extra/duration)%(end-.105)
   }
   const elapsed=u*duration,left=(1-u)*duration,k=min(elapsed,left)
   const enter=hot?2.2:pot?3.7:bath?1.95:chair?.78:0
   const move=enter?ease(k/enter):0
   const sit=ease((k-enter)/.98)
   const spin=p.piece?ease((k-enter+.56)/.86):1
   const face=yaw+(elapsed<left?PI*(1-spin):0),breath=.5-.5*cos(t*1.49)
   const body={walk:enter?ease(k/.21)*ease((enter-k)/.48):0,step:elapsed*9,look:sit*.14*sin(t*.77),gaze:-.37}
   let height=p.y,z=depth,x=p.x,worldZ=p.z
   if(p.piece){
    if(hot){
     z=mix(depth,-.46,move)-.30*sit
     height=mix(p.y,p.base+.2,ease((depth-z)/.94))+.12*sit
    }else if(bath){
     z=mix(depth,.225,move)-.225*sit
     const climb=ease((depth-z)/(pot?max(.24,depth-.88):.62)),lower=ease((.82-z)/.595)
     height=mix(p.y,p.base+(pot?1.056:.866),climb)-.76*lower
    }else{
     z=mix(depth,.37,move)-.19*sit
     height=mix(p.y,p.base+p.height-.34,sit)
    }
    if(pot){x=p.piece.x+sin(yaw)*z;worldZ=p.piece.z+cos(yaw)*z}
    else [x,worldZ]=at(p.piece,0,z)
   }
   const crouch=hot||chair?1:bath?.4:0
   body.chair=body.bendDown=crouch*sit
   body.seated=(1-crouch)*sit
   const hands=(side,y,z,x=.19)=>[side*x,y,z,sit]
   let bathLabel='',splash=ease((k-1.13)/.5)*ease((2.6-k)/.64)
   if(hot){
    // Raise a hand to the brow and wipe once, then settle onto the bench.
    const wipe=ease((elapsed-6.3)/.95)*ease((9.2-elapsed)/.95)
    body.lean=sit*(.12+.055*breath+.075*wipe)
    body.rightHand=hands(-1,.585+.67*wipe,.24-.115*wipe,.19-(.08+.15*ease((elapsed-7)/1.2))*wipe)
    body.leftHand=hands(1,.58,.24)
    body.focus=sit*(.17-.11*breath);body.gaze=-.16-.18*breath
   }else if(pot){
    const hold=(a,b,ramp)=>ease((u-a)/ramp)*ease((b-u)/ramp)
    const scoop=hold(.105,.16,.02)+hold(.17,.225,.02)
    const sink=hold(.235,.49,.055),wipe=hold(.493,.57,.028)
    const stretch=hold(.575,.79,.062),sigh=hold(.8,.916,.041)
    const deep=.5-.5*cos(elapsed*1.02)
    height-=sit*(.077*sink+.034*sigh+.012*deep)
    body.lean=sit*(-.064-.093*stretch+.138*scoop+.09*wipe-.034*deep)
    body.bliss=sit*(.35+.38*sink+.46*sigh)
    body.eyesClosed=sit*(hold(.292,.444,.019)+wipe+sigh)
    body.look=sit*(.126*sin(elapsed*.42)+.183*stretch)
    body.focus=sit*(-.08-.15*deep+.26*scoop-.18*stretch)
    body.gaze=-.21+.3*stretch-.27*scoop
    for(const j of [-1,1]){
     const brow=j<0?wipe:0
     const reach=.34+.042*sin(t*1.4+j)-.224*scoop+.234*stretch-.30*brow
     const lift=.61+.038*deep+.38*scoop+.093*stretch+.535*brow
     body[j<0?'rightHand':'leftHand']=hands(j,lift,.23+.045*cos(t*1.35+j)-.11*stretch-.09*brow,reach)
    }
    splash=max(splash,.61*scoop)
    if(lastBath>=0&&elapsed>lastBath&&elapsed-lastBath<.6&&!document.hidden&&!Tempo.paused&&typeof CampAudio!=='undefined'){
     for(const at of [2.9,duration*.12,duration*.185,duration*.27,duration-3.1])
      if(lastBath<at&&elapsed>=at)CampAudio.cue('water',.52)
    }
    lastBath=elapsed
    bathLabel=u<.105?'五右衛門風呂に浸かる':u<.235?'両手でお湯をすくう':u<.49?'肩まで浸かって目を閉じる':
     u<.575?'額の汗をぬぐう':u<.795?'湯船の縁に腕を預ける':'ゆっくり息を吐く'
   }else if(bath){
    body.lean=-.07*sit
    body.focus=-.19*breath*sit;body.gaze=-.34-.14*breath
    for(const j of [-1,1])body[j<0?'rightHand':'leftHand']=hands(j,.644+.045*sin(3*t+j),.173+.067*cos(t*2+j),.36+.083*sin(t*2+j))
   }else{
    body.lean=-sit*(.055+.09*breath)
    body.focus=-sit*(.14+.23*breath);body.gaze=.025+.255*breath
    for(const j of [-1,1])body[j<0?'rightHand':'leftHand']=hands(j,(chair?.54:.265)+.33*breath,.23,.19+.34*breath)
   }
   if(fx){
    const active=u>0&&u<1
    if(active||opened)Sauna.open(w,p.index,active,first)
    opened=active
    fx.update(t,ease(k/.86),sit,splash,first)
   }
   let label=hot?'サウナで温まる':pot?bathLabel:bath?'水風呂で冷やす':'外気浴で深呼吸'
   if(k<enter)label=chair?(elapsed<left?'椅子に座る':'立ち上がる'):(elapsed<left?p.where+'に入る':p.where+'を出る')
   return {...body,spa:{x,y:height,z:worldZ,face,label}}
  }
  function dispose(){
   if(opened)Sauna.open(w,p.index,false)
   fx?.dispose()
  }
  return {pose,dispose,duration}
 }
 return {plan,canReach,activity}
})()
