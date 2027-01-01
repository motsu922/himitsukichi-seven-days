// Hand work at reachable furniture edges. Only temporary props and the
// visibility of preloaded furniture change during a committed journey.
const FurnitureCare=(()=>{
 const {abs,sin,cos,PI,hypot,min,max}=Math
 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
 const tops={woodStove:.7,ironLantern:.87,fireStove:.5,chest:.685,plant:.43,light:.87,bootStand:.61,jarShelf:.89,vineShelf:.865,
  hammock:1.09,clothesLine:.82,herbRail:.82,bed:.42}
 // Use the seat on chairs, a middle shelf on tall units and the exposed
 // wooden uprights on the hammock and drying racks.
 const supplies=w=>['stock-wood','stock-stones'].map(id=>w.geo[id]?.userData).filter(Boolean)
 function plan(w,s,start,layout,target,ground,route){
  if(!target?.piece||!['care','rebuild','assemble'].includes(target.mode))return
  const item=Layout.absolute(layout,target.piece),{x,z,type,r=0}=item
  if(!Number.isFinite(x)||!Number.isFinite(z)||!Layout.catalog[type]&&type!=='custom')return
  const [width,depth]=Layout.dimensions({...item,r:0})
  const lift=layout.some(o=>o.type==='deck'&&Layout.overlap(o,item))?.035:0
  const base=Layout.support(s.site,layout,item)+lift,candidates=[]
  const height=Game.furnitureHeight[type]||tops[type]||.72
  const post=['light','ironLantern','clothesLine','herbRail','hammock'].includes(type)
  const narrow=['vineShelf','vineChair','vineBed'].includes(type)
  const seat=Game.furnitureRole(item)==='chair'
  const bounds=type==='custom'?Layout.bounds(item.blocks):null
  for(let side=0;side<4;side++){
   const across=side%2,edge=(across?width:depth)/2,span=(across?depth:width)/2
   if(post&&type!=='light'&&type!=='ironLantern'&&!across)continue
   const angle=(side+r)%4,[nx,nz]=Layout.rotate(0,1,angle),[ax,az]=Layout.rotate(1,0,angle)
   const add=(shift,h,inset,bias=0,stone)=>{
    const gap=target.mode==='care'||stone?(post?.3:.39):post?.41:.469
    const a=x+nx*(edge+gap)+ax*shift,b=z+nz*(edge+gap)+az*shift
    const level=base+h-ground(a,b)
    if(level<.1||level>1.32)return
    const score=hypot(a-start[0],b-start[1])+bias+abs(shift)*.6+abs(h-.71)*.5
    candidates.push({x:a,z:b,faceX:a-.8*nx,faceZ:b-.8*nz,surface:base+h,
     reach:gap+inset,post,small:span<.37||!!bounds,score,stone})
   }
   if(bounds){
    // Use only exposed cells. On an all-stone face the builder fits one
    // of the actual collected stones rather than driving a nail through it.
    for(const block of item.blocks){
     const [i,j,k,m,id,dir=0]=block,stone=m===1
     if(stone&&target.mode!=='assemble')continue
     const [a,b,c]=Stones.size(block)
     const [u,v]=Layout.rotate((i+(a-1)/2-bounds.cx)/4,(k+(c-1)/2-bounds.cz)/4,-side)
     const depth=(across?a:c)/8
     if(edge-v>depth+.005)continue
     if(stone)add(u,(j+b)/4,depth,4,{id,r:(dir+r)%4,width:(across?c:a)/8,height:b/8,depth})
     else add(u,(j+1)/4,.11)
    }
   }else{
    const h=seat&&side===2&&['bench','campChair','armchair','canvasSeat','canopyBench','lodgeSettle','lakeChair','astroChair'].includes(type)?.93:
     type==='armchair'&&across?.67:height
    const inset=post?(type==='light'||type==='ironLantern'?.19:type==='hammock'?.21:.095):narrow?.19:.104
    const shifts=span>.54&&!post?[0,span*.54,-span*.54]:[0]
    for(const shift of shifts)add(shift,h,inset,seat&&side!==0?1.2:0)
   }
  }
  const stock=supplies(w)
  // Reserve the footprint on both walks, even while the piece is still
  // in the broken list. This also keeps the route stable on resume.
  if(target.mode==='rebuild'&&!layout.some(o=>o.type===type&&o.x===x&&o.z===z)){
   const [w,d]=Layout.dimensions(item)
   stock.push({x,z,w,d})
  }
  route??=Trail.nearby(s,start,[],stock)
  const tried=new Set()
  for(const spot of candidates.sort((a,b)=>a.score-b.score)){
   const key=spot.x+','+spot.z
   if(tried.has(key))continue
   tried.add(key)
   const path=route(start,[spot.x,spot.z])
   if(path)return {...spot,path,rebuild:target.mode!=='care',minutes:target.minutes?.[0]}
  }
 }
 // The editor provides the final layout, with the clock and inventory still
 // at departure. Match by geometry, not woodPaid or object identity, since
 // restoring a journey recreates each instance from JSON.
 function sequence(w,s,start,layout,target,ground){
  const stops=[],models=[],roots=w.roots(),pending=new Set()
  const route=Trail.nearby(s,start,[],supplies(w))
  let from=start
  for(const [j,piece] of (target.pieces||[target.piece]).entries()){
   if(!piece)continue
   const index=layout.findIndex((p,i)=>!pending.has(i)&&p.type===piece.type&&p.x===piece.x&&p.z===piece.z&&(p.r||0)===(piece.r||0))
   const model=roots['extra'+index]
   if(!model)continue
   pending.add(index)
   models.push(model)
   const stop=plan(w,s,from,layout,{piece,mode:'assemble'},ground,route)
   if(!stop)continue
   const label=piece.type==='custom'?'オリジナル家具':Layout.label(piece)
   const step=piece.joinery?piece.joinery.done+'/'+piece.joinery.days+' '+(target.step||'下ごしらえ'):target.step||''
   stops.push({...stop,model,label:step?label+' '+step:label,minutes:target.minutes?.[j]})
   from=[stop.x,stop.z]
  }
  if(!stops.length)return
  for(const [i,stop] of stops.entries()){
   stop.number=i+1;stop.total=stops.length
  }
  for(const model of models)model.visible=false
  w.renderer.shadowMap.needsUpdate=true
  return {stops,home:route(from,start),pending,dispose(){
   for(const model of models)model.visible=true
  }}
 }
 // A single edit can also pack the folding tent. Use the same pegs, canvas
 // and walking animation as a standalone takedown, without reloading World.
 function pack(w,terrain,s,start,layout,home,pending){
  const shelter=new THREE.Group()
  const floor=Layout.base(s.site,home)
  shelter.position.set(home.x,floor<2?Layout.terrain(s.site,home.x,home.z)-.026:floor,home.z)
  shelter.rotation.set(floor<2?Layout.incline(s.site,home.x,home.z):0,-home.r*PI/2,0)
  w.scene.add(shelter)
  const before={...s,tentAt:s.spotId||0,layout:[home,...layout.filter((_,j)=>!pending.has(j))]}
  const stage=TentWork({...w,roots:()=>({shelter})},terrain,before,home,true,start,supplies(w))
  return {duration:stage.duration,frame(t,skip){
   stage.skipCues=skip
   return stage.frame(t)
  },dispose(){stage.dispose();shelter.removeFromParent()}}
 }
 function placeStone(w,p,duration){
  const {id,r,width,height,depth}=p.stone
  const key='assemblyStone'+p.number
  w.stoneMesh(id,0,0,0,r)
  const rock=w.flush(key)
  let previous=0
  return {duration,pose(u,t,sound=false){
   const grip=ease(u/.16)*ease((1-u)/.14)
   const place=ease((u-.54)/.28),lift=ease((u-.22)/.21)*(1-place)
   const adjust=sin(PI*6*u)*sin(PI*place)
   const y=height+(p.surface-p.y-height*2)*place+.224*lift
   const d=p.reach-.15*(1-place),x=.024*adjust
   rock.visible=u>.01&&u<.88
   rock.position.set(p.x+d*sin(p.angle)+x*cos(p.angle),p.y+y,p.z+d*cos(p.angle)-x*sin(p.angle))
   rock.rotation.y=.126*adjust
   p.model.visible=u>=.88
   if(sound&&previous<.812&&u>=.812&&typeof CampAudio!=='undefined'&&!document.hidden&&!Tempo.paused)CampAudio.cue('stone',.85)
   previous=u
   const hand=side=>[x+side*width,y+.046,d-depth*.74,grip]
   return {hat:p.hat,bendDown:grip*clamp((1.2-y)/.72),lean:grip*(.97-.47*y),focus:.47*grip,
    work:grip,shift:x,forward:.034+.073*place-.035*lift,workAim:[x,y,d],
    rightHand:hand(-1),leftHand:hand(1),task:u<.22?'石に手を掛ける':u<.55?'石を持ち上げる':'石を据える'}
  },dispose(){rock.removeFromParent();rock.geometry.dispose();delete w.geo[key]}}
 }
 function activity(w,p){
  const T=THREE,{rebuild,reach,small,post}=p,top=p.surface-p.y
  const duration=rebuild?(Number.isFinite(p.minutes)?5.5+9*clamp((p.minutes-15)/75)+6*clamp((p.minutes-90)/90):10)*
   max(.64,min(1,Math.sqrt(8/(p.total||1)))):8
  if(p.stone)return placeStone(w,p,duration)
  const prop=new T.Group(),cloth=!rebuild
  prop.name=cloth?'CareCloth':'CareJoint'
  ;(cloth?w.actor.right:w.scene).add(prop)
  const box=new T.BoxGeometry(),materials=new Map()
  function part(color,x,y,z,a,b,c){
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}))
   const mesh=new T.Mesh(box,materials.get(color))
   mesh.position.set(x,y,z);mesh.scale.set(a,b,c)
   mesh.receiveShadow=mesh.castShadow=true
   prop.add(mesh)
   return mesh
  }
  const nails=[],span=small?.082:.132
  if(cloth){
   // A folded, striped cotton cloth is carried by the animated right grip.
   part(0xe9d8ad,0,-.024,0,.183,.022,.137)
   part(0xfff1ca,-.007,-.003,0,.175,.025,.147)
   for(const a of [-.07,.053,.068])part(0x327d79,a,.011,0,.008,.005,.144)
  }else{
   const wood=part(0xc8894e,0,0,0,span*2+.095,.036,.124)
   for(let j=0;j<3;j++)part(0xa76b40,.013*j,.018,-.044+j*.038,wood.scale.x*.53,.002,.003)
   if(post){
    part(0x8c5738,0,-.069,-top/2+.14,.112,.115,top+.3)
   }else{
    const depth=small?.155:.264
    for(const side of [-1,1]){
     part(0x8b502d,side*span,-.044,depth*.5,.055,.074,depth+.09)
     for(const z of [0,depth])part(0x9c5f34,side*span,-top*.5,z,.06,top+.028,.06)
    }
    for(let j=1;j<=2;j++)part(j===1?0xaf6938:0xc8894e,0,0,depth*j*.5,span*2+.095,.036,depth*.47)
   }
   for(const sign of [-1,1]){
    const nail=part(0x485051,sign*span,0,0,.013,.062,.013)
    const head=part(0x818e8b,sign*span,.5,0,.027,.008,.027)
    nails.push({nail,head})
   }
  }
  // Work on the nearest face of a post rather than its unreachable top.
  prop.rotation.set(post?-PI/2:0,rebuild?p.angle:0,0,'YXZ')
  const distance=reach-(post?.018:0)
  if(rebuild)prop.position.set(p.x+sin(p.angle)*distance,p.y,p.z+cos(p.angle)*distance)
  const hits=max(3,Math.round(duration/3))
  const strikes=(start,end)=>Array.from({length:hits},(_,j)=>start+(end-start)*j/(hits-1))
  const strike=[...strikes(.265,.497),...strikes(.66,.872)]
  // Each swing has a slow wind-up, a much quicker downstroke and a
  // small rebound. All timing is derived from the same clock as the nail
  // heads, including on resume and when playback speed changes.
  function blow(u){
   let lift=1,drive=0,echo=0,force=1
   for(const [i,at] of strike.entries()){
    const dt=(u-at)*duration
    const gap=(at-(strike[i-1]??.145))*duration
    const after=((strike[i+1]??.98)-at)*duration
    const down=min(.19,.32*gap),up=min(.46,.64*after)
    drive=max(drive,ease((dt+down+.075)/(down+.105))*(1-ease((dt-.03)/up)))
    if(dt< -down||dt>up)continue
    const fall=clamp(1+dt/down)
    const hit=dt<0?fall*fall:1-ease(dt/up)
    lift=1-hit
    if(dt>0)echo=.07*sin(PI*clamp(dt/.093))
   }
   for(let i=0;i<strike.length;i++){
    const at=strike[i]
    const strength=i%hits===0?.74:i%hits===hits-1?1:.88+.065*sin(7*i)
    force+=(strength-force)*ease((u-(strike[i-1]??.09))/.06)
    if(at>u)break
   }
   return {lift:lift*force+echo,drive}
  }
  let previous=0
  function pose(u,t,sound=false){
   const reachIn=ease((u-.04)/.12)*ease((.97-u)/.09)
   const kneel=ease(u/.14)*ease((1-u)/.12)
   const q={hat:p.hat,work:kneel,look:.085*sin(PI*4*u)*kneel,focus:.45*kneel,
    bendDown:kneel*clamp((1.26-top)/.76),lean:kneel*(.43+.34*clamp(1-top))}
   const crossed=v=>previous<v&&u>=v
   const cue=(name,volume)=>{
    if(sound&&typeof CampAudio!=='undefined'&&!document.hidden&&!Tempo.paused)CampAudio.cue(name,volume)
   }
   const finished=u>=.902
   if(p.model&&p.model.visible!==finished){
    p.model.visible=finished;w.renderer.shadowMap.needsUpdate=true
   }
   prop.visible=u>.045&&(p.model?!finished:rebuild||u<.975)
   const fit=ease((u-.045)/.106)
   prop.scale.setScalar(fit*(rebuild?1:ease((.975-u)/.067)))
   const h=top+(post?0:.065),d=reach-(post?.07:0)
   if(cloth){
    const stroke=clamp((u-.14)/.72)*6
    const arc=stroke*PI*2,swipe=sin(arc)*(small?.069:.15)
    const lift=.07*(1-reachIn)
    q.rightHand=[post?-.008:-.033+swipe,h+(post?.144*sin(arc):lift),d+(post?-lift:.039*cos(arc)),reachIn]
    q.leftHand=post?[.075,h+.235,d,reachIn]:[small?.145:.221,h,d-.061,reachIn]
    q.rightPalm=post?[-.25,1.1,.14]:[-1.46,1.43,.05]
    q.leftPalm=post?[-.31,-.95,-.2]:[-1.41,-1.44,.02]
    q.shift=swipe*.34;q.twist=.08+.09*sin(arc)
    q.forward=.047+.026*cos(arc);q.roll=-.26*swipe
    q.workAim=[swipe,h,d]
    prop.position.set(0,post?0:-.03,post?.037:0)
    prop.rotation.y=.12*sin(arc)
    q.lean+=.049*cos(arc)*reachIn
    q.task=u<.14?'表面を確かめる':u<.54?'汚れを拭き取る':u<.88?'木目に沿って磨く':'仕上がりを確かめる'
    for(let j=0;j<12;j++)if(crossed(.14+.06*j))cue('rustle',.67)
   }else{
    prop.position.y=p.y+fit*(top+(post?0:.018))
    for(const [i,at] of strike.entries())if(crossed(at))cue('chop',i%hits?.96:.71)
    for(let i=0;i<2;i++){
     const {nail,head}=nails[i]
     const driven=strike.slice(i*hits,i*hits+hits).reduce((n,at)=>n+ease((u-at)*duration/.033),0)/hits
     nail.position.y=.046-.055*driven;head.position.y=nail.position.y+.031
    }
    const move=ease((u-.528)/.102),side=2*move-1
    const {lift,drive}=blow(u)
    const low=clamp((.86-top+(post?.27:0))/.5)
    const line=span*side
    const depth=nails[0].head.position.y*(1-move)+nails[1].head.position.y*move+.004
    // At contact the head follows the nail as it sinks. Pivot the handle
    // about the wrist instead of lifting the entire arm to shoulder height.
    // A high joint only needs short taps. At ground level lower the hips
    // further so the free hand can still brace the front corner.
    const ground=post?0:clamp((.3-top)/.2)
    const swing=lift*(1-.52*clamp((top-1)/.31))*ease((u-.085)/.094)*ease((.973-u)/.064)
    const toward=ease((u-.494)/.116)
    q.tool=u>.088&&u<.935?'hammer':''
    q.angle=post?-.64*swing:PI/2-.825*swing
    q.rightPalm=[q.angle,0,0]
    const crouch=post?0:clamp((.72-top)/.42)
    const tall=post?0:clamp((top-.87)/.28)
    const reachOut=post?0:clamp((reach-.58)/.079)
    q.shift=-.029+.115*toward+.029*drive
    q.forward=-.06+.052*drive-.021*lift+.067*reachOut+.045*crouch
    q.twist=-.12+.218*toward+.095*drive
    q.roll=.039-.086*toward-.027*drive
    q.bendDown=kneel*min(1.02+.15*ground,.266+.225*ground+.604*low+.095*drive+.031*sin(PI*move)+.096*crouch-.186*tall)
    q.lean=kneel*(.289+.168*low+.102*drive+.202*crouch-.091*tall+.266*ground)
    q.workAim=[span*(2*ease((u-.495)/.089)-1),top,distance]
    const x=line-.047*swing
    q.rightHand=post?[x,top-.27+.129*swing,distance-depth-.088-.131*swing,reachIn]:
     [x,top+.018+depth+.088+.178*swing,distance-.27-.031*swing,reachIn]
    q.leftHand=post?[.014,top+.137,distance-.073,reachIn]:
     [span+.069,top+.057,distance-.064,reachIn]
    q.leftPalm=post?[-.22,-1.42,-.46]:[-1.41,-1.5,.03]
    q.task=u<.18?'木材を合わせる':u<.55?'板を固定する':u<.91?'釘を打ち込む':'組み付けを確かめる'
   }
   previous=u
   return q
  }
  return {pose,duration,dispose(){
   prop.removeFromParent();box.dispose()
   for(const material of materials.values())material.dispose()
  }}
 }
 return {plan,sequence,pack,activity}
})()
