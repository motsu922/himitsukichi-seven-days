// Keep one serving and its textures live at a time, including on a phone.
// One trip to the seat covers the entire order. The same timeline is used
// after resuming, even if it opens in the middle of the last course.
const servingSeconds=(juice,slow)=>(juice?17:26)+(slow?6:0)
function CampDining(w,s,p,plates){
 if(plates.length===1)return CampMeal(w,s,p)
 let duration=0,current,active
 const courses=plates.map(({id,slow},index)=>{
  const from=duration
  duration+=servingSeconds(CampPlating(id).juice,slow)
  return {id,slow,index,from,to:duration}
 })
 function choose(course){
  if(course===active)return
  current?.dispose()
  active=course
  current=CampMeal(w,s,{...p,i:course.id,savor:course.slow,continued:course.from>0,continues:course.to<duration})
 }
 choose(courses[0])
 return {
  duration,courses,get id(){return current.id},get index(){return active.index},get dish(){return current.dish},
  get plate(){return current.plate},get savor(){return current.savor},
  carry(q,t){choose(courses[0]);return current.carry(q,t)},
  pose(u,t){
   const time=u*duration
   choose(courses.find(c=>time<c.to)||courses.at(-1))
   return current.pose((time-active.from)/current.duration,t)
  },
  dispose(){current.dispose()}
 }
}
// One serving follows the camper from the walk to the last bite.
// All coordinates are in the same local metres as Camper's hand targets.
function CampMeal(w,s,p){
 const T=THREE,{sin,cos,PI,min,max}=Math,V=(...a)=>new T.Vector3(...a)
 const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
 const id=p.i,hot=Game.recipes[id][4],plate=CampPlating(id)
 const {juice,can,liquid,deep,fork,plan,style}=plate
 const angular=plan==='patty'
 // Keep the spoon moving at a natural speed. The pauses belong to the
 // diner, so neither the walk nor the cooking animation is slowed down.
 const savor=!!p.savor
 const duration=servingSeconds(juice,savor)
 const starts=juice?[1.8,5.15,9.15,12.55]:[1.8,5.45,8.96,13.72,17.38,21.04]
 // Lift the dish for the aroma, then leave the first taste its own pause.
 // Shift whole strokes so the bite and clink still coincide at every speed.
 if(savor)for(let k=0;k<starts.length;k++)starts[k]+=k===0?2.5:6
 const strokes=juice?[2.42,2.24,2.58,2.38]:[2.60,2.47,2.66,2.5,2.74,2.56]
 const bites=starts.length
 const biteAt=k=>(starts[k]+strokes[k]*.535)/duration
 const radius=juice?.065:can?.056:deep?.114:.133,height=juice?.144:can?.108:deep?.091:.037
 const geo=new Set(),mats=new Map(),textures=[]
 function group(parent,name){
  const g=new T.Group();g.name=name;parent.add(g);return g
 }
 const meal=group(w.actor.root,'Meal'),dish=group(meal,'MealDish')
 const tool=group(meal,'MealUtensil'),portions=[]
 meal.visible=false
 meal.userData.recipe=p.i
 function material(color){
  if(!mats.has(color)){
   const steel=color===0xd7dfdf||color===0x88999b
   const vessel=color===plate.base||color===plate.rim
   const iron=vessel&&style==='iron',foil=vessel&&style==='foil'
   const wood=vessel&&style==='wood'||color===0x925734
   const roughness=iron?.58:foil?.34:steel?.28:vessel&&!wood?.29:.56
   const metalness=iron?.52:foil?.82:steel?.76:0
   const m=new T.MeshStandardMaterial({color,roughness,metalness})
   // The glazed dishes share the fine scratches of cutlery but stay
   // dielectric. Food has its own separate seasoning and moisture maps.
   if(globalThis.CampSurfaces){
    if(wood)CampSurfaces.detail(m,'wood',1)
    else if(steel||vessel)CampSurfaces.detail(m,'steel',1)
   }
   mats.set(color,m)
  }
  return mats.get(color)
 }
 function mesh(parent,g,color,x=0,y=0,z=0){
  geo.add(g)
  const m=new T.Mesh(g,material(color))
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const ball=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry()
 function oval(g,c,x,y,z,a,b,d){
  const o=mesh(g,ball,c,x,y,z);o.scale.set(a,b,d);return o
 }
 function box(g,c,x,y,z,a,b,d){
  const o=mesh(g,cube,c,x,y,z);o.scale.set(a,b,d);return o
 }
 const ring=(r,y,color,d=.002)=>mesh(dish,new T.TorusGeometry(r,d,6,40),color,0,y).rotation.x=PI/2
 const steel=0xd7dfdf,r=radius,h=height,b=juice||can?r*.96:deep?r*.57:r*.64
 meal.userData.style=style
 const finish=CampMealFinish(T,textures)
 const ingredients=Object.keys(Game.recipes[id][1]).map(Number)
 const first=ingredients[0]
 const surfaceKind=liquid?'cut':hot?'seared':ingredients.every(i=>[1,7,8,12,18,19,21,24].includes(i))?'leaf':
  ingredients.length===1?finish.ingredient(first,'raw'):'fresh'
 CampServeware({id,plate,dish,T,mesh,oval,box,ring,batch,h,r,b,finish})
 const broth=liquid?mesh(dish,new T.CircleGeometry(1,48).rotateX(-PI/2),CampBroth[id]):null
 if(broth){
  broth.material=finish.stock(CampBroth[id],juice)
  mats.set('broth',broth.material)
 }
 if(!juice){
  // +X runs from handle to tip. A metal ferrule and wooden scales on both sides.
  oval(tool,0x925734,-.145,0,0,.073,.009,.012)
  for(const x of [-.187,-.119])oval(tool,steel,x,.008,0,.0025,.002,.0025)
  box(tool,steel,-.054,0,0,.083,.006,.009)
  if(fork){
   box(tool,steel,-.013,0,0,.015,.005,.028)
   for(let j=-1;j<=1;j++)box(tool,steel,.006,0,.012*j,.031,.004,.003)
  }else{
   oval(tool,steel,0,0,0,.03,.008,.021)
   oval(tool,0x88999b,.003,.002,0,.025,.007,.018)
  }
 }
 // Batched, individually removable bites. Pick the actual recipe ingredients,
 // including region-specific berries and mushrooms, without using the game's RNG.
 function herb(g,x,y,z,a,c=0x78a236){
  const o=oval(g,c,x,y,z,.01,.004,.023)
  o.rotation.set(.22,a,-.18)
  oval(g,0xb2cf60,x,y+.003,z,.001,.0012,.021).rotation.copy(o.rotation)
 }
 // Small scored mushroom caps in the walnut side dish.
 function morsel(g){
  for(const j of [-1,1]){
   const x=.016*j,z=.009*j
   oval(g,0xffe5b8,x,-.005,z,.009,.02,.009).rotation.z=.33*j
   oval(g,0xe2b879,x,.006,z,.021,.006,.02)
   oval(g,0x8b4d2b,x,.011,z,.022,.014,.021)
   for(const a of [-.8,.8])oval(g,0xffdea1,x,.024,z,.002,.0015,.016).rotation.y=a
  }
 }
 // Merge each removable bite to a single draw call, keeping material colors.
 function batch(g,food=false){
  const pos=[],norm=[],colors=[],idx=[],uv=[]
  for(const obj of [...g.children]){
   obj.updateMatrix()
   const m=obj.geometry.clone().applyMatrix4(obj.matrix),c=obj.material.color,n=pos.length/3
   pos.push(...m.attributes.position.array);norm.push(...m.attributes.normal.array)
   const {position,normal,color}=m.attributes
   for(let i=0;i<position.count;i++){
    const shade=food?.819+.241*normal.getY(i):1
    colors.push(c.r*shade*(color?.getX(i)??1),c.g*shade*(color?.getY(i)??1),c.b*shade*(color?.getZ(i)??1))
    // Project the grain in the bite's coordinates so it follows the fork.
    if(food)uv.push(12*position.getX(i)+5*position.getY(i)+n*.237,12*position.getZ(i)-7*position.getY(i)+n*.583)
   }
   for(const i of m.index.array)idx.push(n+i)
   m.dispose();obj.removeFromParent()
  }
  const geometry=new T.BufferGeometry()
  for(const [key,arr] of [['position',pos],['normal',norm],['color',colors]])geometry.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  geometry.setIndex(idx)
  if(food)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const key=food?'food':'trim'
  if(!mats.has(key))mats.set(key,food?finish.pieces(hot&&!liquid,liquid,surfaceKind):new T.MeshStandardMaterial({vertexColors:true,roughness:.46}))
  geo.add(geometry)
  const m=new T.Mesh(geometry,mats.get(key))
  m.castShadow=m.receiveShadow=true;g.add(m)
 }
 if(!juice)for(let k=0;k<bites;k++){
  const g=group(meal,'MealBite'+k)
  const api={id,k,g,oval,box,mesh,T,herb,morsel,plan,angle:k*PI/3}
  if(!CampBowlBites(api)&&!CampGardenBites(api)&&!CampGrillBites(api))
   throw Error('Missing meal model '+id)
  batch(g,true)
  portions.push(g)
 }
 // One batched soft contact pass. Each shadow shrinks with the bite as
 // it leaves the plate, even when the phone has shadow maps disabled.
 let contacts,stamp
 if(!juice){
  const g=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const mat=new T.MeshBasicMaterial({map:finish.shade(),color:0x32140b,transparent:true,depthWrite:false,opacity:liquid?.53:.78})
  contacts=new T.InstancedMesh(g,mat,bites);contacts.frustumCulled=false
  contacts.name='MealContacts';stamp=new T.Object3D()
  geo.add(g);mats.set('contacts',mat);dish.add(contacts)
 }
 const garnish=liquid?group(dish,'MealSeasoning'):null
 if(garnish){
  CampBowlBites({id,k:-1,g:garnish,oval,box,mesh,T,herb})
  batch(garnish)
 }
 const mist=[]
 if(hot){
  // Small translucent wisps drift above the hot serving even on the walk.
  const map=finish.vapour()
  for(let i=0;i<5;i++){
   const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
   mist.push(m);dish.add(m)
  }
 }
 function animate(q,t,progress,finish=0){
  const k=min(bites-1,Math.floor(progress)),v=progress-k
  const window=(a,b)=>ease((v-a)/(b-a))
  const lift=window(.17,.52)*(1-window(.61,.93)),take=window(.12,.23)
  const swallow=window(.52,.61),remain=1-(k+swallow)/bites
  const bend=q.bendDown||0,sit=q.seated||0,walk=q.walk||0,step=q.step||0
  const y=1.216-.447*bend-.786*sit+.006*sin(t*3)-.025*walk-.012*walk*sin(step)**2
  const z=.367-.15*bend-.175*sit
  meal.visible=finish<1
  meal.userData.remaining=remain
  meal.userData.bites=k+(swallow>=1?1:0)
  const level=.015+(h-(juice?.038:.026))*remain
  const tilt=juice?-min(.83,Math.atan2(h-level,r-.008))*lift:0
  if(broth){
   broth.visible=remain>.01
   broth.position.y=level
   if(!juice)broth.rotation.y=.06*sin(t*1.36)
   const inner=juice||can?r-.008:level<h*.77?b-.002+(r-b-.006)*(level-.014)/(h*.77-.014):r-.008+.004*(level-h*.77)/(.23*h)
   broth.scale.set(inner,1,inner)
   if(garnish){
    garnish.visible=broth.visible
    garnish.position.y=level
    garnish.scale.setScalar(inner*10)
    garnish.rotation.y=juice?0:.17*sin(t)
    garnish.rotation.x=juice?-tilt:0
   }
   if(juice){
    // Gravity keeps juice level as the rim reaches the lips. Clip the
    // far edge against the inside floor rather than spilling below it.
    const positions=broth.geometry.attributes.position
    for(let j=0;j<positions.count;j++)positions.setY(j,max(.013-level,inner*positions.getZ(j)*Math.tan(tilt)))
    positions.needsUpdate=true
    broth.geometry.computeVertexNormals()
   }
  }
  for(let i=0;i<mist.length;i++){
   const m=mist[i],a=(t*(.51+.041*i)+i/mist.length)%1
   m.position.set(.043*cos(i*2.4)+.018*sin(5*a+i)+a*.022,h+.045+.158*a,.04*sin(i*2.4))
   m.scale.set(.042+a*.062,.089+.099*a,1)
   m.material.rotation=.18*sin(5*a+i)-.11
   m.material.opacity=(liquid?.49:.33)*remain*sin(a*PI)
   m.visible=remain>0
  }
  q.leftHand=[];q.rightHand=[]
  q.leftPalm=[-.57,0,-1.07];q.rightPalm=[-.45,0,-.95]
  q.rightGrip=juice?0:1
  q.kitchenHands={tool:juice?'':'spoon',amount:juice?0:1,utensil:tool.quaternion,serve:true}
  const base=V(.055+.009*sin(step)*walk,y+.048*lift-.121*finish-.058*(q.pause||0),z+.035*walk)
  if(q.aroma){
   base.x-=.044*q.aroma
   base.y+=(juice?.107:deep?.134:.161)*q.aroma
   base.z-=.032*q.aroma
  }
  const grip=(arr,pt)=>pt.toArray(arr)
  const place=mouth=>{
   dish.position.copy(base)
   if(juice){
    // Tilt about the near lip of the mug. The hands follow both sides of it.
    dish.rotation.x=tilt
    const offset=v=>v.applyQuaternion(dish.quaternion)
    dish.position.lerp(mouth.clone().sub(offset(V(0,h,-r))),lift)
    grip(q.leftHand,offset(V(.105,.064,.006)).add(dish.position))
    grip(q.rightHand,offset(V(-.104,.04,-.004)).add(dish.position))
    q.leftPalm=[-.4-.7*lift,0,-.36];q.rightPalm=[-.72,0,1.12]
    return
   }
   grip(q.leftHand,base.clone().add(V(b,-.044,-.01)))
   const rest=V(-.067,h+.061,.021).add(base)
   const spread=can?.42:deep?.78:1
   const point=i=>{
    // Grid rows leave the skewers behind, aligned cuts form one fish and
    // six adjoining sectors make a whole tart, patty or steak.
    if(plan==='fish')return V((i-2.5)*.034,.035,0).add(base)
    if(plan==='rows')return V((i%3-1)*.059,.035,i<3?.036:-.036).add(base)
    const a=angular?i*PI/3:i*PI*2/5+.34
    const rad=angular?.05:i===5?0:.068*spread*(liquid&&!can?.68+.32*remain:1)
    const height=liquid?level+.004:deep?(i===5?.064:.055)-(i===5?.019:.009)*(1-remain):.034
    return V(cos(a)*rad,height,sin(a)*rad).add(base)
   }
   const scoop=point(k)
   scoop.y-=.014
   tool.position.copy(rest).lerp(scoop,window(0,.15)*(1-window(.66,.95)))
   tool.position.lerp(mouth.clone().add(V(-.003,-.015,.015)),lift)
   tool.position.y+=.039*sin(lift*PI)
   const scoopAngle=can?.93:deep?.66:.52
   tool.rotation.set(0,-.18+.94*lift,-scoopAngle+(scoopAngle+.27)*lift,'YXZ')
   grip(q.rightHand,V(-.159,.003,0).applyQuaternion(tool.quaternion).add(tool.position))
   // A closed fist holds along local Y. Match it to the utensil shaft
   // (local X) when scooping as well as when it reaches the lips.
   q.rightPalm=[0,tool.rotation.y,tool.rotation.z-PI/2]
   contacts.count=0
   for(let i=0;i<bites;i++){
    const g=portions[i]
    g.visible=i>k||i===k&&swallow<1
    if(!g.visible)continue
    const up=i===k?take:0
    const at=point(i)
    stamp.position.copy(at).sub(base)
    stamp.position.y=liquid?level+.0006:style==='foil'?.021:style==='iron'?.0185:.015
    const size=(liquid?.079:deep?.096:.113)*(1-up*lift)
    stamp.scale.set(size*(plan==='fish'?.65:1),1,size)
    stamp.updateMatrix()
    contacts.setMatrixAt(contacts.count++,stamp.matrix)
    g.position.copy(at).lerp(tool.position.clone().add(V(0,.015,0)),up)
    g.rotation.y=(angular?-i*PI/3:plan==='ring'?i*.93:0)+up*.41
    g.scale.setScalar((spread*.8+(.46-spread*.8)*up)*(i===k?1-swallow:1))
   }
   contacts.instanceMatrix.needsUpdate=true
  }
  // Resolve again after the torso and head have moved, before elbow IK.
  place(V(0,y+.34,z-.14))
  if(lift>0)q.atMouth=place
  return q
 }
 function carry(q,t){
  q.gaze=-.39
  return animate(q,t,0)
 }
 let heard=-1
 function biteSounds(elapsed){
  const prev=heard
  heard=elapsed
  if(prev<0||prev>=elapsed||elapsed-prev>.6||typeof CampAudio==='undefined')return
  const crisp=[0,12,19,20,27,30,31,35,37,51,59,67,89].includes(id)
  const at=time=>prev<time&&time<=elapsed
  for(let k=0;k<bites;k++){
   const mouth=biteAt(k)*duration
   if(!juice&&at(starts[k]+.13*strokes[k]))CampAudio.cue('clink',style==='wood'?.29:.57)
   if(at(mouth))CampAudio.cue(liquid?'sip':crisp?'crunch':'bite',liquid?.76:.91)
   if(!juice&&at(mouth+.44))CampAudio.cue('chew',liquid?.49:.87)
   if(!liquid&&at(mouth+.99))CampAudio.cue('chew',.68)
  }
  if(at(duration-.62))CampAudio.cue('clink',.56)
 }
 function pose(u,t){
  const elapsed=u*duration,timeLeft=duration-elapsed
  biteSounds(elapsed)
  const sit=p.seat?(p.continued?1:ease(elapsed/1.4))*(p.continues?1:ease(timeLeft/1.4)):0
  let k=0
  while(k+1<bites&&elapsed>=starts[k+1])k++
  const age=elapsed-starts[k],span=strokes[k],v=max(0,min(1,age/span))
  const progress=k+v
  const open=ease((v-.38)/.12)*ease((.66-v)/.10)
  const bite=ease((v-.16)/.34)*ease((.9-v)/.28)
  const since=age-.61*span,next=(starts[k+1]??duration)-elapsed
  const chew=ease(since/.23)*ease((1.76-since)/.42)
  const jaw=.5+.5*cos(since*PI*3.55)
  // Between bites the bowl comes down, the camper chews and looks up.
  const pause=ease((since-.36)/.8)*ease(next/.64)*ease(timeLeft/1.6)
  const relish=ease((since-.48)/.94)*ease(next/.87)*ease(timeLeft/1.82)
  const glance=[-.13,.18,-.36,.12,.22,-.16][k]*relish
  const sigh=.017*sin(2.45*elapsed)*pause
  const q={seated:p.sheltered?1:0,bendDown:sit,chair:p.seatHeight?sit:0,pause,
   lean:.09+.095*bite-.13*relish+sigh,look:.096-.12*bite+.037*sin(t)+glance,
   focus:.41-(juice?.55:.22)*bite+(juice?.015:.034)*chew*jaw-.44*relish+sigh,
   mouth:juice?.23*open:.98*open+.16*jaw*chew,gaze:-.845+.16*bite+.39*relish}
  if(savor){
   const aroma=ease((elapsed-1.32)/1.01)*ease((starts[0]-.12-elapsed)/.86)
   const taste=elapsed-starts[0]-strokes[0]*.89
   const joy=ease(taste/.72)*ease((3.2-taste)/.84)
   const nod=ease((taste-1.46)/.46)*ease((2.69-taste)/.53)
   q.savoring=taste>=0&&taste<3.2
   q.aroma=aroma
   q.bliss=joy
   q.eyesClosed=ease((taste-.26)/.23)*ease((2.23-taste)/.37)
   q.lean+=.118*aroma-.089*joy+.066*nod
   q.look*=1-.94*max(aroma,joy)
   q.focus+=.145*aroma-.192*joy+.297*nod
   q.gaze+=.34*aroma+.21*joy-.083*nod
  }
  const out=max(ease(1-timeLeft/1.1),p.continued?ease(1-elapsed/1.1):0)
  animate(q,t,progress,out)
  // Lower the empty bowl, release it, then return the hands to the
  // walking pose. A second course reverses this same motion.
  const release=ease((out-.39)/.61)
  const held=1-release
  if(release){
   q.rightHand[3]=q.leftHand[3]=held
   for(const a of [q.rightPalm,q.leftPalm]){
    a[0]=-.17+(a[0]+.17)*held;a[1]*=held;a[2]*=held
   }
   q.rightGrip*=held
   q.kitchenHands.amount*=held
   q.look*=held;q.lean*=held;q.focus*=held
  }
  meal.visible=u>0&&u<1&&release<.14
  return q
 }
 // Reuse the prepared serving's geometry in the pan. The preparation and
 // dining phases do not overlap, so these meshes need no second GPU upload.
 function fillPan(holder){
  const centre=liquid?broth.position.y:deep?.027:.015
  const scale=.243/(r-.008)
  holder.scale.set(scale,min(1.64,scale),scale)
  for(const part of portions){
   const portion=part.clone()
   portion.position.sub(dish.position);portion.position.y-=centre
   holder.add(portion)
  }
  if(liquid){
   const surface=broth.clone()
   surface.position.y=.001
   surface.scale.set(r-.008,1,r-.008)
   holder.add(surface)
   const topping=garnish.clone()
   topping.position.y=.002
   holder.add(topping)
  }
  const steam=mist.map(m=>m.clone())
  for(const m of steam)holder.add(m)
  return (u,t)=>{
   holder.visible=u>0&&u<1
   holder.rotation.y=liquid?-u*5.1:.08*sin(u*PI*6)
   const cooked=hot?ease(u*1.6):1
   if(portions.length)mats.get('food').color.setRGB(1.09-.09*cooked,.95+.05*cooked,.91+.09*cooked)
   for(let i=0;i<steam.length;i++){
    const m=steam[i],a=(t*.82+i/steam.length)%1
    m.position.set(.053*cos(i*2.4)+.019*sin(7*a+i),.063+.146*a,.043*sin(i*2.4))
    m.scale.set(.068+a*.066,.128+a*.087,1)
    m.material.opacity=.47*cooked*sin(a*PI)
   }
  }
 }
 function dispose(){
  meal.removeFromParent()
  contacts?.dispose()
  geo.forEach(g=>g.dispose())
  mats.forEach(m=>m.dispose())
  textures.forEach(map=>map.dispose())
  mist.forEach(m=>m.material.dispose())
 }
 return {pose,carry,dispose,duration,bites,biteAt,dish,fillPan,id,plate,savor}
}
