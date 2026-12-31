// Local hospitality in a read-only camp snapshot. Nothing here mutates the
// invitation or the guest's save, or sends conversation to another device.
function VisitLife(w,state,ui,visitor,floorAt){
 const T=THREE,{sin,cos,PI,atan2,hypot,min,max,abs}=Math
 const V=(...a)=>new T.Vector3(...a),clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const envelope=(t,start,end,fade=.5)=>ease((t-start)/fade)*ease((end-t)/fade)
 const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
 const turn=(a,b,f)=>a+atan2(sin(b-a),cos(b-a))*clamp(f)
 const me=Wardrobe.load(),outfit=state.hostOutfit||{gender:me.gender==='male'?'female':'male',cap:'#dacbb0',jacket:me.jacket==='#cc9134'?'#a04243':'#cc9134',pants:'#315280'}
 const host=Camper(),npc=host.root
 npc.name='CampHost';host.outfit(outfit);w.scene.add(npc)
 // Try the open strip by the entrance first. Check both people's footprints
 // and the middle of the portable charcoal stand against real camp objects.
 let anchor=visitor.clone(),place,angle
 function findSpace(){
  const options=[visitor.clone()]
  for(const r of [1.4,2.8,4.2,6])for(let j=0;j<12;j++){
   const a=j*PI/6
   options.push(V(visitor.x+r*sin(a),visitor.y,visitor.z-r*cos(a)))
  }
  for(const p of options){
   const y=floorAt(p.x,p.z)
   if(y==null)continue
   for(const r of [1,-1])for(const n of [-.28,0,.39,-.87,.94,1.44,-1.39]){
    const dx=cos(n)*r,dz=sin(n)
    const at=(u,v)=>floorAt(p.x+u*dx-v*dz,p.z+u*dz+v*dx)
    const free=[[.36,0],[1,0],[1.74,0],[2.02,0],[.73,-.46],[.73,.46],[1.29,-.46],[1.29,.46]]
    if(!free.every(([u,v])=>{const b=at(u,v);return b!=null&&abs(b-y)<.18}))continue
    if(p.distanceTo(visitor)>.4&&!route(p))continue
    anchor=p;anchor.y=y;npc.position.set(p.x+2.02*dx,at(2.02,0),p.z+2.02*dz)
    place=anchor.clone().lerp(npc.position,.5);place.y=at(1,0)
    angle=atan2(-dz,dx)
    return
   }
  }
  // Even in a cramped campsite the host can still greet the visitor.
  for(const p of options.slice(1)){
   const h=floorAt(p.x,p.z)
   if(h!=null){npc.position.set(p.x,h,p.z);return}
  }
  npc.position.set(visitor.x+1.5,visitor.y,visitor.z)
 }
 function route(target){
  const from=[visitor.x,visitor.z],to=[target.x,target.z]
  if(visitor.distanceTo(target)<.13)return [from,to]
  if(visitor.distanceTo(target)>16)return null
  return Trail.nearby(state,from,[],[])(from,to)
 }
 findSpace()
 npc.rotation.y=bearing(npc.position,visitor)
 const panel=document.createElement('div')
 panel.id='visitLife'
 const layout=Layout.initial(state),items=layout.filter(p=>Salvage.catalog[p.type]).map(p=>Layout.absolute(layout,p))
 const showpieces=items.filter(p=>p.type!=='RFbilliards'),tables=items.filter(p=>p.type==='RFbilliards')
 const hostHome=npc.position.clone()
 const choices=[['talk','friends','お話'],['bbq','food','BBQ'],['toast','cup','乾杯']]
 if(tables.length)choices.push(['pool','play','対戦'])
 if(showpieces.length)choices.push(['look','eye','見学'])
 panel.innerHTML=choices.map(([id,symbol,title])=>'<button type="button" data-together="'+id+'" aria-pressed="false">'+icon(symbol,20)+title+'</button>').join('')+
  '<button type="button" data-together="stop" hidden>'+icon('x',16)+'終わる</button>'
 ui.append(panel)
 const speech=document.createElement('div')
 speech.id='visitSpeech';speech.hidden=true;speech.setAttribute('role','status');ui.append(speech)
 const topics=[
  [['tree','森の奥まで行った？'],['mountain','尾根で朝日を見たよ'],['sun','今度は一緒に！'],['heart','うん、早起きしよう']],
  [['tent','いい場所だね'],['hammer','棚も手作りなんだ'],['eye','見せて見せて！'],['friends','あとで案内するね']],
  [['food','今夜は何を焼こう？'],['food','きのこはどう？'],['cook','香ばしく焼こう！'],['heart','お腹すいてきた']],
  [['moon','星がきれいな所は？'],['tree','林を出たところだよ'],['moon','夜に行ってみよう'],['friends','道を教えるね']]
 ]
 let action='',time=0,age=0,step=0,path=[],topic=0,previous='',grill,focus=0,seq=0
 let hostPath=[],hostStep=0,tour,round=0,idle=0,nextView,index=0
 const planned=[...(tables.length?['pool']:[]),...showpieces.map(()=> 'look')]
 const guests=[host,w.actor],clothes=[outfit,me]
 function label(){
  panel.dataset.activity=action
  for(const b of panel.children){
   const id=b.dataset.together
   b.hidden=id==='stop'?!action:!!action&&id!==action
   b.setAttribute('aria-pressed',String(id===action))
  }
 }
 function stop(cancel=true){
  if(cancel)planned.length=0
  tour?.pool?.dispose();tour?.music?.stop();tour=null;hostPath=[];idle=0;nextView=null
  delete panel.dataset.object
  if(grill){grill.dispose();grill=null}
  action='';time=step=0;path=[];speech.hidden=true;previous=''
  Mumble.stop();label()
 }
 function start(id,auto=false){
  if(id==='stop'){stop();return}
  if(!choices.some(c=>c[0]===id)||action)return
  if(!auto)planned.length=0
  if(id==='bbq'&&!place)return notice('ここは炭火台を置くには狭いようです')
  if(id==='pool'||id==='look'){
   const source=id==='pool'?tables:showpieces
   const from=[npc.position,visitor].map(p=>[p.x,p.z])
   if(visitor.distanceTo(anchor)<16)for(let j=0;j<source.length&&!tour;j++){
    const item=source[(id==='pool'?round++:index++)%source.length]
    tour=VisitObjects.plan(w,state,item,guests,from,floorAt)
   }
   if(!tour){if(!auto)notice('家具までの通路が必要です。入口の近くから試してください');return}
   hostPath=tour.legs[0].slice(1);path=tour.legs[1].slice(1)
   panel.dataset.object=tour.item.type
   if(tour.kind==='music')tour.music=CampMusic.session(tour.item.type)
  }else{
   const walk=route(anchor)
   const from=[npc.position.x,npc.position.z]
   const guide=npc.position.distanceTo(hostHome)<.05?[from]:Trail.nearby(state,from,[],[])(from,[hostHome.x,hostHome.z])
   if(!walk||!guide)return notice('入口の近くで合流しましょう。「操作」から入口に戻れます')
   path=walk.slice(1);hostPath=guide.slice(1)
  }
  action=id;topic=seq++%topics.length
  previous='';time=step=hostStep=0;label()
 }
 function speak(person,key,text,mark){
  if(previous!==mark){
   previous=mark
   if(!muted&&!document.hidden&&!Tempo.paused)Mumble.speak(clothes[person].gender)
   speech.innerHTML=icon(key,18)+'<span></span>'
   speech.lastChild.textContent=text
   if(!person&&state.hostName){
    const hostName=document.createElement('bdi')
    hostName.className='visitHost';hostName.textContent=state.hostName
    speech.prepend(hostName)
   }
   speech.dataset.who=person?'visitor':'host'
  }
  const point=guests[person].mouth.getWorldPosition(V())
  point.y+=.46;point.project(w.cam)
  speech.hidden=abs(point.x)>1.08||abs(point.y)>1.05||abs(point.z)>1
  if(!speech.hidden){
   const pad=8+speech.offsetWidth*.5
   speech.style.left=max(pad,min(innerWidth-pad,(.5+point.x*.5)*innerWidth))+'px'
   speech.style.top=clamp(.5-point.y*.5)*100+'%'
  }
 }
 function walk(p,way,dt,face,host){
  let stride=dt*1.73
  while(way.length){
   const [x,z]=way[0],dx=x-p.x,dz=z-p.z,d=hypot(dx,dz)
   if(d>.001){
    const n=min(d,stride)
    face=turn(face,atan2(dx,dz),dt*11)
    p.x+=dx*n/d;p.z+=dz*n/d;p.y=floorAt(p.x,p.z)??p.y
    if(host)hostStep+=n*PI/.66
    else step+=n*PI/.66
    stride-=n
    if(n<d)break
   }
   way.shift()
  }
  return face
 }
 function direct(dt,face){
  if(!action)return face
  face=walk(visitor,path,dt,face,false)
  npc.rotation.y=walk(npc.position,hostPath,dt,npc.rotation.y,true)
  if(!hostPath.length)npc.rotation.y=turn(npc.rotation.y,bearing(npc.position,tour?.item||visitor),dt*8)
  if(!path.length)face=turn(face,bearing(visitor,tour?.item||npc.position),dt*8)
  if(!path.length&&!hostPath.length){
   if(!time&&tour)nextView=tour.yaw
   time+=dt
   if(action==='bbq'&&!grill)grill=VisitGrill(w,state,place,angle,guests,topic)
  }
  return face
 }
 function frame(t,dt,first,walking=0){
  age+=dt;speech.hidden=true
  const near=visitor.distanceTo(npc.position)<4,arrived=action&&!path.length&&!hostPath.length
  npc.visible=visitor.distanceTo(npc.position)<38
  if(!npc.visible)return
  if(!action){
   npc.rotation.y=turn(npc.rotation.y,bearing(npc.position,visitor),dt*5)
   idle=walking>.05||first||!Tempo.auto||!ui.querySelector('#walkGuide')?.hidden||document.querySelector('dialog[open]')?0:idle+dt
   if(idle>5&&planned.length&&near){idle=0;start(planned.shift(),true)}
  }
  if(arrived&&tour){
   if(time>=tour.duration){stop(false);return}
   tour.music?.play(time)
   const line=VisitObjects.speech(tour,time,dt)
   if(!tour.pool)for(const [i,person] of guests.entries()){
    const p={hat:!i||state.bag.includes(8),look:0,focus:0,lean:0,mouth:i===line?.[0]?.28+.22*sin(t*16):0}
    VisitObjects.pose(tour.kind,i,time,p)
    person.pose(t,p)
   }
   if(line&&(!first||!line[0]))speak(line[0],...line[1],line[2])
   return
  }
  const greeting=!action&&near?envelope(age,0,3.8,.65):0
  let speaker=-1,message,mark,bend=0
  if(greeting>.25){speaker=0;message=['friends','いらっしゃい！'];mark='hi'}
  if(arrived){
   const n=Math.floor(time/3.45)
   if(action==='talk'){
    message=topics[topic][n]
    speaker=(n+topic)%2;mark='story'+n
   }else if(action==='toast'){
    if(time<2.5){speaker=0;message=['cup','出会いに乾杯！'];mark='cheers'}
    else if(time<4.4){speaker=1;message=['cup','乾杯！'];mark='reply'}
    else if(time>7&&time<9){speaker=1;message=['heart','ああ、おいしい'];mark='yum'}
   }else{
    bend=envelope(time,.3,20.9,1.25)
    if(time<3){speaker=0;message=['cook','炭がいい感じだよ'];mark='charcoal'}
    else if(time>4.1&&time<7){speaker=1;message=['food','そろそろ裏返そう'];mark='grill'}
    else if(time>8&&time<10.1){speaker=0;message=['food','召し上がれ！'];mark='enjoy'}
    else if(time>18.2&&time<20.7){speaker=1;message=['heart','おいしかった！'];mark='good'}
   }
  }
  if(!message)speaker=-1
  for(const [i,person] of guests.entries()){
   const v=t+i*1.8,talking=speaker===i,nod=speaker>=0&&!talking?.19*max(0,sin(v*4.6)):0
   const pose={hat:i===0||state.bag.includes(8),look:.095*sin(v*1.46),focus:.04+nod,
    mouth:talking?.37+.31*sin(v*17):0,lean:.02+.03*sin(v*2)}
   if(!i&&hostPath.length){pose.walk=1;pose.step=hostStep;pose.grounded=true;pose.groundAt=floorAt}
   if(greeting&&i===0)pose.rightHand=[-.405+.12*sin(10*age),1.7,.26,greeting]
   if(arrived&&action==='talk'){
    const tell=envelope(time%3.45,0,3.4,.55)*(talking?1:0)
    pose.rightHand=[-.35-.13*sin(v*4),1.24+.16*cos(4*v),.38,tell]
    pose.leftHand=[.26+.06*cos(4*v),1.02+.14*sin(4*v),.26,tell*.7]
    pose.lean+=.08*tell
   }
   if(arrived&&action==='toast'){
    const u=time-.3*i,up=envelope(u,1,4.65),sip=envelope(u,4.75,7.05,.62)
    pose.tool='cup';pose.angle=-.86*sip
    pose.rightHand=[-.19+.12*sip,1.01+.4*up+.5*sip,.28+.22*up+.03*sip,1]
    pose.focus-=.28*sip;pose.lean-=.11*sip
    if(!i&&time>=2.46&&time-dt<2.46)CampAudio.cue('clink')
    if(u>=5.57&&u-dt<5.57)CampAudio.cue('sip',.7)
   }
   if(arrived&&grill)grill.pose(i,time,dt,bend,pose)
   if(!i||arrived)person.pose(t,pose)
   if(grill&&arrived)grill.hold(i)
  }
  if(message&&(!first||speaker===0))speak(speaker,...message,mark)
  if(arrived&&time>({talk:13.8,toast:9.5,bbq:21.2})[action])stop()
 }
 function center(p,dt,first){
  const target=!first&&(action&&!path.length&&!hostPath.length||!action&&age<4&&visitor.distanceTo(npc.position)<2.45)?1:0
  focus+=(target-focus)*min(1,dt*4)
  if(!first&&focus>.001){
   p.x+=(npc.position.x-p.x)*focus*.5;p.z+=(npc.position.z-p.z)*focus*.5
   if(tour){
    p.x+=(tour.item.x-p.x)*focus*.59;p.z+=(tour.item.z-p.z)*focus*.59
    p.y-=.18*focus
   }
   if(grill)p.y-=.29*focus
  }
 }
 function dispose(){
  stop();panel.remove();speech.remove();npc.removeFromParent()
  VisitRelease(npc)
 }
 function aim(yaw,tilt,dt,manual){
  if(manual)nextView=null
  if(nextView!=null){
   yaw=turn(yaw,nextView,dt*3.8);tilt+=(.48-tilt)*min(1,dt*3.8)
   if(abs(sin(yaw-nextView))<.002&&abs(tilt-.48)<.002)nextView=null
  }
  return [yaw,tilt]
 }
 return {start,stop,direct,frame,center,dispose,aim,get active(){return !!action},get moving(){return !!path.length},get step(){return step}}
}

function VisitRelease(root){
 const resources=new Set()
 root.traverse(m=>{
  if(m.geometry)resources.add(m.geometry)
  for(const mat of (Array.isArray(m.material)?m.material:[m.material]))if(mat){
   resources.add(mat)
   for(const tex of Object.values(mat))if(tex?.isTexture)resources.add(tex)
  }
 })
 for(const r of resources)r.dispose()
}
