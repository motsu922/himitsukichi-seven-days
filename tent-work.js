// The real shelter remains in its final pose. Use separate batches of the
// same geometry for the folding fabric, pegs, lamp and loose cases.
function TentWork(w,terrain,s,home,packing,start,extra){
 const T=THREE,{PI,cos,sin,min,max,abs,hypot,atan2}=Math
 const {actor,ground,focus}=w,root=actor.root
 const V=(...v)=>new T.Vector3(...v),up=V(0,1,0)
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,k)=>a+(b-a)*k
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
 const yaw=root.rotation.y
 const shelter=w.roots().shelter
 const group=new T.Group(),parts={},originals=new Map()
 group.name='tent-work';shelter.add(group);shelter.updateWorldMatrix(true,true)
 for(const item of shelter.children){
  if(item===group||item===shelter.userData.legs)continue
  originals.set(item,item.visible)
  item.visible=false
 }
 const front=-home.r*PI/2
 const route=Trail.tent(s,home,start,terrain.trees,extra)
 const addPart=(key,parent=group)=>{
  const m=parts[key]=w.flush('tentMotion-'+key)
  parent.add(m);m.frustumCulled=false
  return m
 }
 FoldingTent(w,false,key=>addPart(key))
 const smoothFly=FoldingTent.finish(parts.fly)
 // The packed roll has a fabric cover, two straps and a handle.
 w.rod([-.456,0,0],[.456,0,0],.137,'#c17c28',.137,16)
 for(const side of [-1,1]){
  const x=.27*side
  w.rod([x-.024,0,0],[x+.024,0,0],.142,'#20383a',.142,16)
  w.rod([x,.058,.065],[x*.49,.18,.041],.016,'#343c31')
  w.rod([.444*side,0,0],[.473*side,0,0],.134,'#784524')
 }
 w.rod([-.14,.18,.041],[.14,.18,.041],.022,'#242c29')
 const roll=addPart('roll',root)
 // Steel pins sink in three increments. The two hidden back tie-outs
 // tension when the spring poles lock into their sockets.
 for(const side of [-1,1]){
  const x=side*1.44
  w.rod([x,-.058,1.56],[x,.227,1.56],.016,'#98a9af')
  w.rod([x,.225,1.56],[x+.058*side,.225,1.56],.021,'#4b565a')
  addPart(side<0?'pegL':'pegR')
 }
 for(const m of [parts.mat,parts.fly])m.userData.rest=m.geometry.attributes.position.array.slice()
 // The front hem is the pivot when unfurling, then the cross-poles
 // bow upwards. The rear arch follows the front with a slight delay.
 let previous=''
 function canvas(spread,lift){
  const key=spread+'/'+lift
  if(previous===key)return
  previous=key
  for(const mesh of [parts.mat,parts.fly]){
   mesh.visible=spread>0
   if(!mesh.visible)continue
   const sheet=mesh===parts.mat
   const pos=mesh.geometry.attributes.position,rest=mesh.userData.rest
   const width=.3+.7*ease(spread*1.43)
   for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2]
    const wave=sin(x*12+z*2)*sin(z*6.4)
    const bow=sheet?1:ease((lift-.09*(1-z/1.5))/.82)
    const offset=1.48-z
    const folded=.13+.084*wave+.036*cos(z*14)
    const arch=sin(PI*bow)
    pos.array[i]=width*x*(1+.072*arch)
    pos.array[i+1]=sheet?y:mix(folded,y,bow)+.05*arch*wave
    pos.array[i+2]=1.48-offset*(.07+.93*spread)+.09*arch*wave
   }
   pos.needsUpdate=true
   mesh.geometry.computeVertexNormals()
   if(!sheet)smoothFly()
  }
 }
 const times={},legs=[]
 let duration=0
 const stop=(id,seconds,label,reverse)=>{
  const a=times[id]={id,begin:duration,end:duration+seconds,seconds,label:packing?reverse:label}
  legs.push(a);duration=a.end
  return a
 }
 function travel(id,points,label,reverse){
  let d=0
  const path=[]
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,len=hypot(dx,dz)
   if(len<.001)continue
   path.push({x,z,dx,dz,angle:atan2(dx,dz)+(packing?PI:0),len,d})
   d+=len
  }
  const walk=stop(id,max(.78,d/1.48+.41),label,reverse)
  Object.assign(walk,{path,d,at:points[0]})
 }
 travel('in',route.walk,'設営場所へ運ぶ','テントを持ち帰る')
 stop('drop',1.18,'テント袋を下ろす','収納袋にしまう')
 stop('spread',1.86,'シートと幕を広げる','シートと幕をたたむ')
 stop('raise',2.44,'ポールを起こす','ポールを折りたたむ')
 stop('hang',1.58,'ランタンを掛ける','ランタンを外す')
 travel('across',route.left,'左のすみへ','入口へ戻る')
 stop('left',1.92,'ペグを打つ・左','ペグを抜く・左')
 travel('cross',route.right,'右のすみへ','左のすみへ')
 stop('right',1.92,'ペグを打つ・右','ペグを抜く・右')
 travel('out',route.back,'張り具合を確かめる','テントのそばへ')
 const atEnd=(path)=>path.at(-1)
 const workAngles=[front+PI,front+PI-.54,front+PI-.06,front+PI+.06]
 const steps={in:[yaw,workAngles[0]],across:[workAngles[1],workAngles[2]],cross:[workAngles[2],workAngles[3]],out:[workAngles[3],yaw]}
 let cue=''
 function foley(id,type){
  if(cue===id)return
  cue=id
  if(muted||!forestContext||document.hidden||Tempo.rate>4)return
  const ctx=forestContext,t=ctx.currentTime,level=ctx.createGain()
  const ms=type==='tap'?.12:type==='clip'?.055:.32
  const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*ms),ctx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++){
   const q=i/ctx.sampleRate
   data[i]=(Math.random()-.5)*(type==='tap'?.42:.83)+(type==='tap'?.52*sin(PI*2*238*q)+.14*sin(PI*2*1167*q):0)
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  source.buffer=buf;filter.type='lowpass';filter.frequency.value=type==='tap'?2400:type==='clip'?5000:1400
  level.gain.setValueAtTime(type==='tap'?.25:.13,t)
  level.gain.exponentialRampToValueAtTime(.0002,t+ms)
  source.connect(filter).connect(level).connect(CampBGM.output(ctx));source.start(t)
 }
 const stage={inWorld:true,orbit:true,first:w.orbit().first,throughEyes:false,turnProgress:0,duration,frame,dispose,rate:1,dirty:true}
 function frame(time){
  const t=packing?duration-time:time
  const leg=legs.find(p=>p.end>t)||legs.at(-1)
  const fraction=id=>clamp((t-times[id].begin)/times[id].seconds)
  const u=fraction(leg.id),down=ease(fraction('drop')),spread=ease(fraction('spread')),rise=fraction('raise'),lamp=fraction('hang')
  canvas(spread,rise)
  const pose={hat:s.bag.includes(8)}
  let x,z,heading
  if(leg.path){
   const {path,d,at}=leg
   const [a,b]=steps[leg.id],du=min(.25,.24/leg.seconds)
   const dist=d*(u<du?u*u/(2*du):1-u<du?1-du-(1-u)**2/(2*du):u-du/2)/(1-du)
   const idx=path.findIndex(p=>dist<p.d+p.len)
   const segment=path[idx<0?path.length-1:idx]
   if(segment){
    const k=clamp((dist-segment.d)/segment.len)
    x=segment.x+segment.dx*k;z=segment.z+segment.dz*k
    heading=segment.angle
    if(idx>0)heading=turn(path[idx-1].angle,heading,ease(k*4))
    heading=turn(a,heading,ease(u/.27))
    heading=turn(heading,b,ease((u-.73)/.27))
   }else{[x,z]=at;heading=turn(a,b,ease(u))}
   pose.walk=ease(min(u,1-u)/du)*min(1,d/.5)
   pose.step=(packing?d-dist:dist)*PI/.63
   pose.look=.13*sin(t*2)
  }else if(leg.id==='left'||leg.id==='right'){
   const left=leg.id==='left'
   ;[x,z]=atEnd(left?route.left:route.right)
   heading=workAngles[left?2:3]
   const work=ease(min(1-u,u)/.22),swing=clamp((u-.19)/.63)*3
   const strike=sin(swing*PI)**2
   pose.bendDown=.97*work;pose.lean=.92*work
   pose.focus=.59*work;pose.look=-.1*work
   pose.leftHand=[.16,.205,.484,work]
   if(packing){
    const pull=ease((.74-u)/.51)
    pose.rightHand=[-.053,.137+.39*pull,.415-.163*pull,work]
    pose.lean-=pull*work*.31
    if(u<.45&&u>.28)foley(leg.id+'-pull','clip')
   }else{
    pose.tool=work>.05?'hammer':''
    pose.angle=1.73-1.11*strike
    pose.rightHand=[-.077,.304+.272*strike,.21+.026*strike,work]
    if(swing>=.97&&u<.9)foley(leg.id+Math.floor(swing+.03),'tap')
   }
  }else{
   ;[x,z]=atEnd(route.walk)
   const high=ease((rise-.1)/.84),reach=down*(1-ease((lamp-.72)/.28))
   heading=turn(workAngles[0],workAngles[1],ease(lamp/.33))
   const tug=sin(PI*spread),tension=sin(PI*rise),hang=sin(PI*lamp)
   pose.bendDown=down*(1-.92*high)+.35*hang
   pose.lean=down*(1-high)*(.975+.09*tug)-.025*tension+.44*hang
   pose.focus=down*(.55-.69*high)+.32*hang
   pose.look=sin(PI*spread)*.21
   const handY=.955-.755*down+.985*high-.31*hang
   const handZ=.394+.138*tug+.155*high+.037*tension
   for(const sign of [-1,1]){
    pose[sign===1?'leftHand':'rightHand']=[sign*(.188+.18*tug+.032*tension),handY+sign*.061*tug,handZ,leg.id==='hang'?reach:1]
   }
   if(leg.id==='spread'&&u>.08)foley('cloth'+Math.floor(3*u),'cloth')
   if(leg.id==='raise'&&u>.7)foley('lock','clip')
   if(leg.id==='hang'&&u>.39)foley('lamp','clip')
  }
  if(leg.id==='in'){
   pose.leftHand=[.188,.955,.394,1]
   pose.rightHand=[-.188,.955,.394,1]
  }
  const y=ground(x,z)+.012
  root.position.set(x,y,z);root.rotation.y=heading
  actor.pose(time,pose)
  roll.visible=spread<.76
  if(roll.visible){
   roll.position.set(0,.89-.735*down,.43+spread*.95)
   roll.rotation.x=spread*PI*2
   const r=1-ease(spread/.76)
   roll.scale.set(1+spread*2.1,r,r)
  }
  for(const name of ['left','right']){
   const progress=fraction(name),peg=name==='left'?parts.pegL:parts.pegR
   const held=packing?ease((progress-.23)/.5):clamp(Math.floor(clamp((progress-.19)/.63)*3+.03)/3)
   parts[name].visible=rise>.91
   peg.visible=progress>.225&&held<1
   peg.position.y=packing?.32*(1-held):-.174*held
  }
  const attach=ease((lamp-.3)/.42)
  parts.cases.visible=rise>.88
  if(parts.cases.visible)parts.cases.scale.y=ease((rise-.88)/.12)
  parts.lamp.visible=attach>0
  parts.lamp.position.set((1-attach)*-.18,(1-attach)*-.23,(1-attach)*.19)
  for(const [obj,visible] of originals)if(obj.name!=='camp')obj.visible=attach>.92&&visible
  stage.throughEyes=stage.first
  if(stage.first)w.eyesAt(heading)
  else w.campView()
  return leg.label
 }
 function dispose(){
  for(const m of Object.values(parts)){
   m.removeFromParent();m.geometry.dispose();delete w.geo[m.name]
  }
  group.removeFromParent()
  for(const [item,visible] of originals)item.visible=visible
  w.campView()
  root.position.set(start[0],ground(...start)+.012,start[1]);root.rotation.y=yaw
  actor.pose(CampTime.now()/1000,{hat:s.bag.includes(8)})
  focus.value.set(0,.43);w.renderer.shadowMap.needsUpdate=true
 }
 frame(0)
 return stage
}
